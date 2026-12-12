'use strict';
/* ============ Mode Simultané ============
   Chaque manche, les deux camps reçoivent leur Énergie et piochent, puis préparent leurs actions en secret, avec un temps imparti.
   Le joueur ne fait que poser ses cartes : à la validation, ses héros, son chef et sa Surcharge agissent seuls (simAutoFight).
   Quand les deux sont prêts (ou que le temps est écoulé), tout se résout :
   1. les héros posés arrivent, du plus rapide au plus lent ;
   2. Surcharge, pouvoir du chef et objets agissent, un camp après l'autre ;
   3. les héros agissent (déplacement, attaque) dans l'ordre de leur Vitesse, la plus haute d'abord.
   Une action dont l'auteur ou la cible a disparu entre-temps est perdue, et son Énergie aussi. */

/* Vitesse de chaque héros, de 1 (très lent) à 10 (très rapide). Survolté : +2. Gelé : −2. En combat, avec l'équipement, de 1 à 12 (spdOf).
   Proposition de départ (rôle, type, Célérité, poids), puis réglée sur 2 800 combats simulés : Psy +2, Néon +1, Meute +1, Foudre −1, Aube −2. */
const SPEED_BY = {
  9: 'insomnie pyro guirlande glitch faucon coureuse firmament',
  8: 'coursier voltige zenith apprentie hackeuse sniper recordwoman cupidon somnambule artificiere hologramme exorciste louveteau archange pirate hyene mentaliste hacktiviste chacal',
  7: 'etincelle foudroyeur forgeron marchand oracle cauchemar miroir morphee drone spectre aurore receleur apex allumette lutin flash psyche ombre brumeuse amplificateur cameleon arcvolt etincelante binaire',
  6: 'enclume hypno fossoyeur essaim voleuse fusible farceuse clown reveur matrice cracheuse cendre patineuse cryo phenix generatrice brouilleur alpha chamane tempestaire tisseuse sibylle valkyrie chasseurprime tonnerre neant',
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
/* Temps de planification : court au début (peu de choix), puis 45 s. */
const SIM_T = [20, 30, 40, 45];
const simTime = r => SIM_T[Math.min(r, SIM_T.length) - 1];

/* ---------- Planification : sur une copie de l'état, chaque action est notée au lieu d'être jouée ---------- */
function planOn(real, i, ai) {
  const c = JSON.parse(JSON.stringify(real));
  c.plan = { cmds: [], done: 0, ai: !!ai, i };
  c.turn = i;
  return c;
}
function planCard(i, hi, c, t, cell) {
  const s = B.p[i], cmd = { k: 'card', i, id: c.id, c: c.cost, t: t ? t.uid : '', cell: cell && cellOk(cell.x, cell.y) ? { x: cell.x, y: cell.y } : null };
  s.energy -= c.cost; s.hand.splice(hi, 1);
  if (c.type === 'hero') {   // le héros prend sa case tout de suite ; il n'agira qu'à la manche suivante, sauf avec Célérité
    const u = mkUnit(c.id, loOf(i, c.id), i);
    u.sick = u.c ? 0 : 1; u.pl = 1;
    s.board.push(u); gPlace(i, u, cell);
    cmd.cell = { x: u.x, y: u.y }; cmd.pu = u.uid;
  } else if (t && c.ai === 'dmg' && c.an) planHit(t, planDmg(t, kOf(s.lv)(c.an), TYPES[c.f] ? c.f : 'neutre'));   // objet qui frappe une cible : il part avant les attaques des héros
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
  const c = mcost(u, m);
  B.p[i].energy -= c; u.att++; if (m.cd) u.cd = m.cd + 1;
  if (t && m.k !== 's') (m.aoe ? zoneOf(i, m, t) : [t]).forEach(x => planHit(x, moveDmg(u, m, x) * mhits(u, m), mhits(u, m)));
  B.plan.cmds.push({ k: 'mv', i, u: u.uid, m: m.id, t: t ? t.uid : '', c });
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

/* ---------- Manche : début, résolution, fin ---------- */
function simStart() {
  for (const s of B.p) for (const u of s.board) u.acted = 0;
  for (const i of [0, 1]) { if (B.over) break; B.turn = i; startTurn(i); }
  B.turn = B.me;
}
/* Ne rien jouer aux deux premières manches fait perdre le combat. */
function simIdle(plans) {
  if (B.round > 2 || B.over) return;
  plans.forEach((c, i) => { if (!c.length) B.sim.idle[i]++; });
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
    const u = find(map[x.i][x.pu]); if (u) u.acted = 1;
    yield x;
  }
  const f = B.round % 2 ? B.first : 1 - B.first;
  for (let k = 0; k < Math.max(ins[0].length, ins[1].length); k++) for (const i of [f, 1 - f]) {
    const x = ins[i][k];
    if (!x || B.over) continue;
    simExec(x, map);
    yield x;
  }
  // Les héros agissent par Vitesse décroissante, recalculée à chaque fois (un Gel ou un Survolté peut changer l'ordre).
  const left = [...grp.values()];
  while (left.length && !B.over) {
    const unit = g => { const u = find(map[g[0].i][g[0].u] || g[0].u); return u && alive(u) && !u.isChef && u.own === g[0].i ? u : null; };
    const v = g => { const u = unit(g); return u ? spdOf(u) : 0; };
    left.sort((a, b) => v(b) - v(a) || rnd(a[0].i + a[0].u) - rnd(b[0].i + b[0].u));
    const g = left.shift(), u = unit(g);
    if (u) ev('txt', u.uid, 'Vitesse ' + spdOf(u), 'buff');
    for (const x of g) { if (B.over) break; simExec(x, map); }
    if (u) u.acted = 1;
    yield g;
  }
}
function simEnd() {
  const f = B.round % 2 ? B.first : 1 - B.first;
  for (const i of [f, 1 - f]) { if (B.over) break; B.turn = i; endPhase(i); }
  B.turn = B.me;
  if (!B.over) { B.round++; if (B.vic || B.ms) vicRound(); }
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
  if (B.round === 2 && B.sim.idle[VIEW]) toast('Attention : sans aucune action à cette manche, tu perds le combat.');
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
  clearInterval(SIMU.iv);
  if (B && B.plan && SIMU.real) { B = SIMU.real; SIMU.real = null; }
}
function simTip() {
  META.tips = META.tips || {};
  if (META.tips.sim || META.auto || document.querySelector('.tipbox')) return;
  const el = document.createElement('div');
  el.className = 'tipbox'; el.setAttribute('role', 'status');
  el.innerHTML = `<b>Mode Simultané</b>Avant la fin du chrono, place tes cartes : tes héros sur leur case, tes objets sur leur cible. Touche « Prêt » quand tu as fini. Tes héros attaquent ensuite tout seuls, comme le ferait un bon stratège : ils achèvent les blessés, visent les faiblesses, soignent qui en a besoin. Ton chef lance son pouvoir et ta Surcharge part quand ils valent le coup. Tout se joue en même temps que l’adversaire : les héros arrivent, puis objets et pouvoirs, puis les héros attaquent du plus rapide au plus lent (${icon('speed')} sur chaque héros).<br><button class="btn small" type="button">Compris</button>`;
  el.querySelector('button').onclick = () => { META.tips.sim = 1; save(); el.remove(); };
  document.body.appendChild(el);
}
/* Vitesse d'un héros, sur son portrait. */
function simMark(u) {
  if (!B || !B.sim) return '';
  let h = `<span class="u-spd" title="Vitesse">${icon('speed')}${spdOf(u)}</span>`;
  return h;
}
/* Repère du plan : seulement la cible d'un objet posé (les attaques, automatiques, n'ont plus de repère pendant la planification). */
function simPlanMark(u) {
  if (!B || !B.plan) return '';
  const tg = B.plan.cmds.some(x => x.k === 'card' && x.t === u.uid && CARDS[x.id].type !== 'hero');
  return tg ? `<span class="u-plan"><span class="u-pt" title="Visé par ton objet">${icon('target')}${u.ph ? '−' + Math.round(u.ph) : ''}</span></span>` : '';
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
