'use strict';
/* ============ Moteur de combat : état en JSON pur, attaques, types, statuts, IA, sérialisation réseau ============ */

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const R = n => Math.floor(Math.random() * n);
const pick = a => a[R(a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));

const HAND_MAX = 8, BOARD_MAX = 4, E_CAP = 6, E_HARD = 10, DECK_SIZE = 14, SUDDEN = 14, POWER_COST = 2;

let B = null;   // combat en cours
let LOG = [];   // événements visuels produits depuis le dernier affichage
/* Pouvoir passif qui se déclenche (arrivée, K.O., riposte, fin de tour…) : un repère 'pw' précède ses effets, pour que l'écran montre
   le héros qui agit (éclair et icône du pouvoir). Seulement si le pouvoir a vraiment produit quelque chose. */
function pwFire(u, f) { const n = LOG.length; f(); if (u && u.uid && LOG.length > n) LOG.splice(n, 0, ['pw', u.uid]); }
const ev = (...a) => { LOG.push(a); };

/* ---------- Cartes, niveaux, attaques ---------- */
const kOf = lv => n => Math.round(n * lvm(lv));
const cardText = (c, lv) => (typeof c.text === 'function' ? c.text(kOf(lv || 1), ptier(lv || 1)) : c.text);
const moveText = (m, lv) => (typeof m.txt === 'function' ? m.txt(kOf(lv || 1), ptier(lv || 1)) : m.txt || '');
/* ---------- Défenses : DÉF (défense physique, def) et DSP (défense spéciale, dsp) ----------
   Calculées une fois pour tous les héros (passe de normalisation, au premier besoin) :
   base = Ā × rôle × type × (PV / PV moyen du rôle)^0,6, où Ā est l'ATQ de base moyenne des héros jouables ;
   puis chaque stat est mise à l'échelle pour que sa moyenne sur les héros jouables vaille Ā. Arrondi, 1 au minimum.
   Les jetons (Drone, Braise, Poisson…) suivent la même formule ; les chefs et l'otage prennent la valeur moyenne Ā. */
const DEF_ROLE = { G: [1.45, 1.2], C: [1.0, 0.8], T: [0.75, 0.9], S: [0.9, 1.3] };   // [DÉF, DSP]
const DEF_TYPE = { acier: [1.25, 0.8], givre: [1.15, 0.95], brasier: [0.95, 1.0], foudre: [0.9, 1.0], neon: [0.95, 1.05], psy: [0.8, 1.25], neutre: [1, 1] };
const DEFX = { a: 0, n: 0 };   // a : Ā ; n : héros comptés lors de la dernière passe
function defPass() {
  const all = Object.values(CARDS).filter(c => c.type === 'hero'), pl = all.filter(c => c.rar !== 'T');
  const avg = (a, f) => (a.length ? a.reduce((n, x) => n + f(x), 0) / a.length : 0);
  const A = avg(pl, c => c.atq) || 10, pvAll = avg(pl, c => c.pv) || 40, pvR = {};
  for (const r in DEF_ROLE) pvR[r] = avg(pl.filter(c => c.role === r), c => c.pv) || pvAll;
  const raw = (c, j) => A * (DEF_ROLE[c.role] || [1, 1])[j] * (DEF_TYPE[c.ty] || [1, 1])[j] * Math.pow(Math.max(1, c.pv) / (pvR[c.role] || pvAll), 0.6);
  const k0 = A / (avg(pl, c => raw(c, 0)) || A), k1 = A / (avg(pl, c => raw(c, 1)) || A);
  for (const c of all) { c.def = Math.max(1, Math.round(raw(c, 0) * k0)); c.dsp = Math.max(1, Math.round(raw(c, 1) * k1)); }
  for (const id in CHEFS) CHEFS[id].def = CHEFS[id].dsp = Math.max(1, Math.round(A));
  DEFX.a = A; DEFX.n = all.length;
}
const defBase = c => { if (c.def == null || c.dsp == null) defPass(); return c; };   // une carte ajoutée après la passe la relance
const chefDef = (lv, id) => { if (!DEFX.a) defPass(); const c = CHEFS[id]; return Math.max(1, Math.round(((c && c.def) || DEFX.a) * lvm(lv || 1))); };   // DÉF = DSP d'un chef, à son niveau
const heroStats = (c, lv) => { const m = lvm(lv || 1); defBase(c); return { pv: Math.round(c.pv * m), atq: Math.round(c.atq * m), def: Math.max(1, Math.round(c.def * m)), dsp: Math.max(1, Math.round(c.dsp * m)) }; };
const maxCopies = () => 1;   // une seule carte de chaque héros ou objet par deck
const utype = u => CARDS[u.id].ty;
const loOf = (i, id) => B.p[i].lo[id] || B.p[1 - i].lo[id] || { lv: B.p[i].lv, mv: autoMoves(CARDS[id], B.p[i].lv) };
/* Table des niveaux et attaques d'un deck : { idCarte: { lv, mv } } pour chaque héros. */
function mkLoadout(deck, lvOf, mvOf, pad, itOf) {
  const lo = {};
  for (const id of deck) {
    const c = CARDS[id];
    if (!c || c.type !== 'hero' || lo[id]) continue;
    // v216 : en mode Charge, ces niveaux, attaques et objets ne servent plus ; une donnée abîmée ne doit pas empêcher une partie de démarrer.
    try {
    const lv = clamp(lvOf(id) || 1, 1, MAX_LV), known = knownMoves(c, lv);
    const auto = autoMoves(c, lv), own = mvOf && mvOf(id);
    let m = !c.pwn && Array.isArray(own) ? own.filter((x, j) => known.includes(x) && own.indexOf(x) === j).slice(0, 4) : [];
    if (!m.length) m = auto;
    else if (pad) for (const x of auto) if (m.length < auto.length && !m.includes(x)) m.push(x);   // niveau imposé : on complète
    lo[id] = { lv, mv: m, it: itOf && !pad && typeof itList === 'function' ? itList(itOf(id)) : [] };
    } catch (e) { console.error(e); lo[id] = { lv: 1, mv: [], it: [] }; }
  }
  return lo;
}
const loLevel = lo => { const v = Object.values(lo); return v.length ? Math.round(v.reduce((n, x) => n + x.lv, 0) / v.length) : 1; };

function mkUnit(id, lo, own) {
  const c = CARDS[id], st = heroStats(c, lo.lv);
  const u = { uid: 'u' + (++B.n), id, lv: lo.lv, own, hp: st.pv, maxHp: st.pv, atq: st.atq, def: st.def, dsp: st.dsp, mv: lo.mv.slice(0, 4), att: 0, sick: 1, stun: 0, tor: 0, weak: 0, vuln: 0, up: 0, ar: 0, brn: 0, frz: 0 };
  (B.seen = B.seen || [{}, {}])[own][id] = 1;   // héros entrés en jeu : eux seuls gagnent l’expérience
  for (const k of c.kw) u[k] = 1;
  if (lo.it && lo.it.length && typeof applyItems === 'function') applyItems(u, lo.it, lo.lv);   // équipement du héros
  if (u.c) u.sick = 0;
  return u;
}
function find(uid) {
  if (uid === 'c0') return B.p[0].chef;
  if (uid === 'c1') return B.p[1].chef;
  if (uid === 'h0' || uid === 'h1') return B.p[+uid[1]].hos || null;   // Otage
  for (const s of B.p) for (const u of s.board) if (u.uid === uid) return u;
  return null;
}
const alive = u => u.hp > 0 && !u.gone;

/* ---------- Grille tactique (essai), 4 héros par camp (plus 3 Drones). Rangée 0 = première ligne, face à l'ennemi.
   B.grid 1 : carré 3 rangées × 5 colonnes. B.grid 2 : damier hexagonal 4/3/4 (la rangée du milieu est décalée d'une demi-case).
   Géométrie commune : dc = colonne « doublée » (2x, +1 sur la rangée décalée) ; même couloir si les dc diffèrent de 1 au plus (hexagones). ---------- */
const GH = 3, GRID_MAX = 4, DRONE_MAX = 3;   // grille : 4 héros par camp, plus 3 Drones au plus (ils ne comptent pas dans les 4)
const hexG = () => !!B && B.grid === 2;
const gW = () => (hexG() ? 4 : 5);
const shifted = y => hexG() && y === 1;   // rangée décalée des hexagones
const rowW = y => (shifted(y) ? 3 : gW());
const cellOk = (x, y) => y >= 0 && y < GH && x >= 0 && x < rowW(y);
const dc = c => 2 * c.x + (shifted(c.y) ? 1 : 0);
const ldiff = (a, b) => Math.abs(dc(a) - dc(b));
const gdist = (a, b) => { const dy = Math.abs(a.y - b.y), dx = ldiff(a, b); return hexG() ? dy + Math.max(0, (dx - dy) / 2) : dy + dx / 2; };
const sameCol = (a, b) => ldiff(a, b) <= (hexG() ? 1 : 0);
const nearCol = (a, b) => ldiff(a, b) <= 2;
const bmax = () => (B && B.grid ? GRID_MAX : BOARD_MAX);
const isDrone = u => u.id === 'drone';
const heroCnt = i => B.p[i].board.filter(u => alive(u) && !(B.grid && isDrone(u))).length;
/* Place pour un nouveau venu (héros posé, invoqué ou volé) : une case libre, et de la place dans les 4 héros, ou dans les 3 Drones. */
const canSum = (i, id) => (B.grid ? freeCells(i).length > 0 && (id === 'drone' ? B.p[i].board.filter(u => alive(u) && isDrone(u)).length < DRONE_MAX : heroCnt(i) < bmax()) : B.p[i].board.filter(alive).length < bmax());
const cellFree = (i, x, y) => cellOk(x, y) && !B.p[i].board.some(u => alive(u) && u.x === x && u.y === y) && !(B.p[i].hos && alive(B.p[i].hos) && B.p[i].hos.x === x && B.p[i].hos.y === y);
function allCells() { const a = []; for (let y = 0; y < GH; y++) for (let x = 0; x < rowW(y); x++) a.push({ x, y }); return a; }
function freeCells(i) { return allCells().filter(c => cellFree(i, c.x, c.y)); }
/* Case choisie d'office (IA, invocations) : cogneurs et gardiens devant, tireurs et soutiens derrière, plutôt au centre. */
function autoCell(i, id) {
  const r = CARDS[id].role, front = r === 'C' || r === 'G', cells = freeCells(i), mid = gW() - 1;
  const covered = c => B.p[i].board.some(u => alive(u) && u.y < c.y && sameCol(u, c));   // un allié devant protège les rangs arrière
  const h = B.p[i].hos && alive(B.p[i].hos) ? B.p[i].hos : null, hcov = h && B.p[i].board.some(u => alive(u) && u.y < h.y && sameCol(u, h));
  const col = c => Math.abs(dc(c) - mid) / 2 + (front ? 0 : covered(c) ? -2 : 0) - (h && !hcov && c.y < h.y && sameCol(c, h) ? 3 : 0);   // Otage : couvrir d'abord son civil
  return cells.sort((a, b) => (front ? a.y - b.y : b.y - a.y) || col(a) - col(b))[0] || null;
}
function gPlace(i, u, cell) {
  if (!B.grid) return;
  const c = cell && cellFree(i, cell.x, cell.y) ? cell : autoCell(i, u.id);
  if (c) { u.x = c.x; u.y = c.y; }
}
/* Objets lancés : un objet qui frappe « tous les héros adverses » (ou « tous les ennemis ») se lance sur une case du terrain adverse,
   libre ou non, et ne touche que les héros à portée de l'impact. Rayon selon le coût : 1 case jusqu'à 3, 2 cases à 4-5, 3 cases à 6 et plus.
   Les attaques des héros, elles, visent toujours un héros. */
const cardTxt = c => (typeof c.text === 'function' ? c.text(n => n) : c.text || '');
const thrown = c => !!c && c.type === 'obj' && !c.target && /tous les (héros adverses|ennemis)/.test(cardTxt(c));
/* Hexagones : le plateau est plus petit (aucune case à plus de 2 pas de la première ligne), les rayons y perdent 1 case (minimum 1). */
/* Explosions : les dégâts baissent en s'éloignant de l'épicentre (100 % au centre, 70 % à 1 case, 45 % à 2). */
const FALL = { b6: 1, b8: 1, n7: 1, essence: 1, ondechoc: 1, bobine: 1, napalm: 1, frappeorbitale: 1 };   // attaques et objets qui explosent ; pluies, tempêtes et vagues frappent pareil partout
const fallK = d => (d <= 0 ? 1 : d === 1 ? 0.7 : 0.45);
/* Brisé : inflige moins de dégâts et en subit plus. */
const BRISE_OUT = 0.8, BRISE_IN = 1.2;
const NEG = ['tor', 'brn', 'frz', 'weak'];   // Brisé (weak) réunit les anciens Affaibli et Fissuré   // statuts négatifs : un seul à la fois (le Sonné, lui, se cumule)
const hexR = r => (hexG() ? Math.max(1, r - 1) : r);
const throwR = c => hexR(c.cost >= 6 ? 3 : c.cost >= 4 ? 2 : 1);
const inZc = (i, x) => !B.zc || B.zc.i !== i || gdist(x, B.zc) <= B.zc.r;
const inImpact = (x, c, r) => gdist(x, c) <= r;
/* Case d'impact qui touche le plus de valeur adverse (IA, ou lancer sans case choisie). */
function bestImpact(i, r) {
  const op = B.p[1 - i].board.filter(alive);
  let bc = { x: 1, y: 1 }, bs = -1;
  for (const { x, y } of allCells()) {
    const sc = op.filter(u => inImpact(u, { x, y }, r)).reduce((n, u) => n + 10 + 2 * u.atq, 0);
    if (sc > bs) { bs = sc; bc = { x, y }; }
  }
  return bc;
}
/* Exposé : aucun allié devant lui dans sa colonne. Seuls les héros exposés peuvent être frappés en mêlée, et frapper en mêlée. */
const gExposed = t => !B.p[t.own].board.some(o => o !== t && alive(o) && sameCol(o, t) && o.y < t.y);
/* Talents de grille. Bond : les héros Néon sautent sur n'importe quelle case libre de leur terrain.
   (La Télékinésie a été retirée : hasTk est toujours faux, son code reste inactif.) */
const hasBond = u => CARDS[u.id].ty === 'neon';
const hasTk = u => false;
const TK_COST = 1;
/* Se déplacer : seuls les héros avec Célérité (une case, deux pour la Foudre) et les Néon (Bond) bougent d'eux-mêmes.
   Une fois par tour, sans Énergie. Les attaques de charge font aussi avancer l'attaquant. */
const mobile = u => !!u.c || hasBond(u);
const canWalk = u => !!B.grid && alive(u) && mobile(u) && !u.walked && !u.stun && !u.frz;
/* Survitesse : les héros Foudre qui se déplacent vont jusqu’à 2 cases. */
const walkCells = u => (hasBond(u) ? freeCells(u.own) : freeCells(u.own).filter(c => { const d = gdist(c, u); return d === 1 || (d === 2 && CARDS[u.id].f === 'foudre'); }));
function tkWhyNot(i, u) {
  if (!B.grid || !hasTk(u)) return 'Pas de Télékinésie';
  if (B.over) return 'La partie est terminée';
  if (B.turn !== i || u.own !== i) return 'Ce n’est pas ton tour';
  if (u.tk) return 'Télékinésie déjà utilisée ce tour';
  if (B.plan && u.att) return 'Les déplacements se font avant les attaques';
  if (u.stun || u.frz) return u.stun ? 'Sonné : pas de Télékinésie' : 'Gelé : pas de Télékinésie';
  if (u.mute) return 'Talent effacé';
  if (B.p[i].energy < TK_COST) return 'Il faut ' + TK_COST + ' Énergie';
  if (!G.foes(i).length) return 'Aucun héros adverse';
  if (!freeCells(1 - i).length) return 'Aucune case libre en face';
  return '';
}
function telekinesis(i, uid, tuid, x, y) {
  const u = find(uid), t = find(tuid);
  if (!u || u.isChef || tkWhyNot(i, u) || !t || t.isChef || t.own !== 1 - i || !alive(t) || !cellFree(t.own, x, y)) return false;
  if (B.plan) B.plan.cmds.push({ k: 'tk', i, u: uid, t: tuid, x, y, c: TK_COST });
  B.p[i].energy -= TK_COST; u.tk = 1;
  ev('txt', u.uid, 'Télékinésie !', 'buff');
  t.x = x; t.y = y; ev('go', t.uid, x, y); ev('txt', t.uid, 'Déplacé !', 'deb');
  return true;
}
function walkWhyNot(i, u) {
  if (!B.grid) return 'Pas de grille';
  if (B.over) return 'La partie est terminée';
  if (B.turn !== i || u.own !== i) return 'Ce n’est pas ton tour';
  if (!mobile(u)) return 'Seuls les héros avec Célérité et les Néon (Bond) se déplacent';
  if (u.walked) return 'Déjà déplacé ce tour';
  if (B.plan && u.att) return 'Les déplacements se font avant les attaques';   // Simultané : à la résolution, tous les déplacements passent avant les attaques
  if (u.stun || u.frz) return u.stun ? 'Sonné : il ne bouge pas' : 'Gelé : il ne bouge pas';
  if (!walkCells(u).length) return 'Aucune case libre à côté';
  return '';
}
function walk(i, uid, x, y) {
  const u = find(uid);
  if (!u || u.isChef || walkWhyNot(i, u) || !walkCells(u).some(c => c.x === x && c.y === y)) return false;
  if (B.plan) B.plan.cmds.push({ k: 'walk', i, u: uid, x, y, c: 0 });
  const bond = hasBond(u) && gdist(u, { x, y }) > 1; u.x = x; u.y = y; u.walked = 1; ev('go', u.uid, x, y);   // go : à l'écran, le héros glisse vers sa nouvelle case
  ev('txt', u.uid, bond ? 'Bond !' : 'Déplacement', 'buff');
  return true;
}
/* Être déplacé : dy = +1 repousse vers l'arrière, −1 attire vers l'avant. */
function shove(t, dy) {
  if (!B.grid || !t || t.isChef || !alive(t)) return;
  if (!cellFree(t.own, t.x, t.y + dy)) return;
  t.y += dy; ev('go', t.uid, t.x, t.y); ev('txt', t.uid, dy > 0 ? 'Repoussé !' : 'Attiré !', 'deb');
}
const unitOk = t => t && !t.isChef && !t.hos && alive(t);   // l'otage ne subit que des dégâts
/* ---------- Passifs (auras), bonus de faction, artéfacts ---------- */
/* Un passif agit tant que son héros est en jeu et n'est pas sous Amnésie. u.xa : passif volé ou copié à un autre héros. */
const aurasOf = u => (!alive(u) || u.mute ? [] : [CARDS[u.id].aura ? u.id : '', u.xa && CARDS[u.xa] && u.xa !== u.id ? u.xa : ''].filter(Boolean));
/* Un même passif ne se cumule pas : deux copies en jeu comptent une fois, au plus haut niveau. */
function auraSum(u, key) {
  if (!B) return 0;
  let n = 0;
  for (const s of [0, 1]) {
    const best = {}, src = {};   // src : le héros qui porte l’aura (pour les auras de voisinage)
    for (const m of B.p[s].board) for (const id of aurasOf(m)) if (m.lv > (best[id] || 0)) { best[id] = m.lv; src[id] = m; }
    for (const id in best) { const au = CARDS[id].aura, kk = s === u.own ? key : 'f' + key, v = typeof au === 'function' ? au(kk, best[id], u, src[id]) : au[kk];   /* aura en fonction : selon le palier du pouvoir */ if (v) n += Math.round(v * lvm(best[id])); }
  }
  return n;
}
/* ATQ en jeu : une seule stat d'attaque, pour la mêlée comme pour la distance (auras 'atq' pour vos héros, 'fatq' pour les héros adverses). */
const effA = u => Math.max(1, u.atq + auraSum(u, 'atq'));
const effT = effA;   // ancien nom (TIR) : c'est la même ATQ
/* DÉF et DSP en jeu, construites comme l'ATQ (auras 'def' / 'dsp' pour vos héros, 'fdef' / 'fdsp' pour les héros adverses). Le chef n'a pas d'aura. */
const effDef = u => (u.isChef ? Math.max(1, u.def || 1) : Math.max(1, (u.def || 0) + auraSum(u, 'def')));
const effDsp = u => (u.isChef ? Math.max(1, u.dsp || 1) : Math.max(1, (u.dsp || 0) + auraSum(u, 'dsp')));
/* Pour l'écran : les auras que reçoit un héros, avec le héros qui la porte ([{ src, id, k, v }], k : 'atq' / 'def' / 'dsp'), comptées comme dans auraSum. */
function auraLinks(u) {
  const out = [];
  if (!B || !u || u.isChef) return out;
  for (const s of [0, 1]) {
    const best = {}, src = {};
    for (const m of B.p[s].board) for (const id of aurasOf(m)) if (m.lv > (best[id] || 0)) { best[id] = m.lv; src[id] = m; }
    for (const id in best) for (const k of ['atq', 'def', 'dsp']) {
      const au = CARDS[id].aura, kk = s === u.own ? k : 'f' + k, v = typeof au === 'function' ? au(kk, best[id], u, src[id]) : au[kk];
      if (v) out.push({ src: src[id], id, k, v: Math.round(v * lvm(best[id])) });
    }
  }
  return out;
}
/* Aura de voisinage : elle compte les héros collés à celui qui la porte (adj dans sa formule). */
const auraNb = id => typeof CARDS[id].aura === 'function' && /\badj\(/.test(String(CARDS[id].aura));
/* Catégorie d'une attaque : 'p' physique (le corps, une arme, un objet, un projectile), 's' spéciale (électricité, feu, laser, psy, son, froid, énergie…).
   Une attaque sans cat en reçoit une par défaut : mêlée → physique, sinon spéciale. */
const mcat = m => (m && (m.cat === 'p' || m.cat === 's') ? m.cat : m && m.k === 'm' ? 'p' : 's');
const CAT = { p: ['Physique', 'fist', 'DÉF'], s: ['Spéciale', 'hex', 'DSP'] };
/* Facteur de défense d'un coup qui dépend de l'ATQ : 2 × ATQ / (ATQ + défense de la cible), défense = DÉF (physique) ou DSP (spéciale).
   Défense égale à l'ATQ : ×1 ; deux fois plus haute : ×2/3 ; moitié moins haute : ×4/3. Sans cible (ou cible sans défense connue) : ×1. */
function defMul(att, t, cat) {
  if (!att || !t || att.isChef) return 1;
  const p = cat === 'p';
  if ((p ? t.def : t.dsp) == null) return 1;
  const a = effA(att), d = p ? effDef(t) : effDsp(t);
  return 2 * a / (a + d);
}
const FB_MIN = 10;   // cartes de la faction du chef nécessaires dans le deck pour son bonus
function fbOf(chefId, deck) {
  const f = CHEFS[chefId] && CHEFS[chefId].f;
  if (!f || typeof FBONUS === 'undefined' || !FBONUS[f] || !deck) return '';
  return deck.filter(id => CARDS[id] && CARDS[id].f === f).length >= FB_MIN ? f : '';
}
const pwCost = i => Math.max(0, POWER_COST - (typeof artPw === 'function' ? artPw(i) : 0));   // artéfact (Cape du Stratège)
/* Déclenche le bonus de faction puis l'artéfact du chef : 'start' (début du combat), 'turn' (début de tour), 'enter' (arrivée d'un héros). */
function hooks(i, k, u) {
  const s = B.p[i], kk = kOf(s.lv);
  const fb = s.fb && typeof FBONUS !== 'undefined' && FBONUS[s.fb], ar = s.art && typeof artObj === 'function' && artObj(s.art);   // artéfact « type:rareté »
  /* En début de tour, l'effet est annoncé sur le portrait du chef (sinon des dégâts « tombent du ciel »), seulement s'il a fait quelque chose. */
  const run = m => { if (!m || !m[k]) return; const n0 = LOG.length; m[k](G, i, kk, u); if (k === 'turn' && LOG.length > n0 && m.n) LOG.splice(n0, 0, ['txt', 'c' + i, m.n, 'buff']); };
  run(fb); run(ar); run(terr());   // terrain : Gare de triage, Casse auto
  if (s.imp && typeof IMPLANTS !== 'undefined') for (const id of s.imp) run(IMPLANTS[id]);
}

/* ---------- Effets : tout ce que les attaques, talents, objets et pouvoirs peuvent faire ---------- */
const G = {
  chef: i => B.p[i].chef,
  allies: i => B.p[i].board.filter(alive),
  foes: i => B.p[1 - i].board.filter(x => alive(x) && inZc(i, x)),
  enemies: i => B.p[1 - i].board.filter(x => alive(x) && inZc(i, x)).concat([B.p[1 - i].chef]),
  all: () => B.p[0].board.concat(B.p[1].board).filter(alive),
  rnd: a => (a && a.length ? a[R(a.length)] : null),
  handSize: i => B.p[i].hand.length,
  emaxOf: i => B.p[i].emax,
  sc: (u, n) => Math.round(n * lvm(u.lv)),
  /* Dégâts bruts : Champ de force, puis Armure, puis PV. Renvoie les dégâts encaissés. */
  dmg(t, n) {
    if (!t || n <= 0 || B.over) return 0;
    if (t.isChef && tv('chef', 1) !== 1) n = Math.max(1, Math.round(n * tv('chef', 1)));   // Pont suspendu : les chefs prennent plus
    if (!t.isChef) {
      if (!alive(t)) return 0;
      const tc = CARDS[t.id];
      if (tc.inv && !t.mute && tc.inv(t)) { ev('txt', t.uid, 'Invulnérable !', 'blk'); return 0; }   // Statue d’airain
      if (B.zc && B.zc.fall && B.zc.i !== t.own) n = Math.max(1, Math.round(n * fallK(gdist(t, B.zc))));   // objet lancé : moins fort loin de l'impact
      if (t.s) { t.s = 0; ev('txt', t.uid, 'Bloqué !', 'blk'); if (tc.blocked && !t.mute) tc.blocked(G, t); return 0; }
    }
    /* Porteur (Atlas) : un allié en jeu prend sur lui une part des dégâts. */
    const at = B.shr ? null : B.p[t.own].board.find(o => o !== t && alive(o) && !o.mute && CARDS[o.id].share);
    const sh = at ? Math.round(n * CARDS[at.id].share(at, t)) : 0;
    if (sh > 0) { B.shr = 1; ev('txt', at.uid, 'Je porte !', 'blk'); G.dmg(at, sh); B.shr = 0; if (n - sh <= 0) return n; }
    let d = n - sh;
    if (t.ar > 0) { const a = Math.min(t.ar, d); t.ar -= a; d -= a; if (!d) ev('txt', t.uid, 'Armure −' + a, 'blk'); }
    if (d > 0) { t.hp -= d; ev('dmg', t.uid, d); }
    if (B.ms) misDmg(B.turn, t, n);
    return n;
  },
  /* Dégâts d'effet typés (talents, objets, pouvoirs). */
  hurt(t, n, ty) {
    if (!t) return 0;
    if (t.isChef) return G.dmg(t, n);
    if (!alive(t)) return 0;
    return G.dmg(t, Math.max(1, Math.round(n * typeMult(ty || 'neutre', utype(t)) * (t.weak ? BRISE_IN : 1))));
  },
  lose(t, n) { if (!t || n <= 0 || t.hp <= 0) return; t.hp -= n; ev('dmg', t.uid, n); },
  heal(t, n) {
    if (!t || n <= 0 || t.hp <= 0) return;
    const h = Math.min(Math.round(n), t.maxHp - t.hp);
    if (h > 0) { t.hp += h; ev('heal', t.uid, h); }
  },
  ar(t, n) { if (!t || (!t.isChef && !alive(t))) return; t.ar += n; ev('txt', t.uid, '+' + n + ' Armure', 'blk'); },
  /* ATQ gagnée (ou perdue, n < 0). Un ancien appel stat(t, atq, tir) compte la plus forte des deux valeurs, jamais leur somme. */
  stat(t, n, d) {
    if (!unitOk(t)) return;
    if (d && Math.abs(d) > Math.abs(n || 0)) n = d;
    if (!n) return;
    t.atq = Math.max(1, t.atq + n);
    ev('txt', t.uid, (n > 0 ? '+' + n : '−' + -n) + ' ATQ', n > 0 ? 'buff' : 'deb');
  },
  hpmax(t, n) { if (!unitOk(t)) return; t.maxHp += n; t.hp += n; ev('txt', t.uid, '+' + n + ' PV max', 'buff'); },
  /* Un seul statut négatif à la fois (Tourment, Brûlure, Gelé, Brisé) : le nouveau remplace l'ancien. Le Sonné se cumule avec eux. */
  only(t, k) { for (const s of NEG) if (s !== k && t[s]) t[s] = 0; },
  stun(t) { if (!unitOk(t)) return; t.stun = (B.sim ? t.acted !== 0 : B.turn === t.own) ? 2 : 1; ev('txt', t.uid, 'Sonné !', 'deb'); },
  tor(t, n) { if (!unitOk(t)) return; G.only(t, 'tor'); t.tor += n; ev('txt', t.uid, '+' + n + ' Tourment', 'deb'); },
  brn(t, n) { if (!unitOk(t) || n <= 0) return; G.only(t, 'brn'); t.brn += n; ev('txt', t.uid, '+' + n + ' Brûlure', 'deb'); },
  frz(t, n) { if (!unitOk(t)) return; G.only(t, 'frz'); t.frz = Math.max(t.frz, n + ((B.sim ? t.acted !== 0 : B.turn === t.own) ? 1 : 0)); ev('txt', t.uid, 'Gelé !', 'deb'); },
  /* Voisins directs d'un héros sur son terrain. */
  near(t) { if (!unitOk(t)) return []; const b = B.p[t.own].board.filter(alive); if (B.grid) return b.filter(o => o !== t && gdist(o, t) === 1); const j = b.indexOf(t); return [b[j - 1], b[j + 1]].filter(Boolean); },
  /* Dégâts à éclats : la cible, puis ses voisins à f fois la force. */
  zone(t, n, ty, f) { if (!unitOk(t)) return; const nb = G.near(t); G.hurt(t, n, ty); nb.forEach(x => G.hurt(x, Math.round(n * f), ty)); },
  weak(t, n) { if (!unitOk(t)) return; G.only(t, 'weak'); t.weak = Math.max(t.weak, n + (B.sim && t.acted !== 0 ? 1 : 0));   /* Simultané : comme le Gel, « n tours » comptent à partir de la manche suivante si le héros a déjà agi */ t.vuln = 0; ev('txt', t.uid, 'Brisé', 'deb'); },
  vuln(t, n) { G.weak(t, n); },   // ancien Fissuré : devenu Brisé
  up(t, n) { if (!unitOk(t)) return; t.up = Math.max(t.up, n); ev('txt', t.uid, 'Survolté !', 'buff'); },
  kw(t, k) { if (!unitOk(t)) return; t[k] = 1; if (k === 'c') t.sick = 0; ev('txt', t.uid, KW[k][0], 'buff'); },
  strip(t, all) { if (!unitOk(t)) return; if (t.ar || t.s || (all && t.g)) ev('txt', t.uid, 'Défenses brisées', 'deb'); t.ar = 0; t.s = 0; if (all) t.g = 0; },
  cleanse(t) { if (!unitOk(t)) return; t.stun = t.tor = t.weak = t.vuln = t.brn = t.frz = 0; ev('txt', t.uid, 'Remis d’aplomb', 'buff'); },
  mute(t) { if (!unitOk(t)) return; t.mute = 1; t.xa = ''; t.g = t.c = t.d = t.s = 0; ev('txt', t.uid, 'Amnésie !', 'deb'); },
  /* Vole le passif d'un héros (il le perd), ou le copie sans le lui retirer. */
  absorb(u, t, keep) {
    if (!unitOk(t) || !alive(u)) return;
    const src = !t.mute && CARDS[t.id].aura ? t.id : !t.mute && t.xa ? t.xa : '';
    if (!src) { ev('txt', u.uid, 'Rien à prendre', 'deb'); return; }
    u.xa = src; ev('txt', u.uid, (keep ? 'Copie : ' : 'Vol : ') + CARDS[src].name.slice(0, 16), 'buff');
    if (!keep) { if (t.xa === src) t.xa = ''; else { t.mute = 1; t.g = t.c = t.d = t.s = 0; } ev('txt', t.uid, 'Passif volé !', 'deb'); }
  },
  kill(t) { if (!unitOk(t)) return; t.hp = 0; ev('txt', t.uid, 'Détruit !', 'deb'); },
  energy(i, n) { const s = B.p[i]; s.energy = Math.min(E_HARD, s.energy + n); ev('txt', 'c' + i, '+' + n + ' Énergie', 'buff'); },
  emax(i, n) { const s = B.p[i]; s.emax = Math.min(E_HARD, s.emax + n); ev('txt', 'c' + i, 'Énergie max +' + n, 'buff'); },
  sum(i, id) {
    const s = B.p[i];
    if (!canSum(i, id)) return null;
    const u = mkUnit(id, loOf(i, id), i);
    s.board.push(u); gPlace(i, u); ev('sum', u.uid);
    return u;
  },
  draw(i, n) {
    const s = B.p[i];
    for (let j = 0; j < n; j++) {
      // Patrouille (rec) : deck vide, on remélange les cartes déjà jouées (ni en main, ni sur le plateau).
      if (!s.deck.length && s.rec) { const busy = new Set(s.hand.concat(s.board.filter(alive).map(u => u.id))); s.deck = shuffle(s.rec.filter(id => !busy.has(id))); if (s.deck.length) ev('txt', 'c' + i, 'Deck remélangé', 'buff'); }
      if (!s.deck.length) { s.fat++; ev('txt', 'c' + i, 'Deck vide !', 'deb'); const f = kOf(s.lv)(5 * s.fat); s.chef.hp -= f; ev('dmg', 'c' + i, f); continue; }
      const c = s.deck.pop();
      if (s.hand.length >= HAND_MAX) ev('txt', 'c' + i, 'Main pleine !', 'deb'); else { s.hand.push(c); ev('draw', i); }
    }
  },
  bounce(t) {
    if (!unitOk(t)) return;
    const s = B.p[t.own];
    ev('txt', t.uid, 'Retour en main !', 'deb'); ev('gone', t.uid); LIMBO[t.uid] = t;
    t.gone = 1; s.board = s.board.filter(u => u !== t);
    if (CARDS[t.id].rar !== 'T' && s.hand.length < HAND_MAX) s.hand.push(t.id);
  },
  steal(t, i) {
    if (!unitOk(t) || t.own === i) return;
    if (!canSum(i, t.id)) { G.kill(t); return; }
    B.p[t.own].board = B.p[t.own].board.filter(u => u !== t);
    t.own = i; t.att = 0; t.sick = t.c ? 0 : 1;
    B.p[i].board.push(t); gPlace(i, t); ev('txt', t.uid, 'Sous contrôle !', 'buff');
  },
  morph(t, id) {
    if (!unitOk(t)) return;
    const st = heroStats(CARDS[id], t.lv);
    Object.assign(t, { id, hp: st.pv, maxHp: st.pv, atq: st.atq, def: st.def, dsp: st.dsp, mv: autoMoves(CARDS[id], t.lv), tor: 0, brn: 0, ar: 0, mute: 0, g: 0, c: 0, d: 0, s: 0, xa: '', rg: 0, art: 0, spd: 0 });
    ev('txt', t.uid, 'Plouf !', 'deb');
  },
  copyHand(i) {
    const o = B.p[1 - i].hand, s = B.p[i];
    if (!o.length || s.hand.length >= HAND_MAX) return;
    s.hand.push(pick(o)); ev('txt', 'c' + i, 'Carte copiée !', 'buff');
  },
};

/* Retire les héros K.O., déclenche Derniers mots et réactions, puis vérifie la fin du combat. */
/* Héros qui viennent de quitter le terrain (K.O. ou renvoyés) : l'affichage les garde jusqu'à leur départ à l'écran. */
let LIMBO = {};
function sweep() {
  for (let guard = 0; guard < 40; guard++) {
    const saved = u => { const c = CARDS[u.id]; return !!(c.save && !u.mute && c.save(G, u)); };   // Jamais à terre : il reste debout
    const dead = B.p[0].board.concat(B.p[1].board).filter(u => u.hp <= 0 && !saved(u));
    if (!dead.length) break;
    dead.forEach(u => { u.gone = 1; LIMBO[u.uid] = u; });
    B.p.forEach(s => { s.board = s.board.filter(u => !u.gone); });
    for (const u of dead) {
      ev('die', u.uid);
      B.st[1 - u.own].kills++; charge(u.own, SG.lost); charge(1 - u.own, SG.ko); if (B.ms) misKO(1 - u.own, u);
      const c = CARDS[u.id];
      if (c.death && !u.mute) pwFire(u, () => c.death(G, u));
      for (const m of G.allies(u.own)) { const mc = CARDS[m.id]; if (mc.mate && !m.mute) pwFire(m, () => mc.mate(G, m)); }
      for (const m of G.all()) { const mc = CARDS[m.id]; if (mc.anyDeath && !m.mute) pwFire(m, () => mc.anyDeath(G, m, u)); }   // tout K.O., ami ou ennemi (Ferrailleur)
    }
  }
  const hd = s => !!s.hos && s.hos.hp <= 0 && !s.hos.gone;   // Otage : il tombe, son camp perd
  for (const s of B.p) if (hd(s) && !B.over) { s.hos.gone = 1; ev('die', s.hos.uid); B.why = 'hos'; }
  const ko = j => !B.rmax && B.p[j].chef.hp <= 0;   // jauge de dégâts : le chef ne tombe plus, les dégâts s'additionnent
  const a = ko(0) || !!(B.p[0].hos && B.p[0].hos.hp <= 0), b = ko(1) || !!(B.p[1].hos && B.p[1].hos.hp <= 0);
  if ((a || b) && !B.over) { B.over = 1; B.winner = a && b ? B.turn : a ? 1 : 0; ev('over', B.winner); }
}

/* ---------- Règles : cibles, cartes, attaques, pouvoir ---------- */
function targetsOf(spec, i) {
  const me = G.allies(i), op = G.foes(i);
  if (spec === 'foe') return op.concat([G.chef(1 - i)]);
  if (spec === 'foeUnit') return op;
  if (spec === 'allyUnit') return me;
  if (spec === 'ally') return me.concat([G.chef(i)]);
  if (spec === 'unit') return op.concat(me);
  return [];
}
function cardTargets(i, id) {
  const c = CARDS[id];
  if (!c.target) return [];
  const t = targetsOf(c.target, i);
  return c.tf ? t.filter(x => c.tf(x)) : t;
}
function whyNot(i, hi) {
  const s = B.p[i], id = s.hand[hi];
  if (!id) return 'Carte introuvable';
  const c = CARDS[id];
  if (B.over) return 'La partie est terminée';
  if (B.turn !== i) return 'Ce n’est pas ton tour';
  if (costOf(i, id) > s.energy) return 'Pas assez d’Énergie';
  if (c.type === 'hero' && heroCnt(i) >= bmax()) return 'Terrain plein : ' + bmax() + ' héros maximum' + (B.grid ? ' (sans compter les Drones)' : '');
  if (c.type === 'hero' && B.grid && !freeCells(i).length) return 'Aucune case libre';
  if (c.type === 'obj' && c.target && !cardTargets(i, id).length) return 'Aucune cible valable';
  return '';
}
function playCard(i, hi, tuid, cell) {
  if (whyNot(i, hi)) return false;
  const s = B.p[i], id = s.hand[hi], c = CARDS[id];
  let t = null;
  if (c.target) {
    const ts = cardTargets(i, id);
    t = ts.find(x => x.uid === tuid) || null;
    if (!t && (c.type === 'obj' || (ts.length && !B.loose))) return false;   // Simultané : un héros arrive même si la cible de son entrée a disparu
  }
  if (B.plan) return planCard(i, hi, c, t, cell);
  s.energy -= costOf(i, c.id); s.hand.splice(hi, 1);
  if (B.ms) { misEv(i, 'cards', 1); misEv(i, c.type === 'hero' ? 'hero' : 'obj', 1); }
  ev('play', i, id);
  if (c.type === 'hero') {
    const u = mkUnit(id, loOf(i, id), i);
    s.board.push(u); gPlace(i, u, cell); ev('sum', u.uid); B.st[i].hero++;
    hooks(i, 'enter', u);
    if (c.enter && (!c.target || t)) pwFire(u, () => c.enter(G, u, t));
    for (const o of G.all()) {   // pouvoirs qui réagissent à une arrivée : d'un allié (le Coach), d'un ennemi (Sentinelle)
      if (o === u || o.mute || !alive(u)) continue;
      const oc = CARDS[o.id];
      if (o.own === i && oc.allyEnter) pwFire(o, () => oc.allyEnter(G, o, u)); else if (o.own !== i && oc.foeEnter) pwFire(o, () => oc.foeEnter(G, o, u));
    }
  } else { B.st[i].obj++; if (B.grid && thrown(c)) B.zc = { i, r: throwR(c), fall: !!FALL[id], ...(cell && cellOk(cell.x, cell.y) ? cell : bestImpact(i, throwR(c))) }; if (B.zc) ev('zc', i, B.p[1 - i].board.filter(x => alive(x) && inZc(i, x)).map(x => [x.uid, gdist(x, B.zc)]));   // onde de l'objet lancé
    try { c.play(G, kOf(s.lv), t, i); } finally { B.zc = null; } }
  sweep();
  return true;
}
const canAct = u => alive(u) && u.mv.length > 0 && !u.sick && !u.stun && u.att < (u.d ? 2 : 1) + (u.xa || 0);   // xa : attaques en plus (Adrénaline en Simultané)
const needsTarget = m => (m.all ? false : m.k === 's' ? m.tg !== 'self' && m.tg !== 'none' : !m.aoe || !!(B && B.grid));   // grille : une zone se centre sur une cible
const mcost = (u, m) => m.c;                                                                 // l'Énergie ne sert qu'à jouer des cartes : Gelé ne renchérit plus les attaques
/* Pouvoirs des héros : coups multiples selon le palier, attaque de tout le terrain (all : 1 les héros, 2 avec le chef),
   bond par-dessus les lignes (leap), pas de riposte (norip). */
const mhits = (u, m) => (typeof m.hits === 'function' ? m.hits(ptier(u.lv)) : m.hits || 1);
const leaps = (u, m) => m.k !== 's' && !!((m.k === 'm' || m.k === 'd') && m.leap || (m.k === 'm' && CARDS[u.id].leap && !u.mute));   // bond (mêlée) ou tir qui tombe du ciel : n'importe quel héros adverse
const noRip = (u, m) => { const f = m.norip || (!u.mute && CARDS[u.id].norip); return !!(f && (typeof f === 'function' ? f(u) : f)); };
const allOf = (u, m) => (typeof m.all === 'function' ? m.all(u) : m.all || 0);
function hitList(i, u, m, t) {
  const a = allOf(u, m);
  if (a) { const f = G.foes(i); return a === 2 || !f.length ? f.concat([G.chef(1 - i)]) : f; }
  return m.aoe ? zoneOf(i, m, t) : [t];
}
/* Forme des attaques de zone sur la grille : rayon en cases (1, 2 ou 3, haut/bas/gauche/droite comptés un par un),
   ou ligne droite (toute la colonne de la cible, de l'avant à l'arrière). */
/* Chaîne ('C') : part de la cible et saute de héros adverse en héros adverse tant qu'ils se touchent ; une case vide l'arrête. */
const GSHAPE = { f7: 'C', a7: 'L', z7: 1, g6: 1, n7: 2, b6: 2, p7: 3, b8: 3 };
const zshape = m => { const s = GSHAPE[m.id] || (m.aoe === 2 ? 3 : m.aoe ? 2 : 0); return typeof s === 'number' && s ? hexR(s) : s; };
const zoneLbl = m => { const s = zshape(m); return s === 'L' ? 'Ligne droite' : s === 'C' ? 'Chaîne' : `Zone ${s} case${s > 1 ? 's' : ''}`; };
function chainFrom(op, t) {
  const got = [t];
  for (let k = 0; k < got.length; k++) for (const x of op) if (!got.includes(x) && gdist(x, got[k]) === 1) got.push(x);
  return got;
}
function zoneOf(i, m, t) {   // zone, ou zone totale ; sur la grille, les héros adverses touchés autour du point d'impact
  if (!B.grid || !t) return m.aoe === 2 ? G.foes(i).concat([G.chef(1 - i)]) : G.foes(i);
  if (t.isChef) return [t];
  if (t.hos) { const cp = Object.assign({}, t, { hos: 0 }); return [t].concat(zoneOf(i, m, cp).filter(x => !x.isChef && x !== cp)); }   // zone centrée sur l'otage : il est touché avec les héros autour
  const s = zshape(m), a = s === 'C' ? chainFrom(G.foes(i), t) : G.foes(i).filter(x => (s === 'L' ? sameCol(x, t) : gdist(x, t) <= s));
  return m.aoe === 2 ? a.concat([G.chef(1 - i)]) : a;
}
/* ---------- Grille : tactiques de placement ----------
   Flanc : la mêlée sur un héros d'une autre colonne frappe plus fort et ne subit que la moitié de la riposte.
   Élan : un cogneur qui s'est déplacé ce tour frappe plus fort. Perchoir : un tireur au dernier rang tire plus fort.
   Formation serrée : un héros entouré d'au moins deux alliés encaisse moins (mais les zones et les chaînes l'adorent).
   Instinct de meute : chaque allié de la Meute collé à un héros de la Meute le rend plus féroce. */
const GT = { flank: 1.2, elan: 1.15, perch: 1.15, tight: 0.85, pack: 0.03, cover: 0.3, breach: 0.6, rempart: 0.75, givre: 1.2, halo: 10, focus: 1.2, eclat: 1.5, dmg: 1.4, drone: 0.6, chef: 1.2, sd: 6, neon: 0.7, foudre: 1.15 };
/* Réglages propres aux hexagones (plateau plus serré) : ils remplacent ceux de GT, et atk/def multiplient les dégâts infligés / reçus par faction. */
/* atk / def : un nombre, ou [niveau 6, niveau 22] (interpolé entre les deux) : certaines factions mûrissent plus vite que d'autres.
   v154 : jauge de dégâts du chef, 5 à 7 manches selon le terrain ; réglé sur ~15 000 parties IA (niveaux 6, 14 et 22). */
const HX = { rempart: 0.8, pack: 0.015, halo: 18,
  atk: { foudre: [0.73, 0.73], neon: [0.74, 0.55], psy: [1.24, 0.93], brasier: [1.1, 1.27], celeste: [1.5, 1.58], meute: [0.83, 1.0], acier: [1.1, 1.32], givre: [1.21, 1.18] },
  def: { givre: 0.9, acier: 0.95, foudre: 1.1, celeste: 0.8, neon: 1.12 } };
const hxv = (v, lv) => (v == null ? 1 : Array.isArray(v) ? v[0] + (v[1] - v[0]) * clamp(((lv || 1) - 6) / 16, 0, 1) : v);
const gv = k => (hexG() && HX[k] != null ? HX[k] : GT[k]);
const adj = (a, b) => gdist(a, b) === 1;
const mates = u => B.p[u.own].board.filter(o => o !== u && alive(o) && adj(o, u));
const facOf = u => CARDS[u.id].f;
const flank = (u, m, t) => !!B.grid && m.k === 'm' && !!t && !t.isChef && !sameCol(t, u);
function gridMul(u, m, t) {
  if (!B || !B.grid || !u || u.isChef) return 1;
  let k = GT.dmg;   // grille : combats plus nerveux
  k *= terrMul(m);   // terrain : tirs, mêlée, toutes les attaques
  if (isDrone(u)) k *= GT.drone;   // les Drones, hors des 4 héros, frappent moins fort
  if (B.fc && t && !t.isChef) k *= fallK(gdist(t, B.fc));
  if (flank(u, m, t)) k *= GT.flank;
  if (m.k === 'm' && u.walked && CARDS[u.id].role === 'C') k *= GT.elan;
  if (u.walked && facOf(u) === 'neon') k *= GT.eclat;   // Éclat : un héros Néon qui vient de bondir frappe plus fort
  if (m.k === 'd' && CARDS[u.id].role === 'T' && u.y === GH - 1) k *= GT.perch;
  if (hexG()) k *= hxv(HX.atk[facOf(u)], u.lv) * (t && !t.isChef ? hxv(HX.def[facOf(t)], t.lv) : 1);
  if (facOf(u) === 'meute') k *= 1 + gv('pack') * Math.min(3, mates(u).filter(o => facOf(o) === 'meute').length);
  if (t && t.isChef) { if (m.k === 'm' && G.foes(u.own).length) k *= GT.breach; }
  else if (t && mates(t).length >= 2) k *= GT.tight;
  if (t && !t.isChef && facOf(t) === 'acier' && t.y === 0) k *= gv('rempart');
  if (t && !t.isChef && facOf(t) === 'givre') k *= GT.givre;
  if (t && !t.isChef && facOf(t) === 'neon' && m.k === 'd') k *= GT.neon;   // Reflets : les néons dévient les tirs
  if (t && !t.isChef && facOf(t) === 'foudre') k *= GT.foudre;
  if (m.k === 'd' && t && !t.isChef && sameCol(t, u) && (facOf(u) === 'neon' || facOf(u) === 'psy')) k *= GT.focus;   // Ligne de mire : Néon et Psy visent mieux droit devant
  return k;
}
/* Interposition : un gardien collé à un allié visé à distance encaisse une part des dégâts à sa place. */
function gHit(u, m, x) {
  const d = moveDmg(u, m, x);
  if (B.grid && m.k === 'd' && !x.isChef) {
    const g = mates(x).find(o => o.g && !o.stun && !o.frz);
    if (g) { const part = Math.round(d * GT.cover); ev('txt', g.uid, 'Interposition !', 'blk'); G.dmg(g, part); return G.dmg(x, d - part); }
  }
  return G.dmg(x, d);
}
/* Fin de tour sur la grille, pour le camp qui termine :
   Halo (Ordre de l'Aube) : soigne les alliés collés. Mur de glace (Front Polaire) : en première ligne, donne de l'Armure à l'allié juste derrière.
   Propagation : un héros qui brûle fort transmet une partie de sa Brûlure à ses alliés collés qui ne brûlent pas encore. */
function gridEnd(i) {
  const b = B.p[i].board.filter(alive);
  for (const u of b) {
    if (u.mute) continue;
    if (facOf(u) === 'celeste') mates(u).forEach(o => { if (o.hp < o.maxHp) G.heal(o, G.sc(u, gv('halo'))); });
    if (facOf(u) === 'givre' && u.y === 0) { const o = b.find(o => o.y === 1 && sameCol(o, u)); if (o) G.ar(o, G.sc(u, 3)); }
  }
  for (const u of b) if (u.brn >= 4) mates(u).forEach(o => { if (!o.brn) { G.only(o, 'brn'); o.brn = Math.floor(u.brn / 2); ev('txt', o.uid, 'Propagation !', 'deb'); } });
}
/* Brèche : un cogneur en première ligne dont la colonne d'en face est vide peut frapper le chef adverse (dégâts réduits). */
const breach = u => !!B.grid && u.y === 0 && !G.foes(u.own).some(o => sameCol(o, u));
/* Portée sur la grille. Mêlée : au contact seulement. Jets (objets lancés) : 2 cases. Tirs, rayons, sorts et zones : partout.
   Distance entre deux héros = héros alliés devant l'attaquant + héros alliés devant la cible + 1 (les cases vides ne comptent pas). */
const THROWS = ['a1', 'a4', 'z1', 'g1', 'g4'], CHARGES = ['a3', 'f6', 'g7'];
const isThrow = m => THROWS.some(k => MOVES[k] === m), isCharge = m => CHARGES.some(k => MOVES[k] === m);
const depthOf = t => B.p[t.own].board.filter(o => o !== t && alive(o) && sameCol(o, t) && o.y < t.y).length;
const reachD = (u, t) => depthOf(u) + depthOf(t) + 1;
/* Charge : l'attaquant fonce sur la case libre de sa première ligne la plus proche de la cible. */
function chargeTo(u, t) {
  if (!B.grid || !t || t.isChef || (u.y === 0 && nearCol(u, t))) return;
  const c = freeCells(u.own).filter(c => c.y === 0).sort((a, b) => ldiff(a, t) - ldiff(b, t))[0];
  if (c && (u.y !== 0 || ldiff(c, t) < ldiff(u, t))) { u.x = c.x; u.y = c.y; u.walked = 1; ev('go', u.uid, c.x, c.y); ev('txt', u.uid, 'Charge !', 'buff'); }
}
function moveDmg(u, m, t) {
  let d = m.p * effA(u) / 10 * defMul(u, t, mcat(m));   // une seule stat d’attaque, en mêlée comme à distance ; la DÉF ou la DSP de la cible d'abord
  const da = CARDS[u.id].dadd; if (da && !u.mute) d += da(u, m, t);   // dégâts ajoutés par le pouvoir (Cœur de fonte : l’Armure)
  d *= gridMul(u, m, t);
  if (m.t !== 'neutre' && m.t === utype(u)) d *= 1.2;
  if (u.up) d *= 1.3;
  if (u.weak) d *= BRISE_OUT;
  if (t && !t.isChef) { d *= typeMult(m.t, utype(t)); if (t.weak) d *= BRISE_IN; const dm = CARDS[u.id].dmul; if (dm && !u.mute) d *= dm(u, m, t); const tk = CARDS[t.id] && CARDS[t.id].dtake; if (tk && !t.mute) d *= tk(t, m, u);
    for (const o of mates(t)) { const oc = CARDS[o.id]; if (oc.guardOf && !o.mute) d *= oc.guardOf(o, t, m, u); }   // Remparts : un voisin protège
    const cp = CARDS[t.id] && CARDS[t.id].dcap; if (cp && !t.mute) d = Math.min(d, cp(t)); }   // plafond de dégâts par coup (Blindor)   // dtake : pouvoir du défenseur (mis à la terre…)
  return Math.max(1, Math.round(d));
}
/* Face-à-face : chaque héros a en face de lui le héros adverse de la même place (ou le dernier, si l'adversaire en a moins). */
function facing(u) {
  const me = G.allies(u.own), op = G.foes(u.own), j = me.indexOf(u);
  return op.length && j >= 0 ? op[Math.min(j, op.length - 1)] : null;
}
const RIPOSTE = { p: 0.4, g: 0.8 };   // part de l'ATQ du défenseur renvoyée à un attaquant de mêlée (p), plus forte pour un héros avec Garde (g)
function moveTargets(i, u, m) {   // Otage : l'otage adverse s'ajoute aux cibles quand rien ne le couvre
  const ts = moveTargets0(i, u, m), h = B.vic === 'hos' ? hosOpen(i, u, m, ts) : null;
  return h ? ts.concat([h]) : ts;
}
function moveTargets0(i, u, m) {
  if (m.k === 's') { const ts = targetsOf(m.tg, i); return m.tf ? ts.filter(t => m.tf(u, t)) : ts; }
  const op = G.foes(i);
  if (!op.length) return [G.chef(1 - i)];          // le chef n'est exposé que si son terrain est vide
  if (leaps(u, m)) return op;                      // bond : n'importe quel héros adverse, Garde comprise
  const rodOf = a => { if (m.t !== 'foudre') return a; const r = a.filter(x => CARDS[x.id] && CARDS[x.id].rod && !x.mute); return r.length ? r : a; };   // Attire-foudre : les attaques Foudre le visent d'abord
  const coverOf = a => { const cv = a.filter(x => CARDS[x.id] && CARDS[x.id].cover && !x.mute); if (!cv.length) return a; const r = a.filter(x => cv.includes(x) || !cv.some(c => gdist(c, x) === 1)); return r.length ? r : a; };   // Bouclier levé : les tirs ne passent pas sur ses voisins
  if (m.k === 'm' && B.grid) {   // grille : mêlée au contact (héros exposé de la colonne d'en face ou voisine) ; une charge va chercher n'importe quel exposé. La Garde d'abord.
    const ex = op.filter(gExposed), near = ex.filter(t => nearCol(t, u)), r = isCharge(m) && !near.length ? ex : near, g = r.filter(x => x.g), rd = rodOf(r);
    if (rd !== r) return rd.concat(breach(u) ? [G.chef(1 - i)] : []);   // la foudre va au paratonnerre s'il est à portée
    return (g.length ? g : r).concat(breach(u) ? [G.chef(1 - i)] : []);
  }
  if (isThrow(m) && B.grid) return coverOf(rodOf(op.filter(t => reachD(u, t) <= 2 && ldiff(u, t) <= 4)));   // jet : 2 cases
  if (m.k === 'm') { const g = op.filter(x => x.g); if (g.length) return g; const f = facing(u); return f ? [f] : op; }   // mêlée : la Garde d'abord, sinon le héros d'en face
  const rr = m.aoe ? op : coverOf(rodOf(op));
  return tv('open', 0) && m.k === 'd' && !m.aoe ? rr.concat([G.chef(1 - i)]) : rr;   // Pont suspendu : les tirs visent aussi le chef
}
function moveWhyNot(i, u, m) {
  if (B.over) return 'La partie est terminée';
  if (B.turn !== i) return 'Ce n’est pas ton tour';
  if (u.sick) return 'Vient d’arriver : il attaquera au prochain tour';
  if (u.stun) return 'Sonné : il passe son tour';
  if (u.att >= (u.d ? 2 : 1) + (u.xa || 0)) return 'A déjà attaqué ce tour';
  if (m.cd && u.cd > 0) return `Pouvoir en recharge : encore ${u.cd} tour${u.cd > 1 ? 's' : ''}`;
  if (m.pw && u.mute) return 'Amnésie : son pouvoir est effacé';
  if (mcost(u, m) > B.p[i].energy) return 'Pas assez d’Énergie';
  if (B.grid && m.k === 'm' && !isCharge(m) && !leaps(u, m) && !gExposed(u)) return 'Un allié lui barre la route : la mêlée se fait depuis l’avant';
  if (m.ok && !m.ok(G, u)) return m.no || 'Pas encore prêt';
  if (m.aoe === 1 && !G.foes(i).length) return 'Aucun héros adverse';
  if (m.ai === 'sum' && !canSum(i, 'drone')) return B.grid && freeCells(i).length ? 'Déjà ' + DRONE_MAX + ' Drones' : 'Terrain plein';
  if (needsTarget(m) && !moveTargets(i, u, m).length) return B.grid && m.k === 'm' ? 'Trop loin : la mêlée ne touche que le héros au contact' : B.grid && isThrow(m) ? 'Trop loin : un jet porte à 2 cases' : 'Aucune cible valable';
  return '';
}
function useMove(i, uid, mid, tuid) {
  const u = find(uid), m = MOVES[mid];
  if (!u || u.isChef || u.own !== i || !m || !u.mv.includes(mid) || moveWhyNot(i, u, m)) return false;
  let t = null;
  if (needsTarget(m)) { t = moveTargets(i, u, m).find(x => x.uid === tuid); if (!t) return false; }
  if (B.plan) return planMove(i, u, m, t);
  B.p[i].energy -= mcost(u, m); u.att++; B.st[i].moves++; charge(i, SG.mv);
  if (m.cd) u.cd = m.cd + 1;   // recharge : décomptée au début de chacun de vos tours
  G.allies(i).forEach(x => { const xc = CARDS[x.id]; if (xc && xc.allyMv && !x.mute) pwFire(x, () => xc.allyMv(G, x, u, m)); });   // pouvoirs qui réagissent aux attaques de l'équipe
  if (isCharge(m)) chargeTo(u, t);
  const zl = hitList(i, u, m, t);
  B.fc = B.grid && FALL[mid] && t && !t.isChef ? { x: t.x, y: t.y } : null;   // explosion : épicentre pour l'atténuation
  const zs = B.grid && m.aoe && t && typeof zshape(m) === 'number';   // zone ronde : distance de chaque héros touché à l'épicentre, pour l'onde
  ev('mv', u.uid, mid, t ? t.uid : '', B.grid && (m.aoe || m.all) ? zl.map(x => x.uid) : 0, zs ? zl.map(x => x.isChef ? 0 : gdist(x, t)) : 0);
  if (m.k === 's') m.fx(G, u, t || u);
  else {
    for (const x of zl) {
      const nb = m.spl && !x.isChef ? G.near(x) : [];
      if (m.pre) m.fx(G, u, x);
      const tm = x.isChef ? 1 : typeMult(m.t, utype(x));
      if (tm > 1) { ev('txt', x.uid, 'Super efficace !', 'sup'); B.st[i].sup++; } else if (tm < 1) ev('txt', x.uid, 'Peu efficace…', 'res');
      let total = 0;
      for (let h = 0, nh = mhits(u, m); h < nh; h++) if (x.isChef || alive(x)) total += gHit(u, m, x);
      if (!x.isChef && !x.hos && x.hp < 0) { const over = -x.hp; x.hp = 0; ev('txt', 'c' + x.own, 'Percée !', 'deb'); G.dmg(B.p[x.own].chef, over); }   // les dégâts en trop touchent le chef
      if (m.fx && !m.pre) m.fx(G, u, x, total);
      for (const n of nb) if (alive(n)) G.dmg(n, Math.max(1, Math.round(moveDmg(u, m, n) * m.spl)));   // éclats
      if (B.grid && !x.isChef && !x.hos && alive(x) && !m.aoe && !m.all) { if (m.k === 'm' && CARDS[u.id].role === 'G') shove(x, 1); else if (m.k === 'd' && m.t === 'psy') shove(x, -1); }   // grille : les gardiens repoussent, le Psy attire
      if (m.k === 'm' && !x.isChef && !x.hos && alive(x) && x.mv.length && !x.stun && !x.frz && alive(u) && !noRip(u, m)) { ev('txt', u.uid, 'Riposte !', 'deb'); G.dmg(u, Math.max(1, Math.round(effA(x) * (x.g ? RIPOSTE.g : RIPOSTE.p) * (flank(u, m, x) ? 0.5 : 1) * defMul(x, u, 'p')))); }   // riposte du défenseur (moitié de flanc) : physique, contre la DÉF de l'attaquant
      const xc = !x.isChef && !x.hos && CARDS[x.id];
      if (xc && xc.struck && !x.mute && !B.over) pwFire(x, () => xc.struck(G, x, u, m));   // pouvoir du héros attaqué (décharge, résistance…)
    }
    if (m.post && !B.over) m.post(G, u, t);   // effet du pouvoir après tous les coups
    const c = CARDS[u.id];
    if (c.hit && !u.mute && alive(u)) pwFire(u, () => c.hit(G, u, t));
  }
  B.fc = null;
  sweep();
  return true;
}
const powerOf = i => POWERS[CHEFS[B.p[i].chefId].pw];
function powerWhyNot(i) {
  const s = B.p[i], p = powerOf(i);
  if (B.over) return 'La partie est terminée';
  if (B.turn !== i) return 'Ce n’est pas ton tour';
  if (s.chef.used) return 'Pouvoir déjà utilisé ce tour';
  if (s.energy < pwCost(i)) return 'Il faut ' + pwCost(i) + ' Énergie';
  if (p.ok && !p.ok(G, i)) return 'Sans effet pour l’instant';
  if (p.target && !targetsOf(p.target, i).length) return 'Aucune cible valable';
  return '';
}
/* Reste-t-il quelque chose à jouer ce tour ? Sert à la fin de tour automatique. */
function hasAction(i) {
  const s = B.p[i];
  if (s.hand.some((id, hi) => !whyNot(i, hi))) return true;
  if (B.plan) return false;   // Simultané : le joueur ne fait que poser ses cartes, ses héros se battent seuls à la validation
  if (s.board.some(u => u.mv.some(m => MOVES[m] && !moveWhyNot(i, u, MOVES[m])))) return true;
  if (B.grid && s.board.some(u => !gExposed(u) && canAct(u) && !walkWhyNot(i, u))) return true;   // un cogneur bloqué peut encore avancer
  const p = powerOf(i);
  return !powerWhyNot(i) && (!p.target || targetsOf(p.target, i).length > 0);
}
function usePower(i, tuid) {
  if (powerWhyNot(i)) return false;
  const s = B.p[i], p = powerOf(i);
  let t = null;
  if (p.target) { t = targetsOf(p.target, i).find(x => x.uid === tuid); if (!t) return false; }
  if (B.plan) return planPower(i, t);
  s.energy -= pwCost(i); s.chef.used = 1; B.st[i].power++; if (B.ms) misEv(i, 'pow', 1);
  ev('pow', i, p.n);
  p.use(G, i, t, s.plv, kOf(s.lv));
  sweep();
  return true;
}
/* ---------- Surcharge : jauge d'équipe qui se remplit au fil du combat et libère le super-pouvoir de la faction ---------- */
const SURGE_MAX = 100, SG = { mv: 10, ko: 10, lost: 20, e: 3 };
const SURGES = {
  foudre: { n: 'Tempête Survoltée', icon: 'bolt', text: k => `Inflige ${k(6)} dégâts Foudre à tous les ennemis, chef compris. Vos héros deviennent Survoltés (2 tours).`,
    use: (G, i, k) => { G.enemies(i).forEach(t => G.hurt(t, k(6), 'foudre')); G.allies(i).forEach(u => G.up(u, 2)); }, v: (G, i) => G.foes(i).length * 4 + G.allies(i).filter(canAct).length * 4 },
  acier: { n: 'Rempart Total', icon: 'wall', text: k => `Votre chef et vos héros sont soignés de ${k(10)} PV et gagnent ${k(10)} Armure.`,
    use: (G, i, k) => G.allies(i).concat([G.chef(i)]).forEach(u => { G.heal(u, k(10)); G.ar(u, k(10)); }), v: (G, i) => G.allies(i).length * 5 + (G.chef(i).hp < G.chef(i).maxHp * 0.6 ? 8 : 0) },
  psy: { n: 'Cauchemar Collectif', icon: 'eye', ok: (G, i) => G.foes(i).length > 0, text: k => `Tous les héros adverses subissent ${k(14)} Tourment. Le plus dangereux est aussi Sonné.`,
    use: (G, i, k) => { const f = G.foes(i), s = strongest(f); f.forEach(t => G.tor(t, k(14))); if (s) G.stun(s); }, v: (G, i) => G.foes(i).length * 5 },
  neon: { n: 'Black-out', icon: 'hex', text: k => `Retire Armure et Champ de force de tous les héros adverses et leur inflige ${k(13)} dégâts Néon. Invoque ensuite un Drone.`,
    use: (G, i, k) => { G.foes(i).forEach(t => { G.strip(t); G.hurt(t, k(13), 'neon'); }); G.sum(i, 'drone'); }, v: (G, i) => G.foes(i).reduce((n, t) => n + 3 + (t.ar || t.s ? 4 : 0), 0) + (canSum(i, 'drone') ? 4 : 0) },
  brasier: { n: 'Embrasement', icon: 'flame', ok: (G, i) => G.foes(i).length > 0, text: k => `Inflige ${k(14)} dégâts Brasier à tous les héros adverses et leur applique ${k(8)} Brûlure.`,
    use: (G, i, k) => G.foes(i).forEach(t => { G.hurt(t, k(14), 'brasier'); G.brn(t, k(8)); }), v: (G, i) => G.foes(i).length * 6 },
  givre: { n: 'Âge de Glace', icon: 'snow', ok: (G, i) => G.foes(i).length > 0, text: k => `Gèle tous les héros adverses (2 tours) et leur inflige ${k(7)} dégâts Givre. Vos héros gagnent ${k(6)} Armure.`,
    use: (G, i, k) => { G.foes(i).forEach(t => { G.hurt(t, k(7), 'givre'); G.frz(t, 2); }); G.allies(i).forEach(u => G.ar(u, k(6))); }, v: (G, i) => G.foes(i).length * 5 + G.allies(i).length * 2 },
  meute: { n: 'Curée', icon: 'fist', ok: (G, i) => G.allies(i).length > 0, text: k => `Vos héros gagnent +3 ATQ, ${k(10)} Armure et deviennent Survoltés (2 tours).`,
    use: (G, i, k) => G.allies(i).forEach(u => { G.stat(u, 3); G.ar(u, k(10)); G.up(u, 2); }), v: (G, i) => G.allies(i).length * 4 + G.allies(i).filter(canAct).length * 2 },
  celeste: { n: 'Aube Sacrée', icon: 'plus', text: k => `Soigne ${k(22)} PV à votre chef et à vos héros, retire leurs altérations, puis ils gagnent ${k(10)} Armure.`,
    use: (G, i, k) => { G.heal(G.chef(i), k(22)); G.ar(G.chef(i), k(10)); G.allies(i).forEach(u => { G.cleanse(u); G.heal(u, k(22)); G.ar(u, k(10)); }); },
    v: (G, i) => G.allies(i).concat([G.chef(i)]).reduce((n, u) => n + Math.min(u.maxHp - u.hp, 22) * 0.4 + 2 + (u.tor || u.brn || u.stun || u.weak ? 3 : 0), 0) },
  neutre: { n: 'Coup de Force', icon: 'star', ok: (G, i) => G.foes(i).length > 0, text: k => `Inflige ${k(14)} dégâts à tous les héros adverses.`,
    use: (G, i, k) => G.foes(i).forEach(t => G.hurt(t, k(14), 'neutre')), v: (G, i) => G.foes(i).length * 6 },
};
/* Faction de l'équipe : celle du chef, sinon la plus présente dans le deck. */
function teamF(chefId, deck) {
  const f = CHEFS[chefId] && CHEFS[chefId].f;
  if (f && SURGES[f]) return f;
  const n = {};
  (deck || []).forEach(id => { const c = CARDS[id]; if (c && SURGES[c.f] && c.f !== 'neutre') n[c.f] = (n[c.f] || 0) + 1; });
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 'neutre';
}
const surgeOf = i => SURGES[B.p[i].sf] || SURGES.neutre;
function charge(i, n) {
  const s = B.p[i];
  if (!s || B.over || n <= 0 || s.sg >= SURGE_MAX) return;
  s.sg = Math.min(SURGE_MAX, s.sg + Math.round(n * tv('surge', 1)));   // Tempête magnétique : deux fois plus vite
  if (s.sg >= SURGE_MAX) ev('txt', 'c' + i, 'Surcharge prête !', 'sup');
}
function surgeWhyNot(i) {
  const s = B.p[i], p = surgeOf(i);
  if (B.over) return 'La partie est terminée';
  if (B.turn !== i) return 'Ce n’est pas ton tour';
  if (s.sg < SURGE_MAX) return `Surcharge à ${s.sg} % : elle se remplit quand tes héros attaquent, mettent K.O. ou tombent.`;
  if (p.ok && !p.ok(G, i)) return 'Aucun héros adverse à frapper';
  return '';
}
function useSurge(i) {
  if (surgeWhyNot(i)) return false;
  if (B.plan) return planSurge(i);
  const s = B.p[i], p = surgeOf(i);
  s.sg = 0; B.st[i].surge = (B.st[i].surge || 0) + 1; if (B.ms) misEv(i, 'surge', 1);
  ev('ult', i, p.n);
  p.use(G, i, kOf(s.lv));
  sweep();
  return true;
}
/* Énergie max réelle : +1 par héros allié « Énergie max +1 » en jeu, −1 par héros adverse « Énergie max adverse −1 » (Amnésie les coupe). */
const eAdj = i => B.p[i].board.filter(u => alive(u) && !u.mute && CARDS[u.id].eUp).length - B.p[1 - i].board.filter(u => alive(u) && !u.mute && CARDS[u.id].eDn).length;
const emaxOf = i => clamp(B.p[i].emax + eAdj(i) + tv('e', 0), 1, E_HARD);   // Centrale électrique : +1
function startTurn(i) {
  const s = B.p[i];
  if (s.emax < E_CAP) s.emax++;
  s.energy = Math.min(E_HARD, emaxOf(i) + (s.bonus > 0 ? 1 : 0) + (s.ne || 0)); if (s.bonus > 0) s.bonus--; s.chef.used = 0;
  if (s.ne) { ev('txt', 'c' + i, '+' + s.ne + ' Énergie', 'buff'); s.ne = 0; }   // Survoltage joué au tour d'avant
  s.board.forEach(u => { u.sick = 0; u.att = 0; u.xa = 0; u.walked = 0; u.tk = 0; u.pt = 0; if (u.cd > 0) u.cd--; });   // cd : recharge du pouvoir ; pt : compteur « une fois par tour » des pouvoirs
  ev('turn', i);
  G.draw(i, 1 + tv('draw', 0));   // Grande Antenne : 2 cartes
  hooks(i, 'turn');
  s.board.filter(alive).forEach(u => { const c = CARDS[u.id]; if (c.start && !u.mute) pwFire(u, () => c.start(G, u)); });   // pouvoirs de début de tour (Statue d’airain qui reprend chair)
  if (B.round >= SUDDEN) { const n = kOf(s.lv)(6 * (B.round - SUDDEN + 1)); ev('txt', 'c' + i, 'Mort subite !', 'deb'); s.chef.hp -= n; ev('dmg', 'c' + i, n); }
  sweep();
}
function endTurn(i) {
  if (B.over || B.turn !== i) return false;
  if (B.plan) { B.plan.done = 1; return true; }   // Simultané : « Prêt » clôt la planification
  endPhase(i);
  if (B.over) return true;
  B.turn = 1 - i;
  if (B.turn === B.first) { B.round++; if (vicRound()) return true; }   // dernière manche passée, otage, mission
  startTurn(B.turn);
  return true;
}
/* Fin de tour d'un camp : Énergie restante vers la Surcharge, effets de fin de tour, statuts qui s'usent. */
/* Décompte des statuts d'un héros (Survolté à l'arrivée : le tour de pose ne compte pas). */
const tickSt = u => { for (const k of ['stun', 'weak', 'vuln', 'up', 'frz']) if (u[k] > 0 && !(k === 'up' && u.sick)) u[k]--; };
function endPhase(i) {
  const s = B.p[i];
  if (s.energy > 0) charge(i, s.energy * SG.e);   // l'Énergie non dépensée nourrit la Surcharge
  for (const u of s.board.slice()) { const c = CARDS[u.id]; if (alive(u) && c.end && !u.mute && !B.over) pwFire(u, () => c.end(G, u)); }
  if (B.grid) gridEnd(i);
  { const T = terr(); if (T && T.end && !B.over) T.end(G, i); }   // terrain : Raffinerie, Jardin
  if (B.grid && !B.rmax && B.round >= GT.sd && !B.over) { const d = Math.round(s.chef.maxHp * 0.08 * (B.round - GT.sd + 1)); ev('txt', s.chef.uid, 'Surtension !', 'deb'); G.dmg(s.chef, d); }   // grille : à partir du tour 6, la Surtension ronge les chefs de plus en plus fort
  sweep();
  for (const u of s.board) {
    if (u.tor > 0) { const a = Math.min(u.ar, u.tor), d = u.tor - a; u.ar -= a; if (d) { u.hp -= d; ev('dmg', u.uid, d); } else ev('txt', u.uid, 'Armure −' + a, 'blk'); u.tor = Math.floor(u.tor * 2 / 3); }
    if (u.brn > 0 && u.hp > 0) { u.hp -= u.brn; ev('dmg', u.uid, u.brn); u.brn = Math.floor(u.brn * 2 / 3); }
    if (u.rg && u.hp > 0 && u.hp < u.maxHp) { const h = Math.min(u.rg, u.maxHp - u.hp); u.hp += h; ev('heal', u.uid, h); }   // équipement : soin
    if (u.art && u.hp > 0) { u.ar += u.art; ev('txt', u.uid, 'Armure +' + u.art, 'blk'); }   // équipement : Armure
    if (!B.sim) tickSt(u);   // Simultané : décompté dans simEnd, une fois les deux camps passés
  }
  sweep();
}
const mkStat = () => ({ hero: 0, obj: 0, power: 0, kills: 0, moves: 0, sup: 0, surge: 0 });
/* cfg.sides[i] : { name, chefId, plv, hp, ai, deck: [ids], lo: { id: { lv, mv } } } */
function newBattle(cfg) {
  LOG = []; LIMBO = {};
  const tid = terrPick(cfg.terr), TT = TERR[tid], cm = TT.chefHp || 1;   // terrain : au hasard, sauf s'il est choisi
  B = {
    mode: cfg.mode, me: cfg.me || 0, info: cfg.info || {}, grid: 2, turn: 0,   /* tout le jeu se joue sur le plateau en hexagones */ round: 1, first: 0, over: 0, winner: -1, n: 0, st: [mkStat(), mkStat()],
    p: cfg.sides.map((d, i) => { const lv = d.lv || loLevel(d.lo), hp = Math.round(kOf(lv)(d.hpAbs ? CHEF_HP : d.hp || CHEF_HP) * GT.chef * cm), hp0 = hp;   /* jauge de dégâts : sa taille (les PV de patrouille restent hors combat) */ return {
      name: d.name, chefId: d.chefId, plv: d.plv || 1, lv, lo: d.lo, ai: d.ai || 0, energy: 0, emax: 0, fat: 0, bonus: 0, sg: 0, sf: d.sf && SURGES[d.sf] ? d.sf : teamF(d.chefId, d.deck), art: typeof artCode === 'function' ? artCode(d.art) : '', fb: d.fb !== undefined ? d.fb : fbOf(d.chefId, d.deck),
      chef: { uid: 'c' + i, isChef: 1, own: i, hp: hp0, hp0, maxHp: hp, ar: 0, used: 0, def: chefDef(lv, d.chefId), dsp: chefDef(lv, d.chefId) }, imp: Array.isArray(d.imp) ? d.imp.slice() : [],
      deck: shuffle(d.deck.slice()), hand: [], board: [], rec: d.rec ? d.deck.slice() : null,
    }; }),
  };
  B.terr = tid; B.rmax = TT.r;   // durée du combat : 5 à 7 manches selon le terrain
  B.first = cfg.first != null ? cfg.first : R(2);
  B.turn = B.first;
  B.p.forEach((s, i) => {
    const n = (i === B.first || cfg.sim ? 3 : 4) + (TT.hand || 0);   // Marché couvert : 2 cartes de plus
    if (i !== B.first && !cfg.sim) s.bonus = 2;            // le second joueur reçoit +1 Énergie à ses deux premiers tours
    for (let k = 0; k < 6 && !s.deck.slice(-n).some(id => CARDS[id].type === 'hero' && CARDS[id].cost <= 2); k++) shuffle(s.deck);
    for (let j = 0; j < n; j++) { const c = s.deck.pop(); if (c) s.hand.push(c); }
  });
  vicSetup(cfg);   // Otage, aux points, mission secrète
  LOG = []; B.p.forEach((s, i) => hooks(i, 'start')); LOG = [];
  B.p.forEach(s => { s.chef.hp0 = s.chef.hp; });   // jauge de dégâts : vide au départ, même agrandie par un effet de départ
  if (cfg.sim) { B.sim = { idle: [0, 0] }; B.turn = B.me; return B; }   // Simultané : la manche démarre avec simStart()
  startTurn(B.turn);
  return B;
}

/* ---------- IA : joue un coup à la fois (aiAct renvoie false quand elle a fini) ---------- */
const tval = u => (CARDS[u.id].aura && !u.mute ? 7 : 0) + u.atq * 1.2 + (u.hp + u.ar) * 0.25 + (u.g ? 3 : 0) + (u.d ? 5 : 0) + (u.s ? 3 : 0);
const best = (arr, f) => arr.slice().sort((a, b) => f(b) - f(a))[0] || null;
function aiTarget(tag, list, n, i) {
  const all = list.filter(x => !x.isChef), chef = list.find(x => x.isChef);
  // Un seul statut à la fois : pour poser un statut, l'IA vise d'abord un héros qui n'en porte pas un autre (sinon il l'effacerait).
  const nk = tag === 'brnall' ? 'brn' : tag, fr = NEG.includes(nk) ? all.filter(x => !NEG.some(s => s !== nk && x[s])) : all, units = fr.length ? fr : all;
  if (tag === 'dmg') {
    if (chef && !B.rmax && n >= chef.hp + chef.ar) return chef;
    const kills = units.filter(u => !u.s && u.hp + u.ar <= n);
    if (kills.length) return best(kills, tval);
    return best(units.filter(u => !u.s), tval) || chef || units[0] || null;
  }
  if (tag === 'up') return best(units.filter(canAct), u => u.atq) || best(units, u => u.atq);
  if (tag === 'eqm') return best(units, u => u.atq);
  if (tag === 'eqd') return best(units, u => u.atq);   // ancien équipement de TIR : il donne désormais de l’ATQ
  if (tag === 'ar') { if (chef && chef.hp < chef.maxHp * 0.45) return chef; return best(units, u => (u.g ? 20 : 0) + tval(u)) || chef || null; }
  if (tag === 'heal') return best(list.filter(x => x.maxHp > x.hp), x => (x.isChef ? 1.2 : 1) * (x.maxHp - x.hp));
  if (tag === 'cleanse') return best(units.filter(u => u.stun || u.tor > 3 || u.weak), tval);
  if (tag === 'stun') return best(units.filter(u => !u.stun), tval);
  if (tag === 'frz') return best(units.filter(u => !u.frz && !u.stun), tval);
  if (tag === 'brn') return best(units, u => tval(u) - u.brn);
  if (tag === 'again') return best(units.filter(u => (B.sim ? !u.sick && u.mv.length > 0 : u.att > 0) && !u.stun), tval);
  if (tag === 'tor') return best(units, u => tval(u) - u.tor);
  if (tag === 'weak') return best(units.filter(u => !u.weak), tval) || best(units, tval);
  return best(units, tval);
}
function aiCardPlan(i, hi) {
  if (whyNot(i, hi)) return null;
  const s = B.p[i], id = s.hand[hi], c = CARDS[id], k = kOf(s.lv);
  if (c.aiok && !c.aiok(G, i)) return null;
  if (!c.target) return { t: null };
  const ts = cardTargets(i, id);
  if (!ts.length) return c.type === 'hero' ? { t: null } : null;
  const n = c.an ? k(c.an) : 0;
  const t = aiTarget(c.ai, ts, n, i);
  if (!t) return c.type === 'hero' ? { t: ts[0].uid } : null;
  if (c.type === 'obj') {
    if (c.ai === 'dmg') {
      const kill = !t.isChef && !t.s && t.hp + t.ar <= n * (t.weak ? BRISE_IN : 1), lethal = t.isChef && !B.rmax && n >= t.hp + t.ar;
      if (!kill && !lethal && (t.isChef ? t.hp > 40 && s.hand.length < 6 : tval(t) < 14 && s.hand.length < 6)) return null;
    }
    if (c.ai === 'heal' && t.maxHp - t.hp < k(14)) return null;
    if (c.ai === 'up' && !canAct(t)) return null;
    if (['stun', 'steal', 'tor', 'frz', 'brn'].includes(c.ai) && tval(t) < 13) return null;
  }
  return { t: t.uid };
}
function aiPowerPlan(i) {
  if (powerWhyNot(i)) return null;
  const p = powerOf(i), s = B.p[i], pw = CHEFS[s.chefId].pw;
  if (!p.target) return { t: null, v: pw === 'drones' ? 9 : pw === 'neant' || pw === 'incendie' ? G.foes(i).length * 3 : s.chef.hp < s.chef.maxHp * 0.5 ? 7 : 3 };
  const n = p.an ? kOf(s.lv)(p.an(s.plv)) : 0;
  const t = aiTarget(p.ai, targetsOf(p.target, i), n, i);
  if (!t) return null;
  let v = 4;
  if (p.ai === 'dmg') v = t.isChef ? (n >= t.hp + t.ar ? 1000 : n * 0.6) : !t.s && n >= t.hp + t.ar ? tval(t) + 6 : n * 0.7;
  else if (p.ai === 'ar') v = t.g ? 7 : 5;
  else if (p.ai === 'weak') v = tval(t) * 0.35 + (s.plv > 1 ? 4 : 0);
  return { t: t.uid, v };
}
/* Note d'un coup d'attaque : dégâts utiles, K.O., valeur des statuts, moins le prix en Énergie. */
/* Le combat se gagne aux dégâts au chef : plus la dernière manche approche, plus l'IA les recherche. */
const endW = () => (!B.rmax ? 0 : B.round >= B.rmax ? 1.4 : B.round >= B.rmax - 1 ? 0.6 : 0.2);
function aiMoveScore(i, u, m, t, rush) {
  const cost = mcost(u, m) * 3.2;
  if (m.k !== 's') {
    let sc = 0;
    if (m.spl && t && !t.isChef) for (const n of G.near(t)) sc += Math.min(moveDmg(u, m, n) * m.spl, n.hp + n.ar) * 0.8;
    for (const x of hitList(i, u, m, t)) {
      const d = moveDmg(u, m, x) * mhits(u, m);
      if (x.hos) sc += d * 1.6 + (d >= x.hp + x.ar ? 2000 : 0);   // Otage adverse : la cible prioritaire
      else if (x.isChef) sc += d * (0.8 + endW()) + (!B.rmax && d >= x.hp + x.ar ? 1000 : 0) + (rush ? 500 : 0) + (!B.rmax && x.hp <= 35 ? d * 0.3 : 0);
      else if (x.s) sc += mhits(u, m) > 1 ? d * 0.4 : 2;
      else { const kill = d >= x.hp + x.ar; sc += Math.min(d, x.hp + x.ar) * 0.9 + (kill ? tval(x) + 4 + (d - x.hp - x.ar) * 0.8 : 0) + (x.g ? 1 : 0); }
    }
    return sc + (m.aiv ? m.aiv(G, u, t, i) : m.fx ? 1.5 : 0) - cost;
  }
  if (m.aiv) return m.aiv(G, u, t, i) - cost;   // pouvoir de héros : sa propre note
  const a = m.ai === 'vuln' ? 'weak' : m.ai, later = G.allies(i).filter(x => x !== u && canAct(x)).length;   // Fissuré est devenu Brisé
  if (t && !t.isChef && NEG.includes(a) && NEG.some(s => s !== a && t[s])) return -9 - cost;   // effacerait un autre statut déjà posé
  if (a === 'stun') return (t.stun ? -9 : tval(t) * 0.7) - cost;
  if (a === 'tor') return (t.tor > 4 ? 1 : Math.min(G.sc(u, 12), t.hp)) - cost;
  if (a === 'weak') return (t.weak ? -9 : tval(t) * 0.35) - cost;
  if (a === 'up') return (t.up ? -9 : t === u ? 2 : canAct(t) ? 8 : 4) - cost;
  if (a === 'upself') return (u.up ? -9 : 4.5) - cost;
  if (a === 'ar') return (t.g ? 8 : 5) - cost;
  if (a === 'garde') return (u.g ? 3 : G.allies(i).some(x => x.g) ? 5 : 8) - cost;
  if (a === 'heal') return Math.min(t.maxHp - t.hp, G.sc(u, 10)) * 0.8 - cost;
  if (a === 'sum') return 8 - cost;
  if (a === 'brn') return (t.brn > 4 ? 1 : Math.min(G.sc(u, 10), t.hp)) - cost;
  if (a === 'brnall') return G.foes(i).reduce((n, x) => n + Math.min(G.sc(u, 5), x.hp) * 0.8, 0) - cost;
  if (a === 'frz') return (t.frz || t.stun ? -9 : tval(t) * 0.3 + 2) - cost;
  if (a === 'shield') return (t.s ? -9 : 6 + (t.g ? 2 : 0)) - cost;
  return 1 - cost;
}
function aiMovePlan(i) {
  const s = B.p[i], mine = G.allies(i).filter(canAct);
  if (!mine.length) return null;
  const chef = G.chef(1 - i), smart = s.ai !== 1;
  // Peut-on achever le chef adverse ce tour-ci ? Seuls comptent les héros qui peuvent vraiment le viser (terrain adverse vide, ou Brèche) :
  // sinon toute l'équipe renonçait à ses K.O. pour taper un chef qu'elle ne pouvait pas finir.
  let face = 0;
  for (const u of mine) {
    let b = 0;
    for (const id of u.mv) { const m = MOVES[id]; if (m.k === 's' || m.aoe || m.all || moveWhyNot(i, u, m) || !moveTargets(i, u, m).includes(chef)) continue; b = Math.max(b, moveDmg(u, m, chef) * mhits(u, m)); }
    face += b * ((u.d ? 2 : 1) - u.att);
  }
  const rush = smart && !B.rmax && face >= chef.hp + chef.ar;
  let bp = null, bs = 0.01;
  for (const u of mine) for (const id of u.mv) {
    const m = MOVES[id];
    if (moveWhyNot(i, u, m)) continue;
    for (const t of needsTarget(m) ? moveTargets(i, u, m) : [null]) {
      let sc = aiMoveScore(i, u, m, t, rush);
      if (!smart) sc += R(8);
      if (sc > bs) { bs = sc; bp = { u: u.uid, m: id, t: t ? t.uid : null }; }
    }
  }
  return bp;
}
/* Un héros qui sait se déplacer (Célérité, Bond des Néon) change de case avant d'agir, si c'est utile. Chaque case possible est notée
   avec la logique des attaques (aiMoveScore) : son meilleur coup depuis cette case (contact en mêlée, Perchoir des tireurs, flanc),
   celui des alliés de mêlée qu'il gênerait ou libérerait, moins le pire coup de mêlée adverse qu'il s'attirerait.
   Il ne bouge que pour un vrai gain (au moins 10 points et +50 %) : jamais au hasard. Les bonus du simple fait de bouger (Élan, Éclat)
   ne comptent pas dans ce choix, sinon un Néon sauterait d'une case à l'autre à chaque manche rien que pour eux (batterie IA : Néon à 73 %) ;
   une fois déplacé, il en profite normalement. */
function aiWalkPlan(i) {
  if (!B.grid) return null;
  const op = G.foes(i), mel = G.allies(i).filter(a => canAct(a) && a.mv.some(id => MOVES[id] && MOVES[id].k === 'm' && !leaps(a, MOVES[id])));
  const bestOf = u => { let b = 0; for (const id of u.mv) { const m = MOVES[id]; if (!m || moveWhyNot(i, u, m)) continue; for (const t of needsTarget(m) ? moveTargets(i, u, m) : [null]) b = Math.max(b, aiMoveScore(i, u, m, t, false)); } return b; };
  const threat = u => {
    if (!gExposed(u)) return 0;
    let w = 0;
    for (const e of op) if (!e.stun && !e.frz && gExposed(e) && nearCol(e, u)) for (const id of e.mv) { const m = MOVES[id]; if (m && m.k === 'm' && !leaps(e, m)) w = Math.max(w, moveDmg(e, m, u) * mhits(e, m)); }
    return Math.min(w, u.hp + u.ar);
  };
  for (const u of G.allies(i)) {
    if (!canAct(u) || walkWhyNot(i, u)) continue;
    const x0 = u.x, y0 = u.y, base = new Map();
    // les alliés de mêlée des colonnes touchées (l'ancienne et la nouvelle) : les seuls que ce déplacement peut gêner ou libérer
    const team = () => mel.filter(a => a !== u && (sameCol(a, { x: x0, y: y0 }) || sameCol(a, u))).reduce((n, a) => { if (!base.has(a)) { const p = [u.x, u.y]; u.x = x0; u.y = y0; base.set(a, bestOf(a)); u.x = p[0]; u.y = p[1]; } return n + bestOf(a) - base.get(a); }, 0);
    const now = bestOf(u) - threat(u) * 0.5;
    let bc = null, bv = now + Math.max(10, Math.abs(now) * 0.5);
    for (const c of walkCells(u)) {
      u.x = c.x; u.y = c.y;   // u.walked reste tel quel : la case est jugée sans Élan ni Éclat
      const v = bestOf(u) - threat(u) * 0.5 + team();
      if (v > bv) { bv = v; bc = c; }
    }
    u.x = x0; u.y = y0;
    if (bc) return { u: u.uid, x: bc.x, y: bc.y };
  }
  return null;
}
/* Grille : Télékinésie de l'IA. Elle tire un héros adverse précieux, hors d'atteinte, en première ligne devant ses cogneurs prêts à frapper. */
function aiTkPlan(i) {
  if (!B.grid || B.p[i].energy < TK_COST + 1) return null;
  const caster = G.allies(i).find(u => !tkWhyNot(i, u));
  if (!caster) return null;
  const brutes = G.allies(i).filter(u => canAct(u) && gExposed(u) && u.mv.some(id => MOVES[id] && MOVES[id].k === 'm' && mcost(u, MOVES[id]) <= B.p[i].energy - TK_COST));
  if (!brutes.length) return null;
  const inReach = t => gExposed(t) && brutes.some(b => nearCol(b, t));
  const t = best(G.foes(i).filter(t => !inReach(t) && !t.g), tval);
  if (!t || tval(t) < 10) return null;
  const cells = freeCells(1 - i).filter(c => c.y === 0 && brutes.some(b => nearCol(b, c)));
  return cells.length ? { u: caster.uid, t: t.uid, x: cells[0].x, y: cells[0].y } : null;
}
/* only : 'cards' pour ne poser que les cartes (Mode auto du joueur), 'fight' pour tout le reste sans jouer de carte
   (Simultané : les héros du joueur se battent seuls une fois ses cartes posées). */
function aiAct(i, only) {
  if (B.over || B.turn !== i) return false;
  const s = B.p[i];
  const order = s.hand.map((h, hi) => hi).sort((a, b) => {
    const x = CARDS[s.hand[a]], y = CARDS[s.hand[b]];
    return (y.type === 'hero' ? 10 : 0) + y.cost - (x.type === 'hero' ? 10 : 0) - x.cost;
  });
  if (only !== 'cards' && misIs(i, 'pouvoir')) { const p0 = aiPowerPlan(i); if (p0 && usePower(i, p0.t)) return true; }   // mission « Commandement » : le pouvoir avant les cartes
  if (only !== 'fight') for (const hi of order) { const pl = aiCardPlan(i, hi); if (pl && playCard(i, hi, pl.t)) return true; }
  if (only === 'cards') return false;
  // La Surcharge part dès qu'elle vaut le coup (ou si le combat touche à sa fin).
  if (!surgeWhyNot(i) && (surgeOf(i).v(G, i) >= 10 || B.round >= SUDDEN - 1 || misIs(i, 'surcharge')) && useSurge(i)) return true;
  // Le pouvoir passe avant les attaques s'il vaut ses 2 Énergie, sinon il ramasse l'Énergie restante.
  const pp = aiPowerPlan(i);
  if (pp && (pp.v >= 7 || misIs(i, 'pouvoir')) && usePower(i, pp.t)) return true;   // mission « Commandement » : le pouvoir d'abord
  const wp = aiWalkPlan(i);
  if (wp && walk(i, wp.u, wp.x, wp.y)) return true;
  const kp = aiTkPlan(i);
  if (kp && telekinesis(i, kp.u, kp.t, kp.x, kp.y)) return true;
  const mp = aiMovePlan(i);
  if (mp && useMove(i, mp.u, mp.m, mp.t)) return true;
  const p2 = aiPowerPlan(i);
  if (p2 && usePower(i, p2.t)) return true;
  return false;
}

/* ---------- Sérialisation compacte pour le duel en ligne (toujours un état complet) ----------
   Héros : la case 6 répète l'ATQ (elle portait l'ancien TIR) pour garder le même format ; unpack ne la lit plus.
   Cases 24 et 25 : DÉF et DSP du héros en jeu (un message plus ancien ne les a pas : unpack reprend alors celles de la carte).
   Cases 26 à 28 : soin et Armure de fin de tour, Vitesse, donnés par l'équipement (0 dans un message plus ancien). */
const UF = ['sick', 'g', 'c', 'd', 's', 'mute'];
function pack() {
  return {
    t: B.turn, r: B.round, f: B.first, n: B.n, o: B.over ? 1 : 0, w: B.winner, g: B.grid, tr: B.terr || '', rm: B.rmax || 0, wy: B.why || '',
    p: B.p.map(s => ({
      c: [s.chef.hp, s.chef.maxHp, s.chef.ar, s.chef.used ? 1 : 0], e: [s.energy, s.emax, s.fat, s.bonus, s.sg, s.ne || 0], d: s.deck.join(' '), h: s.hand.join(' '),
      b: s.board.map(u => [+u.uid.slice(1), u.id, u.lv, u.hp, u.maxHp, u.atq, u.atq, u.att, UF.reduce((n, k, j) => n | (u[k] ? 1 << j : 0), 0), u.stun, u.tor, u.weak, u.vuln, u.up, u.ar, u.mv.join(''), u.brn, u.frz, u.xa || '', u.x | 0, u.y | 0, u.pc | 0, u.pt | 0, u.cd | 0, u.def | 0, u.dsp | 0, u.rg | 0, u.art | 0, u.spd | 0]),
    })),
  };
}
/* Reconstruit un état à partir de données reçues : tout est vérifié, une exception signale un message invalide. */
function unpack(o, keep) {
  const int = (v, a, b) => { if (typeof v !== 'number' || !isFinite(v)) throw new Error('nombre'); return clamp(Math.round(v), a, b); };
  const ids = (s, max) => {
    if (typeof s !== 'string' || s.length > 600) throw new Error('cartes');
    const a = s ? s.split(' ').slice(0, max) : [];
    a.forEach(id => { if (!(id in CARDS)) throw new Error('carte inconnue'); });
    return a;
  };
  if (!o || typeof o !== 'object' || !Array.isArray(o.p) || o.p.length !== 2) throw new Error('forme');
  const nb = { mode: keep.mode, me: keep.me, info: keep.info, st: keep.st, grid: o.g === 1 ? 1 : 2, turn: int(o.t, 0, 1), round: int(o.r, 1, 999), first: int(o.f, 0, 1), n: int(o.n, 0, 1e6), over: o.o ? 1 : 0, winner: int(o.w, -1, 1), terr: TERR[o.tr] ? o.tr : keep.terr, rmax: o.rm ? int(o.rm, 1, 20) : keep.rmax, why: ['dmg', 'hos', 'mis'].includes(o.wy) ? o.wy : keep.why };
  nb.p = o.p.map((s, i) => {
    const k = keep.p[i];
    if (!s || typeof s !== 'object' || !Array.isArray(s.c) || !Array.isArray(s.e) || !Array.isArray(s.b) || s.b.length > GRID_MAX + DRONE_MAX) throw new Error('camp');
    return {
      name: k.name, chefId: k.chefId, plv: k.plv, lv: k.lv, lo: k.lo, art: k.art || '', fb: k.fb || '', ai: 0, energy: int(s.e[0], 0, E_HARD), emax: int(s.e[1], 0, E_HARD), fat: int(s.e[2], 0, 99), bonus: int(s.e[3] || 0, 0, 2), ne: int(s.e[5] || 0, 0, E_HARD), sg: int(s.e[4] || 0, 0, SURGE_MAX), sf: k.sf || 'neutre',
      chef: { uid: 'c' + i, isChef: 1, own: i, hp: int(s.c[0], -99999, 99999), hp0: (k.chef && k.chef.hp0) || int(s.c[1], 1, 99999), maxHp: int(s.c[1], 1, 99999), ar: int(s.c[2], 0, 999), used: s.c[3] ? 1 : 0, def: (k.chef && k.chef.def) || chefDef(k.lv, k.chefId), dsp: (k.chef && k.chef.dsp) || chefDef(k.lv, k.chefId) },
      deck: ids(s.d, 40), hand: ids(s.h, HAND_MAX),
      board: s.b.map(a => {
        if (!Array.isArray(a) || typeof a[1] !== 'string' || !(a[1] in CARDS) || CARDS[a[1]].type !== 'hero' || typeof a[15] !== 'string' || a[15].length > 8) throw new Error('héros');
        const f = int(a[8], 0, 63), mvs = a[15].match(/../g) || [];
        if (mvs.some(m => !(m in MOVES))) throw new Error('attaque inconnue');
        const u = { uid: 'u' + int(a[0], 1, 1e6), id: a[1], lv: int(a[2], 1, MAX_LV), own: i, hp: int(a[3], 1, 9999), maxHp: int(a[4], 1, 9999), atq: int(a[5], 1, 999), att: int(a[7], 0, 2), stun: int(a[9], 0, 2), tor: int(a[10], 0, 999), weak: int(a[11], 0, 9), vuln: int(a[12], 0, 9), up: int(a[13], 0, 9), ar: int(a[14], 0, 999), mv: mvs, brn: int(a[16] || 0, 0, 999), frz: int(a[17] || 0, 0, 9), xa: typeof a[18] === 'string' && a[18] in CARDS && CARDS[a[18]].aura ? a[18] : '' };
        u.x = int(a[19] || 0, 0, 3); u.y = int(a[20] || 0, 0, GH - 1);   // case sur le plateau
        u.pc = int(a[21] || 0, 0, 99); u.pt = int(a[22] || 0, 0, 9); u.cd = int(a[23] || 0, 0, 9);      // compteurs des pouvoirs (Charges, Orage…)
        { const st = heroStats(CARDS[u.id], u.lv); u.def = a[24] ? int(a[24], 1, 999) : st.def; u.dsp = a[25] ? int(a[25], 1, 999) : st.dsp; }   // DÉF et DSP (absentes d'un ancien message : celles de la carte à son niveau)
        u.rg = int(a[26] || 0, 0, 999); u.art = int(a[27] || 0, 0, 999); u.spd = int(a[28] || 0, 0, 12);   // équipement : soin et Armure de fin de tour, Vitesse
        UF.forEach((key, j) => { if (f & (1 << j)) u[key] = 1; });
        if (!u.sick) u.sick = 0;
        return u;
      }),
    };
  });
  return nb;
}
