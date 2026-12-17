'use strict';
/* ============ Mode Simultané ============
   Chaque manche, les deux camps reçoivent leur Énergie et piochent, puis préparent leurs actions en secret, avec un temps imparti.
   Le joueur ne fait que poser ses cartes : à la validation, ses héros, son chef et sa Surcharge agissent seuls (simAutoFight).
   Quand les deux sont prêts (ou que le temps est écoulé), tout se résout :
   1. les héros posés arrivent, du plus rapide au plus lent ;
   2. Surcharge, pouvoir du chef et objets agissent, un camp après l'autre ;
   3. les héros qui le peuvent se déplacent (Célérité, Bond, Télékinésie), du plus rapide au plus lent : un héros qui change de case esquive ;
   4. les héros attaquent dans l'ordre de leur Vitesse, la plus haute d'abord.
   Une action dont l'auteur ou la cible a disparu entre-temps est perdue, et son Énergie aussi. */

/* Vitesse de chaque héros, de 1 (très lent) à 10 (très rapide). Survolté : +2. Gelé : −2. En combat, avec l'équipement, de 1 à 12 (spdOf).
   Proposition de départ (rôle, type, Célérité, poids), puis réglée sur 2 800 combats simulés : Psy +2, Néon +1, Meute +1, Foudre −1, Aube −2. */
const SPEED_BY = {
  9: 'insomnie pyro guirlande glitch faucon coureuse firmament',
  8: 'coursier voltige zenith apprentie hackeuse sniper recordwoman cupidon somnambule artificiere hologramme exorciste louveteau archange pirate hyene mentaliste hacktiviste chacal',
  7: 'etincelle foudroyeur forgeron marchand oracle cauchemar miroir morphee drone spectre aurore receleur apex allumette lutin flash psyche ombre brumeuse amplificateur cameleon arcvolt etincelante binaire',
  6: 'enclume hypno fossoyeur essaim voleuse fusible farceuse clown jongleur reveur matrice cracheuse cendre patineuse cryo phenix generatrice brouilleur alpha chamane tempestaire tisseuse sibylle valkyrie chasseurprime tonnerre neant',
  5: 'tempete medic voyou casseur mercenaire poisson boxeur flambeur braise solaris flocon dameblanche medecin kamikaze feudejoie fondeuse flammejumelle coeurgivre petard glaconfarceur supernova riveteuse salamandre robomedic chasseuse tacticien loupgris seraphin cracheur jugement magnetar pyromane lycan volcanis',
  4: 'dynamo ohm mecha baronr chimere coach paratonnerre demolisseur armurier bucheron yeti ameardente tigredents fenrir lumiere ferrailleur soudeuse lamegivre hiverneur zeroabs behemoth astreaube origine',
  3: 'titan reinehiver sorciereneige ours novice pretresse oracleaube reineglace',
  2: 'recrue bouclier sentinelle bonhomme brasero golem glacier mammouth colosse commandant brisegivre paladin sentinellegel ange blindor magma',
  1: 'atlas vaillant forteresse iceberg permafrost bastion gardienlum templier airain eternite',
};
const SPEED = {};
for (const v in SPEED_BY) SPEED_BY[v].split(' ').forEach(id => { SPEED[id] = +v; });
const baseSpd = id => SPEED[id] || 5;
const spdOf = u => clamp(baseSpd(u.id) + (u.spd || 0) + (u.up ? 2 : 0) - (u.frz ? 2 : 0), 1, 12);   // spd : Vitesse donnée par l'équipement
/* Temps de planification : court au début (peu de choix), puis 90 s. Assez pour lire la cible prévue de chaque héros ; « Prêt » lance la manche tout de suite. */
const SIM_T = [40, 60, 80, 90];
const simTime = r => SIM_T[Math.min(r, SIM_T.length) - 1];

/* ---------- Planification : sur une copie de l'état, chaque action est notée au lieu d'être jouée ---------- */
function planOn(real, i, ai) {
  const c = JSON.parse(JSON.stringify(real));
  c.plan = { cmds: [], done: 0, ai: !!ai, i };
  c.turn = i;
  return c;
}
function planCard(i, hi, c, t, cell) {
  const s = B.p[i], cmd = { k: 'card', i, id: c.id, c: costOf(i, c.id), t: t ? t.uid : '', cell: cell && cellOk(cell.x, cell.y) ? { x: cell.x, y: cell.y } : null };
  s.energy -= cmd.c; s.hand.splice(hi, 1);
  if (c.type === 'hero') {   // le héros prend sa case tout de suite ; il n'agira qu'à la manche suivante, sauf avec Célérité
    const u = mkUnit(c.id, loOf(i, c.id), i);
    u.sick = u.c ? 0 : 1; u.pl = 1;
    s.board.push(u); gPlace(i, u, cell);
    cmd.cell = { x: u.x, y: u.y }; cmd.pu = u.uid;
  } else if (t && c.ai === 'dmg' && c.an) planHit(t, planDmg(t, kOf(s.lv)(c.an), TYPES[c.f] ? c.f : 'neutre'));   // objet qui frappe une cible : il part avant les attaques des héros
  else if (t && c.ai === 'again') t.xa = (t.xa || 0) + 1;   // Adrénaline : la seconde attaque se prévoit tout de suite
  B.plan.cmds.push(cmd);
  return true;
}
/* Dégâts fixes prévus d'un objet ou d'un pouvoir de chef (comme G.hurt : type et Brisé). */
const planDmg = (t, n, ty) => (t.isChef ? n : Math.max(1, Math.round(n * typeMult(ty, utype(t)) * (t.weak ? BRISE_IN : 1))));
/* Dégâts prévus : affichés sur la cible ; pour l'IA (et les héros du joueur au moment de la validation), la copie les encaisse :
   on ne s'acharne pas sur un héros déjà condamné. Un Champ de force arrête le premier coup (n : nombre de coups). */
function planHit(x, d, n) {
  x.ph = (x.ph || 0) + d;
  if (B.plan.ai) planTake(x, d, n);
}
function planTake(x, d, n) {
  if (!x.isChef && x.s) { x.s = 0; d -= d / (n || 1); }
  const a = Math.min(x.ar || 0, d); x.ar -= a; x.hp -= d - a;
  if (x.hp <= 0 && !x.isChef) { x.gone = 1; B.p[x.own].board = B.p[x.own].board.filter(z => z !== x); }
}
function planMove(i, u, m, t) {
  const c = mcost(u, m), cmd = { k: 'mv', i, u: u.uid, m: m.id, t: t ? t.uid : '', c };
  B.p[i].energy -= c; u.att++; if (m.cd) u.cd = m.cd + 1;
  // Dégâts prévus sur chaque héros touché (zone et « tous les ennemis » compris) ; cmd.z sert à la prévision affichée au joueur.
  if (m.k !== 's' && (t || allOf(u, m))) { const n = mhits(u, m); cmd.z = []; hitList(i, u, m, t).forEach(x => { const d = moveDmg(u, m, x) * n; cmd.z.push([x.uid, Math.round(d)]); planHit(x, d, n); }); }
  B.plan.cmds.push(cmd);
  return true;
}
const PW_TY = { decharge: 'foudre', blizzard: 'givre' };   // type des pouvoirs de chef qui frappent une cible
function planPower(i, t) {
  const s = B.p[i], c = pwCost(i), p = powerOf(i);
  s.energy -= c; s.chef.used = 1;
  if (t && p.ai === 'dmg' && p.an) planHit(t, planDmg(t, kOf(s.lv)(p.an(s.plv)), PW_TY[CHEFS[s.chefId].pw] || 'neutre'));   // le pouvoir part avant les attaques des héros
  B.plan.cmds.push({ k: 'pow', i, t: t ? t.uid : '', c });
  return true;
}
function planSurge(i) {
  B.p[i].sg = 0;
  B.plan.cmds.push({ k: 'ult', i, c: 0 });
  return true;
}
/* Rejoue une action notée (planification ou résolution). */
function planDo(x, R) {
  const i = x.i, r = R || (id => id);
  if (x.k === 'card') { const hi = B.p[i].hand.indexOf(x.id); return hi >= 0 && playCard(i, hi, r(x.t), x.cell); }
  if (x.k === 'mv') return useMove(i, r(x.u), x.m, r(x.t));
  if (x.k === 'pow') return usePower(i, r(x.t));
  if (x.k === 'ult') return useSurge(i);
  if (x.k === 'walk') return walk(i, r(x.u), x.x, x.y);
  if (x.k === 'tk') return telekinesis(i, r(x.u), r(x.t), x.x, x.y);
  return false;
}
/* Annuler : on repart de l'état réel et on rejoue le plan sans la dernière action. */
function planReplay(real, i, cmds) {
  const keep = B, b = planOn(real, i, false);
  B = b; LOG = [];
  try { for (const x of cmds) planDo(x); } finally { LOG = []; B = keep; }
  return b;
}
/* L'IA prépare sa manche sur sa propre copie, sans rien voir de ce que prépare l'autre camp. */
function aiPlanFor(real, i) {
  const keep = B, lg = LOG;
  B = planOn(real, i, true); LOG = [];
  try { for (let k = 0; k < 40 && aiAct(i); k++); return B.plan.cmds; } finally { B = keep; LOG = lg; }
}
/* Le joueur ne fait que poser ses cartes : à la validation, ses héros se battent seuls. Sur la copie du plan, après ses placements,
   la logique de l'IA (mode malin, sans hasard) prévoit Surcharge, pouvoir du chef, déplacements et attaques, sans jouer de carte.
   Les dégâts déjà prévus par ses objets sont d'abord encaissés : on ne frappe pas un héros que l'objet va mettre K.O. */
function simAutoFight(i) {
  if (!B || !B.plan || B.over) return 0;
  const lg = LOG, ai = B.plan.ai, n0 = B.plan.cmds.length;
  B.plan.ai = 1; LOG = [];
  try {
    for (const x of B.p[1 - i].board.slice().concat([B.p[1 - i].chef])) if (x.ph > 0) planTake(x, x.ph);
    for (let k = 0; k < 40 && aiAct(i, 'fight'); k++);
  } finally { B.plan.ai = ai; LOG = lg; }
  return B.plan.cmds.length - n0;
}
/* Prévision affichée pendant la planification : sur une copie du plan (le vrai plan n'est jamais touché), simAutoFight joue la logique
   automatique, puis on lit qui frappe qui et combien. Un héros posé cette manche sans Célérité n'agira qu'à la manche suivante : sa cible
   « probable » est calculée ensuite sur la même copie, comme s'il pouvait déjà agir (les héros que l'équipe aura mis K.O. ont quitté le terrain).
   add = { hi, cell } : la copie pose d'abord ce héros de la main sur cette case (survol d'une case, glisser d'une carte).
   Résultat : at[uid] = ce que prévoit chaque héros du joueur, on[uid] = qui vise ce héros (ou ce chef), go[case] = qui s'y rend. */
function simPreview(add) {
  if (!B || !B.plan || B.over) return null;
  const keep = B, lg = LOG, i = B.plan.i, out = { at: {}, on: {}, go: {}, pu: '' };
  const read = (cmds, nx) => cmds.forEach(x => {
    if (x.k === 'walk') { (out.at[x.u] = out.at[x.u] || {}).walk = { x: x.x, y: x.y, nx }; out.go[x.x + ':' + x.y] = { u: x.u, nx }; return; }
    if (x.k !== 'mv' || !MOVES[x.m]) return;   // pouvoir du chef, Surcharge : pas de repère sur un héros
    const m = MOVES[x.m], hits = x.z || (x.t ? [[x.t, 0]] : []);
    Object.assign(out.at[x.u] = out.at[x.u] || {}, { m: x.m, t: x.t || (hits[0] && hits[0][0]) || '', d: hits.length ? hits[0][1] : 0, n: hits.length, nx, s: m.k === 's' });
    hits.forEach(([t, d]) => (out.on[t] = out.on[t] || []).push({ u: x.u, d, nx, s: m.k === 's' }));
  });
  B = JSON.parse(JSON.stringify(keep)); LOG = [];
  try {
    if (add) {
      const id = B.p[i].hand[add.hi];
      if (!id || CARDS[id].type !== 'hero' || !planCard(i, add.hi, CARDS[id], null, add.cell)) return null;
      out.pu = B.plan.cmds[B.plan.cmds.length - 1].pu;
    }
    let n0 = B.plan.cmds.length;
    simAutoFight(i);
    read(B.plan.cmds.slice(n0), 0);
    const nw = B.p[i].board.filter(u => u.pl && u.sick && alive(u) && u.mv.length && !u.stun);
    if (nw.length) {   // la manche suivante, pour les nouveaux venus seulement
      B.p[i].board.forEach(u => { if (nw.includes(u)) { u.sick = 0; u.att = 0; } else u.att = 9; });
      B.plan.ai = 1; n0 = B.plan.cmds.length;
      for (let k = 0; k < 12; k++) { const wp = aiWalkPlan(i); if (wp && walk(i, wp.u, wp.x, wp.y)) continue; const mp = aiMovePlan(i); if (!mp || !useMove(i, mp.u, mp.m, mp.t)) break; }
      read(B.plan.cmds.slice(n0), 1);
    }
  } catch (er) { console.error(er); return null; }
  finally { B = keep; LOG = lg; }
  return out;
}
/* Prévision du plan en cours, recalculée seulement quand le plan change (carte posée ou reprise, nouvelle manche). */
let PREV = null, PREV_SAID = { r: 0, s: new Set() };
function simPrev() {
  if (!B || !B.plan || !B.sim) return null;
  const k = B.round + '|' + B.plan.cmds.length + '|' + B.p[B.plan.i].hand.join();
  if (PREV && PREV.b === B && PREV.k === k) return PREV;
  PREV = Object.assign(simPreview() || { at: {}, on: {}, go: {} }, { b: B, k, ord: {} });
  // Numéro de chaque héros du joueur qui a quelque chose de prévu : du plus rapide au plus lent, son ordre de passage dans l'équipe ;
  // ceux qui n'agiront qu'à la manche suivante (posés cette manche) passent après.
  const nx = u => (PREV.at[u.uid].nx || (PREV.at[u.uid].walk || {}).nx) ? 1 : 0;
  B.p[B.plan.i].board.filter(u => PREV.at[u.uid]).sort((a, b) => nx(a) - nx(b) || spdOf(b) - spdOf(a) || a.y - b.y || a.x - b.x).forEach((u, n) => { PREV.ord[u.uid] = n + 1; });
  simSay();
  return PREV;
}
/* Un héros vient d'être posé : on dit tout de suite s'il agit dès cette manche (Célérité) ou seulement à la suivante. */
function simSay() {
  const x = B.plan.cmds[B.plan.cmds.length - 1], u = x && x.k === 'card' && x.pu ? find(x.pu) : null;
  if (PREV_SAID.r !== B.round) PREV_SAID = { r: B.round, s: new Set() };
  if (!u || PREV_SAID.s.has(x.pu + x.id)) return;
  PREV_SAID.s.add(x.pu + x.id);
  const c = CARDS[u.id], a = PREV.at[u.uid];
  toast(!u.mv.length ? `${c.name} : Soutien, pas d’attaque.` : u.sick ? `${c.name} agira à la prochaine manche${a && a.t ? ' : sa cible probable est en pointillé' : ''}.` : `Célérité : ${c.name} agit dès cette manche.`);
}
/* Repère de prévision sur un héros (ou un chef) visé : les numéros des héros du joueur qui le visent, et les dégâts prévus cette manche.
   En pointillé : seulement à la manche suivante (héros posé cette manche). Vert : un soin ou un bonus. */
function simAimHTML(uid) {
  const P = simPrev(), on = P && P.on[uid];
  if (!on || !on.length) return '';
  const d = on.reduce((n, x) => n + (x.nx || x.s ? 0 : x.d), 0), nx = on.every(x => x.nx), ally = on.every(x => x.s) && find(uid) && find(uid).own === B.plan.i;
  const who = on.map(x => `<i class="${x.nx ? 'nx' : ''}">${P.ord[x.u] || '?'}</i>`).join('');
  const t = on.map(x => `${P.ord[x.u] || '?'} : ${MOVES[P.at[x.u].m].n}${x.d && !x.s ? ' (−' + x.d + ')' : ''}${x.nx ? ', à la prochaine manche' : ''}`).join(' · ');
  return `<span class="u-aim${nx ? ' nx' : ''}${ally ? ' ally' : ''}" title="Prévu : ${esc(t)}">${icon(ally ? 'plus' : 'target')}${who}${d ? `<b>−${d}</b>` : ''}</span>`;
}
/* Numéro d'un héros du joueur (ce qu'il fera se lit sur sa cible) : sablier s'il n'agira qu'à la manche suivante, éclair s'il vient d'arriver avec Célérité. */
function simOrdHTML(u) {
  const P = simPrev(), a = P && P.at[u.uid], n = P && P.ord[u.uid];
  if (!a || !n) return '';
  const tl = a.nx ? 'Posé cette manche : il agira à la prochaine' : u.pl ? 'Célérité : il agit dès cette manche' : 'Agit cette manche, à sa Vitesse';
  return `<span class="u-ord${a.nx ? ' nx' : u.pl ? ' now' : ''}" title="${tl}">${a.nx ? icon('hourglass') : u.pl ? icon('speed') : ''}${n}</span>`;
}
/* Case où un héros du joueur se rendra avant d'agir : son numéro, en pointillé. */
function simGoMark(i, x, y) {
  const P = i === B.plan.i && simPrev(), g = P && P.go[x + ':' + y];
  return g ? `<i class="s-go${g.nx ? ' nx' : ''}" title="${g.nx ? 'Il viendra sans doute ici à la prochaine manche' : 'Il viendra ici avant d’agir'}">${icon('speed')}${P.ord[g.u] || ''}</i>` : '';
}
/* Fiche du héros : ce qui est prévu pour lui, en toutes lettres. */
function simPrevLine(u) {
  const P = simPrev();
  if (!P || u.own !== B.plan.i || !u.mv.length) return '';
  const a = P.at[u.uid], tn = uid => { const t = uid && find(uid); return t ? esc(t.isChef ? B.p[t.own].name : CARDS[t.id].name) : 'personne'; };
  let s;
  if (!a) s = u.stun ? 'sonné, il ne fera rien cette manche.' : u.sick ? 'arrivé cette manche, il agira à la prochaine.' : 'rien pour l’instant, aucune cible utile.';
  else {
    const m = MOVES[a.m], hit = !m ? '' : `<b>${esc(m.n)}</b>${a.t ? ' sur ' + tn(a.t) : ''}${!a.s && a.n > 1 ? ` et ${a.n - 1} autre${a.n > 2 ? 's' : ''}` : ''}${!a.s && a.d ? ` (−${a.d})` : ''}`;
    const act = [a.walk ? 'il change de case' : '', hit].filter(Boolean).join(', puis ');
    s = a.nx ? `arrivé cette manche, il agira à la prochaine. Sans doute : ${act}.` : `${u.pl ? 'Célérité, il agit dès cette manche : ' : ''}${act}.`;
  }
  return `<p class="hi-l hi-pv">${icon('target')}<span>Prévu : ${s}</span></p>`;
}

/* ---------- Manche : début, résolution, fin ---------- */
function simStart() {
  for (const s of B.p) for (const u of s.board) u.acted = 0;
  for (const i of [0, 1]) { if (B.over) break; B.turn = i; startTurn(i); }
  B.turn = B.me;
}
/* Ne rien jouer aux deux premières manches fait perdre le combat. */
function simIdle(plans) {
  if (B.round > 2 || B.over) return;
  plans.forEach((c, i) => { if (!c.length && B.p[i].hand.some(id => costOf(i, id) <= B.p[i].energy)) B.sim.idle[i]++; });   // rien de jouable (1 Énergie au premier tour) : pas compté
  if (B.round === 2) {
    const a = B.sim.idle[0] >= 2, b = B.sim.idle[1] >= 2;
    if (a || b) { B.over = 1; B.winner = a && b ? 1 - B.me : a ? 1 : 0; ev('txt', 'c' + (a ? 0 : 1), 'Abandon : aucune action', 'deb'); ev('over', B.winner); }
  }
}
function simLost(x, R) {
  const s = B.p[x.i];
  s.energy = Math.max(0, s.energy - (x.c || 0));
  if (x.k === 'card' && CARDS[x.id].type !== 'hero') { const hi = s.hand.indexOf(x.id); if (hi >= 0) s.hand.splice(hi, 1); }   // l'objet est parti dans le vide
  if (x.k === 'pow') s.chef.used = 1;
  if (x.k === 'ult') s.sg = 0;
  const u = x.u ? find(R(x.u)) : null;
  ev('txt', u && alive(u) && !u.isChef ? u.uid : 'c' + x.i, x.k === 'walk' ? 'Bloqué !' : 'Action perdue', 'deb');
  B.sim.lost = B.sim.lost || [0, 0]; B.sim.lost[x.i]++;
}
/* La cible est toujours debout mais hors d'atteinte (un héros arrivé devant elle, une Garde posée, un chef qui n'est plus à découvert) :
   le héros qui s'est interposé prend le coup, la Garde d'abord. Une cible K.O., elle, fait perdre l'action. */
function simIntercept(x, R) {
  const i = x.i, u = find(R(x.u)), m = MOVES[x.m], t = x.t ? find(R(x.t)) : null;
  if (!u || !alive(u) || !m || m.k === 's' || !t || !(t.isChef || alive(t)) || !needsTarget(m) || moveWhyNot(i, u, m)) return null;
  const ts = moveTargets(i, u, m);
  if (!ts.length || ts.includes(t)) return null;
  const nt = ts.find(z => z.g) || best(ts.filter(z => !z.isChef), z => -(t.isChef ? gdist(u, z) : gdist(t, z))) || ts[0];
  ev('txt', nt.uid, 'Interception !', 'blk');
  return nt;
}
function simExec(x, map) {
  const i = x.i, R = id => (id && map[i][id]) || id, n0 = B.n;
  B.turn = i; B.loose = 1;
  let ok = false;
  try {
    const nt = x.k === 'mv' ? simIntercept(x, R) : null;
    ok = nt ? useMove(i, R(x.u), x.m, nt.uid) : planDo(x, R);
  } finally { B.loose = 0; }
  if (x.pu) map[i][x.pu] = ok ? 'u' + (n0 + 1) : '-';
  if (!ok) simLost(x, R);
  return ok;
}
/* Déroulé de la résolution : chaque étape laisse ses événements dans LOG (l'écran les joue entre deux étapes). */
function* simSteps(plans) {
  const map = [{}, {}], tie = new Map(), rnd = k => { if (!tie.has(k)) tie.set(k, Math.random()); return tie.get(k); };
  const dep = [], ins = [[], []], grp = new Map();
  plans.forEach((cmds, i) => cmds.forEach(x => {
    if (x.k === 'card' && CARDS[x.id].type === 'hero') dep.push(x);
    else if (x.k === 'card' || x.k === 'pow' || x.k === 'ult') ins[i].push(x);
    else { const k = i + ':' + x.u; if (!grp.has(k)) grp.set(k, []); grp.get(k).push(x); }
  }));
  // Un héros sans action prévue a déjà « joué » : un Sonné ou un Gel le privera de la manche suivante.
  B.p.forEach((s, i) => s.board.forEach(u => { u.acted = grp.has(i + ':' + u.uid) ? 0 : 1; }));
  const arr = x => baseSpd(x.id) + ((loOf(x.i, x.id).it || []).reduce((n, it) => n + ((typeof itEff === 'function' && itEff(it).spd) || 0), 0));   // Vitesse d'arrivée, objets compris
  dep.sort((a, b) => arr(b) - arr(a) || rnd(a.i + a.pu) - rnd(b.i + b.pu));
  for (const x of dep) {
    if (B.over) return;
    simExec(x, map);
    const u = find(map[x.i][x.pu]); if (u) u.acted = grp.has(x.i + ':' + x.pu) ? 0 : 1;   // Célérité : il agira encore cette manche
    yield x;
  }
  const f = B.round % 2 ? B.first : 1 - B.first;
  for (let k = 0; k < Math.max(ins[0].length, ins[1].length); k++) for (const i of [f, 1 - f]) {
    const x = ins[i][k];
    if (!x || B.over) continue;
    simExec(x, map);
    yield x;
  }
  const unit = g => { const u = find(map[g[0].i][g[0].u] || g[0].u); return u && alive(u) && !u.isChef && u.own === g[0].i ? u : null; };
  const v = g => { const u = unit(g); return u ? spdOf(u) : 0; };
  const isMv = x => x.k === 'walk' || x.k === 'tk';
  const mov = [], left = [];
  for (const g of grp.values()) { const a = g.filter(isMv), b = g.filter(x => !isMv(x)); if (a.length) mov.push(a); if (b.length) left.push(b); }
  // Les déplacements (Célérité, Bond, Télékinésie) passent tous avant les attaques, du plus rapide au plus lent :
  // un héros qui change de case esquive le coup prévu sur lui (l'attaquant vise alors qui s'est interposé, ou perd son action).
  while (mov.length && !B.over) {
    mov.sort((a, b) => v(b) - v(a) || rnd(a[0].i + a[0].u) - rnd(b[0].i + b[0].u));
    const g = mov.shift(), u = unit(g);
    for (const x of g) { if (B.over) break; simExec(x, map); }
    if (u && !grp.get(g[0].i + ':' + g[0].u).some(x => !isMv(x))) u.acted = 1;
    yield g;
  }
  // Puis les héros attaquent par Vitesse décroissante, recalculée à chaque fois (un Gel ou un Survolté peut changer l'ordre).
  while (left.length && !B.over) {
    left.sort((a, b) => v(b) - v(a) || rnd(a[0].i + a[0].u) - rnd(b[0].i + b[0].u));
    const g = left.shift(), u = unit(g);
    if (u) ev('txt', u.uid, 'Vitesse ' + spdOf(u), 'buff');
    const a0 = u ? u.att : 0; let k = 0;
    for (const x of g) { if (B.over) break; if (simExec(x, map) && x.k === 'mv') k++; }
    // « Encore ! » (Coursier, Chacal, Fenrir…) : un K.O. lui rend une attaque, qui part aussitôt sur la meilleure cible
    for (let n = 0; u && !B.over && alive(u) && u.att < a0 + k && n < 3; n++) {
      B.turn = u.own; B.loose = 1;
      let p = null, bs = 0.01;
      for (const id of u.mv) { const m = MOVES[id]; if (moveWhyNot(u.own, u, m)) continue; for (const t of needsTarget(m) ? moveTargets(u.own, u, m) : [null]) { const sc = aiMoveScore(u.own, u, m, t, false); if (sc > bs) { bs = sc; p = { m: id, t: t ? t.uid : null }; } } }
      const ok = p && useMove(u.own, u.uid, p.m, p.t);
      B.loose = 0;
      if (!ok) break;   // l'attaque rejouée referme l'écart (att++) : la boucle ne reprend que si elle fait un nouveau K.O.
    }
    if (u) u.acted = 1;
    yield g;
  }
}
function simEnd() {
  const f = B.round % 2 ? B.first : 1 - B.first;
  for (const i of [f, 1 - f]) { if (B.over) break; B.turn = i; endPhase(i); }
  // Statuts (Sonné, Gel, Brisé, Survolté) : décomptés une fois les deux camps passés, sinon leur durée changerait d'une manche à l'autre
  if (!B.over) for (const s of B.p) for (const u of s.board) tickSt(u);
  B.turn = B.me;
  if (!B.over) { B.round++; vicRound(); }   // dernière manche passée, otage, mission
}
/* Combat complet entre deux IA, sans écran : sert aux simulations d'équilibrage. */
function simAuto(maxR) {
  while (!B.over && B.round <= (maxR || 40)) {
    simStart(); if (B.over) break;
    const plans = [aiPlanFor(B, 0), aiPlanFor(B, 1)];
    simIdle(plans); if (B.over) break;
    for (const _ of simSteps(plans)) { /* étape par étape */ }
    LOG = [];
    if (B.over) break;
    simEnd(); LOG = [];
  }
  return B;
}

/* ---------- À l'écran ---------- */
const SIMU = { real: null, end: 0, iv: 0, busy: 0 };
async function simRound() {
  if (!B || CUR !== 'battle') return;
  BUSY = true; LOG = [];
  simStart();
  LOG = LOG.filter(e => e[0] !== 'turn');
  LOG.unshift(['simr', B.round]);
  await flush();
  BUSY = false;
  if (!B || CUR !== 'battle') return;
  if (B.over) return endBattle();
  simPlanBegin();
}
function simPlanBegin() {
  SIMU.real = B;
  B = planOn(SIMU.real, VIEW, false);
  SIMU.end = Date.now() + simTime(B.round) * 1000;
  clearInterval(SIMU.iv); SIMU.iv = setInterval(simTick, 250);
  SEL = null;
  draw();
  if (B.round === 2 && B.sim.idle[VIEW]) toast('Attention : sans aucune action à cette manche, tu perds la partie.');
  simTip();
  autoNext();
}
const simMs = () => Math.max(0, SIMU.end - Date.now());
const simLeft = () => Math.ceil(simMs() / 1000);
const simPct = () => (simMs() / (simTime(B.round) * 1000) * 100).toFixed(1);
/* Le chrono : la ligne centrale se vide, la pastille compte les secondes ; à zéro, la manche part avec ce qui est prêt. */
function simTick() {
  if (!B || !B.plan || CUR !== 'battle') { clearInterval(SIMU.iv); return; }
  const left = simLeft(), hurry = left <= 5, mid = document.querySelector('.bmid.sim'), clk = document.querySelector('.simclock');
  if (mid) { mid.style.setProperty('--p', simPct() + '%'); mid.classList.toggle('hurry', hurry); }
  if (clk) { clk.firstChild.textContent = left; clk.parentNode.classList.toggle('hurry', hurry); }
  if (simMs() <= 0 && !BUSY && !DRAG.on) { B.plan.done = 1; if (!MODAL.hidden) closeModal(); toast('Temps écoulé !'); simCommit(); }
}
async function simCommit() {
  if (!B || !B.plan || SIMU.busy || !SIMU.real) return;
  SIMU.busy = 1;
  clearInterval(SIMU.iv); clearTimeout(AUTO_T); tipClear();
  const cards = B.plan.cmds.filter(x => x.k === 'card');
  try { simAutoFight(VIEW); } catch (er) { console.error(er); }   // les héros du joueur se battent seuls (une erreur ne bloque pas la manche)
  const mine = B.plan.cmds.slice();
  B = SIMU.real; SIMU.real = null; SEL = null; B.turn = VIEW; BUSY = true;
  try {
    const plans = [];
    plans[VIEW] = mine; plans[1 - VIEW] = aiPlanFor(B, 1 - VIEW);
    LOG = [];
    simIdle([VIEW ? plans[0] : cards, VIEW ? cards : plans[1]]);   // inactif : aucune carte posée (les attaques automatiques ne comptent pas)
    if (!B.over) LOG.push(['simgo', mine.length, plans[1 - VIEW].length]);
    draw();
    await flush();
    if (!B.over) {
      const g = simSteps(plans);
      for (let r = g.next(); !r.done; r = g.next()) { if (CUR !== 'battle') break; await flush(); }
    }
    if (!B.over && CUR === 'battle') { LOG = []; simEnd(); await flush(); }
  } finally { SIMU.busy = 0; BUSY = false; }
  if (!B || CUR !== 'battle') return;
  if (B.over) return endBattle();
  await sleep(250);
  return simRound();
}
/* Quitter la planification (abandon, menu) : l'état réel reprend sa place. */
function simLeave() {
  clearInterval(SIMU.iv); if (typeof aimClear === 'function') aimClear();
  if (B && B.plan && SIMU.real) { B = SIMU.real; SIMU.real = null; }
}
function simTip() {
  META.tips = META.tips || {};
  if (META.tips.sim || META.auto || document.querySelector('.tipbox')) return;
  const el = document.createElement('div');
  el.className = 'tipbox'; el.setAttribute('role', 'status');
  el.innerHTML = `<b>Mode Simultané</b>Avant la fin du chrono, place tes cartes : tes héros sur leur case, tes objets sur leur cible. Touche « Prêt » quand tu as fini. Tes héros attaquent ensuite tout seuls, comme le ferait un bon stratège : ils achèvent les blessés, visent les faiblesses, soignent qui en a besoin. Ton chef lance son pouvoir et ta Surcharge part quand ils valent le coup. Tout se joue en même temps que l’adversaire : les héros arrivent, puis objets et pouvoirs, puis les déplacements (un héros qui change de case esquive), puis les héros attaquent du plus rapide au plus lent (${icon('speed')} sur chaque héros).<br><button class="btn small" type="button">Compris</button>`;
  el.querySelector('button').onclick = () => { META.tips.sim = 1; save(); el.remove(); };
  document.body.appendChild(el);
}
/* Vitesse d'un héros, sur son portrait. */
function simMark(u) {
  if (!B || !B.sim) return '';
  let h = `<span class="u-spd" title="Vitesse">${icon('speed')}${spdOf(u)}</span>`;
  return h;
}
/* Repères du plan : la cible d'un objet posé, et la prévision des attaques automatiques (simAimHTML, simOrdHTML). */
function simPlanMark(u) {
  if (!B || !B.plan) return '';
  const tg = B.plan.cmds.some(x => x.k === 'card' && x.t === u.uid && CARDS[x.id].type !== 'hero');
  const h = (tg ? `<span class="u-pt" title="Visé par ton objet">${icon('target')}${u.ph ? '−' + Math.round(u.ph) : ''}</span>` : '') + (B.sim ? simAimHTML(u.uid) + (u.own === B.plan.i ? simOrdHTML(u) : '') : '');
  return h ? `<span class="u-plan">${h}</span>` : '';
}
const PLAN_LBL = x => {
  if (x.k === 'card') return CARDS[x.id].name;
  if (x.k === 'mv') return MOVES[x.m].n;
  if (x.k === 'pow') return 'Pouvoir';
  if (x.k === 'ult') return 'Surcharge';
  if (x.k === 'walk') return 'Déplacement';
  return 'Télékinésie';
};
function simBarHTML() {
  if (!B || !B.plan || SEL) return '';   // pendant un choix de case ou de cible, la consigne prend le centre ; la ligne garde le temps
  const left = simLeft(), n = B.plan.cmds.length;
  return `<span class="simpill${left <= 5 ? ' hurry' : ''}" role="timer" aria-label="Temps restant pour placer tes cartes"><b class="simclock">${left}<small>s</small></b><button class="simundo${n ? '' : ' off'}" data-act="simundo" aria-label="Reprendre la dernière carte posée" title="${n ? esc('Reprendre : ' + PLAN_LBL(B.plan.cmds[n - 1])) : 'Aucune carte à reprendre'}">↶${n ? `<i>${n}</i>` : ''}</button></span>`;
}
Object.assign(ACT, {
  simundo: () => {
    if (!B || !B.plan || BUSY || !B.plan.cmds.length || !SIMU.real) return;
    const last = B.plan.cmds[B.plan.cmds.length - 1];
    B = planReplay(SIMU.real, VIEW, B.plan.cmds.slice(0, -1));
    SEL = null; SFX.play('click'); toast('Carte reprise : ' + PLAN_LBL(last)); draw(); autoNext();
  },
  dusim: el => { DU.sim = el.dataset.f === '1'; draw(); },
});
