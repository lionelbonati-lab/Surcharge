'use strict';
/* ============ Extension « Échos » : 16 héros, 8 objets, chapitres 16 et 17 ============ */
const onlyHero = t => t && !t.isChef;

/* ---------- Héros ---------- */
// Les Survoltés
hero('arcvolt', 'Arc-Volt', 'foudre', 'R', 3, 40, 7, 11, 'T', 'givre', { c: '#2196e8', c2: '#ffd21f', hair: '#16131f', skin: '#c98f6b', visor: 1, eye: '#ffd21f', emblem: 'bolt', ec: '#ffd21f' },
  k => `Frappe : inflige ${k(4)} dégâts Foudre à un autre héros adverse.`, { hit: (G, u, t) => { const o = G.foes(u.own).find(x => x !== t); if (o) G.hurt(o, G.sc(u, 4), 'foudre'); } });
hero('tempestaire', 'Tempestaire', 'foudre', 'E', 6, 64, 10, 16, 'T', 'acier', { w: 48, c: '#5b6577', cape: '#2196e8', hair: '#30d5c8', hs: 'braids', skin: '#8d5a3c', eye: '#6ef3ff', emblem: 'bolt', ec: '#6ef3ff', scar: 1 },
  k => `Entrée : inflige ${k(6)} dégâts Foudre à tous les héros adverses.`, { enter: (G, u) => G.foes(u.own).forEach(f => G.hurt(f, G.sc(u, 6), 'foudre')) });
// La Garde d'Acier
hero('ferrailleur', 'Ferrailleur', 'acier', 'C', 2, 36, 8, 5, 'C', 'psy', { c: '#8a6a4a', hat: '#5d6778', skin: '#d6a27e', emblem: 'fist', ec: '#ff8a3d' },
  k => `Dernier souffle : votre chef gagne ${k(8)} Armure.`, { death: (G, u) => G.ar(G.chef(u.own), G.sc(u, 8)) });
hero('forteresse', 'Forteresse Vivante', 'acier', 'E', 6, 90, 10, 5, 'G', 'brasier', { w: 56, c: '#5d6778', full: 1, hc: '#8d99ae', visor: 1, eye: '#ff8a3d', emblem: 'wall', ec: '#ff8a3d', mouth: 0 },
  k => `Fin de tour : vos héros gagnent ${k(3)} Armure.`, { kw: 'g', end: (G, u) => G.allies(u.own).forEach(m => G.ar(m, G.sc(u, 3))) });
// Le Cercle Onirique
hero('somnambule', 'Somnambule', 'psy', 'C', 2, 30, 5, 9, 'T', 'neon', { c: '#e9e2cf', hood: '#5a3fa8', skin: '#c3cfc7', eye: '#b98cff', emblem: 'spiral', ec: '#5a3fa8' },
  'Frappe : Brise la cible (1 tour).', { hit: (G, u, t) => { if (onlyHero(t)) G.weak(t, 1); } });
hero('tisseuse', 'Tisseuse de Rêves', 'psy', 'L', 7, 76, 9, 15, 'S', 'acier', { w: 46, c: '#2a1050', cape: '#b98cff', hair: '#e9e2cf', skin: '#d9e3ea', third: '#ff4fd8', eye: '#ff4fd8', emblem: 'eye', ec: '#ff4fd8', crown: '#b98cff' },
  k => `${PASSIF}les héros adverses ont −${k(3)} ATQ. Fin de tour : ${k(4)} Tourment à chaque héros adverse.`, { aura: { fatq: -3 }, end: (G, u) => G.foes(u.own).forEach(f => G.tor(f, G.sc(u, 4))) });
// Le Syndicat Néon
hero('pirate', 'Pirate des Ondes', 'neon', 'R', 3, 34, 8, 9, 'T', 'givre', { c: '#16131f', hair: '#6ef3ff', maskc: '#ff4fa3', skin: '#a8704e', emblem: 'wave', ec: '#6ef3ff', hs: 'swept' },
  'Entrée : pioche une carte.', { enter: (G, u) => G.draw(u.own, 1) });
hero('essaim', 'Reine de l’Essaim', 'neon', 'E', 5, 52, 8, 10, 'S', 'brasier', { c: '#2a1050', hood: '#ff4fa3', skin: '#c3cfc7', visor: 1, eye: '#6ef3ff', emblem: 'hex', ec: '#ff4fa3' },
  'Fin de tour : invoque un Drone s’il reste de la place.', { end: (G, u) => G.sum(u.own, 'drone') });
// Les Incendiaires
hero('cracheur', 'Cracheur de Feu', 'brasier', 'C', 2, 32, 9, 6, 'C', 'givre', { c: '#8a2a0a', hair: '#16131f', skin: '#d6a27e', emblem: 'flame', ec: '#ffb300', mohawk: '#ff5a36' },
  k => `Frappe : inflige ${k(3)} Brûlure.`, { hit: (G, u, t) => { if (onlyHero(t)) G.brn(t, G.sc(u, 3)); } });
hero('phenix', 'Phénix', 'brasier', 'L', 7, 70, 15, 12, 'C', 'givre', { w: 50, c: '#ff5a36', cape: '#ffb300', hair: '#ffd21f', skin: '#f1cdb7', eye: '#ffd21f', emblem: 'flame', ec: '#ffd21f', crown: '#ffb300', hs: 'spiky' },
  k => `Célérité. Dernier souffle : inflige ${k(10)} dégâts Brasier à tous les héros adverses.`, { kw: 'c', death: (G, u) => G.foes(u.own).forEach(f => G.hurt(f, G.sc(u, 10), 'brasier')) });
// Le Front Polaire
hero('sentinellegel', 'Sentinelle du Gel', 'givre', 'C', 2, 40, 6, 6, 'G', 'brasier', { w: 50, c: '#bfefff', hood: '#2196e8', skin: '#e9c3a5', eye: '#2196e8', emblem: 'snow', ec: '#2196e8' },
  'Entrée : gèle un héros adverse (1 tour).', { kw: 'g', target: 'foeUnit', ai: 'frz', enter: (G, u, t) => G.frz(t, 1) });
hero('reineglace', 'Reine des Glaces', 'givre', 'E', 6, 70, 9, 14, 'S', 'brasier', { c: '#e9f7ff', cape: '#5ad1ff', hair: '#ffffff', skin: '#d9e3ea', eye: '#2196e8', emblem: 'snow', ec: '#5ad1ff', crown: '#bfefff', hs: 'long' },
  k => `${PASSIF}les héros adverses ont −${k(2)} ATQ et −${k(2)} TIR. Entrée : gèle tous les héros adverses.`, { aura: { fatq: -2, ftir: -2 }, enter: (G, u) => G.foes(u.own).forEach(f => G.frz(f, 1)) });
// La Meute Sauvage
hero('hyene', 'Hyène Rieuse', 'meute', 'C', 1, 22, 8, 3, 'C', 'psy', { k: 'beast', c: '#c9a46a', c2: '#5a3a22', eye: '#ff5a36' }, '', { kw: 'c', ty: 'neutre' });
hero('mammouth', 'Mammouth Laineux', 'meute', 'E', 6, 96, 13, 4, 'G', 'brasier', { k: 'beast', c: '#6b4a2b', c2: '#e9e2cf', eye: '#5ad1ff' },
  k => `Quand un allié tombe : gagne +${k(3)} ATQ et ${k(5)} Armure.`, { kw: 'g', ty: 'givre', mate: (G, m) => { G.stat(m, G.sc(m, 3), 0); G.ar(m, G.sc(m, 5)); } });
// L'Ordre de l’Aube
hero('ange', 'Ange Gardien', 'celeste', 'C', 2, 34, 5, 8, 'S', 'psy', { c: '#ffffff', hair: '#ffd21f', skin: '#e9c3a5', eye: '#2196e8', emblem: 'shield', ec: '#7fd6ff', cape: '#7fd6ff' },
  'Entrée : un héros allié gagne Champ de force.', { ty: 'acier', target: 'allyUnit', ai: 'shield', enter: (G, u, t) => G.kw(t, 's') });
hero('jugement', 'Juge de l’Aube', 'celeste', 'E', 5, 56, 12, 12, 'T', 'psy', { w: 46, c: '#ffe9a8', cape: '#ffffff', hat: '#ffd21f', skin: '#8d5a3c', eye: '#ffd21f', emblem: 'star', ec: '#ffb300' },
  k => `Frappe : soigne ${k(6)} PV à vos héros.`, { ty: 'foudre', hit: (G, u) => G.allies(u.own).forEach(m => G.heal(m, G.sc(u, 6))) });

/* ---------- Objets ---------- */
const many = n => (G, i) => G.foes(i).length >= n;
obj('orage', 'Orage Soudain', 'foudre', 'R', 4, 'bolt', k => `Inflige ${k(8)} dégâts Foudre à tous les héros adverses.`, (G, k, t, i) => G.foes(i).forEach(f => G.hurt(f, k(8), 'foudre')), { aiok: many(2) });
obj('blindage', 'Blindage', 'acier', 'C', 2, 'wall', k => `Un héros allié gagne ${k(12)} Armure.`, (G, k, t) => G.ar(t, k(12)), { target: 'allyUnit', ai: 'ar' });
obj('cauchemareveille', 'Cauchemar Éveillé', 'psy', 'R', 3, 'skull', k => `Inflige ${k(10)} Tourment à un héros adverse.`, (G, k, t) => G.tor(t, k(10)), { target: 'foeUnit', ai: 'tor' });
obj('surtension', 'Surtension', 'neon', 'C', 1, 'bolt', () => 'Un héros allié devient Survolté (2 tours).', (G, k, t) => G.up(t, 2), { target: 'allyUnit', ai: 'up' });
obj('napalm', 'Napalm', 'brasier', 'R', 3, 'flame', k => `Inflige ${k(5)} Brûlure à tous les héros adverses.`, (G, k, t, i) => G.foes(i).forEach(f => G.brn(f, k(5))), { aiok: many(2) });
obj('blizzard', 'Blizzard', 'givre', 'E', 5, 'snow', k => `Gèle tous les héros adverses et leur inflige ${k(6)} dégâts Givre.`, (G, k, t, i) => G.foes(i).forEach(f => { G.hurt(f, k(6), 'givre'); G.frz(f, 1); }), { aiok: many(2) });
obj('hurlelune', 'Hurlement Lunaire', 'meute', 'C', 2, 'wave', k => `Vos héros gagnent +${k(2)} ATQ.`, (G, k, t, i) => G.allies(i).forEach(u => G.stat(u, k(2), 0)), { ex: 1, aiok: (G, i) => G.allies(i).length >= 2 });
obj('aube', 'Lumière de l’Aube', 'celeste', 'R', 3, 'plus', k => `Soigne ${k(10)} PV à vos héros et retire leurs effets négatifs.`, (G, k, t, i) => G.allies(i).forEach(u => { G.cleanse(u); G.heal(u, k(10)); }), { ex: 1, aiok: (G, i) => G.allies(i).length >= 2 });

/* ---------- Chapitres 16 et 17 : les Échos ---------- */
const ECHOS = [
  // Chapitre 16 · Les Échos
  ['echo', 'L’Écho', 'suggestion', ['psy', 'neon'], '« Je répète tout ce que tu fais. En mieux. »', { c: '#2a1050', full: 1, hc: '#b98cff', visor: 1, eye: '#ffffff', emblem: 'wave', ec: '#ffffff', mouth: 0 }],
  ['traqueuse', 'La Traqueuse', 'renfort', ['meute', 'foudre'], '« J’ai suivi ta trace depuis la forêt. »', { c: '#3f5a3a', hood: '#24401f', skin: '#a8704e', eye: '#ffd21f', maskc: '#16131f', emblem: 'target', ec: '#ffd21f' }],
  ['forgeur', 'Le Forgeur d’Âmes', 'rustine', ['acier', 'brasier'], '« Chaque héros brisé me donne une nouvelle armure. »', { w: 54, c: '#3d404a', cape: '#8a2a0a', skin: '#8d5a3c', hat: '#16131f', eye: '#ff5a36', emblem: 'fist', ec: '#ff5a36', scar: 1 }],
  ['archiviste', 'L’Archiviste', 'neant', ['psy', 'celeste', 'givre'], '« J’ai écrit ta défaite. Il ne reste qu’à la lire. »', { w: 52, c: '#16131f', cape: '#ffd21f', hood: '#2a1050', skin: '#d9e3ea', third: '#ffd21f', eye: '#ffd21f', emblem: 'eye', ec: '#ffd21f' }],
  // Chapitre 17 · Le Dernier Rivage
  ['corsaire', 'La Corsaire', 'drones', ['neon', 'givre'], '« Ce rivage est à moi. Les vagues aussi. »', { c: '#1f6f8b', hat: '#16131f', hair: '#e8392f', skin: '#c98f6b', eye: '#6ef3ff', emblem: 'wave', ec: '#ffd21f', hs: 'ponytail' }],
  ['colosse', 'Le Colosse de Sel', 'rustine', ['acier', 'meute', 'givre'], '« Je suis la falaise. Brise-toi contre moi. »', { w: 58, c: '#e9e2cf', full: 1, hc: '#bfc7d1', visor: 1, eye: '#2196e8', emblem: 'wall', ec: '#2196e8', mouth: 0 }],
  ['sirene', 'La Sirène Noire', 'suggestion', ['psy', 'brasier', 'celeste'], '« Écoute ma voix… et oublie qui tu es. »', { c: '#16131f', hair: '#2a1050', skin: '#a8c3a0', eye: '#ff4fd8', maskc: '#ff4fd8', emblem: 'spiral', ec: '#ff4fd8', hs: 'long' }],
  ['phare', 'Le Gardien du Phare', 'neant', ['foudre', 'acier', 'psy', 'neon', 'brasier', 'givre', 'meute', 'celeste'], '« La lumière du phare guide les Échos. Éteins-la si tu peux. »', { w: 56, c: '#ffffff', cape: '#e8392f', full: 1, hc: '#16131f', crown: '#ffd21f', eye: '#ffd21f', emblem: 'star', ec: '#e8392f', mouth: 0 }],
];
const ECHO_ACTS = [
  ['Les Échos', 'L’Onde est vaincue, mais ses échos rôdent encore. Des visages connus reviennent, changés, et parlent avec sa voix.'],
  ['Le Dernier Rivage', 'Les Échos fuient vers la mer. Sur une côte battue par les vents, un phare s’allume pour les appeler tous.'],
];
ECHOS.forEach(([key, n, pw, , , art]) => { CHEFS['v_' + key] = { n, pw, art: Object.assign({ id: key }, art) }; });
ECHO_ACTS.forEach(([n, intro]) => ACTS.push({ n, intro }));
/* Réglés au simulateur (deck de départ, niveau 50) : de 55 % à 40 % de victoires. */
const ECHO_HP = [215, 270, 470, 260, 240, 290, 290, 300];
const ECHO_SEED = [977, 1030, 1083, 265, 101, 1242, 1295, 347], ECHO_TIER = [.85, .85, .85, .8, .8, .85, .85, .8];
ECHOS.forEach(([key, , , facs, say], j) => {
  const ch = 16 + Math.floor(j / 4), boss = j % 4 === 3;
  const rw = { b: boss ? 4 : 2, sh: 400 + j * 15 + (boss ? 250 : 0) };
  if (j === 3) rw.c = ['tisseuse'];
  if (j === 7) rw.c = ['phenix'];
  STORY.push({ id: 's' + (61 + j), ch, chef: 'v_' + key, hp: ECHO_HP[j], lv: 50, plv: 3, boss: boss ? 1 : 0, say,
    art: artMin(['egide', 'couronne', 'amulette', 'orbe', 'grimoire', 'etendard', 'cape', 'gantelet'][j], j < 4 ? 'E' : 'L'), deck: storyDeck(facs, ECHO_SEED[j], ECHO_TIER[j]), rw });
});

QUESTS.push(
  { id: 'st64', n: 'Silence des Échos', d: 'Bats l’Archiviste (fin du chapitre 16).', k: 'story:s64', g: 1, sh: 700, b: 5 },
  { id: 'st68', n: 'Phare éteint', d: 'Bats le Gardien du Phare (fin du chapitre 17).', k: 'story:s68', g: 1, sh: 900, b: 6 },
);
