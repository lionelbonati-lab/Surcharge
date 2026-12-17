'use strict';
/* ============ Extension « Arcanes » : 16 héros (deux par faction) et 11 sorts ============ */
const heroOnly = t => t && !t.isChef;

/* ---------- Héros ---------- */
// Les Survoltés
hero('etincelante', 'Étincelante', 'foudre', 'C', 2, 30, 6, 9, 'T', 'givre', { c: '#ffd21f', c2: '#2196e8', hair: '#e9f7ff', skin: '#e9b98f', emblem: 'bolt', ec: '#2196e8', hs: 'bob' },
  k => `Entrée : inflige ${k(4)} dégâts Foudre à un héros adverse au hasard.`, { enter: (G, u) => { const t = G.rnd(G.foes(u.own)); if (t) G.hurt(t, G.sc(u, 4), 'foudre'); } });
hero('magnetar', 'Magnétar', 'foudre', 'E', 5, 54, 9, 13, 'S', 'acier', { w: 46, c: '#16131f', cape: '#ffd21f', hair: '#2196e8', skin: '#8d5a3c', eye: '#ffd21f', emblem: 'echo', ec: '#ffd21f', hs: 'spiky' },
  k => `Fin de tour : un autre héros allié au hasard gagne +${k(3)} ATQ et devient Survolté.`, { end: (G, u) => { const m = G.rnd(G.allies(u.own).filter(x => x !== u)); if (m) { G.stat(m, G.sc(u, 3)); G.up(m, 2); } } });
// La Garde d'Acier
hero('soudeuse', 'Soudeuse', 'acier', 'C', 2, 34, 6, 6, 'S', 'brasier', { c: '#5d6778', c2: '#ff8a3d', hair: '#3b2a1e', skin: '#d6a27e', visor: 1, eye: '#ff8a3d', emblem: 'wall', ec: '#ff8a3d', hs: 'ponytail' },
  k => `Entrée : un héros allié gagne ${k(10)} Armure.`, { target: 'allyUnit', ai: 'ar', enter: (G, u, t) => G.ar(t, G.sc(u, 10)) });
hero('blindor', 'Blindor', 'acier', 'R', 4, 64, 9, 4, 'G', 'psy', { w: 54, c: '#8d99ae', full: 1, hc: '#5d6778', visor: 1, eye: '#6ef3ff', emblem: 'shield', ec: '#6ef3ff', mouth: 0 },
  k => `Quand un allié tombe : votre chef gagne ${k(8)} Armure.`, { kw: 'g', mate: (G, m) => G.ar(G.chef(m.own), G.sc(m, 8)) });
// Le Cercle Onirique
hero('mentaliste', 'Mentaliste', 'psy', 'R', 3, 38, 6, 11, 'T', 'neon', { c: '#2a1050', cape: '#b98cff', hair: '#16131f', skin: '#c98f6b', third: '#ff4fd8', eye: '#b98cff', emblem: 'eye', ec: '#ff4fd8', hs: 'swept' },
  'Frappe : si la cible a du Tourment, elle est Sonnée.', { hit: (G, u, t) => { if (heroOnly(t) && t.tor > 0) G.stun(t); } });
hero('sibylle', 'Sibylle', 'psy', 'E', 6, 60, 8, 15, 'S', 'acier', { w: 46, c: '#8a3ffc', hood: '#2a1050', skin: '#e9c3a5', eye: '#ff4fd8', emblem: 'spiral', ec: '#ff4fd8' },
  k => `Entrée : Brise tous les héros adverses (2 tours) et leur inflige ${k(4)} dégâts Psy.`, { enter: (G, u) => G.foes(u.own).forEach(f => { G.weak(f, 2); G.hurt(f, G.sc(u, 4), 'psy'); }) });
// Le Syndicat Néon
hero('coureuse', 'Coureuse Néon', 'neon', 'C', 2, 28, 9, 6, 'C', 'givre', { c: '#16131f', c2: '#ff4fa3', hair: '#6ef3ff', skin: '#a8704e', emblem: 'speed', ec: '#ff4fa3', hs: 'spiky' }, '', { kw: 'c' });
hero('hacktiviste', 'Hacktiviste', 'neon', 'R', 3, 36, 5, 11, 'T', 'psy', { c: '#2a2a35', hood: '#16131f', skin: '#c3cfc7', maskc: '#6ef3ff', eye: '#6ef3ff', emblem: 'hex', ec: '#6ef3ff' },
  'Frappe : efface le talent de la cible.', { hit: (G, u, t) => { if (heroOnly(t)) G.mute(t); } });
// Les Incendiaires
hero('pyromane', 'Pyromane', 'brasier', 'C', 2, 30, 9, 5, 'C', 'givre', { c: '#3b2a1e', c2: '#ff5a36', hair: '#e8392f', skin: '#f0c8a0', emblem: 'flame', ec: '#ffb300', scar: 1 },
  k => `Dernier souffle : inflige ${k(3)} Brûlure à tous les héros adverses.`, { death: (G, u) => G.foes(u.own).forEach(f => G.brn(f, G.sc(u, 3))) });
hero('magma', 'Mâchefer', 'brasier', 'E', 6, 88, 11, 5, 'G', 'givre', { k: 'mech', c: '#3b2a1e', c2: '#ff5a36', eye: '#ffb300' },
  k => `Fin de tour : inflige ${k(3)} Brûlure à chaque héros adverse.`, { kw: 'g', end: (G, u) => G.foes(u.own).forEach(f => G.brn(f, G.sc(u, 3))) });
// Le Front Polaire
hero('lamegivre', 'Lame de Givre', 'givre', 'C', 2, 32, 9, 5, 'C', 'brasier', { c: '#e9f7ff', c2: '#2196e8', hair: '#ffffff', skin: '#d9e3ea', eye: '#5ad1ff', emblem: 'snow', ec: '#2196e8', hs: 'long' },
  k => `Frappe : la cible perd ${k(2)} ATQ.`, { hit: (G, u, t) => { if (heroOnly(t)) G.stat(t, -G.sc(u, 2)); } });
hero('hiverneur', 'Seigneur de l’Hiver', 'givre', 'L', 7, 78, 10, 16, 'T', 'brasier', { w: 52, c: '#1f3f6b', cape: '#bfefff', hair: '#ffffff', skin: '#bcd7e6', crown: '#5ad1ff', eye: '#5ad1ff', emblem: 'snow', ec: '#bfefff', hs: 'swept' },
  k => `Frappe : gèle la cible (1 tour). Fin de tour : inflige ${k(5)} dégâts Givre à chaque héros adverse gelé.`, { hit: (G, u, t) => { if (heroOnly(t)) G.frz(t, 1); }, end: (G, u) => G.foes(u.own).filter(f => f.frz > 0).forEach(f => G.hurt(f, G.sc(u, 5), 'givre')) });
// La Meute Sauvage
hero('chacal', 'Chacal', 'meute', 'C', 1, 20, 7, 3, 'C', 'psy', { k: 'beast', c: '#b8925a', c2: '#5a3a22', eye: '#ffd21f' },
  k => `Frappe : gagne +${k(1)} ATQ.`, { kw: 'c', ty: 'neutre', hit: (G, u) => G.stat(u, G.sc(u, 1)) });
hero('lycan', 'Lycanthrope', 'meute', 'E', 5, 58, 12, 5, 'C', 'acier', { w: 50, c: '#3b2a1e', cape: '#5a3a22', hair: '#5a5a66', skin: '#a8704e', eye: '#ffd21f', emblem: 'fist', ec: '#ffd21f', scar: 1, hs: 'spiky' },
  '', { kw: 'd', ty: 'brasier' });
// L'Ordre de l’Aube
hero('templier', 'Templier', 'celeste', 'R', 3, 48, 8, 6, 'G', 'psy', { w: 50, c: '#ffffff', cape: '#e8392f', full: 1, hc: '#e9e2cf', visor: 1, eye: '#ffd21f', emblem: 'shield', ec: '#e8392f', mouth: 0 },
  k => `Entrée : soigne ${k(10)} PV à votre chef.`, { kw: 'g', ty: 'acier', enter: (G, u) => G.heal(G.chef(u.own), G.sc(u, 10)) });
hero('valkyrie', 'Valkyrie', 'celeste', 'L', 7, 72, 15, 10, 'C', 'acier', { w: 48, c: '#e9e2cf', cape: '#7fd6ff', hair: '#ffd76a', skin: '#f0c8a0', eye: '#7fd6ff', emblem: 'star', ec: '#ffd21f', crown: '#ffd21f', hs: 'long' },
  'Dernier souffle : vos héros gagnent Champ de force.', { kw: 'c', ty: 'foudre', death: (G, u) => G.allies(u.own).forEach(m => G.kw(m, 's')) });
// Mercenaires
hero('chasseurprime', 'Chasseur de Primes', 'neutre', 'R', 3, 36, 7, 10, 'T', 'neon', { c: '#5d4a3a', hat: '#3b2a1e', skin: '#c98f6b', emblem: 'target', ec: '#ffd21f', scar: 1 },
  k => `Entrée : inflige ${k(9)} dégâts à un héros adverse.`, { target: 'foeUnit', ai: 'dmg', an: 9, enter: (G, u, t) => G.hurt(t, G.sc(u, 9), 'neutre') });

/* ---------- Sorts ---------- */
const several = n => (G, i) => G.foes(i).length >= n;
obj('chaineeclair', 'Chaîne d’Éclairs', 'foudre', 'R', 3, 'bolt', k => `Inflige ${k(8)} dégâts Foudre à un héros adverse, puis ${k(5)} à un autre au hasard.`,
  (G, k, t, i) => { G.hurt(t, k(8), 'foudre'); const o = G.rnd(G.foes(i).filter(x => x !== t)); if (o) G.hurt(o, k(5), 'foudre'); }, { target: 'foeUnit', ai: 'dmg', an: 8 });
obj('aimantation', 'Aimantation', 'acier', 'C', 2, 'shield', k => `Vos héros gagnent ${k(6)} Armure.`, (G, k, t, i) => G.allies(i).forEach(u => G.ar(u, k(6))), { aiok: (G, i) => G.allies(i).length >= 2 });
obj('troumemoire', 'Trou de Mémoire', 'psy', 'C', 2, 'spiral', () => 'Sonne un héros adverse.', (G, k, t) => G.stun(t), { target: 'foeUnit', ai: 'stun' });
obj('piratage', 'Piratage', 'neon', 'R', 3, 'hex', k => `Efface le talent d’un héros adverse, lui retire ses protections et lui inflige ${k(9)} dégâts Néon.`, (G, k, t) => { G.mute(t); G.strip(t); G.hurt(t, k(9), 'neon'); }, { target: 'foeUnit', ai: 'stun' });
obj('pluiecendres', 'Pluie de Cendres', 'brasier', 'E', 5, 'flame', k => `Inflige ${k(6)} dégâts Brasier et ${k(4)} Brûlure à tous les héros adverses.`, (G, k, t, i) => G.foes(i).forEach(f => { G.hurt(f, k(6), 'brasier'); G.brn(f, k(4)); }), { aiok: several(2) });
obj('morsurefroid', 'Morsure du Froid', 'givre', 'R', 3, 'snow', k => `Inflige ${k(9)} dégâts Givre à un héros adverse et le gèle (1 tour).`, (G, k, t) => { G.hurt(t, k(9), 'givre'); G.frz(t, 1); }, { target: 'foeUnit', ai: 'dmg', an: 9 });
obj('odeursang', 'Odeur du Sang', 'meute', 'C', 1, 'fist', k => `Un héros allié gagne +${k(3)} ATQ et Célérité.`, (G, k, t) => { G.stat(t, k(3)); G.kw(t, 'c'); }, { target: 'allyUnit', ai: 'up' });
obj('gracedivine', 'Grâce Divine', 'celeste', 'R', 3, 'plus', k => `Soigne ${k(22)} PV à votre chef et lui donne ${k(10)} Armure.`, (G, k, t, i) => { G.heal(G.chef(i), k(22)); G.ar(G.chef(i), k(10)); }, { aiok: (G, i) => G.chef(i).hp < G.chef(i).maxHp * 0.7 });
obj('kitsurvie', 'Kit de Survie', 'neutre', 'C', 1, 'plus', k => `Soigne ${k(14)} PV à un héros allié.`, (G, k, t) => G.heal(t, k(14)), { target: 'allyUnit', ai: 'heal' });
obj('leurre', 'Leurre Holographique', 'neutre', 'C', 2, 'eye', () => 'Invoque un Drone avec Garde.', (G, k, t, i) => { const d = G.sum(i, 'drone'); if (d) G.kw(d, 'g'); }, { aiok: (G, i) => canSum(i, 'drone') });
obj('frappeorbitale', 'Frappe Orbitale', 'neutre', 'L', 6, 'target', k => `Inflige ${k(14)} dégâts à tous les ennemis, chef compris.`, (G, k, t, i) => G.enemies(i).forEach(x => G.hurt(x, k(14), 'neutre')), { aiok: several(2) });
/* v233 (demande de l'utilisateur) : les 5 armes de l'Armurier, qu'on n'obtient que par lui (rareté T). Leurs effets du mode Charge : CH_ARM (charge.js). */
obj('marteau', 'Marteau-pilon', 'acier', 'T', 1, 'fist', () => 'Arme de l’Armurier.', () => {});
obj('clous', 'Pistolet à Clous', 'acier', 'T', 1, 'burst', () => 'Arme de l’Armurier.', () => {});
obj('grappin', 'Grappin', 'acier', 'T', 1, 'speed', () => 'Arme de l’Armurier.', () => {});
obj('gantelet', 'Gantelet de Choc', 'acier', 'T', 1, 'bolt', () => 'Arme de l’Armurier.', () => {});
obj('chalumeau', 'Chalumeau', 'acier', 'T', 1, 'flame', () => 'Arme de l’Armurier.', () => {});
/* v251 (demande de l'utilisateur) : les 6 ballons du Clown Triste, qu'on n'obtient que par lui (rareté T). Leurs effets : CH_BAL (charge.js). */
obj('ballonpetard', 'Ballon Pétard', 'neon', 'T', 1, 'flame', () => 'Ballon du Clown Triste.', () => {});
obj('ballongivre', 'Ballon Givré', 'neon', 'T', 1, 'snow', () => 'Ballon du Clown Triste.', () => {});
obj('ballonpile', 'Ballon Pile', 'neon', 'T', 1, 'bolt', () => 'Ballon du Clown Triste.', () => {});
obj('ballongonfle', 'Ballon Gonflé', 'neon', 'T', 1, 'up', () => 'Ballon du Clown Triste.', () => {});
obj('balloncalin', 'Ballon Câlin', 'neon', 'T', 1, 'heart', () => 'Ballon du Clown Triste.', () => {});
obj('ballonbrise', 'Ballon Crevé', 'neon', 'T', 1, 'down', () => 'Ballon du Clown Triste.', () => {});
/* v251 (idées de l'utilisateur) : quatre héros à pouvoir nouveau. Leurs effets du mode Charge : CHX (charge.js). */
hero('sangsue', 'Sangsue', 'psy', 'R', 2, 34, 9, 7, 'C', 'neon', { c: '#2f9e57', c2: '#3a2a6b', skin: '#c9a27a', hair: '#16131f', maskc: '#3a2a6b', eye: '#ff4fa3', emblem: 'spiral', ec: '#ff4fa3' }, '',
  { pwn: 'Saignée', pp: 'reaching out with one clawed hand as a glowing pink stream of energy is drained from an unseen enemy into her palm', bio: 'Elle a appris à boire l’énergie des autres en sentant venir leurs coups. Ceux qui se placent en face d’elle repartent toujours un peu plus faibles.' });
hero('polarite', 'Polarité', 'foudre', 'E', 4, 46, 8, 11, 'T', 'acier', { c: '#1b2f6b', c2: '#e8392f', cape: '#e8392f', hair: '#ffffff', skin: '#8d5a3c', emblem: 'bolt', ec: '#e8392f' }, '',
  { pwn: 'Inversion', pp: 'holding up two crackling hands, one glowing red and one glowing blue, a magnetic field line arcing between them, flipping the polarity of everything in front of her', bio: 'Ingénieure du réseau devenue aimant vivant. Elle retourne la charge de ce qui se dresse devant elle : la force devient faiblesse, et le contraire.' });
hero('siphon', 'Siphonneuse', 'neon', 'R', 3, 40, 10, 8, 'S', 'psy', { c: '#16131f', c2: '#6ef3ff', hood: '#16131f', skin: '#e9c3a5', eye: '#6ef3ff', emblem: 'echo', ec: '#6ef3ff' }, '',
  { pwn: 'Pompe à force', pp: 'standing with arms spread wide as thin cyan energy cables plug into her back and pull glowing streams of power from above and below her', bio: 'Pirate des réseaux de l’Onde, elle se branche sur tout ce qui l’entoure. Amis ou ennemis, sur sa ligne, tout le monde paie sa part.' });
hero('vestale', 'Vestale', 'celeste', 'R', 4, 44, 6, 9, 'S', 'psy', { c: '#f4f4f4', cape: '#ffb300', hair: '#ffd21f', skin: '#6b4330', eye: '#ffb300', emblem: 'star', ec: '#ffb300' }, '',
  { pwn: 'Offrande', pp: 'kneeling with both hands raised, pouring a radiant stream of golden light from her palms into a glowing energy vessel beside her', bio: 'Gardienne de la flamme de l’Aube. À chaque fin de manche, elle verse sa propre lumière dans l’accumulateur le plus proche.' });

/* v256 (demande de l'utilisateur) : le Père Noël, offert à chaque joueur à partir du 24 décembre (jamais dans les boosters).
   Son Cadeau, de force 0, se pose sur une case vide au hasard du camp adverse et y prend la place d'un héros. */
hero('perenoel', 'Père Noël', 'neutre', 'L', 3, 44, 6, 9, 'S', 'givre', { c: '#e8392f', cape: '#e8392f', hair: '#ffffff', skin: '#f0c8a0', eye: '#2196e8', emblem: 'star', ec: '#ffd21f', grin: 1 }, '',
  { gift: 1, pwn: 'Distribution', pp: 'leaning forward with a grin, tossing a red-and-green wrapped present with a golden bow across the battlefield, his sack over one shoulder', bio: 'Personne ne sait de quelle faction il vient. Chaque hiver, il traverse la ville en une nuit et laisse des paquets chez tout le monde, même chez ceux d’en face. Surtout chez ceux d’en face.' });
hero('cadeau', 'Cadeau', 'neutre', 'T', 0, 10, 0, 0, 'C', 'neutre', { k: 'drone', c: '#e8392f', c2: '#2fbf71', eye: '#ffd21f' }, '');
/* v314 (demande de l'utilisateur) : le Jongleur, neutre. En fin de manche, il joue tout seul un ballon ou une arme de ta main. */
hero('jongleur', 'Jongleur', 'neutre', 'R', 2, 30, 8, 6, 'C', 'neon', { c: '#ffd21f', cape: '#e8392f', hair: '#16131f', skin: '#d6a27e', eye: '#2196e8', emblem: 'star', ec: '#e8392f', grin: 1 }, '',
  { pwn: 'Numéro final', pp: 'grinning street juggler in a red-and-yellow harlequin vest, juggling a balloon, a hammer and a wrench high above his head, mid-throw', bio: 'Il faisait la manche devant le chapiteau du Clown Triste. Depuis l’Onde, il rattrape tout ce qui vole : ballons, outils, armes. Et ce qu’il rattrape, il le relance aussitôt, sans regarder où.' });
