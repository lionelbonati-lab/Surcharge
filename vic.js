'use strict';
/* ============ Conditions de victoire du Duel contre l'IA ============
   B.vic : '' classique · 'hos' Otage · 'pts' aux points · 'mis' mission secrète.
   Dans tous les modes, mettre le chef adverse K.O. reste une victoire. */
const PTS_N = 5;      // Aux points : le combat s'arrête à la fin de cette manche
const HOS_K = { tour: 1, sim: 0.6 };   // PV de l'otage, en part des PV max de son chef (le Simultané le protège mieux : mesuré sur 400 combats)
const VIC = {
  '': { n: 'Chef K.O.', d: '' },
  hos: { n: 'Otage', d: 'Chaque camp protège un civil au dernier rang. Le tien tombe : défaite. Celui d’en face tombe : victoire. Seules les attaques des héros le touchent, et seulement quand aucun héros ne le couvre.' },
  pts: { n: 'Aux points', d: `Le combat s’arrête à la fin de la manche ${PTS_N} : le chef qui garde la plus grande part de ses PV gagne.` },
  mis: { n: 'Mission', d: 'Chaque camp reçoit une mission secrète. La réussir fait gagner tout de suite. Tu ne connais pas celle de l’adversaire.' },
};
/* Le civil à protéger : un pion de jeton (jamais dans les decks ni la collection). */
hero('otage', 'Civil', 'neutre', 'T', 0, 30, 1, 1, 'S', 'neutre', { w: 46, c: '#3f6fb5', hair: '#5a3a22', skin: '#f0c8a0', mouth: 1 }, 'Otage : s’il tombe, son camp perd le combat.');

function mkHostage(i, k) {
  const hp = Math.round(B.p[i].chef.maxHp * (k || HOS_K.tour));
  const ch = B.p[i].chef;   // DÉF et DSP : celles de son chef (valeur moyenne)
  return { uid: 'h' + i, id: 'otage', hos: 1, own: i, lv: 1, hp, maxHp: hp, ar: 0, atq: 1, def: ch.def || 1, dsp: ch.dsp || 1, mv: [], att: 0, sick: 1, stun: 0, tor: 0, weak: 0, vuln: 0, up: 0, brn: 0, frz: 0, x: 1 + R(2), y: GH - 1 };
}
const hosOf = i => (B && B.p[i] && B.p[i].hos) || null;
const hosAt = (i, x, y) => { const h = hosOf(i); return h && alive(h) && h.x === x && h.y === y ? h : null; };
/* L'otage adverse peut-il être visé par cette attaque ? Il faut qu'aucun héros ne le couvre (personne devant lui dans sa colonne).
   Mêlée : au contact, et la Garde passe d'abord. Jet : à 2 cases. Tirs : partout. Les zones, objets, pouvoirs et Surcharges l'épargnent. */
function hosOpen(i, u, m, ts) {
  const h = hosOf(1 - i);
  if (!h || !alive(h) || m.k === 's' || !gExposed(h)) return null;
  if (m.k === 'm') return (nearCol(h, u) || isCharge(m)) && !ts.some(x => x.g && !x.isChef) ? h : null;
  if (isThrow(m)) return depthOf(u) + 1 <= 2 && ldiff(u, h) <= 4 ? h : null;
  return h;
}

/* ---------- Missions secrètes ----------
   Les compteurs sont communs à toutes les missions : tot (tout le combat), best (meilleure manche), cur (manche en cours).
   ko : héros adverses mis K.O. · gib : dont coût 4 et plus · dmg : dégâts infligés · chef : dégâts au chef adverse
   surge, pow : Surcharges et pouvoirs utilisés · hero, obj, cards : cartes jouées · board : héros sur le terrain en fin de manche. */
const MIS = {
  chasse: { n: 'Chasseur de primes', g: 3, v: m => m.tot.ko, t: g => `Mets K.O. ${g} héros adverses.` },
  rafle: { n: 'Rafle', g: 2, v: m => m.best.ko, t: g => `Mets K.O. ${g} héros adverses dans la même manche.` },
  gibier: { n: 'Gros gibier', g: 1, v: m => m.tot.gib, t: () => 'Mets K.O. un héros adverse qui coûte 5 Énergie ou plus.', ok: (s, o) => o.deck.filter(id => CARDS[id].type === 'hero' && CARDS[id].cost >= 5).length >= 4 },
  frappe: { n: 'Coup de maître', k: 0.6, v: m => m.best.chef, t: g => `Inflige ${g} dégâts au chef adverse dans la même manche.` },
  demolition: { n: 'Démolition', k: 5, v: m => m.tot.dmg, t: g => `Inflige ${g} dégâts au total (héros et chef adverses).` },
  surcharge: { n: 'Pleine puissance', g: 1, v: m => m.tot.surge, t: () => 'Déclenche ta Surcharge.' },
  pouvoir: { n: 'Commandement', g: 3, gs: 4, v: m => m.tot.pow, t: g => `Utilise le pouvoir de ton chef ${g} fois.` },
  renforts: { n: 'Renforts', g: 6, v: m => m.tot.hero, t: g => `Pose ${g} héros sur le terrain.` },
  forteresse: { n: 'Forteresse', g: 4, v: m => m.best.board, t: g => `Termine une manche avec ${g} héros sur le terrain.` },
  combo: { n: 'Combo', g: 3, v: m => m.best.cards, t: g => `Joue ${g} cartes dans la même manche.` },
  arsenal: { n: 'Arsenal', g: 2, v: m => m.tot.obj, t: g => `Joue ${g} objets.`, ok: s => s.deck.concat(s.hand).filter(id => CARDS[id].type === 'obj').length >= 5 },
};
function misNew(i, id, sim) {
  const s = B.p[i], o = B.p[1 - i];
  if (id === undefined) { const ids = Object.keys(MIS).filter(k => !MIS[k].ok || MIS[k].ok(s, o)); id = ids[R(ids.length)]; }
  const M = MIS[id];
  return { id: id || '', g: M ? (sim && M.gs) || M.g || Math.round(M.k * o.chef.maxHp) : 0, tot: {}, best: {}, cur: {}, r: 0 };
}
const misVal = m => (m && MIS[m.id] ? Math.min(m.g, MIS[m.id].v(m) || 0) : 0);
const misTxt = m => (m && MIS[m.id] ? MIS[m.id].t(m.g) : '');
/* Un compteur avance pour le camp i (les dégâts et K.O. passent par misDmg et misKO). */
function misEv(i, k, n) {
  const m = B.ms && B.ms[i];
  if (!m || B.over || B.plan) return;
  if (m.r !== B.round) { m.r = B.round; m.cur = {}; }
  m.tot[k] = (m.tot[k] || 0) + n; m.cur[k] = (m.cur[k] || 0) + n; m.best[k] = Math.max(m.best[k] || 0, m.cur[k]);
  misCheck(i);
}
function misKO(i, u) { if (!B.ms) return; misEv(i, 'ko', 1); if (CARDS[u.id] && CARDS[u.id].cost >= 4) misEv(i, 'gib', 1); }
function misDmg(i, t, n) { if (!B.ms || t.own === i) return; misEv(i, 'dmg', n); if (t.isChef) misEv(i, 'chef', n); }
function misCheck(i) {
  const m = B.ms && B.ms[i];
  if (!m || !MIS[m.id] || B.over || B.plan || misVal(m) < m.g) return;
  B.over = 1; B.winner = i; B.why = 'mis';
  ev('txt', 'c' + i, 'Mission accomplie !', 'sup'); ev('over', i);
}
/* Fin de manche (B.round vient d'avancer) : missions de fin de manche, puis victoire aux points. Renvoie vrai si le combat est fini. */
function vicRound() {
  if (!B || B.over) return !!(B && B.over);
  if (B.ms) for (const i of [0, 1]) { const m = B.ms[i]; m.best.board = Math.max(m.best.board || 0, G.allies(i).length); misCheck(i); if (B.over) return true; }
  if (B.vic === 'pts' && B.round > PTS_N) ptsEnd();
  return !!B.over;
}
const ptsPct = i => Math.round(Math.max(0, B.p[i].chef.hp) / B.p[i].chef.maxHp * 100);
const ptsArmy = i => B.p[i].board.filter(alive).reduce((n, u) => n + u.hp, 0);
function ptsEnd() {
  const a = ptsPct(0), b = ptsPct(1), ha = ptsArmy(0), hb = ptsArmy(1);
  const w = a !== b ? (a > b ? 0 : 1) : ha !== hb ? (ha > hb ? 0 : 1) : B.st[0].kills !== B.st[1].kills ? (B.st[0].kills > B.st[1].kills ? 0 : 1) : 1 - B.first;
  B.over = 1; B.winner = w; B.why = 'pts';
  ev('txt', 'c' + w, 'Victoire aux points !', 'sup'); ev('over', w);
}
/* Mise en place, appelée par newBattle. */
function vicSetup(cfg) {
  B.vic = VIC[cfg.vic] ? cfg.vic : '';
  if (B.vic === 'hos') B.p.forEach((s, i) => { s.hos = mkHostage(i, cfg.sim ? HOS_K.sim : HOS_K.tour); });
  if (B.vic === 'mis' || cfg.misAll) B.ms = [0, 1].map(i => misNew(i, cfg.misAll ? '' : undefined, !!cfg.sim));
}

/* ---------- Écran ---------- */
/* Pastille dans la barre adverse : manche en cours (aux points) ou avancement de ma mission. */
function vicChip() {
  if (!B || !B.vic) return '';
  if (B.vic === 'pts') return `<button class="vchip${B.round >= PTS_N ? ' last' : ''}" data-act="vicinfo" aria-label="Manche ${Math.min(B.round, PTS_N)} sur ${PTS_N}">${icon('hourglass')}${Math.min(B.round, PTS_N)}<small>/${PTS_N}</small></button>`;
  if (B.vic === 'mis' && B.ms) { const m = B.ms[VIEW]; return `<button class="vchip mis" data-act="vicinfo" aria-label="Mission : ${esc(misTxt(m))}">${icon('target')}${misVal(m)}<small>/${m.g}</small></button>`; }
  if (B.vic === 'hos') return `<button class="vchip hos" data-act="vicinfo" aria-label="Règles de l’otage">${icon('plus')}SOS</button>`;
  return '';
}
function vicInfo() {
  if (!B || !B.vic) return;
  if (B.vic === 'mis') { const m = B.ms[VIEW]; return openModal(`${mhead('Ta mission secrète')}<p class="misbig">${icon('target')} <b>${esc(MIS[m.id].n)}</b><br>${esc(misTxt(m))}</p><p>Avancement : <b>${misVal(m)} / ${m.g}</b>.</p><p class="muted">L’adversaire a aussi une mission, que tu découvriras à la fin. Mettre son chef K.O. fait toujours gagner.</p>`); }
  if (B.vic === 'pts') return openModal(`${mhead('Victoire aux points')}<p>${VIC.pts.d}</p><p>Manche <b>${Math.min(B.round, PTS_N)} / ${PTS_N}</b>. Pour l’instant : ton chef garde <b>${ptsPct(VIEW)} %</b> de ses PV, le chef adverse <b>${ptsPct(1 - VIEW)} %</b>.</p><p class="muted">En cas d’égalité, on compare les PV des héros sur le terrain, puis les K.O.</p>`);
  openModal(`${mhead('Otage')}<p>${VIC.hos.d}</p><p class="muted">Un héros placé devant lui (même colonne, rang plus avancé) le couvre. Le chef K.O. fait toujours gagner.</p>`);
}
/* Annonce de début de combat (bannière), puis une fois pour toutes une explication du mode. */
function vicIntro() {
  if (!B || !B.vic) return null;
  if (B.vic === 'mis') return ['vic', 'Mission secrète', MIS[B.ms[VIEW].id].n];
  if (B.vic === 'pts') return ['vic', 'Aux points', `${PTS_N} manches : garde ton chef en forme`];
  return ['vic', 'Otage', 'Protège ton civil, abats le leur'];
}
/* Ligne d'explication de l'écran de fin. */
function vicSub(me, win) {
  if (!B || !B.vic) return '';
  const o = 1 - me, lines = [];
  if (B.why === 'hos') lines.push(win ? 'L’otage adverse est tombé : victoire !' : 'Ton otage est tombé : le combat est perdu.');
  if (B.why === 'pts') lines.push(`Fin des ${PTS_N} manches. Ton chef garde ${ptsPct(me)} % de ses PV, le chef adverse ${ptsPct(o)} %${ptsPct(me) === ptsPct(o) ? ' : égalité, départagée par les héros restés debout' : ''}.`);
  if (B.why === 'mis') lines.push(win ? `Mission accomplie : ${misTxt(B.ms[me])}` : `L’adversaire a accompli sa mission secrète : ${misTxt(B.ms[o])}`);
  if (B.ms) { if (B.why !== 'mis' || !win) lines.push(`Ta mission, ${misVal(B.ms[me])}/${B.ms[me].g} : ${misTxt(B.ms[me])}`); if (B.why !== 'mis' || win) lines.push(`Mission adverse, ${misVal(B.ms[o])}/${B.ms[o].g} : ${misTxt(B.ms[o])}`); }
  return lines.join(' ');
}
ACT.vicinfo = () => vicInfo();
/* Première partie dans un mode : une bulle explique la règle (une seule fois). */
function vicTip() {
  META.tips = META.tips || {};
  const k = 'v_' + B.vic;
  if (!B.vic || META.tips[k] || META.auto || document.querySelector('.tipbox')) return;
  const el = document.createElement('div');
  el.className = 'tipbox'; el.setAttribute('role', 'status');
  el.innerHTML = `<b>${esc(VIC[B.vic].n)}</b>${esc(VIC[B.vic].d)}${B.vic === 'mis' ? ' Touche la pastille en haut pour revoir ta mission.' : B.vic === 'pts' ? ' La pastille en haut compte les manches.' : ' Ton civil est au dernier rang, avec « SOS ».'}<button class="btn small">Compris</button>`;
  el.querySelector('button').onclick = () => { META.tips[k] = 1; save(); el.remove(); };
  document.body.appendChild(el);
}
const misIs = (i, id) => !!(B && B.ms && B.ms[i] && B.ms[i].id === id);
