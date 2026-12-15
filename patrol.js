'use strict';
/* ============ Patrouille de nuit : mode roguelite ============
   Une run = trois quartiers de six étapes (combats, élites, événements, marchand, planque, boss).
   Le deck se construit pendant la run, les PV du chef se gardent, les implants s'accumulent.
   La Patrouille du jour : même graine pour tout le monde, un essai par jour, classement en ligne. */

const PAT = { ACTS: 3, ROWS: 6, HP: 80, LV: 12, ALERT: 10 };
const PAT_LOSS = 0.35;   // part de la jauge de dégâts remplie (en %) qui se retire des PV de patrouille après une victoire (v215 : 0,5 → 0,35)
/* v215 (demande de l'utilisateur : « Patrouille plus facile ») : une défaite ne termine plus la patrouille. Elle coûte des PV :
   PAT_DEF de tes PV maximum, plus PAT_DEFP de la part des points marquée par l'adversaire. La patrouille s'arrête quand ses PV tombent à 0.
   Après une défaite contre un combat ou un élite, tu passes sans butin ; contre un boss, tu restes devant lui et tu peux le retenter. */
const PAT_DEF = 0.12, PAT_DEFP = 0.3;
const PAT_ACTS = [
  { n: 'Les Docks', c: '#2196e8', intro: 'Les grues grincent, la pègre décharge sa marchandise.' },
  { n: 'Le Carré d’Or', c: '#ff4fa3', intro: 'Sous les néons, chaque ruelle cache un piège.' },
  { n: 'La Tour Zéro', c: '#8a3ffc', intro: 'Tout en haut, l’Onde gronde. Plus personne ne recule.' },
];
const NODE = {
  f: { n: 'Partie', i: 'blade' }, e: { n: 'Élite', i: 'skull' }, '?': { n: 'Événement', i: 'question' },
  $: { n: 'Marchand', i: 'coin' }, r: { n: 'Planque', i: 'tent' }, b: { n: 'Boss', i: 'crown' },
};

/* ---------- Hasard à graine : la même graine donne la même run (Patrouille du jour) ---------- */
function prng(run) { let t = (run.r = (run.r + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const prn = (run, n) => Math.floor(prng(run) * n);
const ppick = (run, a) => a[prn(run, a.length)];
function pshuffle(run, a) { for (let i = a.length - 1; i > 0; i--) { const j = prn(run, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const nodeSeed = (run, a, r, c) => hashStr(run.seed + ':' + a + ':' + r + ':' + c);
const todayKey = () => new Date().toISOString().slice(0, 10);

/* ---------- Implants : bonus permanents pour la run, cumulables ----------
   v177 : en partie, leurs effets sont ceux du mode Charge (CH_IMP dans charge.js, même texte que d) ; start/turn/enter ne servent plus. */
const IMPLANTS = {
  reacteur: { n: 'Réacteur de poche', icon: 'bolt', d: 'Énergie +1 à la première manche.', turn: (G, i) => { const s = B.p[i]; if (B.round === 1 && s.emax < E_CAP) { s.emax++; G.energy(i, 1); } } },   // au 1er tour : l'Énergie de départ de la grille ne l'efface plus
  batterie: { n: 'Batterie d’Onde', icon: 'hex', d: 'Tu commences la partie avec 1 charge sur chaque accumulateur.', start: (G, i) => { B.p[i].sg = Math.max(B.p[i].sg, 50); } },
  turbo: { n: 'Turbo', icon: 'speed', d: 'Tes héros qui coûtent 3 ou moins arrivent avec +1 force.', enter: (G, i, k, u) => { if (CARDS[u.id].cost <= 3) G.kw(u, 'c'); } },
  blindage: { n: 'Plaques de blindage', icon: 'wall', d: 'Ton premier héros de chaque manche arrive avec Bouclier.', enter: (G, i, k, u) => G.ar(u, k(8)) },
  adrenaline: { n: 'Adrénaline', icon: 'up', d: 'Tes deux premiers héros de la partie arrivent avec +2 force.', enter: (G, i, k, u) => G.stat(u, 2) },
  nanobots: { n: 'Nanobots', icon: 'plus', d: 'À la fin de chaque manche (sauf la dernière), tes héros affaiblis récupèrent 1 force.', turn: (G, i, k) => G.allies(i).forEach(u => G.heal(u, k(5))) },
  tourelle: { n: 'Tourelle', icon: 'target', d: 'À la fin de chaque manche (sauf la dernière), −1 force à un héros adverse au hasard.', turn: (G, i, k) => { const t = G.rnd(G.enemies(i)); if (t) G.hurt(t, k(6), 'neutre'); } },
  egide: { n: 'Égide portative', icon: 'shield', d: 'Tes deux premiers héros de la partie arrivent avec Bouclier.', start: (G, i, k) => { G.chef(i).ar += k(20); } },
  sacoche: { n: 'Sacoche', icon: 'cards', d: 'Tu commences la partie avec une carte de plus.', start: (G, i) => G.draw(i, 1) },
  escorte: { n: 'Drone d’escorte', icon: 'hex', d: 'Tu pioches une carte de plus à la 2e manche.', start: (G, i) => G.sum(i, 'drone') },
  braise: { n: 'Cœur de braise', icon: 'flame', rep: 60, d: 'À la fin de chaque manche (sauf la dernière), brûle un héros adverse au hasard.', turn: (G, i, k) => G.foes(i).forEach(t => G.brn(t, k(3))) },
  noyau: { n: 'Noyau de givre', icon: 'snow', rep: 130, d: 'À la fin de l’avant-dernière manche, gèle un héros adverse au hasard pendant la dernière (il ne gagne plus de force et ses effets sont bloqués).', enter: (G, i) => { const t = G.rnd(G.foes(i)); if (t) G.frz(t, 1); } },
  champ: { n: 'Projecteur de champ', icon: 'hex', rep: 220, d: 'Tes héros qui coûtent 4 ou plus arrivent avec Bouclier.', enter: (G, i, k, u) => { if (CARDS[u.id].cost >= 4) G.kw(u, 's'); } },
  fureur: { n: 'Fureur', icon: 'fist', rep: 330, d: 'À la fin de chaque manche (sauf la dernière), +1 force à un de tes héros au hasard.', turn: (G, i) => { const u = G.rnd(G.allies(i)); if (u) G.up(u, 2); } },
  sangfroid: { n: 'Sang-froid', icon: 'heart', rep: 460, d: 'Après une victoire, ta patrouille perd moitié moins de PV.', turn: (G, i, k) => G.heal(G.chef(i), k(4)) },
  aimant: { n: 'Aimant à Onde', icon: 'echo', rep: 620, d: 'À la fin de chaque manche (sauf la dernière), +1 charge pour toi sur un accumulateur au hasard.', turn: (G, i) => charge(i, 8) },
};
const impOpen = id => !IMPLANTS[id].rep || patMeta().rep >= IMPLANTS[id].rep;

/* ---------- Sauvegarde du mode ---------- */
function patMeta() {
  const p = META.pat && typeof META.pat === 'object' ? META.pat : (META.pat = {});
  if (typeof p.rep !== 'number') p.rep = 0;
  if (typeof p.alert !== 'number') p.alert = 0;
  if (typeof p.best !== 'number') p.best = 0;
  if (typeof p.wins !== 'number') p.wins = 0;
  if (typeof p.runs !== 'number') p.runs = 0;
  if (!p.dd || typeof p.dd !== 'object') p.dd = {};
  if (p.run && (typeof p.run !== 'object' || !Array.isArray(p.run.map) || !Array.isArray(p.run.deck) || !p.run.deck.every(id => CARDS[id]) || !FACTIONS[p.run.f])) p.run = null;
  if (p.run) p.run.deck = [...new Set(p.run.deck)];   // une seule carte de chaque par deck
  if (!META.pid || !/^[a-z0-9]{10}$/.test(META.pid)) { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; let c = ''; for (let j = 0; j < 10; j++) c += A[Math.floor(Math.random() * A.length)]; META.pid = c; }
  return p;
}
const runOf = () => patMeta().run;

/* ---------- Création d'une run ---------- */
const dailyFac = day => PLAYABLE[hashStr('fac-' + day) % PLAYABLE.length];
function patPool(run) { return Object.values(CARDS).filter(c => c.rar !== 'T' && (c.f === run.f || c.f === 'neutre') && (!c.ex || c.f === run.f)); }
function patStartDeck(run) {
  const own = patPool(run).filter(c => c.f === run.f);
  let heroes = pshuffle(run, own.filter(c => c.type === 'hero' && c.rar === 'C' && c.cost <= 3));
  // Une seule carte de chaque : 8 héros différents (communs de la faction, puis rares, puis communs neutres) et 2 objets.
  if (heroes.length < 8) heroes = heroes.concat(pshuffle(run, own.filter(c => c.type === 'hero' && c.rar === 'R' && c.cost <= 3)));
  if (heroes.length < 8) heroes = heroes.concat(pshuffle(run, patPool(run).filter(c => c.f === 'neutre' && c.type === 'hero' && c.rar === 'C' && c.cost <= 3)));
  // v187 : une vraie courbe (2 héros à 1, 3 à 2, 3 à 3) plutôt que 8 héros tirés au hasard (la Meute tirait surtout des 1/1).
  const want = { 1: 2, 2: 3, 3: 3 }, pick = [];
  for (const c of heroes) if (want[c.cost] > 0 && !pick.includes(c)) { want[c.cost]--; pick.push(c); }
  for (const c of heroes) if (pick.length < 8 && !pick.includes(c)) pick.push(c);
  const d = pick.slice(0, 8).sort((a, b) => a.cost - b.cost).map(c => c.id);
  const objs = pshuffle(run, own.filter(c => c.type === 'obj' && c.rar === 'C'));
  for (const id of [objs[0] ? objs[0].id : 'grenade', 'serum']) if (!d.includes(id)) d.push(id);
  return d;
}
function patMap(run, act) {
  const rows = [];
  const lanes = n => (n === 3 ? [0, 1, 2] : ppick(run, [[0, 2], [0, 1], [1, 2]]));
  for (let r = 0; r < PAT.ROWS; r++) {
    let nodes;
    if (r === PAT.ROWS - 1) nodes = [{ t: 'b', l: 1 }];
    else if (r === PAT.ROWS - 2) nodes = lanes(2).map((l, j) => ({ t: j ? '$' : 'r', l }));
    else if (r === 0) nodes = lanes(prng(run) < 0.5 ? 2 : 3).map(l => ({ t: 'f', l }));
    else nodes = lanes(prng(run) < 0.45 ? 2 : 3).map(l => { const x = prng(run); return { t: x < 0.42 ? 'f' : x < 0.64 ? '?' : x < 0.82 && r >= 2 ? 'e' : x < 0.87 ? '$' : x < 0.92 ? 'r' : 'f', l }; });
    nodes.forEach(n => { n.to = []; });
    rows.push(nodes);
  }
  // au moins un événement et un élite par quartier
  const mid = rows.slice(1, PAT.ROWS - 2).flat();
  if (!mid.some(n => n.t === '?')) mid[0].t = '?';
  if (!mid.some(n => n.t === 'e')) mid[mid.length - 1].t = 'e';
  for (let r = 0; r < PAT.ROWS - 1; r++) {
    const A = rows[r], Bn = rows[r + 1];
    A.forEach(a => { Bn.forEach((b, j) => { if (Math.abs(a.l - b.l) <= 1) a.to.push(j); }); if (!a.to.length) a.to.push(Bn.reduce((bj, b, j) => (Math.abs(b.l - a.l) < Math.abs(Bn[bj].l - a.l) ? j : bj), 0)); });
    Bn.forEach((b, j) => { if (!A.some(a => a.to.includes(j))) A.reduce((best, a) => (Math.abs(a.l - b.l) < Math.abs(best.l - b.l) ? a : best), A[0]).to.push(j); });
  }
  return rows;
}
function patNew(f, alert, daily) {
  const day = todayKey(), seed = daily ? hashStr('patrouille-' + day) : (Math.random() * 4294967296) >>> 0;
  const run = { v: 1, seed, r: seed, daily: daily ? day : '', f, alert, maxHp: PAT.HP - 2 * alert, hp: 0, deck: [], lv: {}, imp: [], fer: 30, act: 0, row: -1, col: -1, map: null, floors: 0, bosses: 0, pend: null, turns: 0 };
  run.hp = run.maxHp;
  run.deck = patStartDeck(run);
  run.map = patMap(run, 0);
  return run;
}

/* ---------- Récompenses ---------- */
const PRICE = { C: 35, R: 55, E: 85, L: 130 };
function patOffer(run, n, boost) {
  const pool = patPool(run).filter(c => !run.deck.includes(c.id));
  const out = [];
  for (let k = 0; k < 40 && out.length < n; k++) {
    const x = prng(run) * 100 - (boost || 0), rar = x < 2 ? 'L' : x < 13 ? 'E' : x < 45 ? 'R' : 'C';
    const list = pool.filter(c => c.rar === rar && !out.includes(c.id) && (prng(run) < 0.7 ? c.f === run.f : true));
    if (list.length) out.push(ppick(run, list).id);
  }
  return out;
}
function patImpOffer(run, n) {
  const list = pshuffle(run, Object.keys(IMPLANTS).filter(id => impOpen(id) && !run.imp.includes(id)));
  return list.slice(0, n);
}
const heroLv = (run, id) => Math.min(MAX_LV, PAT.LV + run.act * 3 + (run.lv[id] || 0));
function patHeal(run, n) { const h = Math.min(run.maxHp - run.hp, Math.round(n)); run.hp += h; return h; }
function patHurt(run, n) { run.hp = Math.max(1, run.hp - Math.round(n)); }

/* ---------- Combats ---------- */
const PAT_SAY = { f: ['« Tu patrouilles dans mon quartier ? Mauvaise idée. »', '« Encore un justicier. On va s’amuser. »', '« Fais demi-tour tant que tu peux marcher. »'],
  e: ['« Les petits sont tombés. Moi, je ne tombe pas. »', '« On m’a payé cher pour t’arrêter. »'],
  b: ['« Tu as traversé tout le quartier pour mourir ici ? »', '« Ce quartier m’appartient. Prends-le, si tu peux. »', '« L’Onde m’a choisi. Pas toi. »'] };
/* Difficulté (réglée par simulations IA contre IA) : niveau et PV des ennemis selon le quartier, la ligne, élite ou boss ; soin après chaque victoire. */
const PAT_DIF = { lv: 2, lva: 6, lvr: 1, lve: 2, lvb: 3, hp: 24, hpa: 10, hpe: 12, hpb: 26, tier: 0, win: 0.15 };
function patEnemy(run, t, row, col) {
  const a = run.act, el = t === 'e', bo = t === 'b', h = nodeSeed(run, a, row, col);
  const D = PAT_DIF;
  const lv = Math.max(1, Math.min(MAX_LV, D.lv + a * D.lva + row * D.lvr + run.alert + (el ? D.lve : 0) + (bo ? D.lvb : 0)));
  const hp = Math.round((D.hp + a * D.hpa + row * 2 + (el ? D.hpe : 0) + (bo ? D.hpb : 0)) * (1 + 0.05 * run.alert));
  let chef, facs, say = PAT_SAY[t][h % PAT_SAY[t].length];
  if (bo) { const f = PLAYABLE[h % PLAYABLE.length]; chef = trialChampion(f, a + run.alert, TRIAL_N - 1); facs = [f]; }
  else { const v = VILLAINS[h % VILLAINS.length]; chef = 'v_' + v[0]; facs = v[3]; if (el) say = v[4]; }
  const cap = patFoeCap(a, row, el, bo, run.alert);
  const deck = cap ? patFoeDeck(facs, h % 997, cap) : storyDeck(facs, h % 997, Math.min(1, D.tier + a * 0.22 + (el ? 0.1 : 0) + (bo ? 0.2 : 0) + run.alert * 0.03));
  const arts = Object.keys(ARTS).filter(x => x !== 'sablier');
  const art = el || bo || run.alert >= 8 ? artAt(arts[h % arts.length], RAR_ORD[Math.min(4, 1 + a + (bo && run.alert >= 3 ? 1 : 0))]) : '';   // Rare aux Docks, plus rare ensuite (v215 : les boss n'ont une rareté de plus qu'à partir de l'Alerte 3)
  // v187 : tout le premier quartier (combats, élites, boss) se joue contre l'IA prudente (niveau 1) ; IA normale ensuite, ou dès l'Alerte 5.
  return { lv, hp, chef, deck, art, say, plv: Math.min(3, 1 + (a >= 1 ? 1 : 0) + (bo ? 1 : 0)), t, ai: a === 0 && run.alert < 5 ? 1 : 2 };
}
/* v187 : les adversaires grandissent avec la patrouille. Au premier quartier, ils jouent un deck comme le tien au départ (une dizaine
   de cartes, communes et peu chères) ; leurs cartes deviennent plus chères et plus rares ligne après ligne, chez les élites et au
   boss, puis au deuxième quartier. Au troisième quartier (et au deuxième boss), le deck complet habituel. L'Alerte relève les plafonds.
   h : héros, n : cartes, cost : coût maximal, rar : rareté maximale (0 commune, 1 rare, 2 épique, 3 légendaire). */
function patFoeCap(a, row, el, bo, al) {
  if (a >= 2) return null;
  if (a === 1 && bo) { if ((al || 0) >= 3) return null; return { h: 10, n: 13, cost: 6, rar: 2 }; }   // v215 : le boss du 2e quartier jouait déjà le deck complet (12 patrouilles sur 40 s'y arrêtaient)
  const k = Math.min(3, Math.floor((al || 0) / 3));
  const c = a === 0
    ? (bo ? { h: 9, n: 11, cost: 5, rar: 1 } : el ? { h: 8, n: 10, cost: 4, rar: 1 } : row >= 2 ? { h: 8, n: 10, cost: 4, rar: 1 } : { h: 8, n: 10, cost: 3, rar: 0 })
    : (el ? { h: 10, n: 13, cost: 6, rar: 3 } : { h: 9, n: 12, cost: row >= 2 ? 6 : 5, rar: 2 });
  return { h: Math.min(10, c.h + (k > 1 ? 1 : 0)), n: Math.min(DECK_SIZE, c.n + k), cost: Math.min(8, c.cost + k), rar: Math.min(5, c.rar + (k > 2 ? 1 : 0)) };
}
function patFoeDeck(facs, seed, cap) {
  let h = seed * 7919 + 17;
  const rnd = () => (h = (h * 16807 + 11) % 2147483647) / 2147483647, rk = { C: 0, R: 1, E: 2, L: 3, M: 4, X: 5 };
  const pool = Object.values(CARDS).filter(c => c.rar !== 'T' && !c.season && (facs.includes(c.f) || c.f === 'neutre') && (!c.ex || c.f === facs[0]) && rk[c.rar] <= cap.rar && c.cost <= cap.cost);
  const sorted = pool.map(c => [rnd() + (facs.includes(c.f) ? 0.45 : 0), c]).sort((x, y) => y[0] - x[0]).map(x => x[1]);
  const hs = sorted.filter(c => c.type === 'hero').slice(0, cap.h), os = sorted.filter(c => c.type !== 'hero').slice(0, Math.max(0, cap.n - hs.length));
  return [...hs, ...os].map(c => c.id);
}
/* Une seule carte de chaque : le deck de combat est le deck de la run. Quand il est vide, les cartes déjà jouées sont remélangées (rec). */
function patBattleDeck(run) { return [...new Set(run.deck)]; }
function patFight(run, row, col) {
  const node = run.map[row][col], E = patEnemy(run, node.t, row, col), ch = CHEFS[E.chef];
  const bdeck = patBattleDeck(run);
  run.fight = { row, col };
  save();
  startBattle({
    mode: 'story', me: 0,
    info: { kind: 'patrol', fac: run.f, deck: run.deck.slice(), oppLv: E.lv, act: run.act + 1, title: (node.t === 'b' ? 'Boss : ' : node.t === 'e' ? 'Élite : ' : '') + ch.n + ' !', color: PAT_ACTS[run.act].c, pa: run.act, pr: row, pc: col, pt: node.t, seed: run.seed },
    sides: patSides(run, E),
  });
}
function patSides(run, E) {
  const bdeck = patBattleDeck(run), ch = CHEFS[E.chef];
  return [
    { name: myName(), chefId: FACTIONS[run.f].chef, plv: 2, hpAbs: run.maxHp, hpNow: run.hp, deck: bdeck, rec: 1, lo: mkLoadout(bdeck, id => heroLv(run, id), null, false, eqLo), imp: run.imp, tr: run.lv || {}, art: '' },   // v177 : implants et entraînement agissent en mode Charge
    { name: ch.n, chefId: E.chef, plv: E.plv, hp: E.hp, ai: E.ai || 2, deck: E.deck.slice(), lo: mkLoadout(E.deck, () => E.lv, null, false, aiItOf(E.lv, 2)), art: E.art },
  ];
}
function patrolSettle(r, win, info) {
  const P = patMeta(), run = P.run;
  r.back = 'patrol';
  if (!run || run.seed !== info.seed || run.act !== info.pa || !run.fight || run.fight.row !== info.pr || run.fight.col !== info.pc) { r.sub = 'Partie terminée.'; return; }
  run.fight = null;
  run.turns += B.round;
  if (!win) {
    const t = info.pt, lost = Math.round(run.maxHp * (PAT_DEF + chefDmg(0) / 100 * PAT_DEFP) * (run.imp.includes('sangfroid') ? 0.5 : 1));
    if (run.hp - lost <= 0) { run.hp = 0; patEnd(run, false, r); r.sub = `Défaite : ta patrouille n’a plus de PV. ` + r.sub; return; }
    run.hp -= lost;
    if (t !== 'b') { run.row = info.pr; run.col = info.pc; run.map[info.pr][info.pc].done = 1; }   // on passe, sans butin
    r.title = 'Défaite';
    r.sub = t === 'b' ? `Le boss tient bon. Ta patrouille encaisse ${lost} PV et garde ${run.hp} PV sur ${run.maxHp} : tu peux le retenter.`
      : `Ta patrouille encaisse ${lost} PV et poursuit sa route sans butin, avec ${run.hp} PV sur ${run.maxHp}.`;
    save();
    return;
  }
  run.hp = clamp(run.hp - Math.round(chefDmg(0) / 100 * run.maxHp * PAT_LOSS * (run.imp.includes('sangfroid') ? 0.5 : 1)), 1, run.maxHp);   // part des points de l'adversaire : autant de PV de patrouille perdus (en partie ; Sang-froid : moitié moins)
  const patch = patHeal(run, run.maxHp * PAT_DIF.win);
  run.row = info.pr; run.col = info.pc; run.floors++; run.map[info.pr][info.pc].done = 1;
  const t = info.pt, fer = t === 'b' ? 70 : t === 'e' ? 40 : 16 + prn(run, 10);
  run.fer += fer;
  r.sh = t === 'b' ? 30 : t === 'e' ? 12 : 5;
  if (t === 'b') {
    run.bosses++;
    META.cnt.pat_boss = (META.cnt.pat_boss || 0) + 1;
    if (run.act >= PAT.ACTS - 1) { patEnd(run, true, r); return; }
    const healed = patHeal(run, run.maxHp * 0.3);
    run.pend = { fer, cards: patOffer(run, 3, 15), imps: patImpOffer(run, 3), pick: 1 };
    run.act++; run.row = -1; run.col = -1; run.map = patMap(run, run.act);
    r.title = 'Quartier libéré !';
    r.sub = `Le boss des ${PAT_ACTS[run.act - 1].n} est tombé. Ta patrouille récupère ${healed} PV. Prochain quartier : ${PAT_ACTS[run.act].n}.`;
  } else {
    run.pend = { fer, cards: patOffer(run, 3, t === 'e' ? 12 : 0), imps: t === 'e' ? patImpOffer(run, 1) : [], pick: 0 };
    r.sub = `${t === 'e' ? 'Élite vaincue' : 'Victoire'} : +${fer} Ferraille. Ta patrouille souffle un peu (+${patch} PV) et repart avec ${run.hp} PV sur ${run.maxHp}.`;
  }
  save();
}
/* Fin de run : score, Réputation, récompenses du jeu principal, niveau d'Alerte, classement du jour. */
const patScore = (run, won) => run.floors * 100 + run.bosses * 300 + (won ? 1000 + run.hp * 5 : 0) + run.alert * 50 * run.bosses;
function patEnd(run, won, r, quit) {
  const P = patMeta(), score = patScore(run, won);
  const rep = run.floors * 4 + run.bosses * 20 + (won ? 60 : 0) + run.alert * 4 * run.bosses;
  const newImp = Object.keys(IMPLANTS).filter(id => IMPLANTS[id].rep && P.rep < IMPLANTS[id].rep && P.rep + rep >= IMPLANTS[id].rep);
  P.rep += rep; P.runs++; P.best = Math.max(P.best, run.floors);
  META.cnt.pat_runs = (META.cnt.pat_runs || 0) + 1;
  let unl = '';
  if (won) {
    P.wins++; META.cnt.pat_wins = (META.cnt.pat_wins || 0) + 1;
    if (!run.daily && run.alert >= P.alert && P.alert < PAT.ALERT) { P.alert = run.alert + 1; unl = `Niveau d’Alerte ${P.alert} débloqué : ennemis plus forts, meilleur score.`; }
  }
  r.sh = (r.sh || 0) + run.floors * 6 + run.bosses * 30 + (won ? 100 : 0);
  r.bo = (r.bo || 0) + (won ? 2 : run.bosses >= 2 ? 1 : 0);
  r.title = won ? 'Patrouille réussie !' : 'Patrouille terminée';
  r.sub = `${won ? 'Les trois quartiers sont libérés.' : quit ? `Tu rentres à la base depuis ${PAT_ACTS[run.act].n}.` : `Ta patrouille s’arrête dans ${PAT_ACTS[run.act].n}.`} ${run.floors} étape${run.floors > 1 ? 's' : ''}, ${run.bosses} boss. Score : ${score}. Réputation +${rep}.`;
  r.unlock = [unl, newImp.length ? 'Nouvel implant dans la réserve : ' + newImp.map(id => IMPLANTS[id].n).join(', ') + '.' : ''].filter(Boolean).join(' ');
  if (run.daily) {
    P.dd[run.daily] = { s: score, f: run.f, won: won ? 1 : 0, fl: run.floors };
    Object.keys(P.dd).sort().slice(0, -14).forEach(k => delete P.dd[k]);
    if (cloudOn() && window.SC_CLOUD.lbPut) window.SC_CLOUD.lbPut(run.daily, META.pid, { n: myName(), s: score, f: run.f }).catch(() => {});
    r.unlock = (r.unlock ? r.unlock + ' ' : '') + 'Score envoyé au classement de la Patrouille du jour.';
  }
  P.last = { s: score, won: won ? 1 : 0, fl: run.floors, f: run.f, daily: run.daily };
  P.run = null;
  save();
}

/* ---------- Événements : une case de BD, deux choix ---------- */
const PAT_EV = [
  { id: 'labo', n: 'Laboratoire abandonné', who: 'syncope', t: 'Des cuves éventrées. Sur la table d’opération, un implant clignote encore.',
    ch: [['Le greffer', 'perds 12 PV, gagne un implant au hasard', run => { patHurt(run, 12); const o = patImpOffer(run, 1); if (o[0]) { run.imp.push(o[0]); return 'Implant greffé : ' + IMPLANTS[o[0]].n + '.'; } return 'L’implant grésille et s’éteint.'; }], ['Repartir', 'sans risque', () => 'Tu laisses le laboratoire à ses fantômes.']] },
  { id: 'marche', n: 'Marché noir', who: 'baron', t: '« Psst. De la marchandise rare, payée en Ferraille. Pas de questions. »',
    ch: [['Acheter une carte rare', '45 Ferraille', run => { if (run.fer < 45) return 'Pas assez de Ferraille.'; run.fer -= 45; run.pend = { fer: 0, cards: patOffer(run, 3, 40), imps: [], pick: 0 }; return 'Choisis ta marchandise.'; }], ['Passer son chemin', 'sans risque', () => 'Le marchand hausse les épaules.']] },
  { id: 'civil', n: 'Civils en danger', who: 'fulgur', t: 'Un bus est coincé sous une grue effondrée. Des passagers appellent à l’aide.',
    ch: [['Soulever la grue', 'perds 8 PV, la foule t’offre une carte', run => { patHurt(run, 8); run.pend = { fer: 0, cards: patOffer(run, 3, 10), imps: [], pick: 0 }; return 'Les passagers t’acclament.'; }], ['Appeler les secours', 'sans risque', () => 'Les secours arrivent. Tu repars dans l’ombre.']] },
  { id: 'distrib', n: 'Distributeur piraté', who: 'casseur', t: 'Un distributeur crache de la Ferraille à qui sait le frapper au bon endroit.',
    ch: [['Le frapper', '+35 Ferraille', run => { run.fer += 35; return '+35 Ferraille.'; }], ['Le réparer', 'soigne 10 PV', run => `Le quartier te remercie : +${patHeal(run, 10)} PV.`]] },
  { id: 'dojo', n: 'Dojo de nuit', who: 'rempart', t: 'Un vieux dojo reste ouvert toute la nuit. Le maître t’attend.',
    ch: [['Entraîner un héros', '+1 force pour la run', run => { run.pick = 'train'; return ''; }], ['Méditer', 'soigne 15 PV', run => `+${patHeal(run, 15)} PV.`]] },
  { id: 'ruelle', n: 'Ruelle piégée', who: 'spectrec', t: 'Une sacoche brille au fond d’une ruelle bien trop calme.',
    ch: [['Fouiller', '1 chance sur 2 : +60 Ferraille, sinon −15 PV', run => { if (prng(run) < 0.5) { run.fer += 60; return 'Jackpot : +60 Ferraille.'; } patHurt(run, 15); return 'Un piège ! −15 PV.'; }], ['Contourner', 'sans risque', () => 'Mieux vaut être prudent.']] },
  { id: 'mentor', n: 'Le Mentor', who: 'onirys', t: '« Un bon deck, c’est surtout ce qu’on décide d’en retirer. »',
    ch: [['Retirer une carte', 'allège ton deck', run => { run.pick = 'remove'; return ''; }], ['Écouter ses conseils', 'soigne 10 PV', run => `+${patHeal(run, 10)} PV.`]] },
  { id: 'onde', n: 'Onde instable', who: 'entropie', t: 'Une poche d’Onde pulse au milieu de la chaussée.',
    ch: [['Y plonger une carte', 'une carte au hasard devient plus rare', run => {
      const up = { C: 'R', R: 'E', E: 'L' }, cand = run.deck.filter(id => up[CARDS[id].rar]);
      if (!cand.length) return 'Rien ne se passe.';
      const id = ppick(run, cand), c = CARDS[id], to = patPool(run).filter(x => x.rar === up[c.rar] && x.type === c.type && !run.deck.includes(x.id));
      if (!to.length) return 'Rien ne se passe.';
      const n = ppick(run, to); run.deck[run.deck.indexOf(id)] = n.id; return `${c.name} devient ${n.name} !`;
    }], ['S’éloigner', 'sans risque', () => 'L’Onde se dissipe.']] },
];
const nodeEvent = (run, r, c) => PAT_EV[nodeSeed(run, run.act, r, c) % PAT_EV.length];

/* ---------- Écran ---------- */
const PAT_LB = { day: '', list: null, err: '' };
function patLoadLb(day) {
  if (PAT_LB.day === day && (PAT_LB.list || PAT_LB.err)) return;
  PAT_LB.day = day; PAT_LB.list = null; PAT_LB.err = '';
  if (!cloudOn() || !window.SC_CLOUD.lbTop) { PAT_LB.err = 'Classement disponible sur le site du jeu, avec la connexion en ligne.'; return; }
  window.SC_CLOUD.lbTop(day).then(l => { PAT_LB.list = l; }, () => { PAT_LB.err = 'Classement indisponible pour l’instant.'; }).then(() => { if (CUR === 'patrol' && !runOf()) draw(); });
}
function lbHTML(day) {
  const mine = patMeta().dd[day];
  if (PAT_LB.err) return `<p class="muted">${PAT_LB.err}</p>`;
  if (!PAT_LB.list) return '<p class="muted">Chargement du classement…</p>';
  if (!PAT_LB.list.length) return `<p class="muted">Personne n’a encore fini la patrouille du jour.${mine ? '' : ' Sois le premier !'}</p>`;
  return `<ol class="lb">${PAT_LB.list.map(x => `<li class="${x.id === META.pid ? 'me' : ''}"><span>${esc(x.n)}</span><i style="--tc:${FACTIONS[x.f] ? FACTIONS[x.f].c : '#999'}"></i><b>${x.s}</b></li>`).join('')}</ol>`;
}
SCR.patrol = el => {
  const P = patMeta(), run = P.run;
  if (!run) return patLobby(el, P);
  const A = PAT_ACTS[run.act], ch = CHEFS[FACTIONS[run.f].chef];
  const avail = run.row < 0 ? run.map[0].map((_, j) => j) : run.row < PAT.ROWS - 1 ? run.map[run.row][run.col].to : [];
  const H = 64, W = 300, X = l => (l + 0.5) / 3 * W, Y = r => (PAT.ROWS - 1 - r) * H + H / 2;
  let lines = '';
  run.map.forEach((row, r) => row.forEach((n, j) => n.to.forEach(k => {
    const on = (r === run.row && j === run.col) || (r < run.row && n.done && run.map[r + 1][k].done);
    lines += `<line x1="${X(n.l)}" y1="${Y(r)}" x2="${X(run.map[r + 1][k].l)}" y2="${Y(r + 1)}" class="${on ? 'on' : ''}"/>`;
  })));
  const nodes = run.map.map((row, r) => row.map((n, j) => {
    const cur = r === run.row && j === run.col, can = (r === run.row + 1 && avail.includes(j)) || (cur && n.t === '$'), past = r <= run.row && n.done;
    return `<button class="pnode t${n.t === '?' ? 'q' : n.t === '$' ? 'm' : n.t}${cur ? ' cur' : ''}${can ? ' can' : ''}${past && !cur ? ' past' : ''}" style="left:${(n.l + 0.5) / 3 * 100}%;top:${Y(r)}px" data-act="patgo" data-r="${r}" data-c="${j}"${can ? '' : ' disabled'} title="${NODE[n.t].n}">${icon(NODE[n.t].i)}<span>${NODE[n.t].n}</span></button>`;
  }).join('')).join('');
  el.innerHTML = `<div class="page patrol">
    <div class="panel phead" style="--hc:${A.c}">
      <span class="nface">${figure(ch.art)}</span>
      <div class="pinfo"><h2>${run.daily ? 'Patrouille du jour' : 'Patrouille de nuit'} · ${A.n}</h2>
        <div class="hprow"><span class="hpbar"><i style="width:${run.hp / run.maxHp * 100}%"></i><span>${run.hp} / ${run.maxHp}</span></span></div>
        <p class="pstats"><b>${icon('coin')}${run.fer}</b> Ferraille · Quartier ${run.act + 1}/${PAT.ACTS} · ${run.floors} étape${run.floors > 1 ? 's' : ''}${run.alert ? ` · Alerte ${run.alert}` : ''}</p></div>
    </div>
    <div class="row pbtns"><button class="btn small" data-act="patdeck">${icon('cards')} Deck (${run.deck.length})</button><span class="hud-fill"></span><button class="btn small alt" data-act="patquit">Abandonner</button></div>
    <div class="pimps">${run.imp.length ? run.imp.map(id => impChip(id)).join('') : '<span class="muted">Aucun implant : bats une élite ou un boss pour en gagner.</span>'}</div>
    <div class="pmap" style="height:${PAT.ROWS * H}px"><svg viewBox="0 0 ${W} ${PAT.ROWS * H}" preserveAspectRatio="none">${lines}</svg>${nodes}</div>
    <p class="muted center">${run.row < 0 ? A.intro + ' Choisis ton point d’entrée.' : 'Choisis ta prochaine étape.'}</p>
  </div>`;
  if (run.pend || run.pick || run.open) setTimeout(() => { if (CUR === 'patrol' && MODAL.hidden) { if (run.open && !run.pend && !run.pick) patOpenNode(run); else patPendOpen(); } }, 250);
};
function patLobby(el, P) {
  const day = todayKey(), dd = P.dd[day], df = dailyFac(day);
  patLoadLb(day);
  const fac = facs().includes(PAT_UI.f) ? PAT_UI.f : (META.fac || facs()[0]);
  PAT_UI.f = fac; PAT_UI.al = clamp(PAT_UI.al, 0, P.alert);
  const locked = Object.keys(IMPLANTS).filter(id => !impOpen(id));
  el.innerHTML = `<div class="page patrol">
    <h2 class="caption">Patrouille de nuit</h2>
    <p class="narr">Traverse trois quartiers de Néo-Lutèce. Tu pars avec un petit deck et tu le construis en route : après chaque victoire, choisis une carte (une seule de chaque). Les PV de ta patrouille se gardent d’une partie à l’autre : une défaite en coûte beaucoup, et la patrouille s’arrête à 0 PV. Élites et boss donnent des implants, des bonus qui se cumulent jusqu’à la fin de la run.</p>
    <div class="pgrid">
      <div class="panel pbox">
        <h3>Patrouille libre</h3>
        <div class="row wrap"><span class="lbl">Faction</span>${facs().map(f => `<button class="pill${f === fac ? ' on' : ''}" data-act="patfac" data-f="${f}" style="--tc:${FACTIONS[f].c}">${FACTIONS[f].n}</button>`).join('')}</div>
        <div class="row wrap"><span class="lbl">Alerte</span>${Array.from({ length: P.alert + 1 }, (_, a) => `<button class="pill${a === PAT_UI.al ? ' on' : ''}" data-act="patal" data-a="${a}">${a}</button>`).join('')}</div>
        <p class="muted">${PAT_UI.al ? `Alerte ${PAT_UI.al} : ennemis aux decks plus rares et mieux armés, ta patrouille a ${PAT.HP - 2 * PAT_UI.al} PV.` : 'Termine une patrouille pour débloquer le niveau d’Alerte suivant.'}</p>
        <p class="ohm-line">${ohmI()} Une patrouille de nuit coûte <b>${OHM.patrol} Ohms</b> au départ. Tu en as <b>${META.ohm || 0}</b> (${ohmNextTxt()}) · <button class="linkb" data-act="money">en avoir plus</button></p>
        <button class="btn primary big" data-act="patstart">Partir en patrouille · ${ohmI()} ${OHM.patrol}</button>
      </div>
      <div class="panel pbox daily" style="--hc:${FACTIONS[df].c}">
        <h3>Patrouille du jour</h3>
        <p>Même ville pour tout le monde aujourd’hui : <b>${FACTIONS[df].n}</b>, Alerte 1. Un seul essai.</p>
        ${dd ? `<p class="pdone">Ton score du jour : <b>${dd.s}</b> (${dd.fl} étapes${dd.won ? ', patrouille réussie' : ''}). Reviens demain !</p>` : '<button class="btn primary big" data-act="patdaily">Lancer la Patrouille du jour</button>'}
        <h4>Classement du jour</h4>${lbHTML(day)}
      </div>
    </div>
    <div class="panel pbox">
      <h3>Réputation : ${P.rep}</h3>
      <p class="muted">${P.runs} patrouille${P.runs > 1 ? 's' : ''} · ${P.wins} réussie${P.wins > 1 ? 's' : ''} · record : ${P.best} étapes${P.last ? ` · dernier score : ${P.last.s}` : ''}</p>
      <p>La Réputation se gagne à chaque patrouille, même perdue. Elle ajoute de nouveaux implants à la réserve.</p>
      <div class="pimps">${Object.keys(IMPLANTS).map(id => impChip(id, !impOpen(id))).join('')}</div>
      ${locked.length ? '' : '<p class="muted">Tous les implants sont débloqués.</p>'}
    </div>
  </div>`;
}
const PAT_UI = { f: '', al: 0 };
/* Implant dessiné : pastille (carte de la run, réserve) et grande carte (choix, marchand). */
const impChip = (id, lock) => `<button class="pimp r${impRar(id)}${lock ? ' lockd' : ''}" title="${esc(IMPLANTS[id].d)}" data-act="patimp" data-id="${id}">${implantSVG(id)}<span>${IMPLANTS[id].n}${lock ? ` ${icon('lock')}${IMPLANTS[id].rep}` : ''}</span></button>`;
const impBig = id => `<span class="impart">${implantSVG(id)}</span>${rarStars(impRar(id))}<b>${IMPLANTS[id].n}</b><span>${IMPLANTS[id].d}</span>`;

/* ---------- Fenêtres : récompenses, événements, marchand, planque, choix de carte ---------- */
function deckPickHTML(run, kind) {
  const ids = [...new Set(run.deck)].filter(id => kind !== 'train' || CARDS[id].type === 'hero');
  const t = kind === 'train' ? 'Entraîne un héros : +1 force pour toute la run' : 'Retire une carte de ton deck';
  return `${mhead(t)}<p class="muted center">Touche une carte pour l’agrandir.</p><div class="cards small">${ids.map(id => cardHTML(id, { act: 'patz', lv: CARDS[id].type === 'hero' ? heroLv(run, id) : 1, attr: ` data-k="${kind}"`, badge: run.deck.filter(x => x === id).length > 1 ? '×' + run.deck.filter(x => x === id).length : '' })).join('')}</div>`;
}
function patPendOpen() {
  const run = runOf();
  if (!run) return;
  if (run.pick) { openModal(deckPickHTML(run, run.pick)); MODAL.dataset.lock = 1; return; }
  const p = run.pend;
  if (!p) return;
  if (p.pick && p.imps.length) {
    openModal(`${mhead('Choisis un implant')}<p>${p.fer ? `+${p.fer} Ferraille. ` : ''}Un implant reste actif jusqu’à la fin de la patrouille.</p>
      <div class="impgrid">${p.imps.map(id => `<button class="impcard art r${impRar(id)}" data-act="patimpget" data-id="${id}">${impBig(id)}</button>`).join('')}</div>`);
    MODAL.dataset.lock = 1; return;
  }
  if (!p.pick && p.imps.length) {   // élite : l'implant est donné, on le montre avant le choix de carte
    const id = p.imps[0]; p.imps = [];
    if (!run.imp.includes(id)) run.imp.push(id);
    if (!p.cards.length) run.pend = null;
    save(); showLoot([['imp', id]], 'Implant obtenu !', patPendOpen); return;
  }
  p.imps = []; save();
  if (!p.cards.length) { run.pend = null; save(); return; }
  openModal(`${mhead('Ajoute une carte à ton deck')}<p>${p.fer ? `+${p.fer} Ferraille. ` : ''}Touche une carte pour l’agrandir et la choisir, ou passe ton tour contre 10 Ferraille.</p>
    <div class="cards small">${p.cards.map(id => cardHTML(id, { act: 'patz', attr: ' data-k="add"', lv: CARDS[id].type === 'hero' ? heroLv(run, id) : 1 })).join('')}</div>
    <div class="row center"><button class="btn alt" data-act="patskip">Passer (+10 Ferraille)</button></div>`);
  MODAL.dataset.lock = 1;
}
function shopOf(run, node) {
  if (!node.stock) {
    node.stock = { cards: patOffer(run, 4, 8).map(id => ({ id, p: PRICE[CARDS[id].rar] })), imp: patImpOffer(run, 1)[0] || '', heal: 1, rem: 1 };
    save();
  }
  return node.stock;
}
function shopHTML(run, node) {
  const s = shopOf(run, node), can = n => run.fer >= n;
  return `${mhead('Le Marchand')}${talkHTML(CHEFS.baron.art, 'Le Receleur', '')}
    <p class="pstats"><b>${icon('coin')}${run.fer}</b> Ferraille</p>
    <div class="cards small">${s.cards.map((x, j) => x.sold ? '<div class="sold">Vendu</div>' : `<div class="shopc">${cardHTML(x.id, { act: 'patz', attr: ' data-k="shop"', lv: CARDS[x.id].type === 'hero' ? heroLv(run, x.id) : 1 })}<button class="btn small${can(x.p) ? ' primary' : ''}" data-act="patbuy" data-k="c" data-j="${j}"${can(x.p) ? '' : ' disabled'}>${icon('coin')}${x.p}</button></div>`).join('')}</div>
    <div class="impgrid">
      ${s.imp ? `<div class="impcard art r${impRar(s.imp)}">${impBig(s.imp)}<button class="btn small${can(110) ? ' primary' : ''}" data-act="patbuy" data-k="i"${can(110) ? '' : ' disabled'}>${icon('coin')}110</button></div>` : ''}
      ${s.heal ? `<div class="impcard">${icon('plus')}<b>Trousse de soins</b><span>Soigne ${Math.round(run.maxHp * 0.3)} PV à ta patrouille.</span><button class="btn small${can(45) ? ' primary' : ''}" data-act="patbuy" data-k="h"${can(45) ? '' : ' disabled'}>${icon('coin')}45</button></div>` : ''}
      ${s.rem ? `<div class="impcard">${icon('blade')}<b>Retrait</b><span>Retire une carte de ton deck.</span><button class="btn small${can(60) ? ' primary' : ''}" data-act="patbuy" data-k="r"${can(60) ? '' : ' disabled'}>${icon('coin')}60</button></div>` : ''}
    </div>
    <div class="row center"><button class="btn primary" data-act="close">Partir</button></div>`;
}
function restHTML(run) {
  const h = Math.min(run.maxHp - run.hp, Math.round(run.maxHp * 0.3));
  return `${mhead('La Planque')}<p class="narr">Un toit, une porte qui ferme, quelques heures de calme. Une seule action avant de repartir.</p>
    <div class="impgrid">
      <button class="impcard" data-act="patrest" data-k="h">${icon('plus')}<b>Se reposer</b><span>Soigne ${h} PV (${run.hp} / ${run.maxHp}).</span></button>
      <button class="impcard" data-act="patrest" data-k="t">${icon('up')}<b>S’entraîner</b><span>Un héros arrive avec +1 force pendant toute la run.</span></button>
    </div>`;
}
function eventHTML(run, ev) {
  const who = CHEFS[ev.who] || CHEFS.fulgur;
  return `${mhead(ev.n)}${talkHTML(who.art, ev.n, ev.t)}
    <div class="impgrid">${ev.ch.map((c, j) => `<button class="impcard" data-act="patev" data-j="${j}"><b>${c[0]}</b><span>${c[1]}</span></button>`).join('')}</div>`;
}
/* Ouvre une étape sans combat (événement, marchand, planque) ou lance le combat. */
function patEnter(run, r, c) {
  const n = run.map[r][c];
  if (n.t === 'f' || n.t === 'e' || n.t === 'b') { patFight(run, r, c); return; }
  run.row = r; run.col = c; n.done = 1; run.floors++;
  run.open = { r, c }; save(); draw();
  patOpenNode(run);
}
function patOpenNode(run) {
  const o = run.open; if (!o) return;
  const n = run.map[o.r][o.c];
  if (n.t === '?') { openModal(eventHTML(run, nodeEvent(run, o.r, o.c))); MODAL.dataset.lock = 1; }
  else if (n.t === '$') openModal(shopHTML(run, n));
  else if (n.t === 'r') { openModal(restHTML(run)); MODAL.dataset.lock = 1; }
  if (n.t !== '?' && n.t !== 'r') { run.open = null; save(); }
}

/* v194 (demande de l'utilisateur) : en patrouille aussi, toucher une carte l'agrandit ; le choix se confirme sous la carte agrandie,
   et « Retour » rouvre la fenêtre d'où l'on vient (récompense, entraînement ou retrait, marchand, deck). */
function patZoom(el) {
  const run = runOf(), id = el.dataset.id, k = el.dataset.k || ''; if (!run || !CARDS[id]) return;
  const lv = CARDS[id].type === 'hero' ? heroLv(run, id) : 1;
  const ok = k === 'add' ? `<button class="btn primary" data-act="patcard" data-id="${id}">Ajouter à mon deck</button>`
    : k === 'train' ? `<button class="btn primary" data-act="patpick" data-k="train" data-id="${id}">Entraîner (+1 force)</button>`
    : k === 'remove' ? `<button class="btn primary" data-act="patpick" data-k="remove" data-id="${id}">Retirer du deck</button>` : '';
  const lock = k === 'add' || k === 'train' || k === 'remove';
  SFX.play('click');
  openModal(`<div class="czoom">${cardHTML(id, { act: 'patzback', attr: ` data-k="${k}"`, lv })}<div class="row center">${ok}<button class="btn alt" data-act="patzback" data-k="${k}">Retour</button></div></div>`, true);
  MODAL.querySelector('.mbox').classList.add('zoombox');
  if (lock) MODAL.dataset.lock = 1;
}
function patZoomBack(el) {
  const run = runOf(), k = el.dataset.k || ''; if (!run) { closeModal(); return; }
  if (k === 'add' || k === 'train' || k === 'remove') patPendOpen();
  else if (k === 'shop' && run.row >= 0 && run.map[run.row][run.col].t === '$') openModal(shopHTML(run, run.map[run.row][run.col]));
  else if (k === 'deck') ACT.patdeck();
  else closeModal();
}
Object.assign(ACT, {
  patz: patZoom, patzback: patZoomBack,
  patfac: el => { PAT_UI.f = el.dataset.f; draw(); },
  patal: el => { PAT_UI.al = +el.dataset.a; draw(); },
  patstart: () => {
    const P = patMeta(); if (P.run) { draw(); return; }
    if (!ohmPay(OHM.patrol, 'partir en patrouille de nuit')) return;   // v191 : la patrouille de nuit coûte des Ohms (la Patrouille du jour reste offerte)
    const f = facs().includes(PAT_UI.f) ? PAT_UI.f : META.fac;
    P.run = patNew(f, clamp(PAT_UI.al, 0, P.alert), false); save(); SFX.play('ult'); draw();
  },
  patdaily: () => {
    const P = patMeta(), day = todayKey();
    if (P.run || P.dd[day]) { draw(); return; }
    P.run = patNew(dailyFac(day), 1, true); P.dd[day] = { s: 0, f: P.run.f, won: 0, fl: 0 }; save(); SFX.play('ult'); draw();   // l'essai compte dès le départ
  },
  patgo: el => {
    const run = runOf(); if (!run) return;
    if (run.pend || run.pick) { patPendOpen(); return; }
    if (run.open) { patOpenNode(run); return; }
    if (+el.dataset.r === run.row && +el.dataset.c === run.col && run.map[run.row][run.col].t === '$') { openModal(shopHTML(run, run.map[run.row][run.col])); return; }
    const r = +el.dataset.r, c = +el.dataset.c;
    const avail = run.row < 0 ? (r === 0 ? run.map[0].map((_, j) => j) : []) : r === run.row + 1 ? run.map[run.row][run.col].to : [];
    if (!avail.includes(c) || !run.map[r] || !run.map[r][c]) return;
    SFX.play('click');
    const n = run.map[r][c];
    if (n.t === 'f' || n.t === 'e' || n.t === 'b') {
      const E = patEnemy(run, n.t, r, c), ch = CHEFS[E.chef];
      openModal(`${mhead(NODE[n.t].n + ' · ' + PAT_ACTS[run.act].n)}${talkHTML(ch.art, ch.n, '')}
        <p>${(f => FACTIONS[f] ? `Faction : <b>${FACTIONS[f].n}</b> · ` : '')(typeof chFacOf === 'function' ? chFacOf(E.chef, E.deck) : '')}IA : <b>${E.ai === 1 ? 'prudente' : 'normale'}</b>${E.art ? ` · artéfact : ${artName(E.art)}` : ''}.</p>
        <div class="row"><span class="lbl">Ses cartes fortes</span>${typeof soloTop === 'function' ? soloTop(E.deck) : ''}</div>
        <p class="muted">Ta patrouille a ${run.hp} PV sur ${run.maxHp}. Une victoire en coûte un peu, selon les points marqués par l’adversaire ; une défaite en coûte plus${n.t === 'b' ? ', et tu pourras retenter le boss' : ', et tu passes sans butin'}. À 0 PV, la patrouille s’arrête.</p>
        <button class="btn primary big" data-act="patfight" data-r="${r}" data-c="${c}">Jouer !</button>`, true);
      return;
    }
    patEnter(run, r, c);
  },
  /* v216 : la Patrouille du jour ne démarrait pas chez l'utilisateur (retour à l'écran de patrouille). Une erreur au lancement
     ne doit plus passer en silence : la partie est relancée sans le calcul de l'ancien mode de combat, puis l'erreur s'affiche. */
  patfight: el => {
    const run = runOf(); if (!run) return; closeModal();
    try { patEnter(run, +el.dataset.r, +el.dataset.c); }
    catch (e) {
      console.error(e); run.fight = null; save();
      if (CUR !== 'charge') openModal(`${mhead('La partie n’a pas démarré')}<p>Une erreur a bloqué le lancement. Réessaie ; si ça recommence, envoie une capture de ce message.</p><p class="muted" style="font-size:.8rem">${esc(String((e && e.message) || e))}</p><div class="row center"><button class="btn primary" data-act="close">OK</button></div>`);
    }
  },
  patcard: el => {
    const run = runOf(); if (!run || !run.pend || !run.pend.cards.includes(el.dataset.id)) return;
    if (run.deck.includes(el.dataset.id)) { toast("Cette carte est déjà dans ton deck."); return; }
    run.deck.push(el.dataset.id); run.pend = null; save(); SFX.play('card'); toast(CARDS[el.dataset.id].name + ' rejoint ton deck.'); closeModal(); draw();
  },
  patskip: () => { const run = runOf(); if (!run || !run.pend) return; run.fer += 10; run.pend = null; save(); closeModal(); draw(); },
  patimpget: el => {
    const run = runOf(), id = el.dataset.id; if (!run || !run.pend || !run.pend.imps.includes(id)) return;
    run.imp.push(id); run.pend.imps = []; run.pend.pick = 0; save(); closeModal(); showLoot([['imp', id]], 'Implant greffé !', patPendOpen);
  },
  patimp: el => { if (IMPLANTS[el.dataset.id]) openModal(lootHTML([['imp', el.dataset.id]], impOpen(el.dataset.id) ? 'Implant' : 'Implant verrouillé'), true); },
  patdeck: () => {
    const run = runOf(); if (!run) return;
    const ids = [...new Set(run.deck)].sort((a, b) => cCost(CARDS[a]) - cCost(CARDS[b]));
    openModal(`${mhead('Ton deck de patrouille')}<p class="muted">${run.deck.length} cartes. Une seule carte de chaque. En partie, tu pioches dans ce deck : quand il est vide, tu ne pioches plus.</p><div class="cards small">${ids.map(id => cardHTML(id, { act: 'patz', attr: ' data-k="deck"', lv: CARDS[id].type === 'hero' ? heroLv(run, id) : 1, badge: run.deck.filter(x => x === id).length > 1 ? '×' + run.deck.filter(x => x === id).length : '' })).join('')}</div>`);
  },
  patquit: () => openModal(`${mhead('Abandonner la patrouille ?')}<p>La run s’arrête ici. Tu gardes la Réputation et les récompenses de ce que tu as déjà fait.</p><div class="row center"><button class="btn" data-act="close">Continuer la patrouille</button><button class="btn primary" data-act="patquitok">Abandonner</button></div>`, true),
  patquitok: () => {
    const run = runOf(); if (!run) return;
    const r = { win: false, sh: 0, bo: 0, ups: [], xp: 0, back: 'patrol', title: '', sub: '', unlock: '' };
    patEnd(run, false, r, true); META.sh += r.sh; META.bo += r.bo; save(); go('result', r);
  },
  patpick: el => {
    const run = runOf(), id = el.dataset.id, k = el.dataset.k; if (!run || run.pick !== k || !run.deck.includes(id)) return;
    if (k === 'train') { run.lv[id] = (run.lv[id] || 0) + 5; toast(`${CARDS[id].name} : +1 force pour la run.`); }
    else { if (run.deck.length <= 6) { toast('Ton deck doit garder au moins 6 cartes.'); return; } run.deck.splice(run.deck.indexOf(id), 1); toast(CARDS[id].name + ' quitte ton deck.'); }
    run.pick = null; save(); SFX.play('buff'); closeModal(); draw();
  },
  patev: el => {
    const run = runOf(); if (!run || !run.open) return;
    const ev = nodeEvent(run, run.open.r, run.open.c), c = ev.ch[+el.dataset.j]; if (!c) return;
    run.open = null;
    const n0 = run.imp.length, msg = c[2](run), got = run.imp.length > n0 ? run.imp[run.imp.length - 1] : ''; save(); closeModal();
    if (msg && !got) toast(msg);
    draw();
    if (got) showLoot([['imp', got]], 'Implant greffé !', run.pend || run.pick ? patPendOpen : null);
  },
  patrest: el => {
    const run = runOf(); if (!run || !run.open) return;
    run.open = null;
    if (el.dataset.k === 'h') toast(`+${patHeal(run, run.maxHp * 0.3)} PV.`); else run.pick = 'train';
    save(); closeModal(); draw();
  },
  patbuy: el => {
    const run = runOf(); if (!run || run.row < 0) return;
    const node = run.map[run.row][run.col]; if (node.t !== '$') return;
    const s = shopOf(run, node), k = el.dataset.k;
    if (k === 'c') { const x = s.cards[+el.dataset.j]; if (!x || x.sold || run.fer < x.p) return; if (run.deck.includes(x.id)) { toast("Cette carte est déjà dans ton deck."); return; } run.fer -= x.p; x.sold = 1; run.deck.push(x.id); toast(CARDS[x.id].name + ' rejoint ton deck.'); }
    else if (k === 'i') { if (!s.imp || run.fer < 110) return; run.fer -= 110; const id = s.imp; run.imp.push(id); s.imp = ''; save(); draw(); showLoot([['imp', id]], 'Implant acheté !', () => openModal(shopHTML(run, node))); return; }
    else if (k === 'h') { if (!s.heal || run.fer < 45) return; run.fer -= 45; s.heal = 0; toast(`+${patHeal(run, run.maxHp * 0.3)} PV.`); }
    else if (k === 'r') { if (!s.rem || run.fer < 60) return; run.fer -= 60; s.rem = 0; run.pick = 'remove'; save(); closeModal(); draw(); return; }
    SFX.play('card'); save(); openModal(shopHTML(run, node)); drawHud();
  },
});
BACK.patrol = 'modes';
QUESTS.push(
  { id: 'pt1', n: 'Première ronde', d: 'Bats un boss de la Patrouille de nuit.', k: 'pat_boss', g: 1, sh: 80, b: 1 },
  { id: 'pt2', n: 'Ville sûre', d: 'Réussis une Patrouille de nuit complète.', k: 'pat_wins', g: 1, sh: 200, b: 2 },
  { id: 'pt3', n: 'Veilleur', d: 'Termine 10 patrouilles.', k: 'pat_runs', g: 10, sh: 150, b: 1 },
  { id: 'pt4', n: 'Gardien de la nuit', d: 'Réussis 5 Patrouilles de nuit.', k: 'pat_wins', g: 5, sh: 500, b: 3 },
);
