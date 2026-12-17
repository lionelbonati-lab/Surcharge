'use strict';
/* ============ Données : types, attaques, factions, chefs, cartes, histoire, quêtes, saisons ============ */

/* Types : chacun est fort contre deux autres (×1,5) et leur résiste (×0,75). */
const TYPES = {
  foudre: { n: 'Foudre', c: '#ffd21f', i: 'bolt', beats: ['neon', 'brasier'] },
  neon: { n: 'Néon', c: '#ff4fa3', i: 'hex', beats: ['psy', 'givre'] },
  psy: { n: 'Psy', c: '#b98cff', i: 'eye', beats: ['acier', 'brasier'] },
  acier: { n: 'Acier', c: '#ff8a3d', i: 'shield', beats: ['foudre', 'givre'] },
  brasier: { n: 'Brasier', c: '#ff5a36', i: 'flame', beats: ['acier', 'neon'] },
  givre: { n: 'Givre', c: '#5ad1ff', i: 'snow', beats: ['foudre', 'psy'] },
  neutre: { n: 'Neutre', c: '#63d8c1', i: 'star', beats: [] },
};
const typeMult = (mt, dt) => (TYPES[mt].beats.includes(dt) ? 1.5 : TYPES[dt] && TYPES[dt].beats.includes(mt) ? 0.75 : 1);
const weakTo = t => Object.keys(TYPES).filter(k => TYPES[k].beats.includes(t));
const typeNames = a => a.map(k => TYPES[k].n).join(' et ');
const typeLine = t => `Type ${TYPES[t].n} : fort contre ${typeNames(TYPES[t].beats)}, faible contre ${typeNames(weakTo(t))}.`;
const lvm = l => 1 + 0.03 * (Math.max(1, l) - 1);          // croissance des stats avec le niveau
const xpNeed = l => 15 + 5 * l;                            // XP pour passer du niveau l au suivant
const MAX_LV = 50;
const movesKnown = l => Math.min(12, 2 + Math.floor(l / 5));
/* Pouvoirs des héros (powers.js) : ils s'améliorent aux niveaux 10, 25 et 50 (paliers 1, 2 et 3). */
const PW_LV = [10, 25, 50];
const ptier = lv => PW_LV.filter(l => (lv || 1) >= l).length;

const FACTIONS = {
  foudre: { n: 'Les Survoltés', c: '#ffd21f', chef: 'fulgur', d: 'Vitesse et gros dégâts.' },
  acier: { n: 'La Garde d’Acier', c: '#ff8a3d', chef: 'rempart', d: 'Gardes et Armure.' },
  psy: { n: 'Le Cercle Onirique', c: '#b98cff', chef: 'onirys', d: 'Contrôle et Tourment.' },
  neon: { n: 'Le Syndicat Néon', c: '#ff4fa3', chef: 'reine', d: 'Drones et sabotage.', lock: 'Bats la Reine Néon, au chapitre 2, pour recruter le Syndicat.' },
  brasier: { n: 'Les Incendiaires', c: '#ff5a36', chef: 'cendra', d: 'Brûlure et dégâts de zone.' },
  givre: { n: 'Le Front Polaire', c: '#5ad1ff', chef: 'boreal', d: 'Gel, Armure et patience.' },
  neutre: { n: 'Mercenaires & gadgets', c: '#63d8c1', d: 'Jouables par toutes les factions.' },
};
const PLAYABLE = ['foudre', 'acier', 'psy', 'brasier', 'givre', 'neon'];
/* Raretés, de la plus commune à la plus rare. TOP : une seule copie par deck. */
const RAR_ORD = ['C', 'R', 'E', 'L', 'M', 'X'], TOP = r => r === 'L' || r === 'M' || r === 'X';
const RAR = {
  C: { n: 'Commun', c: '#b9b2a3', dup: 10 },
  R: { n: 'Rare', c: '#2196e8', dup: 20 },
  E: { n: 'Épique', c: '#8a3ffc', dup: 40 },
  L: { n: 'Légendaire', c: '#ffb300', dup: 100 },
  M: { n: 'Mythique', c: '#e8233a', dup: 250 },
  X: { n: 'Céleste', c: '#7fe9ff', dup: 600 },
  T: { n: 'Jeton', c: '#777777', dup: 0 },
};
const KW = {
  g: ['Garde', 'Les attaques de mêlée ennemies doivent le viser en premier, et il riposte deux fois plus fort.', 'shield'],
  c: ['Célérité', 'Peut attaquer dès son arrivée.', 'speed'],
  d: ['Double frappe', 'Peut attaquer deux fois par tour.', 'blade'],
  s: ['Champ de force', 'Annule entièrement les prochains dégâts subis (attaque, objet ou pouvoir).', 'hex'],
};
const STATUS = {
  stun: ['Sonné', 'Ne peut pas attaquer à son prochain tour.', 'spiral', '#ffd21f'],
  tor: ['Tourment', 'Subit autant de dégâts à la fin de son tour (l’Armure protège), puis le Tourment baisse d’un tiers.', 'skull', '#b98cff'],
  weak: ['Brisé', 'Inflige 20 % de dégâts en moins et en subit 20 % de plus.', 'down', '#ff8a3d'],
  up: ['Survolté', 'Inflige 30 % de dégâts en plus.', 'up', '#6df09a'],
  ar: ['Armure', 'Absorbe les dégâts avant les PV.', 'wall', '#7cc8ff'],
  brn: ['Brûlure', 'Subit autant de dégâts à la fin de son tour, même sous Armure, puis la Brûlure baisse d’un tiers.', 'flame', '#ff5a36'],
  frz: ['Gelé', 'Perd 2 de Vitesse, ne se déplace pas, ne riposte pas et ne s’interpose pas.', 'snow', '#5ad1ff'],
};
const GLOSS = [
  ['Mêlée', 'Attaque au contact (stat ATQ). Doit viser un héros avec Garde s’il y en a un.'],
  ['Distance', 'Attaque à distance (stat ATQ). Ignore la Garde.'],
  ['Statut', 'Attaque sans dégâts : altère, protège ou soigne.'],
  ['Zone', 'Touche les héros adverses autour du point d’impact (1 à 3 cases selon l’attaque). Une zone totale touche aussi le chef adverse.'],
  ['Éclats', 'Touche la cible, puis ses voisins directs sur le terrain à moitié de la force.'],
  ['Chef', 'Les attaques ne peuvent viser le chef adverse que si son terrain est vide. Objets, talents et pouvoirs peuvent le toucher directement.'],
  ['Affinité', 'Une attaque du même type que son héros inflige 20 % de dégâts en plus.'],
  ['Talent', 'Le pouvoir propre à chaque héros.'],
  ['Entrée', 'Se déclenche quand le héros est joué depuis la main.'],
  ['Dernier mot', 'Se déclenche quand le héros est mis K.O.'],
  ['Frappe', 'Se déclenche après chaque attaque de dégâts du héros.'],
  ['Fin de tour', 'Se déclenche à la fin de chacun de tes tours.'],
  ['Drone', 'Petit héros Néon invoqué, au niveau moyen de ton deck.'],
  ['Énergie', 'Paie les cartes et le pouvoir du chef. +1 par tour, jusqu’à 8.'],
  ['Surcharge', 'Jauge d’équipe qui se remplit en partie. Pleine, elle libère gratuitement le super-pouvoir de la faction.'],
  ['Riposte', 'Un héros frappé en mêlée qui reste debout renvoie à l’attaquant 40 % de son ATQ (80 % avec Garde), en coup physique. La distance ne subit jamais de riposte.'],
  ['DÉF', 'Défense physique. Face à une attaque physique, comparée à l’ATQ de l’attaquant : égale, dégâts normaux ; deux fois plus haute, deux tiers des dégâts ; moitié moins haute, un tiers de plus.'],
  ['DSP', 'Défense spéciale. Même calcul que la DÉF, face aux attaques spéciales.'],
  ['Physique', 'Attaque de matière : le corps, une arme, un objet ou un projectile. La DÉF de la cible joue.'],
  ['Spéciale', 'Attaque immatérielle : électricité, feu, laser, lumière, psy, son, froid, énergie. La DSP de la cible joue.'],
  ['Contact', 'En mêlée, seuls les héros exposés (personne devant eux dans leur colonne) frappent et sont frappés : le héros exposé de sa colonne ou d’une colonne voisine, ou un héros avec Garde à portée.'],
];

/* ---------- Attaques (k : m = mêlée, d = distance, s = statut) ---------- */
const MOVES = Object.create(null);
function mv(id, n, t, k, c, p, o) { MOVES[id] = Object.assign({ id, n, t, k, c, p: Math.round(p * 1.5) }, o || {}); }
// Foudre
mv('f0', 'Coup d’Éclair', 'foudre', 'm', 0, 8, { cat: 'p' });
mv('f1', 'Étincelle', 'foudre', 'd', 0, 6, { cat: 's' });
mv('f2', 'Paralysie', 'foudre', 's', 3, 0, { tg: 'foeUnit', ai: 'stun', txt: 'Sonne un héros adverse.', fx: (G, u, t) => G.stun(t) });
mv('f3', 'Poing Voltaïque', 'foudre', 'm', 1, 14, { cat: 'p' });
mv('f4', 'Arc Électrique', 'foudre', 'd', 1, 11, { cat: 's' });
mv('f5', 'Survoltage', 'foudre', 's', 1, 0, { tg: 'allyUnit', ai: 'up', txt: 'Un héros allié devient Survolté (2 tours).', fx: (G, u, t) => G.up(t, 2) });
mv('f6', 'Rafale Éclair', 'foudre', 'm', 2, 10, { cat: 'p', hits: 2, txt: 'Frappe deux fois.' });
mv('f7', 'Chaîne d’Éclairs', 'foudre', 'd', 2, 9, { cat: 's', aoe: 1, txt: 'Touche tous les héros adverses.' });
mv('f8', 'Orage Final', 'foudre', 'd', 3, 24, { cat: 's', spl: 0.5, txt: 'Éclats : ses voisins subissent la moitié des dégâts.' });
// Acier
mv('a0', 'Coup de Massue', 'acier', 'm', 0, 9, { cat: 'p' });
mv('a1', 'Lancer de Boulon', 'acier', 'd', 0, 5, { cat: 'p' });
mv('a2', 'Blindage', 'acier', 's', 1, 0, { tg: 'allyUnit', ai: 'ar', txt: k => `Un héros allié gagne ${k(15)} Armure.`, fx: (G, u, t) => G.ar(t, G.sc(u, 15)) });
mv('a3', 'Charge Blindée', 'acier', 'm', 1, 12, { cat: 'p', txt: k => `Gagne ${k(8)} Armure.`, fx: (G, u) => G.ar(u, G.sc(u, 8)) });
mv('a4', 'Tir de Rivet', 'acier', 'd', 1, 10, { cat: 'p' });
mv('a5', 'Provocation', 'acier', 's', 1, 0, { tg: 'self', ai: 'garde', txt: k => `Gagne Garde et ${k(8)} Armure.`, fx: (G, u) => { G.kw(u, 'g'); G.ar(u, G.sc(u, 8)); } });
mv('a6', 'Marteau-Pilon', 'acier', 'm', 2, 18, { cat: 'p', txt: 'Brise la cible (2 tours).', fx: (G, u, t) => G.vuln(t, 2) });
mv('a7', 'Mitraille', 'acier', 'd', 2, 8, { cat: 'p', aoe: 1, txt: 'Touche tous les héros adverses.' });
mv('a8', 'Séisme d’Acier', 'acier', 'm', 3, 22, { cat: 'p', spl: 0.5, txt: 'Sonne la cible. Éclats : ses voisins subissent la moitié des dégâts.', fx: (G, u, t) => G.stun(t) });
// Psy
mv('p0', 'Gifle Mentale', 'psy', 'm', 0, 7, { cat: 's' });
mv('p1', 'Onde Psy', 'psy', 'd', 0, 7, { cat: 's' });
mv('p2', 'Cauchemar', 'psy', 's', 1, 0, { tg: 'foeUnit', ai: 'tor', txt: k => `Applique ${k(8)} Tourment.`, fx: (G, u, t) => G.tor(t, G.sc(u, 8)) });
mv('p3', 'Choc Mental', 'psy', 'm', 1, 12, { cat: 's', txt: 'Brise la cible (1 tour).', fx: (G, u, t) => G.weak(t, 1) });
mv('p4', 'Rayon Psy', 'psy', 'd', 1, 11, { cat: 's' });
mv('p5', 'Hypnose', 'psy', 's', 3, 0, { tg: 'foeUnit', ai: 'stun', txt: 'Sonne un héros adverse.', fx: (G, u, t) => G.stun(t) });
mv('p6', 'Drain Psychique', 'psy', 'd', 2, 14, { cat: 's', txt: 'Soigne l’attaquant des dégâts infligés.', fx: (G, u, t, d) => G.heal(u, d) });
mv('p7', 'Vague de Migraine', 'psy', 'd', 2, 6, { cat: 's', aoe: 1, txt: k => `Touche tous les héros adverses et leur applique ${k(3)} Tourment.`, fx: (G, u, t) => G.tor(t, G.sc(u, 3)) });
mv('p8', 'Emprise Totale', 'psy', 'd', 3, 22, { cat: 's', txt: k => `Applique ${k(8)} Tourment.`, fx: (G, u, t) => G.tor(t, G.sc(u, 8)) });
// Néon
mv('n0', 'Coup de Matraque', 'neon', 'm', 0, 8, { cat: 'p' });
mv('n1', 'Tir Laser', 'neon', 'd', 0, 6, { cat: 's' });
mv('n2', 'Piratage', 'neon', 's', 1, 0, { tg: 'foeUnit', ai: 'weak', txt: 'Brise un héros adverse (2 tours).', fx: (G, u, t) => G.vuln(t, 2) });
mv('n3', 'Lame Néon', 'neon', 'm', 1, 13, { cat: 's' });
mv('n4', 'Rayon Néon', 'neon', 'd', 1, 11, { cat: 's' });
mv('n5', 'Appel de Drone', 'neon', 's', 2, 0, { tg: 'none', ai: 'sum', txt: 'Invoque un Drone.', fx: (G, u) => G.sum(u.own, 'drone') });
mv('n6', 'Court-Circuit', 'neon', 'm', 2, 17, { cat: 's', pre: 1, txt: 'Retire d’abord Armure et Champ de force de la cible.', fx: (G, u, t) => G.strip(t) });
mv('n7', 'Flash Aveuglant', 'neon', 'd', 2, 8, { cat: 's', aoe: 1, txt: 'Touche tous les héros adverses.' });
mv('n8', 'Grand Final', 'neon', 'd', 3, 22, { cat: 's', txt: 'Invoque un Drone.', fx: (G, u) => G.sum(u.own, 'drone') });
// Neutre
mv('z0', 'Coup de Poing', 'neutre', 'm', 0, 8, { cat: 'p' });
mv('z1', 'Jet de Pavé', 'neutre', 'd', 0, 6, { cat: 'p' });
mv('z2', 'Cri de Guerre', 'neutre', 's', 1, 0, { tg: 'self', ai: 'upself', txt: 'Devient Survolté (2 tours).', fx: (G, u) => G.up(u, 3) });
mv('z3', 'Uppercut', 'neutre', 'm', 1, 13, { cat: 'p' });
mv('z4', 'Tir Précis', 'neutre', 'd', 1, 11, { cat: 'p' });
mv('z5', 'Premiers Soins', 'neutre', 's', 1, 0, { tg: 'allyUnit', ai: 'heal', txt: k => `Soigne ${k(10)} PV à un héros allié.`, fx: (G, u, t) => G.heal(t, G.sc(u, 10)) });
mv('z6', 'Coup Fatal', 'neutre', 'm', 2, 19, { cat: 'p' });
mv('z7', 'Tir de Barrage', 'neutre', 'd', 2, 8, { cat: 'p', aoe: 1, txt: 'Touche tous les héros adverses.' });
mv('z8', 'Tout pour le Tout', 'neutre', 'm', 3, 30, { cat: 'p', txt: k => `L’attaquant perd ${k(8)} PV.`, fx: (G, u) => G.lose(u, G.sc(u, 8)) });

/* Ordre d'apprentissage selon le rôle : o = type du héros, z = neutre, x = type secondaire.
   Les 2 premières sont connues au niveau 1, puis une nouvelle aux niveaux 5, 10, … 50. */
const ROLES = {
  C: { n: 'Cogneur', ls: 'o0 o3 z1 o2 z2 o6 x3 o5 z6 x4 o8 z8' },
  T: { n: 'Tireur', ls: 'o1 o4 z0 o2 z2 o7 x4 o5 z7 x3 o8 z8' },
  S: { n: 'Soutien', ls: 'o1 z5 o4 o5 o2 z2 x4 o7 z7 x3 o8 o6' },
  G: { n: 'Gardien', ls: 'o0 o3 z1 o5 z5 o2 x3 o6 z6 x4 o8 o7' },
};
const TKEY = { foudre: 'f', acier: 'a', psy: 'p', neon: 'n', brasier: 'b', givre: 'g', neutre: 'z' };
/* Attaque simple d'un héros à pouvoir : gratuite, de mêlée pour les Cogneurs et Gardiens, à distance pour les autres. */
const basicMove = c => TKEY[c.ty] + (c.role === 'C' || c.role === 'G' ? '0' : '1');
/* Sorte de l'attaque principale d'un héros (celle de son attaque simple) : 'm' mêlée, 'd' distance ; son picto pour l'ATQ. */
const atkK = c => (MOVES[basicMove(c)] || {}).k || 'm';
const atkIco = c => (atkK(c) === 'd' ? 'target' : 'fist');
function learnset(c) {
  if (c.pwn) return c.role === 'S' ? [] : [basicMove(c)].concat(c.pmv ? [c.pmv] : []);   // héros à pouvoir : son attaque simple, puis son pouvoir ; un Soutien n’attaque pas, son pouvoir agit seul
  if (c.ls) return c.ls;
  const own = TKEY[c.ty], cov = TKEY[c.cov];
  return ROLES[c.role].ls.split(' ').map(tok => (tok[0] === 'o' ? own : tok[0] === 'z' ? (own === 'z' ? cov : 'z') : cov) + tok[1]);
}
const knownMoves = (c, lv) => learnset(c).slice(0, movesKnown(lv));
/* Équipement automatique : l'attaque gratuite, une attaque bon marché, la plus puissante et le dernier statut appris. */
function autoMoves(c, lv) {
  const k = knownMoves(c, lv);
  if (k.length <= 4) return k;
  const val = id => { const m = MOVES[id]; return m.p * (m.t === c.ty ? 1.2 : 1) * (m.aoe ? 1.5 : 1) * (m.hits || 1); };
  const out = [k.find(id => MOVES[id].c === 0)];
  const dmg = k.filter(id => MOVES[id].k !== 's' && MOVES[id].c > 0).sort((a, b) => val(b) - val(a));
  const sts = k.filter(id => MOVES[id].k === 's').reverse();
  const add = id => { if (id && out.length < 4 && !out.includes(id)) out.push(id); };
  add(dmg.find(id => MOVES[id].c === 1)); add(dmg[0]); add(sts[0]);
  dmg.concat(sts, k).forEach(add);
  return out;
}

/* ---------- Pouvoirs des chefs (2 Énergie, une fois par tour ; k met à l'échelle du niveau du deck) ---------- */
const POWERS = {
  decharge: { n: 'Décharge', icon: 'bolt', target: 'foe', ai: 'dmg', an: l => 3 + 3 * l, text: (l, k) => `Inflige ${k(3 + 3 * l)} dégâts Foudre à une cible ennemie.`, use: (G, i, t, l, k) => G.hurt(t, k(3 + 3 * l), 'foudre') },
  renfort: { n: 'Renfort', icon: 'wall', target: 'allyUnit', ai: 'ar', text: (l, k) => `Un héros allié gagne ${k(6 + 4 * l)} Armure.`, use: (G, i, t, l, k) => G.ar(t, k(6 + 4 * l)) },
  suggestion: { n: 'Suggestion', icon: 'eye', target: 'foeUnit', ai: 'tor', text: (l, k) => `Applique ${k(2 + 5 * l)} Tourment à un héros adverse.`, use: (G, i, t, l, k) => G.tor(t, k(2 + 5 * l)) },
  drones: { n: 'Appel aux drones', icon: 'hex', ok: (G, i) => canSum(i, 'drone'), text: (l, k) => `Invoque un Drone${l > 1 ? ` avec ${k(6 * l - 6)} Armure` : ''}.`, use: (G, i, t, l, k) => { const d = G.sum(i, 'drone'); if (d && l > 1) G.ar(d, k(6 * l - 6)); } },
  rustine: { n: 'Rustine', icon: 'wall', text: (l, k) => `Gagne ${k(3 + 3 * l)} Armure.`, use: (G, i, t, l, k) => G.ar(G.chef(i), k(3 + 3 * l)) },
  neant: { n: 'Néant', icon: 'skull', ok: (G, i) => G.foes(i).length > 0, text: (l, k) => `Inflige ${k(2 + 3 * l)} dégâts à tous les héros adverses.`, use: (G, i, t, l, k) => G.foes(i).forEach(u => G.hurt(u, k(2 + 3 * l), 'neutre')) },
};

/* ---------- Chefs ---------- */
const CHEFS = Object.assign(Object.create(null), {
  fulgur: { n: 'Fulgur', f: 'foudre', pw: 'decharge', alias: 'Le vif-argent des toits', bio: 'Livreuse à vélo foudroyée par l’Onde. Depuis, elle va plus vite que ses ennuis.', art: { c: '#ffd21f', cape: '#2196e8', cowl: '#2196e8', emblem: 'bolt', ec: '#16131f', skin: '#e9b98f', grin: 1 } },
  rempart: { n: 'Rempart', f: 'acier', pw: 'renfort', alias: 'Le mur de Néo-Lutèce', bio: 'Ancien docker. Sa peau a pris la densité de l’acier, son calme aussi.', art: { w: 54, c: '#8d99ae', cape: '#ff8a3d', full: 1, hc: '#5d6778', visor: 1, eye: '#ffd21f', emblem: 'shield', ec: '#ff8a3d', mouth: 0 } },
  onirys: { n: 'Onirys', f: 'psy', pw: 'suggestion', alias: 'Celle qui lit les cauchemars', bio: 'Interne en psychiatrie. Elle entend tout ce que vous taisez.', art: { c: '#8a3ffc', cape: '#ff4fa3', hair: '#e9f7ff', maskc: '#ff4fa3', third: '#6ef3ff', emblem: 'eye', ec: '#6ef3ff', skin: '#c98f6b' } },
  reine: { n: 'La Reine Néon', f: 'neon', pw: 'drones', alias: 'La voix du Carré d’Or', bio: 'Elle diffuse ses crimes en direct, et l’audience en redemande.', art: { c: '#7b2ff7', crown: '#ffd21f', hair: '#ff4fa3', skin: '#f1cdb7', maskc: '#6ef3ff', emblem: 'crown', ec: '#ffd21f', grin: 1 } },
  casseur: { n: 'Le Casseur', pw: 'rustine', art: { w: 50, c: '#8a3b2e', mohawk: '#e8392f', skin: '#d6a27e', scar: 1 } },
  pyro: { n: 'Le Pyromane', pw: 'decharge', art: { c: '#b3541e', full: 1, hc: '#3b3b3b', visor: 1, eye: '#ff8a3d', mouth: 0 } },
  mechav: { n: 'Mécha-Vigile', pw: 'renfort', art: { k: 'mech', c: '#5f7d8c', c2: '#ffd21f', eye: '#ff5a4f' } },
  baron: { n: 'Baron Rouille', pw: 'rustine', art: { w: 54, c: '#8a4b1c', hat: '#5a2d0c', skin: '#c58b5a', eye: '#ffd21f', emblem: 'hex', ec: '#d9a05b', grin: 1 } },
  merc: { n: 'Capitaine Cordite', pw: 'decharge', art: { c: '#3f5a3a', full: 1, hc: '#2a2a2a', visor: 1, eye: '#9cff6e', mouth: 0 } },
  syncope: { n: 'Docteur Syncope', pw: 'suggestion', art: { c: '#eef2f5', skin: '#cfe0c8', eye: '#ff4fa3', grin: 1, mohawk: '#7b2ff7' } },
  jumelles: { n: 'Les Jumelles', pw: 'decharge', art: { c: '#c21f2f', hair: '#7a0f1a', maskc: '#111111', skin: '#eac3a4' } },
  soldat: { n: 'Soldat Augmenté', pw: 'renfort', art: { w: 48, c: '#2f3a45', full: 1, hc: '#39424d', visor: 1, eye: '#6ef3ff', mouth: 0 } },
  spectrec: { n: 'Le Spectre', pw: 'suggestion', art: { c: '#aebbc5', hood: '#d9e3ea', full: 1, hc: '#0b0b12', eye: '#6ef3ff', mouth: 0 } },
  executeur: { n: 'L’Exécuteur', pw: 'decharge', art: { w: 54, c: '#3a0d0d', hood: '#111111', full: 1, hc: '#111111', eye: '#ff5a4f', horns: '#555555', mouth: 0 } },
  entropie: { n: 'ENTROPIE', pw: 'neant', art: { k: 'entropie' } },
});

/* ---------- Cartes : héros (type, rôle, PV / ATQ de base, talent) et objets ---------- */
const CARDS = Object.create(null);
/* Un héros n'a qu'une stat d'attaque, l'ATQ : elle sert à toutes ses attaques, de mêlée comme à distance.
   Les fiches gardent deux nombres (am, ad) : am pour un héros dont l'attaque simple est de mêlée (Cogneur, Gardien),
   ad pour celui qui attaque à distance (Tireur, Soutien). Le héros ne garde que celui de son attaque simple. */
function hero(id, name, f, rar, cost, pv, am, ad, role, cov, art, text, o) {
  const c = CARDS[id] = Object.assign({ id, name, f, ty: f, rar, cost, pv, atq: am, role, cov, art, text, type: 'hero', kw: '' }, o || {});
  if (atkK(c) === 'd') c.atq = ad;
}
function obj(id, name, f, rar, cost, icn, text, play, o) { CARDS[id] = Object.assign({ id, name, f, rar, cost, icon: icn, text, play, type: 'obj', kw: '' }, o || {}); }
const others = (G, u) => G.allies(u.own).filter(m => m !== u);
const strongest = a => a.slice().sort((x, y) => y.atq - x.atq)[0];

// Les Survoltés
hero('coursier', 'Coursière Éclair', 'foudre', 'C', 1, 28, 10, 6, 'C', 'psy', { c: '#2196e8', hair: '#ffd21f', skin: '#f0c8a0', emblem: 'speed', ec: '#ffd21f', grin: 1 }, '', { kw: 'c' });
hero('etincelle', 'Étincelle', 'foudre', 'C', 2, 34, 6, 11, 'T', 'neon', { c: '#ffb300', hair: '#ff8a3d', maskc: '#16131f', skin: '#f6d7bd', emblem: 'bolt', ec: '#ffffff' }, k => `Entrée : inflige ${k(6)} dégâts Foudre à une cible ennemie.`, { target: 'foe', ai: 'dmg', an: 6, enter: (G, u, t) => G.hurt(t, G.sc(u, 6), 'foudre') });
hero('voltige', 'Voltigeur', 'foudre', 'C', 3, 42, 13, 7, 'C', 'acier', { c: '#6ef3ff', cape: '#ffd21f', cowl: '#16131f', skin: '#c98f6b', emblem: 'up', ec: '#16131f', grin: 1 }, '', { kw: 'c' });
hero('dynamo', 'Dynamo', 'foudre', 'R', 3, 48, 7, 11, 'T', 'acier', { w: 50, c: '#3b4a6b', full: 1, hc: '#ffd21f', visor: 1, eye: '#6ef3ff', emblem: 'hex', ec: '#ffd21f', mouth: 0 }, k => `Fin de tour : inflige ${k(4)} dégâts Foudre à un ennemi au hasard.`, { end: (G, u) => G.hurt(G.rnd(G.enemies(u.own)), G.sc(u, 4), 'foudre') });
hero('foudroyeur', 'Foudroyeur', 'foudre', 'R', 4, 50, 8, 14, 'T', 'psy', { w: 48, c: '#16131f', cape: '#ffd21f', hood: '#16131f', eye: '#ffd21f', skin: '#8d5a3c', emblem: 'bolt', ec: '#ffd21f' }, k => `Entrée : inflige ${k(10)} dégâts Foudre à un héros adverse.`, { target: 'foeUnit', ai: 'dmg', an: 10, enter: (G, u, t) => G.hurt(t, G.sc(u, 10), 'foudre') });
hero('ohm', 'Miss Ohm', 'foudre', 'R', 2, 34, 9, 8, 'C', 'neon', { c: '#ffffff', hair: '#2196e8', skin: '#e9b98f', maskc: '#ffd21f', emblem: 'echo', ec: '#2196e8', grin: 1 }, 'Frappe : gagne +1 ATQ.', { hit: (G, u) => G.stat(u, 1) });
hero('tempete', 'Capitaine Tempête', 'foudre', 'E', 5, 58, 13, 9, 'C', 'acier', { w: 50, c: '#2196e8', cape: '#ffffff', cowl: '#ffd21f', skin: '#d6a27e', emblem: 'star', ec: '#ffd21f', scar: 1 }, '', { kw: 'd' });
hero('zenith', 'Zénith', 'foudre', 'L', 6, 66, 10, 15, 'T', 'psy', { w: 46, c: '#fff9cf', cape: '#ffd21f', hair: '#ffffff', crown: '#ffd21f', eye: '#6ef3ff', skin: '#f0c8a0', emblem: 'bolt', ec: '#ffb300', third: '#6ef3ff' }, k => `Entrée : inflige ${k(6)} dégâts Foudre à tous les ennemis.`, { kw: 'c', enter: (G, u) => G.enemies(u.own).forEach(t => G.hurt(t, G.sc(u, 6), 'foudre')) });
obj('arc', 'Arc Voltaïque', 'foudre', 'C', 2, 'bolt', k => `Inflige ${k(16)} dégâts Foudre à une cible ennemie.`, (G, k, t) => G.hurt(t, k(16), 'foudre'), { target: 'foe', ai: 'dmg', an: 16 });
obj('survolt', 'Survoltage', 'foudre', 'R', 1, 'speed', () => 'À votre prochain tour : +2 Énergie.', (G, k, t, i) => { B.p[i].ne = (B.p[i].ne || 0) + 2; ev('txt', 'c' + i, '+2 Énergie au prochain tour', 'buff'); }, { ai: 'ne' });   // on paie 1 maintenant pour 2 au tour suivant

// La Garde d'Acier
hero('recrue', 'Recrue Blindée', 'acier', 'C', 1, 30, 7, 6, 'G', 'foudre', { w: 46, c: '#8d99ae', full: 1, hc: '#aab4c4', visor: 1, eye: '#16131f', emblem: 'shield', ec: '#ff8a3d', mouth: 0 }, '', { kw: 'g' });
hero('forgeron', 'Forgeronne', 'acier', 'C', 2, 32, 9, 6, 'C', 'neon', { w: 46, c: '#5d4a3a', hair: '#3b2a1e', skin: '#c98f6b', emblem: 'flame', ec: '#ff8a3d', scar: 1 }, k => `Entrée : un autre héros allié gagne ${k(10)} Armure.`, { target: 'allyUnit', ai: 'ar', enter: (G, u, t) => G.ar(t, G.sc(u, 10)) });
hero('bouclier', 'Porte-Bouclier', 'acier', 'C', 3, 46, 10, 7, 'G', 'psy', { w: 52, c: '#5d6778', cape: '#8d99ae', full: 1, hc: '#5d6778', cyclops: 1, eye: '#ff8a3d', emblem: 'wall', ec: '#ffd21f', mouth: 0 }, '', { kw: 'g' });
hero('sentinelle', 'Sentinelle', 'acier', 'R', 4, 52, 11, 8, 'G', 'foudre', { w: 52, c: '#ff8a3d', full: 1, hc: '#8d99ae', visor: 1, eye: '#ffd21f', horns: '#5d6778', emblem: 'shield', ec: '#ffffff', mouth: 0 }, k => `Entrée : votre chef gagne ${k(8)} Armure.`, { kw: 'g', enter: (G, u) => G.ar(G.chef(u.own), G.sc(u, 8)) });
hero('enclume', 'Enclume', 'acier', 'R', 3, 44, 11, 6, 'C', 'neon', { w: 54, c: '#3d404a', skin: '#8d5a3c', mohawk: '#ff8a3d', emblem: 'fist', ec: '#ff8a3d' }, k => `Fin de tour : un autre de vos héros, au hasard, gagne ${k(5)} Armure.`, { end: (G, u) => { const m = G.rnd(others(G, u)); if (m) G.ar(m, G.sc(u, 5)); } });
hero('medic', 'Infirmière de Combat', 'acier', 'R', 2, 32, 5, 9, 'S', 'psy', { c: '#ffffff', hair: '#ff8a3d', skin: '#f6d7bd', emblem: 'plus', ec: '#e8392f', grin: 1 }, k => `Fin de tour : soigne ${k(6)} PV à votre allié le plus blessé.`, { end: (G, u) => { const m = G.allies(u.own).concat([G.chef(u.own)]).sort((a, b) => (b.maxHp - b.hp) - (a.maxHp - a.hp))[0]; G.heal(m, G.sc(u, 6)); } });
hero('titan', 'Titan de Chrome', 'acier', 'E', 6, 80, 15, 10, 'G', 'foudre', { k: 'mech', c: '#aab4c4', c2: '#ff8a3d', eye: '#ffd21f' }, '', { kw: 'gs' });
hero('atlas', 'Atlas', 'acier', 'L', 7, 88, 16, 11, 'G', 'psy', { w: 56, c: '#8d99ae', cape: '#e8392f', full: 1, hc: '#aab4c4', visor: 1, eye: '#ff8a3d', crown: '#ffd21f', emblem: 'star', ec: '#ffd21f', mouth: 0 }, k => `Entrée : vos autres héros gagnent ${k(12)} Armure.`, { kw: 'g', enter: (G, u) => others(G, u).forEach(m => G.ar(m, G.sc(u, 12))) });
obj('plastron', 'Plastron', 'acier', 'C', 1, 'shield', k => `Votre chef ou un héros allié gagne ${k(12)} Armure.`, (G, k, t) => G.ar(t, k(12)), { target: 'ally', ai: 'ar' });
obj('rivets', 'Pluie de Rivets', 'acier', 'R', 3, 'wall', k => `Inflige ${k(10)} dégâts Acier à tous les héros adverses.`, (G, k, t, i) => G.foes(i).forEach(u => G.hurt(u, k(10), 'acier')), { aiok: (G, i) => G.foes(i).length >= 2 });

// Le Cercle Onirique
hero('apprentie', 'Apprentie Télépathe', 'psy', 'C', 1, 26, 5, 10, 'T', 'neon', { c: '#b98cff', hair: '#ff4fa3', skin: '#f0c8a0', emblem: 'eye', ec: '#ffffff', grin: 1 }, 'Entrée : Brise un héros adverse (2 tours).', { target: 'foeUnit', ai: 'weak', enter: (G, u, t) => G.weak(t, 2) });
hero('marchand', 'Marchand de Sable', 'psy', 'C', 3, 42, 8, 11, 'S', 'foudre', { w: 44, c: '#3a2a6b', hood: '#5a3fa8', skin: '#e9c3a5', eye: '#ffd21f', emblem: 'hourglass', ec: '#ffd21f' }, 'Entrée : Sonne un héros adverse.', { target: 'foeUnit', ai: 'stun', enter: (G, u, t) => G.stun(t) });
hero('oracle', 'Oracle', 'psy', 'C', 2, 32, 5, 10, 'S', 'acier', { c: '#6ef3ff', hair: '#ffffff', skin: '#8d5a3c', third: '#ff4fa3', emblem: 'star', ec: '#8a3ffc' }, 'Entrée : piochez 1 carte.', { enter: (G, u) => G.draw(u.own, 1) });
hero('cauchemar', 'Cauchemar Ambulant', 'psy', 'R', 3, 44, 12, 7, 'C', 'neon', { w: 48, c: '#1d0d33', full: 1, hc: '#0b0b12', eye: '#ff4fa3', horns: '#8a3ffc', emblem: 'skull', ec: '#ff4fa3', grin: 1 }, k => `Frappe : applique ${k(6)} Tourment au héros frappé.`, { hit: (G, u, t) => { if (t && !t.isChef) G.tor(t, G.sc(u, 6)); } });
hero('miroir', 'Dame Miroir', 'psy', 'R', 4, 50, 7, 11, 'T', 'acier', { c: '#d9e3ea', cape: '#6ef3ff', hair: '#b98cff', maskc: '#ffffff', skin: '#f6d7bd', emblem: 'hex', ec: '#6ef3ff' }, '', { kw: 's' });
hero('insomnie', 'Insomnie', 'psy', 'R', 2, 34, 6, 9, 'T', 'foudre', { c: '#23232e', hair: '#8a3ffc', skin: '#cfe0c8', eye: '#ff4fa3', emblem: 'eye', ec: '#ff4fa3' }, 'Fin de tour : Brise le héros adverse le plus dangereux qui n’a pas encore de statut (1 tour).', { end: (G, u) => { const f = strongest(G.foes(u.own).filter(x => !NEG.some(s => x[s]))); if (f) G.weak(f, 1); } });
hero('hypno', 'Hypnotiseur', 'psy', 'R', 5, 54, 8, 12, 'S', 'neon', { w: 44, c: '#8a3ffc', hat: '#16131f', skin: '#d6a27e', cyclops: 1, eye: '#6ef3ff', emblem: 'echo', ec: '#6ef3ff', mouth: 0 }, 'Entrée : renvoie un héros adverse dans la main de son chef.', { target: 'foeUnit', ai: 'bounce', enter: (G, u, t) => G.bounce(t) });
hero('morphee', 'Morphée', 'psy', 'L', 7, 76, 9, 15, 'T', 'foudre', { w: 48, c: '#3a2a6b', cape: '#b98cff', hair: '#e9f7ff', skin: '#c3cfc7', crown: '#6ef3ff', third: '#ffd21f', eye: '#6ef3ff', emblem: 'star', ec: '#ffd21f' }, 'Entrée : Sonne tous les héros adverses.', { enter: (G, u) => G.foes(u.own).forEach(f => G.stun(f)) });
obj('migraine', 'Migraine', 'psy', 'C', 1, 'spiral', k => `Applique ${k(12)} Tourment à un héros adverse.`, (G, k, t) => G.tor(t, k(12)), { target: 'foeUnit', ai: 'tor' });
obj('emprise', 'Emprise', 'psy', 'E', 4, 'eye', () => 'Prenez le contrôle d’un héros adverse à la moitié de ses PV ou moins.', (G, k, t, i) => G.steal(t, i), { target: 'foeUnit', tf: t => t.hp * 2 <= t.maxHp, ai: 'steal' });

// Le Syndicat Néon
hero('drone', 'Drone', 'neon', 'T', 1, 12, 5, 4, 'C', 'neutre', { k: 'drone', c: '#ff4fa3', eye: '#6ef3ff' }, '', { ls: ['n0', 'n1'] });
hero('voyou', 'Voyou des Docks', 'neon', 'C', 1, 24, 10, 6, 'C', 'acier', { c: '#51607f', hood: '#2d3550', eye: '#ffd21f', skin: '#c99a78' }, k => `Dernier mot : inflige ${k(5)} dégâts au chef adverse.`, { death: (G, u) => G.hurt(G.chef(1 - u.own), G.sc(u, 5), 'neutre') });
hero('hackeuse', 'Hackeuse', 'neon', 'C', 2, 28, 6, 9, 'T', 'foudre', { c: '#23232e', hood: '#23232e', eye: '#6ef3ff', skin: '#e9c3a5' }, 'Entrée : invoque un Drone.', { enter: (G, u) => G.sum(u.own, 'drone') });
hero('casseur', 'Casseur', 'neon', 'C', 3, 42, 11, 6, 'C', 'acier', { w: 50, c: '#8a3b2e', mohawk: '#e8392f', skin: '#d6a27e', scar: 1 }, 'Dernier mot : invoque un Drone.', { death: (G, u) => G.sum(u.own, 'drone') });
hero('pyro', 'Pyromane', 'neon', 'R', 3, 44, 7, 11, 'T', 'foudre', { c: '#b3541e', full: 1, hc: '#3b3b3b', visor: 1, eye: '#ff8a3d', mouth: 0 }, k => `Entrée : inflige ${k(5)} dégâts à tous les autres héros.`, { enter: (G, u) => G.all().forEach(x => { if (x !== u) G.hurt(x, G.sc(u, 5), 'neutre'); }) });
hero('mecha', 'Mécha-Vigile', 'neon', 'R', 5, 62, 12, 8, 'G', 'acier', { k: 'mech', c: '#5f7d8c', c2: '#ffd21f', eye: '#ff5a4f' }, 'Dernier mot : invoque 2 Drones.', { kw: 'g', death: (G, u) => { G.sum(u.own, 'drone'); G.sum(u.own, 'drone'); } });
hero('sniper', 'Tireur d’Élite', 'neon', 'R', 4, 36, 6, 14, 'T', 'psy', { c: '#4b4f5c', full: 1, hc: '#17171c', cyclops: 1, eye: '#ff5a4f', mouth: 0 }, k => `Entrée : inflige ${k(12)} dégâts Néon à une cible ennemie.`, { target: 'foe', ai: 'dmg', an: 12, enter: (G, u, t) => G.hurt(t, G.sc(u, 12), 'neon') });
hero('fossoyeur', 'Le Fossoyeur', 'neon', 'E', 4, 50, 11, 8, 'C', 'psy', { w: 46, c: '#3d3a4a', hat: '#1d1d1d', skin: '#c3cfc7', eye: '#9cff6e' }, k => `Quand un autre de vos héros est mis K.O. : +2 ATQ et soigne ${k(8)} PV.`, { mate: (G, u) => { G.stat(u, 2); G.heal(u, G.sc(u, 8)); } });
hero('baronr', 'Baron Rouille', 'neon', 'L', 6, 74, 14, 9, 'C', 'acier', { w: 54, c: '#8a4b1c', hat: '#5a2d0c', skin: '#c58b5a', eye: '#ffd21f', emblem: 'hex', ec: '#d9a05b', grin: 1 }, 'Entrée : vos autres héros deviennent Survoltés (2 tours), puis invoque un Drone.', { enter: (G, u) => { others(G, u).forEach(m => G.up(m, 2)); G.sum(u.own, 'drone'); } });
obj('essaim', 'Essaim', 'neon', 'C', 2, 'hex', () => 'Invoque 2 Drones.', (G, k, t, i) => { G.sum(i, 'drone'); G.sum(i, 'drone'); }, { aiok: (G, i) => canSum(i, 'drone') });
obj('potdevin', 'Pot-de-vin', 'neon', 'R', 0, 'coin', () => 'Gagnez 2 Énergie ce tour.', (G, k, t, i) => G.energy(i, 2));

// Mercenaires et gadgets (toutes factions)
hero('mercenaire', 'Mercenaire', 'neutre', 'C', 3, 44, 10, 9, 'C', 'foudre', { c: '#3f5a3a', full: 1, hc: '#2a2a2a', visor: 1, eye: '#9cff6e', mouth: 0 }, '', { kw: 's' });
hero('chimere', 'Chimère de Labo', 'neutre', 'R', 5, 62, 13, 6, 'C', 'psy', { k: 'beast', c: '#3fae6a', c2: '#2a6b45', eye: '#ffd21f' }, k => `Frappe : gagne +2 ATQ et soigne ${k(6)} PV.`, { hit: (G, u) => { G.stat(u, 2); G.heal(u, G.sc(u, 6)); } });
hero('spectre', 'Spectre', 'neutre', 'E', 4, 38, 13, 9, 'C', 'neon', { c: '#aebbc5', hood: '#d9e3ea', full: 1, hc: '#0b0b12', eye: '#6ef3ff', mouth: 0 }, '', { kw: 'cs' });
obj('grappin', 'Grappin', 'neutre', 'C', 2, 'blade', () => 'Piochez 2 cartes.', (G, k, t, i) => G.draw(i, 2), { aiok: (G, i) => G.handSize(i) <= 5 });
obj('serum', 'Sérum', 'neutre', 'C', 1, 'plus', k => `Soigne ${k(22)} PV à votre chef ou à un héros allié.`, (G, k, t) => G.heal(t, k(22)), { target: 'ally', ai: 'heal' });
obj('grenade', 'Grenade', 'neutre', 'C', 3, 'flame', k => `Inflige ${k(20)} dégâts à un héros adverse.`, (G, k, t) => G.hurt(t, k(20), 'neutre'), { target: 'foeUnit', ai: 'dmg', an: 20 });
obj('remontant', 'Remontant', 'neutre', 'C', 1, 'heart', k => `Retire Sonné, Tourment et Brisé d’un héros allié, et le soigne de ${k(10)} PV.`, (G, k, t) => { G.cleanse(t); G.heal(t, k(10)); }, { target: 'allyUnit', ai: 'cleanse' });
obj('gants', 'Gants de Choc', 'neutre', 'C', 2, 'fist', () => 'Équipement : un héros allié gagne définitivement +3 ATQ.', (G, k, t) => G.stat(t, 3), { target: 'allyUnit', ai: 'eqm' });
obj('lunette', 'Lunette de Visée', 'neutre', 'C', 2, 'target', () => 'Équipement : un héros allié gagne définitivement +3 ATQ.', (G, k, t) => G.stat(t, 3), { target: 'allyUnit', ai: 'eqd' });
obj('gilet', 'Gilet Renforcé', 'neutre', 'R', 2, 'wall', k => `Équipement : un héros allié gagne +${k(15)} PV max.`, (G, k, t) => G.hpmax(t, k(15)), { target: 'allyUnit', ai: 'ar' });
obj('fumigene', 'Fumigène', 'neutre', 'R', 2, 'wave', () => 'Sonne un héros adverse.', (G, k, t) => G.stun(t), { target: 'foeUnit', ai: 'stun' });
obj('reacteur', 'Réacteur Expérimental', 'neutre', 'E', 3, 'hex', () => '+1 Énergie maximale. Piochez 1 carte.', (G, k, t, i) => { G.emax(i, 1); G.draw(i, 1); }, { aiok: (G, i) => G.emaxOf(i) < 8 });
obj('omega', 'Catalyseur Oméga', 'neutre', 'L', 5, 'star', k => `Tous vos héros deviennent Survoltés (2 tours) et gagnent ${k(10)} Armure.`, (G, k, t, i) => G.allies(i).forEach(u => { G.up(u, 2); G.ar(u, k(10)); }), { aiok: (G, i) => G.allies(i).length >= 2 });

/* ---------- Saisons : chaque mois, une carte par faction ---------- */
const SEASONS = [
  { key: '2026-12', n: 'Nuit Blanche', cards: ['aurore', 'bonhomme', 'voleuse', 'guirlande'] },
  { key: '2027-01', n: 'Bonnes Résolutions', cards: ['recordwoman', 'coach', 'amnesie', 'receleur'] },
  { key: '2027-02', n: 'Court-Jus', cards: ['fusible', 'vaillant', 'cupidon', 'contrebande'] },
  { key: '2027-03', n: 'Giboulées', cards: ['giboulee', 'paratonnerre', 'somnambule', 'demolisseur'] },
  { key: '2027-04', n: 'Poisson d’Avril', cards: ['farceuse', 'poissonavril'] },
  { key: '2027-05', n: 'Sous Tension', cards: ['apex', 'forteresse', 'reveur', 'matrice'] },
];
hero('aurore', 'Aurore', 'foudre', 'R', 3, 40, 7, 11, 'T', 'psy', { c: '#19b99a', cape: '#b98cff', hair: '#6ef3ff', skin: '#f6d7bd', emblem: 'star', ec: '#ffffff', grin: 1 }, k => `Entrée : inflige ${k(5)} dégâts Foudre à tous les héros adverses.`, { enter: (G, u) => G.foes(u.own).forEach(f => G.hurt(f, G.sc(u, 5), 'foudre')) });
hero('bonhomme', 'Bonhomme de Fer', 'acier', 'R', 2, 44, 4, 4, 'G', 'neon', { w: 52, c: '#eef2f5', full: 1, hc: '#ffffff', eye: '#16131f', hat: '#16131f', emblem: 'hex', ec: '#ff8a3d', grin: 1 }, 'Fin de tour : gagne +2 ATQ.', { kw: 'g', end: (G, u) => G.stat(u, 2) });
hero('voleuse', 'Voleuse de Rêves', 'psy', 'E', 4, 50, 11, 9, 'C', 'neon', { c: '#16131f', cape: '#8a3ffc', hood: '#16131f', maskc: '#b98cff', skin: '#e9b98f', emblem: 'eye', ec: '#b98cff', grin: 1 }, 'Entrée : copie une carte au hasard de la main adverse.', { enter: (G, u) => G.copyHand(u.own) });
hero('guirlande', 'Drone Guirlande', 'neon', 'C', 2, 22, 7, 7, 'T', 'foudre', { k: 'drone', c: '#19b99a', c2: '#e8392f', eye: '#ffd21f' }, k => `Dernier mot : inflige ${k(10)} dégâts à un ennemi au hasard.`, { death: (G, u) => G.hurt(G.rnd(G.enemies(u.own)), G.sc(u, 10), 'neutre') });
hero('recordwoman', 'Recordwoman', 'foudre', 'E', 4, 46, 12, 8, 'C', 'neon', { c: '#e8392f', hair: '#16131f', skin: '#8d5a3c', maskc: '#ffd21f', emblem: 'speed', ec: '#ffd21f', grin: 1 }, 'Frappe : piochez 1 carte.', { kw: 'c', hit: (G, u) => G.draw(u.own, 1) });
hero('coach', 'Le Coach', 'acier', 'R', 3, 46, 8, 6, 'S', 'foudre', { w: 50, c: '#e8392f', skin: '#d6a27e', hair: '#3b2a1e', emblem: 'up', ec: '#ffffff' }, k => `Fin de tour : un autre de vos héros gagne +1 ATQ et ${k(4)} Armure.`, { end: (G, u) => { const m = G.rnd(others(G, u)); if (m) { G.stat(m, 1); G.ar(m, G.sc(u, 4)); } } });
obj('amnesie', 'Amnésie', 'psy', 'R', 2, 'question', () => 'Un héros adverse perd son talent et ses mots-clés.', (G, k, t) => G.mute(t), { target: 'foeUnit', ai: 'stun' });
hero('receleur', 'Receleur', 'neon', 'R', 2, 32, 9, 7, 'C', 'psy', { c: '#5a2d0c', hat: '#23232e', skin: '#e9c3a5', eye: '#ffd21f', emblem: 'coin', ec: '#ffd21f', grin: 1 }, 'Entrée : gagnez 1 Énergie ce tour.', { enter: (G, u) => G.energy(u.own, 1) });
hero('fusible', 'Fusible', 'foudre', 'C', 1, 22, 10, 6, 'C', 'acier', { c: '#ffd21f', full: 1, hc: '#16131f', cyclops: 1, eye: '#ffd21f', emblem: 'bolt', ec: '#16131f', mouth: 0 }, k => `Dernier mot : inflige ${k(10)} dégâts Foudre à un héros adverse au hasard.`, { death: (G, u) => G.hurt(G.rnd(G.foes(u.own)), G.sc(u, 10), 'foudre') });
hero('vaillant', 'Cœur Vaillant', 'acier', 'E', 5, 70, 12, 7, 'G', 'psy', { w: 52, c: '#e8392f', cape: '#ffffff', full: 1, hc: '#aab4c4', visor: 1, eye: '#e8392f', emblem: 'heart', ec: '#ffffff', mouth: 0 }, k => `Entrée : soigne ${k(15)} PV à votre chef.`, { kw: 'g', enter: (G, u) => G.heal(G.chef(u.own), G.sc(u, 15)) });
hero('cupidon', 'Cupidon Noir', 'psy', 'E', 4, 44, 8, 12, 'T', 'foudre', { c: '#16131f', cape: '#ff4fa3', hair: '#ff4fa3', skin: '#f6d7bd', maskc: '#16131f', emblem: 'heart', ec: '#ff4fa3', grin: 1 }, 'Entrée : un héros adverse devient Brisé (3 tours).', { target: 'foeUnit', ai: 'vuln', enter: (G, u, t) => G.vuln(t, 3) });
obj('contrebande', 'Contrebande', 'neon', 'R', 2, 'lock', k => `Piochez 3 cartes. Votre chef perd ${k(6)} PV.`, (G, k, t, i) => { G.draw(i, 3); G.lose(G.chef(i), k(6)); }, { aiok: (G, i) => G.handSize(i) <= 4 && G.chef(i).hp > 30 });
obj('giboulee', 'Giboulée', 'foudre', 'E', 4, 'wave', k => `Inflige 6 fois ${k(5)} dégâts Foudre, répartis au hasard entre les ennemis.`, (G, k, t, i) => { for (let j = 0; j < 6; j++) G.hurt(G.rnd(G.enemies(i)), k(5), 'foudre'); });
hero('paratonnerre', 'Paratonnerre', 'acier', 'R', 3, 50, 7, 6, 'G', 'foudre', { w: 50, c: '#5d6778', full: 1, hc: '#8d99ae', cyclops: 1, eye: '#6ef3ff', horns: '#ffd21f', emblem: 'bolt', ec: '#6ef3ff', mouth: 0 }, '', { kw: 'gs' });
hero('somnambule', 'Somnambule', 'psy', 'C', 2, 46, 11, 8, 'C', 'acier', { c: '#b98cff', hair: '#3a2a6b', skin: '#e9c3a5', eye: '#3a2a6b', emblem: 'hourglass', ec: '#3a2a6b', mouth: 0 }, 'Entrée : il arrive Sonné.', { enter: (G, u) => G.stun(u) });
hero('demolisseur', 'Démolisseur', 'neon', 'E', 5, 58, 14, 7, 'C', 'acier', { w: 54, c: '#ffb300', full: 1, hc: '#23232e', visor: 1, eye: '#ffb300', emblem: 'fist', ec: '#16131f', mouth: 0 }, k => `Entrée : retire Garde, Armure et Champ de force d’un héros adverse, puis lui inflige ${k(10)} dégâts.`, { target: 'foeUnit', ai: 'dmg', an: 10, enter: (G, u, t) => { G.strip(t, 1); G.hurt(t, G.sc(u, 10), 'neon'); } });
hero('farceuse', 'Farceuse', 'foudre', 'R', 2, 32, 9, 8, 'C', 'neon', { c: '#19b99a', hair: '#e8392f', skin: '#f0c8a0', maskc: '#ffd21f', emblem: 'echo', ec: '#ffd21f', grin: 1 }, k => `Frappe : inflige aussi ${k(3)} dégâts au chef adverse.`, { hit: (G, u) => G.hurt(G.chef(1 - u.own), G.sc(u, 3), 'neutre') });
hero('armurier', 'Armurier', 'acier', 'C', 2, 36, 8, 6, 'S', 'neon', { w: 48, c: '#5d6778', skin: '#8d5a3c', hair: '#aab4c4', emblem: 'wall', ec: '#ff8a3d' }, k => `Entrée : votre chef gagne ${k(8)} Armure.`, { enter: (G, u) => G.ar(G.chef(u.own), G.sc(u, 8)) });
obj('poissonavril', 'Poisson d’Avril', 'psy', 'E', 4, 'question', () => 'Transforme un héros adverse en Poisson, minuscule et sans talent.', (G, k, t) => G.morph(t, 'poisson'), { target: 'foeUnit', ai: 'steal' });
hero('poisson', 'Poisson', 'neutre', 'T', 1, 14, 4, 4, 'C', 'psy', { k: 'beast', c: '#6ef3ff', c2: '#2196e8', eye: '#ffffff' }, '', { ls: ['z0', 'z1'] });
hero('clown', 'Clown Triste', 'neon', 'R', 3, 38, 10, 8, 'C', 'psy', { c: '#ffffff', hair: '#e8392f', skin: '#ffffff', eye: '#2196e8', emblem: 'star', ec: '#e8392f' }, k => `Entrée : vos Drones gagnent +3 ATQ et ${k(8)} Armure.`, { enter: (G, u) => G.allies(u.own).forEach(m => { if (m.id === 'drone') { G.stat(m, 3); G.ar(m, G.sc(u, 8)); } }) });
hero('apex', 'Apex', 'foudre', 'L', 7, 76, 16, 10, 'C', 'acier', { w: 50, c: '#16131f', cape: '#6ef3ff', cowl: '#6ef3ff', skin: '#c98f6b', eye: '#ffd21f', emblem: 'bolt', ec: '#6ef3ff', crown: '#ffd21f' }, '', { kw: 'cd' });
hero('forteresse', 'Forteresse Mobile', 'acier', 'L', 8, 110, 12, 10, 'G', 'neon', { k: 'mech', c: '#5d6778', c2: '#e8392f', eye: '#ffd21f' }, k => `Fin de tour : votre chef gagne ${k(8)} Armure.`, { kw: 'g', end: (G, u) => G.ar(G.chef(u.own), G.sc(u, 8)) });
hero('reveur', 'Le Rêveur', 'psy', 'L', 6, 66, 8, 14, 'S', 'acier', { w: 46, c: '#e9f7ff', cape: '#8a3ffc', hair: '#8a3ffc', skin: '#c98f6b', third: '#ffd21f', eye: '#8a3ffc', emblem: 'star', ec: '#8a3ffc', mouth: 0 }, 'Fin de tour : Sonne un héros adverse au hasard.', { end: (G, u) => { const f = G.rnd(G.foes(u.own)); if (f) G.stun(f); } });
hero('matrice', 'La Matrice', 'neon', 'L', 6, 62, 9, 12, 'S', 'foudre', { k: 'mech', c: '#7b2ff7', c2: '#ff4fa3', eye: '#6ef3ff' }, 'Fin de tour : invoque un Drone.', { end: (G, u) => G.sum(u.own, 'drone') });
SEASONS.forEach(s => s.cards.forEach(id => { CARDS[id].season = s.key; }));
/* Types secondaires : chaque faction mêle plusieurs types, pour que le duel se joue héros contre héros. */
Object.entries({ dynamo: 'acier', ohm: 'psy', forgeron: 'foudre', medic: 'psy', enclume: 'neon', titan: 'neon', insomnie: 'neon', miroir: 'acier', voyou: 'acier', casseur: 'acier', pyro: 'foudre', fossoyeur: 'psy', baronr: 'acier', guirlande: 'foudre', demolisseur: 'acier', clown: 'psy' })
  .forEach(([id, ty]) => { const c = CARDS[id]; if (c.cov === ty) c.cov = c.f; c.ty = ty; });

/* ---------- Decks ---------- */
const D = s => s.split(' ').flatMap(x => { const p = x.split('*'); return Array(+(p[1] || 1)).fill(p[0]); });
const STARTER = {
  foudre: D('coursier*2 etincelle*2 voltige*2 ohm*2 dynamo*2 foudroyeur*2 arc*2 survolt*2 mercenaire*2 grenade serum'),
  acier: D('recrue*2 forgeron*2 bouclier*2 sentinelle*2 enclume*2 medic*2 plastron*2 rivets*2 mercenaire*2 grenade serum'),
  psy: D('apprentie*2 oracle*2 marchand*2 cauchemar*2 miroir*2 insomnie*2 hypno*2 migraine*2 mercenaire*2 fumigene serum'),
  neon: D('voyou*2 hackeuse*2 casseur*2 pyro*2 mecha*2 sniper*2 essaim*2 potdevin*2 mercenaire*2 grenade serum'),
};
const PRESET = {
  foudre: D('coursier*2 etincelle*2 voltige*2 ohm*2 dynamo*2 foudroyeur*2 tempete zenith arc*2 survolt*2 grenade spectre'),
  acier: D('recrue*2 forgeron*2 bouclier*2 sentinelle*2 enclume*2 medic*2 titan atlas plastron*2 rivets*2 chimere serum'),
  psy: D('apprentie*2 oracle*2 marchand*2 cauchemar*2 miroir*2 insomnie*2 hypno*2 morphee migraine*2 emprise fumigene*2'),
  neon: D('voyou*2 hackeuse*2 casseur*2 pyro*2 mecha*2 sniper*2 fossoyeur baronr essaim*2 potdevin*2 grenade chimere'),
};

/* ---------- Histoire : douze adversaires, trois chapitres (lv = niveau de leurs héros) ---------- */
const ACTS = [
  { n: 'Les Docks de Fer', intro: 'Minuit. Les grues grincent et la pègre décharge sa marchandise. Quelqu’un doit s’en mêler.' },
  { n: 'Le Carré d’Or', intro: 'Sous les néons du centre-ville, les mercenaires de la Reine font la loi.' },
  { n: 'La Tour Zéro', intro: 'Tout en haut, Entropie aspire l’Onde. Dernier étage, dernière partie.' },
];
const STORY = [
  { id: 's1', ch: 1, chef: 'casseur', hp: 38, lv: 1, plv: 1, say: '« T’es perdu, le déguisé ? »', deck: D('voyou*2 hackeuse*2 casseur*2 essaim*2 mercenaire*2 recrue*2 coursier*2 grappin*2 gants*2 serum*2'), rw: { b: 1, sh: 30 } },
  { id: 's2', ch: 1, chef: 'pyro', hp: 50, lv: 2, plv: 1, say: '« Ça sent le roussi, non ? »', deck: D('voyou*2 pyro*2 etincelle*2 voltige*2 casseur*2 arc*2 grenade*2 hackeuse*2 dynamo sniper grappin*2'), rw: { b: 1, sh: 30 } },
  { id: 's3', ch: 1, chef: 'mechav', hp: 68, lv: 3, plv: 1, say: '« VIOLATION DE PÉRIMÈTRE. NEUTRALISATION. »', deck: D('recrue*2 bouclier*2 forgeron*2 hackeuse*2 mecha*2 essaim*2 sentinelle plastron*2 mercenaire*2 enclume grenade*2'), rw: { b: 1, sh: 40 } },
  { id: 's4', ch: 1, chef: 'baron', hp: 80, lv: 4, plv: 1, boss: 1, say: '« Cette ville est à moi, rivet par rivet. »', deck: D('voyou*2 hackeuse*2 casseur*2 pyro mecha*2 sniper*2 fossoyeur essaim*2 potdevin*2 grenade*2 chimere mercenaire'), rw: { b: 2, sh: 80 } },
  { id: 's5', ch: 2, chef: 'merc', hp: 75, lv: 5, plv: 2, say: '« Rien de personnel. On me paie à l’heure. »', deck: D('coursier*2 etincelle*2 voltige*2 ohm*2 foudroyeur*2 tempete arc*2 survolt*2 mercenaire*2 spectre grenade*2'), rw: { b: 1, sh: 50 } },
  { id: 's6', ch: 2, chef: 'syncope', hp: 80, lv: 6, plv: 2, say: '« Détendez-vous. Ça ne fera mal qu’un instant. »', deck: D('apprentie*2 oracle*2 marchand*2 cauchemar*2 miroir*2 insomnie*2 hypno migraine*2 fumigene*2 serum*2 emprise'), rw: { b: 1, sh: 50 } },
  { id: 's7', ch: 2, chef: 'jumelles', hp: 85, lv: 8, plv: 2, say: '« À deux contre un, c’est tellement plus drôle. »', deck: D('coursier*2 voltige*2 ohm*2 dynamo*2 foudroyeur*2 tempete*2 spectre*2 survolt*2 arc*2 zenith grappin'), rw: { b: 1, sh: 60 } },
  { id: 's8', ch: 2, chef: 'reine', hp: 100, lv: 9, plv: 2, boss: 1, say: '« Souris, mon chou. Tu passes en direct. »', deck: D('hackeuse*2 casseur*2 pyro*2 mecha*2 sniper*2 fossoyeur*2 baronr essaim*2 potdevin*2 grenade*2 chimere'), rw: { b: 2, sh: 120 } },
  { id: 's9', ch: 3, chef: 'soldat', hp: 75, lv: 10, plv: 2, say: '« Ordre reçu. Cible verrouillée. »', deck: D('recrue*2 forgeron*2 bouclier*2 sentinelle*2 enclume*2 medic*2 titan atlas plastron*2 rivets*2 omega chimere'), rw: { b: 1, sh: 70 } },
  { id: 's10', ch: 3, chef: 'spectrec', hp: 75, lv: 12, plv: 2, say: '« Tu dors déjà. Tu ne le sais pas encore. »', deck: D('apprentie*2 marchand*2 oracle*2 cauchemar*2 miroir*2 hypno*2 morphee migraine*2 emprise*2 fumigene*2 spectre'), rw: { b: 1, sh: 70 } },
  { id: 's11', ch: 3, chef: 'executeur', hp: 100, lv: 13, plv: 2, say: '« La sentence est déjà rendue. »', deck: D('voyou*2 coursier*2 sniper*2 foudroyeur*2 tempete*2 chimere*2 titan zenith mecha*2 grenade*2 spectre*2'), rw: { b: 1, sh: 80 } },
  { id: 's12', ch: 3, chef: 'entropie', hp: 140, lv: 16, plv: 2, boss: 1, say: '« Tout s’éteint. Même toi. »', deck: D('voyou*2 recrue*2 morphee atlas zenith baronr titan*2 hypno*2 tempete*2 fossoyeur*2 chimere*2 grenade*2'), rw: { b: 3, sh: 200 } },
];
/* v323 (demande de l'utilisateur) : le terrain et l'événement de manche 4 de chaque partie de l'Histoire, choisis d'après le chapitre et l'adversaire. */
const STORY_TE = {
  s1: 'gare renforts', s2: 'raffinerie canicule', s3: 'bunker projecteurs', s4: 'pont debris', s5: 'marche marche', s6: 'labo brouillard', s7: 'ruelle sursaut', s8: 'stade projecteurs',
  s9: 'bunker alerte', s10: 'metro brouillard', s11: 'toits debris', s12: 'antenne panne', s13: 'raffinerie canicule', s14: 'pont brouillard', s15: 'tempete canicule', s16: 'gare panne',
  s17: 'stade projecteurs', s18: 'stade alerte', s19: 'stade surtension', s20: 'stade panne', s21: 'jardin brouillard', s22: 'jardin adrenaline', s23: 'jardin renforts', s24: 'jardin alerte',
  s25: 'toits projecteurs', s26: 'toits alerte', s27: 'tempete surtension', s28: 'toits champ', s29: 'metro renforts', s30: 'labo brouillard', s31: 'metro panne', s32: 'labo renforts',
  s33: 'antenne brouillard', s34: 'antenne surtension', s35: 'tempete alerte', s36: 'bunker debris', s37: 'tempete canicule', s38: 'raffinerie debris', s39: 'tempete brouillard', s40: 'bunker sursaut',
  s41: 'labo panne', s42: 'bunker brouillard', s43: 'labo projecteurs', s44: 'labo champ', s45: 'centrale surtension', s46: 'pont champ', s47: 'raffinerie canicule', s48: 'ruelle renforts',
  s49: 'centrale alerte', s50: 'marche sursaut', s51: 'metro panne', s52: 'centrale brouillard', s53: 'antenne champ', s54: 'antenne surtension', s55: 'antenne sursaut', s56: 'toits debris',
  s57: 'centrale adrenaline', s58: 'ruelle debris', s59: 'antenne panne', s60: 'centrale surtension', s61: 'ruelle renforts', s62: 'jardin alerte', s63: 'raffinerie champ', s64: 'labo sursaut',
  s65: 'pont marche', s66: 'toits debris', s67: 'pont brouillard', s68: 'antenne projecteurs',
};
const CHEF_HP = 80;

/* ---------- Quêtes : Volts (XP d'entraînement), boosters, niveaux de pouvoir des chefs ---------- */
const QUESTS = [
  { id: 'w1', n: 'Baptême du feu', d: 'Remporte 1 partie.', k: 'wins', g: 1, sh: 30 },
  { id: 'w5', n: 'Tour de chauffe', d: 'Remporte 5 parties.', k: 'wins', g: 5, sh: 60, b: 1 },
  { id: 'w20', n: 'Vétéran', d: 'Remporte 20 parties.', k: 'wins', g: 20, sh: 150, b: 2 },
  { id: 'w50', n: 'Légende urbaine', d: 'Remporte 50 parties.', k: 'wins', g: 50, sh: 300, b: 3 },
  { id: 'f2', n: 'Avis de tempête', d: 'Remporte 5 parties avec les Survoltés.', k: 'wins_foudre', g: 5, plv: 'fulgur', sh: 40 },
  { id: 'f3', n: 'L’œil du cyclone', d: 'Remporte 15 parties avec les Survoltés.', k: 'wins_foudre', g: 15, plv: 'fulgur', sh: 80 },
  { id: 'a2', n: 'Mur porteur', d: 'Remporte 5 parties avec la Garde d’Acier.', k: 'wins_acier', g: 5, plv: 'rempart', sh: 40 },
  { id: 'a3', n: 'Inébranlable', d: 'Remporte 15 parties avec la Garde d’Acier.', k: 'wins_acier', g: 15, plv: 'rempart', sh: 80 },
  { id: 'p2', n: 'Mauvais rêves', d: 'Remporte 5 parties avec le Cercle Onirique.', k: 'wins_psy', g: 5, plv: 'onirys', sh: 40 },
  { id: 'p3', n: 'Folie douce', d: 'Remporte 15 parties avec le Cercle Onirique.', k: 'wins_psy', g: 15, plv: 'onirys', sh: 80 },
  { id: 'n2', n: 'Affaires louches', d: 'Remporte 5 parties avec le Syndicat Néon.', k: 'wins_neon', g: 5, plv: 'reine', sh: 40, f: 'neon' },
  { id: 'n3', n: 'Prime time', d: 'Remporte 15 parties avec le Syndicat Néon.', k: 'wins_neon', g: 15, plv: 'reine', sh: 80, f: 'neon' },
  { id: 'h50', n: 'Meneur d’équipe', d: 'Joue 50 héros.', k: 'play_hero', g: 50, sh: 50 },
  { id: 'o30', n: 'Apprenti sorcier', d: 'Joue 30 sorts.', k: 'play_obj', g: 30, sh: 50 },
  { id: 'm100', n: 'Centrale électrique', d: 'Marque 1 000 points au total, au décompte final de tes parties.', k: 'chpts', g: 1000, sh: 50 },   // v177 : quêtes du mode Charge
  { id: 'se25', n: 'Écrasement', d: 'Gagne 5 parties avec au moins le double des points de l’adversaire.', k: 'crush', g: 5, sh: 60, b: 1 },
  { id: 'pw25', n: 'Toujours en mouvement', d: 'Déplace 25 fois un héros Mobile.', k: 'mobmv', g: 25, sh: 50 },
  { id: 'k60', n: 'Grand ménage', d: 'Détruis 60 héros adverses.', k: 'kills', g: 60, sh: 80 },
  { id: 'st4', n: 'Les Docks sont libres', d: 'Bats le Baron Rouille.', k: 'story:s4', g: 1, sh: 60, b: 1 },
  { id: 'st8', n: 'Coupure de courant', d: 'Bats la Reine Néon.', k: 'story:s8', g: 1, sh: 100, b: 1 },
  { id: 'st12', n: 'Néo-Lutèce respire', d: 'Bats Entropie.', k: 'story:s12', g: 1, sh: 200, b: 2 },
  { id: 'd3', n: 'Sparring', d: 'Dispute 3 duels.', k: 'duels', g: 3, sh: 50 },
  { id: 'dw5', n: 'Champion de l’arène', d: 'Remporte 5 duels.', k: 'duelwins', g: 5, sh: 100, b: 1 },
  { id: 'c40', n: 'Collectionneur', d: 'Possède 40 cartes différentes.', k: 'col', g: 40, sh: 80 },
  { id: 'c60', n: 'Conservateur', d: 'Possède 60 cartes différentes.', k: 'col', g: 60, sh: 150, b: 2 },
  { id: 'l5', n: 'Premier déclic', d: 'Amène un héros au niveau 5.', k: 'maxlv', g: 5, sh: 40 },
  { id: 'l10', n: 'Poulain', d: 'Amène un héros au niveau 10.', k: 'maxlv', g: 10, sh: 80, b: 1 },
  { id: 'l25', n: 'Tête d’affiche', d: 'Amène un héros au niveau 25.', k: 'maxlv', g: 25, sh: 200, b: 2 },
  { id: 'l50', n: 'Au sommet', d: 'Amène un héros au niveau 50.', k: 'maxlv', g: 50, sh: 500, b: 3 },
];
const DAILY = { g: 2, sh: 40, d: 'Remporte 2 parties aujourd’hui.' };   // ancienne quête du jour (v190 et avant), gardée pour les sauvegardes
/* v191 : quêtes journalières (nouvelles chaque jour à minuit) et hebdomadaires (chaque lundi). Elles rapportent les Ohms. */
const DAILYQ = [
  { id: 'dq_win', n: 'Victoires du jour', d: 'Remporte 2 parties aujourd’hui.', k: 'wins', g: 2, sh: 40, oh: 3 },
  { id: 'dq_play', n: 'Échauffement', d: 'Dispute 3 parties aujourd’hui.', k: 'games', g: 3, sh: 25, oh: 2 },
  { id: 'dq_spell', n: 'Sorts du jour', d: 'Joue 5 sorts aujourd’hui.', k: 'play_obj', g: 5, sh: 25, oh: 2 },
];
const WEEKLYQ = [
  { id: 'wq_win', n: 'Semaine de feu', d: 'Remporte 10 parties cette semaine.', k: 'wins', g: 10, sh: 150, oh: 8, b: 1 },
  { id: 'wq_pts', n: 'Haute tension', d: 'Marque 300 points cette semaine, au décompte final de tes parties.', k: 'chpts', g: 300, sh: 100, oh: 5 },
  { id: 'wq_hero', n: 'Recruteur', d: 'Joue 40 héros cette semaine.', k: 'play_hero', g: 40, sh: 100, oh: 5 },
];
/* v191 : les Ohms, la monnaie de résistance : une partie d'épreuve ou une patrouille de nuit en coûte. */
/* v192 (demande de l'utilisateur) : ils se rechargent seuls, 1 par heure jusqu'au plafond, pour qu'un joueur de 5 minutes par jour progresse ;
   les quêtes et l'achat en Volts peuvent dépasser le plafond. */
const OHM = { start: 10, cap: 10, hour: 3600000, trial: 2, patrol: 4, buy: [[1, 10], [5, 45]] };   // buy : [Ohms, prix en Volts]
const ONO = ['PAF !', 'VLAN !', 'BOUM !', 'CRAC !', 'TCHAK !', 'BING !', 'ZBAM !'];
