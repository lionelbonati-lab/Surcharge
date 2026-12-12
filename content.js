'use strict';
/* ============ Extension « Feu & Givre » : deux factions, deux types, attaques de zone, chapitre 4 ============
   Ce fichier s'ajoute aux données de base ; une future extension peut suivre le même modèle. */

/* ---------- Effets supplémentaires ---------- */
G.again = t => { if (!unitOk(t)) return; if (B.sim) t.xa = (t.xa || 0) + 1; else t.att = 0; ev('txt', t.uid, 'Encore !', 'buff'); };   // Simultané : une attaque de plus cette manche, qu'il ait déjà frappé ou non

/* ---------- Attaques Brasier (b) et Givre (g) ---------- */
const ECL = 'Éclats : ses voisins subissent la moitié des dégâts.';
mv('b0', 'Poing Ardent', 'brasier', 'm', 0, 8, { cat: 'p' });
mv('b1', 'Flammèche', 'brasier', 'd', 0, 6, { cat: 's' });
mv('b2', 'Combustion', 'brasier', 's', 1, 0, { tg: 'foeUnit', ai: 'brn', txt: k => `Applique ${k(9)} Brûlure à un héros adverse.`, fx: (G, u, t) => G.brn(t, G.sc(u, 9)) });
mv('b3', 'Coup de Tison', 'brasier', 'm', 1, 11, { cat: 'p', txt: k => `Applique ${k(4)} Brûlure.`, fx: (G, u, t) => G.brn(t, G.sc(u, 4)) });
mv('b4', 'Boule de Feu', 'brasier', 'd', 1, 9, { cat: 's', spl: 0.5, txt: ECL });
mv('b5', 'Mur de Flammes', 'brasier', 's', 2, 0, { tg: 'none', ai: 'brnall', txt: k => `Applique ${k(5)} Brûlure à tous les héros adverses.`, fx: (G, u) => G.foes(u.own).forEach(f => G.brn(f, G.sc(u, 5))) });
mv('b6', 'Napalm', 'brasier', 'd', 2, 7, { cat: 's', aoe: 1, txt: k => `Zone : touche tous les héros adverses et leur applique ${k(3)} Brûlure.`, fx: (G, u, t) => G.brn(t, G.sc(u, 3)) });
mv('b7', 'Explosion', 'brasier', 'm', 2, 15, { cat: 's', spl: 0.5, txt: ECL });
mv('b8', 'Éruption', 'brasier', 'd', 3, 12, { cat: 's', aoe: 2, txt: 'Zone totale : touche tous les ennemis, chef compris.' });
mv('g0', 'Coup de Glace', 'givre', 'm', 0, 8, { cat: 'p' });
mv('g1', 'Grêlon', 'givre', 'd', 0, 6, { cat: 'p' });
mv('g2', 'Gel', 'givre', 's', 1, 0, { tg: 'foeUnit', ai: 'frz', txt: 'Gèle un héros adverse (2 tours).', fx: (G, u, t) => G.frz(t, 2) });
mv('g3', 'Poing de Givre', 'givre', 'm', 1, 12, { cat: 'p', txt: 'Gèle la cible (1 tour).', fx: (G, u, t) => G.frz(t, 1) });
mv('g4', 'Éclat de Glace', 'givre', 'd', 1, 11, { cat: 'p' });
mv('g5', 'Bouclier de Glace', 'givre', 's', 2, 0, { tg: 'allyUnit', ai: 'shield', txt: 'Un héros allié gagne Champ de force.', fx: (G, u, t) => G.kw(t, 's') });
mv('g6', 'Blizzard', 'givre', 'd', 2, 7, { cat: 's', aoe: 1, txt: 'Zone : touche tous les héros adverses et les Gèle (1 tour).', fx: (G, u, t) => G.frz(t, 1) });
mv('g7', 'Avalanche', 'givre', 'm', 2, 14, { cat: 'p', spl: 0.5, txt: ECL });
mv('g8', 'Zéro Absolu', 'givre', 'd', 3, 20, { cat: 's', txt: 'Gèle la cible (2 tours) et la Sonne.', fx: (G, u, t) => { G.frz(t, 2); G.stun(t); } });

/* ---------- Pouvoirs des nouveaux chefs ---------- */
POWERS.incendie = { n: 'Incendie', icon: 'flame', ok: (G, i) => G.foes(i).length > 0, text: (l, k) => `Inflige ${k(1 + 2 * l)} dégâts Brasier à tous les héros adverses et leur applique ${k(1 + l)} Brûlure.`, use: (G, i, t, l, k) => G.foes(i).forEach(u => { G.hurt(u, k(1 + 2 * l), 'brasier'); G.brn(u, k(1 + l)); }) };
POWERS.blizzard = { n: 'Blizzard', icon: 'snow', target: 'foeUnit', ai: 'dmg', an: l => 2 + 3 * l, text: (l, k) => `Inflige ${k(2 + 3 * l)} dégâts Givre à un héros adverse et le Gèle (1 tour).`, use: (G, i, t, l, k) => { G.hurt(t, k(2 + 3 * l), 'givre'); G.frz(t, 1); } };

/* ---------- Chefs ---------- */
Object.assign(CHEFS, {
  cendra: { n: 'Cendra', f: 'brasier', pw: 'incendie', alias: 'La braise qui ne s’éteint pas', bio: 'Pompière de garde la nuit de l’Onde. Depuis, le feu lui obéit. Presque toujours.', art: { c: '#e8392f', cape: '#ffb300', hair: '#ff8a3d', skin: '#d6a27e', emblem: 'flame', ec: '#ffd21f', grin: 1 } },
  boreal: { n: 'Boréal', f: 'givre', pw: 'blizzard', alias: 'Le gardien du silence blanc', bio: 'Glaciologue revenu seul d’une expédition polaire. Il a ramené l’hiver avec lui.', art: { w: 50, c: '#2196e8', cape: '#e9f7ff', hood: '#bfefff', skin: '#c98f6b', eye: '#e9f7ff', emblem: 'snow', ec: '#ffffff', scar: 1 } },
  fournaise: { n: 'Fournaise', pw: 'incendie', art: { w: 54, c: '#5a1a0a', full: 1, hc: '#2a0a05', eye: '#ffb300', horns: '#ff5a36', emblem: 'flame', ec: '#ffb300', mouth: 0 } },
  frimas: { n: 'Professeur Frimas', pw: 'blizzard', art: { c: '#d9f3ff', hair: '#ffffff', skin: '#bcd7e6', eye: '#2196e8', hat: '#1d3b6b', emblem: 'snow', ec: '#2196e8', grin: 1 } },
  duo: { n: 'Braise & Bise', pw: 'decharge', art: { c: '#7b2ff7', hair: '#ff5a36', maskc: '#5ad1ff', skin: '#f0c8a0', emblem: 'echo', ec: '#5ad1ff' } },
  hiver: { n: 'Hiver Éternel', pw: 'blizzard', art: { w: 52, c: '#e9f7ff', cape: '#5ad1ff', hood: '#ffffff', full: 1, hc: '#0b1830', eye: '#5ad1ff', crown: '#bfefff', emblem: 'snow', ec: '#2196e8', mouth: 0 } },
});

/* ---------- Les Incendiaires ---------- */
const foesOf = (G, u) => G.foes(u.own);
hero('allumette', 'Allumette', 'brasier', 'C', 1, 26, 9, 7, 'C', 'foudre', { c: '#ffb300', hair: '#e8392f', skin: '#f0c8a0', emblem: 'flame', ec: '#e8392f', grin: 1 }, k => `Dernier mot : applique ${k(6)} Brûlure à un héros adverse au hasard.`, { kw: 'c', death: (G, u) => G.brn(G.rnd(foesOf(G, u)), G.sc(u, 6)) });
hero('cracheuse', 'Cracheuse de Feu', 'brasier', 'C', 2, 30, 6, 10, 'T', 'neon', { c: '#16131f', hair: '#ff5a36', maskc: '#ffb300', skin: '#e9c3a5', emblem: 'flame', ec: '#ff5a36' }, k => `Entrée : applique ${k(9)} Brûlure à un héros adverse.`, { target: 'foeUnit', ai: 'brn', enter: (G, u, t) => G.brn(t, G.sc(u, 9)) });
hero('brasero', 'Brasero', 'brasier', 'C', 3, 46, 10, 6, 'G', 'acier', { w: 52, k: 'human', c: '#5d4a3a', full: 1, hc: '#3b2a1e', cyclops: 1, eye: '#ff5a36', emblem: 'flame', ec: '#ffb300', mouth: 0 }, k => `Fin de tour : applique ${k(3)} Brûlure à tous les héros adverses.`, { kw: 'g', end: (G, u) => foesOf(G, u).forEach(f => G.brn(f, G.sc(u, 3))) });
hero('boxeur', 'Boxeur Ardent', 'brasier', 'R', 2, 36, 11, 6, 'C', 'acier', { w: 48, c: '#e8392f', skin: '#8d5a3c', mohawk: '#ffb300', emblem: 'fist', ec: '#ffd21f', grin: 1 }, 'Entrée : devient Survolté (2 tours).', { enter: (G, u) => G.up(u, 3) });
hero('flambeur', 'Le Flambeur', 'brasier', 'R', 3, 44, 12, 7, 'C', 'psy', { c: '#16131f', hat: '#e8392f', skin: '#d6a27e', eye: '#ffb300', emblem: 'coin', ec: '#ffb300', grin: 1 }, k => `Frappe : applique ${k(5)} Brûlure au héros frappé.`, { hit: (G, u, t) => { if (t && !t.isChef) G.brn(t, G.sc(u, 5)); } });
hero('artificiere', 'Artificière', 'brasier', 'R', 4, 40, 6, 13, 'T', 'brasier', { c: '#2196e8', hair: '#ffd21f', skin: '#f6d7bd', maskc: '#e8392f', emblem: 'burst', ec: '#ffd21f', grin: 1 }, k => `Entrée : inflige ${k(7)} dégâts Brasier à un héros adverse, et la moitié à ses voisins.`, { target: 'foeUnit', ai: 'dmg', an: 7, enter: (G, u, t) => G.zone(t, G.sc(u, 7), 'brasier', 0.5) });
hero('cendre', 'Fille des Cendres', 'brasier', 'E', 4, 48, 11, 10, 'T', 'psy', { c: '#3d3a4a', cape: '#ff5a36', hair: '#b9b2a3', skin: '#c3cfc7', eye: '#ff5a36', emblem: 'flame', ec: '#ff8a3d' }, 'Dernier mot : renaît en Braise.', { death: (G, u) => G.sum(u.own, 'braise') });
hero('braise', 'Braise', 'brasier', 'T', 1, 16, 7, 7, 'C', 'neutre', { k: 'beast', c: '#ff5a36', c2: '#ffb300', eye: '#ffffff' }, '', { ls: ['b0', 'b1'] });
hero('golem', 'Golem de Magma', 'brasier', 'E', 6, 80, 15, 8, 'G', 'acier', { k: 'beast', c: '#5a1a0a', c2: '#ff5a36', eye: '#ffd21f' }, k => `Fin de tour : inflige ${k(4)} dégâts Brasier à tous les héros adverses.`, { kw: 'g', end: (G, u) => foesOf(G, u).forEach(f => G.hurt(f, G.sc(u, 4), 'brasier')) });
hero('solaris', 'Solarys', 'brasier', 'L', 7, 74, 12, 16, 'T', 'foudre', { w: 48, c: '#ffb300', cape: '#e8392f', hair: '#fff6c9', skin: '#e9b98f', crown: '#ffd21f', eye: '#ff5a36', emblem: 'star', ec: '#e8392f', third: '#ff5a36' }, k => `Entrée : inflige ${k(8)} dégâts Brasier à tous les ennemis et leur applique ${k(4)} Brûlure.`, { enter: (G, u) => G.enemies(u.own).forEach(t => { G.hurt(t, G.sc(u, 8), 'brasier'); G.brn(t, G.sc(u, 4)); }) });
obj('cocktail', 'Cocktail Incendiaire', 'brasier', 'C', 2, 'flame', k => `Inflige ${k(14)} dégâts Brasier à un héros adverse, et la moitié à ses voisins.`, (G, k, t) => G.zone(t, k(14), 'brasier', 0.5), { target: 'foeUnit', ai: 'dmg', an: 14 });
obj('essence', 'Bidon d’Essence', 'brasier', 'R', 2, 'flame', k => `Applique ${k(3)} Brûlure à tous les héros adverses, puis double leur Brûlure.`, (G, k, t, i) => G.foes(i).forEach(f => { G.brn(f, k(3)); G.brn(f, f.brn); }), { aiok: (G, i) => G.foes(i).length >= 2 });
obj('firestorm', 'Tempête de Feu', 'brasier', 'E', 5, 'burst', k => `Inflige ${k(16)} dégâts Brasier à tous les héros adverses.`, (G, k, t, i) => G.foes(i).forEach(f => G.hurt(f, k(16), 'brasier')), { aiok: (G, i) => G.foes(i).length >= 2 });

/* ---------- Le Front Polaire ---------- */
hero('flocon', 'Flocon', 'givre', 'C', 1, 26, 6, 9, 'T', 'psy', { c: '#e9f7ff', hair: '#bfefff', skin: '#f6d7bd', emblem: 'snow', ec: '#2196e8', grin: 1 }, 'Entrée : Gèle un héros adverse (1 tour).', { target: 'foeUnit', ai: 'frz', enter: (G, u, t) => G.frz(t, 1) });
hero('bucheron', 'Bûcheron Polaire', 'givre', 'C', 2, 36, 10, 5, 'C', 'acier', { w: 50, c: '#e8392f', hat: '#2196e8', skin: '#d6a27e', emblem: 'blade', ec: '#e9f7ff', scar: 1 }, k => `Entrée : gagne ${k(8)} Armure.`, { enter: (G, u) => G.ar(u, G.sc(u, 8)) });
hero('glacier', 'Garde des Glaces', 'givre', 'C', 3, 46, 9, 6, 'G', 'acier', { w: 52, c: '#bfefff', full: 1, hc: '#5ad1ff', visor: 1, eye: '#ffffff', emblem: 'shield', ec: '#2196e8', mouth: 0 }, k => `Fin de tour : gagne ${k(3)} Armure.`, { kw: 'g', end: (G, u) => G.ar(u, G.sc(u, 3)) });
hero('patineuse', 'Patineuse', 'givre', 'R', 2, 28, 11, 7, 'C', 'foudre', { c: '#ff4fa3', hair: '#e9f7ff', skin: '#f0c8a0', maskc: '#5ad1ff', emblem: 'speed', ec: '#ffffff', grin: 1 }, 'Frappe : Gèle le héros frappé (1 tour).', { kw: 'c', hit: (G, u, t) => { if (t && !t.isChef) G.frz(t, 1); } });
hero('cryo', 'Cryomancienne', 'givre', 'R', 4, 42, 6, 13, 'T', 'givre', { c: '#1d3b6b', hood: '#5ad1ff', skin: '#e9c3a5', eye: '#bfefff', emblem: 'snow', ec: '#bfefff' }, k => `Fin de tour : inflige ${k(4)} dégâts Givre à un héros adverse au hasard.`, { end: (G, u) => G.hurt(G.rnd(foesOf(G, u)), G.sc(u, 4), 'givre') });
hero('iceberg', 'Iceberg', 'givre', 'R', 5, 62, 10, 6, 'G', 'givre', { k: 'mech', c: '#bfefff', c2: '#5ad1ff', eye: '#2196e8' }, k => `Entrée : vos autres héros gagnent ${k(8)} Armure.`, { kw: 'g', enter: (G, u) => others(G, u).forEach(m => G.ar(m, G.sc(u, 8))) });
hero('dameblanche', 'Dame Blanche', 'givre', 'E', 4, 46, 8, 12, 'T', 'psy', { c: '#ffffff', cape: '#bfefff', hair: '#e9f7ff', skin: '#e9f7ff', eye: '#5ad1ff', maskc: '#5ad1ff', emblem: 'star', ec: '#5ad1ff' }, 'Entrée : Gèle tous les héros adverses (1 tour).', { enter: (G, u) => foesOf(G, u).forEach(f => G.frz(f, 1)) });
hero('mammouth', 'Mammouth Mécanique', 'givre', 'E', 6, 82, 15, 6, 'G', 'acier', { k: 'mech', c: '#8d99ae', c2: '#bfefff', eye: '#5ad1ff' }, 'Dernier mot : Gèle tous les héros adverses (2 tours).', { kw: 'g', death: (G, u) => foesOf(G, u).forEach(f => G.frz(f, 2)) });
hero('permafrost', 'Permafrost', 'givre', 'L', 7, 92, 14, 10, 'G', 'acier', { w: 56, c: '#5ad1ff', cape: '#1d3b6b', full: 1, hc: '#bfefff', visor: 1, eye: '#2196e8', crown: '#ffffff', emblem: 'snow', ec: '#1d3b6b', mouth: 0 }, k => `Fin de tour : Gèle tous les héros adverses (1 tour) ; votre chef gagne ${k(6)} Armure.`, { kw: 'g', end: (G, u) => { foesOf(G, u).forEach(f => G.frz(f, 1)); G.ar(G.chef(u.own), G.sc(u, 6)); } });
obj('grele', 'Pluie de Grêle', 'givre', 'C', 3, 'snow', k => `Inflige ${k(7)} dégâts Givre à tous les héros adverses.`, (G, k, t, i) => G.foes(i).forEach(f => G.hurt(f, k(7), 'givre')), { aiok: (G, i) => G.foes(i).length >= 2 });
obj('congel', 'Congélateur', 'givre', 'R', 2, 'snow', () => 'Gèle un héros adverse (2 tours).', (G, k, t) => G.frz(t, 2), { target: 'foeUnit', ai: 'frz' });
obj('igloo', 'Igloo', 'givre', 'C', 2, 'tent', k => `Votre chef gagne ${k(20)} Armure.`, (G, k, t, i) => G.ar(G.chef(i), k(20)), { aiok: (G, i) => G.chef(i).hp < G.chef(i).maxHp * 0.7 });

/* ---------- Nouveaux mercenaires et gadgets ---------- */
hero('medecin', 'Médecin de Garde', 'neutre', 'C', 2, 30, 5, 8, 'S', 'givre', { c: '#ffffff', hair: '#3b2a1e', skin: '#c98f6b', emblem: 'plus', ec: '#2196e8', grin: 1 }, k => `Entrée : soigne ${k(12)} PV à votre chef ou à un héros allié.`, { target: 'ally', ai: 'heal', enter: (G, u, t) => G.heal(t, G.sc(u, 12)) });
hero('kamikaze', 'Bombe Humaine', 'neutre', 'R', 3, 30, 10, 5, 'C', 'brasier', { c: '#3f5a3a', full: 1, hc: '#2a2a2a', cyclops: 1, eye: '#ff5a36', emblem: 'burst', ec: '#ffd21f', mouth: 0 }, k => `Dernier mot : inflige ${k(8)} dégâts à tous les héros adverses.`, { death: (G, u) => foesOf(G, u).forEach(f => G.hurt(f, G.sc(u, 8), 'neutre')) });
hero('colosse', 'Colosse de Foire', 'neutre', 'R', 5, 66, 12, 5, 'G', 'acier', { w: 56, c: '#e8392f', skin: '#d6a27e', mohawk: '#16131f', emblem: 'star', ec: '#ffd21f', grin: 1 }, '', { kw: 'g' });
obj('bombefrag', 'Bombe à Fragmentation', 'neutre', 'R', 4, 'burst', k => `Inflige ${k(14)} dégâts à un héros adverse, et la moitié à ses voisins.`, (G, k, t) => G.zone(t, k(14), 'neutre', 0.5), { target: 'foeUnit', ai: 'dmg', an: 14 });
obj('ondechoc', 'Onde de Choc', 'neutre', 'R', 3, 'wave', k => `Inflige ${k(8)} dégâts à tous les héros adverses.`, (G, k, t, i) => G.foes(i).forEach(f => G.hurt(f, k(8), 'neutre')), { aiok: (G, i) => G.foes(i).length >= 2 });
obj('generateur', 'Générateur de Bouclier', 'neutre', 'E', 3, 'hex', () => 'Vos héros gagnent Champ de force.', (G, k, t, i) => G.allies(i).forEach(u => G.kw(u, 's')), { aiok: (G, i) => G.allies(i).filter(u => !u.s).length >= 2 });
obj('adrenaline', 'Adrénaline', 'neutre', 'C', 1, 'up', () => 'Un héros allié attaque une fois de plus ce tour.', (G, k, t) => G.again(t), { target: 'allyUnit', tf: t => (B.sim ? !t.sick && t.mv.length > 0 : t.att > 0) && !t.stun, ai: 'again' });

/* ---------- Saisons : une carte de plus par mois pour chacune des deux nouvelles factions ---------- */
const SEASON_ADD = {
  '2026-12': ['feudejoie', 'lutin'], '2027-01': ['fondeuse', 'banquise'], '2027-02': ['flammejumelle', 'coeurgivre'],
  '2027-03': ['feubrousse', 'verglas'], '2027-04': ['petard', 'glaconfarceur'], '2027-05': ['supernova', 'reinehiver'],
};
hero('feudejoie', 'Feu de Joie', 'brasier', 'R', 3, 40, 7, 10, 'S', 'givre', { c: '#ffb300', cape: '#e8392f', hair: '#ff8a3d', skin: '#f0c8a0', emblem: 'star', ec: '#ffffff', grin: 1 }, k => `Fin de tour : soigne ${k(4)} PV à tous vos héros.`, { end: (G, u) => G.allies(u.own).forEach(m => G.heal(m, G.sc(u, 4))) });
hero('lutin', 'Lutin des Glaces', 'givre', 'C', 1, 22, 7, 8, 'T', 'neon', { c: '#19b99a', hat: '#e8392f', skin: '#f6d7bd', eye: '#5ad1ff', emblem: 'snow', ec: '#ffffff', grin: 1 }, 'Entrée : piochez 1 carte.', { enter: (G, u) => G.draw(u.own, 1) });
hero('fondeuse', 'Fondeuse', 'brasier', 'R', 3, 44, 12, 6, 'C', 'acier', { w: 50, c: '#5d4a3a', full: 1, hc: '#8d99ae', visor: 1, eye: '#ff5a36', emblem: 'wall', ec: '#ff5a36', mouth: 0 }, k => `Frappe : gagne ${k(5)} Armure.`, { hit: (G, u) => G.ar(u, G.sc(u, 5)) });
obj('banquise', 'Banquise', 'givre', 'R', 3, 'wall', k => `Vos héros gagnent ${k(10)} Armure.`, (G, k, t, i) => G.allies(i).forEach(u => G.ar(u, k(10))), { aiok: (G, i) => G.allies(i).length >= 2 });
hero('flammejumelle', 'Flamme Jumelle', 'brasier', 'R', 2, 30, 10, 8, 'C', 'neon', { c: '#ff4fa3', hair: '#ff5a36', skin: '#e9c3a5', maskc: '#16131f', emblem: 'heart', ec: '#ff5a36', grin: 1 }, k => `Dernier mot : inflige ${k(8)} dégâts Brasier au chef adverse.`, { death: (G, u) => G.hurt(G.chef(1 - u.own), G.sc(u, 8), 'brasier') });
hero('coeurgivre', 'Cœur de Givre', 'givre', 'E', 4, 48, 9, 12, 'T', 'psy', { c: '#1d3b6b', cape: '#ff4fa3', hair: '#bfefff', skin: '#e9f7ff', eye: '#ff4fa3', emblem: 'heart', ec: '#5ad1ff' }, k => `Entrée : inflige ${k(8)} dégâts Givre à un héros adverse et le Gèle (2 tours).`, { target: 'foeUnit', ai: 'dmg', an: 8, enter: (G, u, t) => { G.hurt(t, G.sc(u, 8), 'givre'); G.frz(t, 2); } });
obj('feubrousse', 'Feu de Brousse', 'brasier', 'E', 4, 'flame', k => `Inflige ${k(6)} dégâts Brasier à tous les héros adverses et leur applique ${k(5)} Brûlure.`, (G, k, t, i) => G.foes(i).forEach(f => { G.hurt(f, k(6), 'brasier'); G.brn(f, k(5)); }), { aiok: (G, i) => G.foes(i).length >= 2 });
obj('verglas', 'Verglas', 'givre', 'R', 3, 'snow', () => 'Gèle tous les héros adverses (1 tour).', (G, k, t, i) => G.foes(i).forEach(f => G.frz(f, 1)), { aiok: (G, i) => G.foes(i).length >= 2 });
hero('petard', 'Pétard Mouillé', 'brasier', 'C', 2, 24, 8, 8, 'C', 'foudre', { c: '#e8392f', hair: '#ffd21f', skin: '#f0c8a0', emblem: 'burst', ec: '#ffd21f', grin: 1 }, k => `Dernier mot : inflige ${k(5)} dégâts à tous les héros adverses.`, { death: (G, u) => foesOf(G, u).forEach(f => G.hurt(f, G.sc(u, 5), 'neutre')) });
hero('glaconfarceur', 'Glaçon Farceur', 'givre', 'R', 2, 34, 8, 9, 'T', 'neon', { k: 'drone', c: '#bfefff', c2: '#ff4fa3', eye: '#2196e8' }, 'Entrée : Gèle (2 tours) un autre héros au hasard, allié ou adverse.', { enter: (G, u) => G.frz(G.rnd(G.all().filter(x => x !== u)), 2) });
hero('supernova', 'Supernova', 'brasier', 'L', 7, 70, 15, 15, 'T', 'foudre', { w: 48, c: '#16131f', cape: '#ffb300', hair: '#ffffff', skin: '#c98f6b', eye: '#ffd21f', crown: '#ff5a36', emblem: 'burst', ec: '#ffb300', third: '#ffd21f' }, k => `Entrée : inflige ${k(10)} dégâts Brasier à tous les autres héros, alliés compris.`, { enter: (G, u) => G.all().forEach(x => { if (x !== u) G.hurt(x, G.sc(u, 10), 'brasier'); }) });
hero('reinehiver', 'Reine de l’Hiver', 'givre', 'L', 6, 72, 10, 14, 'S', 'psy', { w: 46, c: '#e9f7ff', cape: '#2196e8', hair: '#ffffff', skin: '#d9e3ea', crown: '#5ad1ff', eye: '#2196e8', emblem: 'snow', ec: '#2196e8' }, 'Entrée : Gèle (2 tours) et Sonne tous les héros adverses.', { enter: (G, u) => foesOf(G, u).forEach(f => { G.frz(f, 2); G.stun(f); }) });
SEASONS.forEach(s => (SEASON_ADD[s.key] || []).forEach(id => { s.cards.push(id); CARDS[id].season = s.key; }));

/* Types mêlés dans les nouvelles factions. */
Object.entries({ artificiere: 'foudre', brasero: 'acier', cryo: 'psy', iceberg: 'acier', petard: 'neutre', lutin: 'neon' })
  .forEach(([id, ty]) => { const c = CARDS[id]; if (c.cov === ty) c.cov = c.f; c.ty = ty; });

/* ---------- Decks ---------- */
STARTER.brasier = D('allumette*2 cracheuse*2 brasero*2 boxeur*2 flambeur*2 artificiere*2 cocktail*2 essence*2 mercenaire*2 grenade serum');
STARTER.givre = D('flocon*2 bucheron*2 glacier*2 patineuse*2 cryo*2 iceberg*2 grele*2 congel*2 mercenaire*2 grenade serum');
PRESET.brasier = D('allumette*2 cracheuse*2 brasero*2 boxeur*2 flambeur*2 artificiere*2 cendre golem solaris cocktail*2 firestorm mercenaire*2');
PRESET.givre = D('flocon*2 bucheron*2 glacier*2 patineuse*2 cryo*2 iceberg*2 dameblanche mammouth permafrost grele*2 congel*2 serum');

/* ---------- Histoire : chapitre 4 ---------- */
ACTS.push({ n: 'La Faille Polaire', intro: 'Au nord du port, une faille s’est ouverte dans la banquise. Elle crache du feu d’un côté, du givre de l’autre, et quelqu’un tire les ficelles.' });
STORY.push(
  { id: 's13', ch: 4, chef: 'fournaise', hp: 90, lv: 17, plv: 2, say: '« Approche. Il fait si bon près du feu. »', deck: D('allumette*2 cracheuse*2 brasero*2 boxeur*2 flambeur*2 artificiere*2 cendre*2 cocktail*2 firestorm mercenaire*2 grenade'), rw: { b: 1, sh: 90 } },
  { id: 's14', ch: 4, chef: 'frimas', hp: 90, lv: 19, plv: 2, say: '« Le froid conserve tout. Toi aussi, je vais te conserver. »', deck: D('flocon*2 bucheron*2 glacier*2 patineuse*2 cryo*2 iceberg*2 dameblanche*2 grele*2 congel*2 igloo serum'), rw: { b: 1, sh: 90 } },
  { id: 's15', ch: 4, chef: 'duo', hp: 100, lv: 21, plv: 3, say: '« Le chaud, le froid… et toi au milieu. »', deck: D('cracheuse*2 flambeur*2 artificiere*2 golem patineuse*2 cryo*2 dameblanche iceberg*2 cocktail*2 congel*2 bombefrag*2'), rw: { b: 2, sh: 100 } },
  { id: 's16', ch: 4, chef: 'hiver', hp: 150, lv: 24, plv: 3, boss: 1, say: '« Après moi, plus rien ne bougera. »', deck: D('flocon*2 glacier*2 cryo*2 iceberg*2 dameblanche*2 mammouth*2 permafrost solaris golem*2 congel*2 grele*2'), rw: { b: 3, sh: 250, c: ['solaris', 'permafrost'] } },
);

/* ---------- Quêtes ---------- */
QUESTS.push(
  { id: 'b2', n: 'Mise à feu', d: 'Remporte 5 combats avec les Incendiaires.', k: 'wins_brasier', g: 5, plv: 'cendra', sh: 40 },
  { id: 'b3', n: 'Terre brûlée', d: 'Remporte 15 combats avec les Incendiaires.', k: 'wins_brasier', g: 15, plv: 'cendra', sh: 80 },
  { id: 'g2', n: 'Coup de froid', d: 'Remporte 5 combats avec le Front Polaire.', k: 'wins_givre', g: 5, plv: 'boreal', sh: 40 },
  { id: 'g3', n: 'Ère glaciaire', d: 'Remporte 15 combats avec le Front Polaire.', k: 'wins_givre', g: 15, plv: 'boreal', sh: 80 },
  { id: 'st16', n: 'Dégel', d: 'Bats l’Hiver Éternel.', k: 'story:s16', g: 1, sh: 250, b: 2 },
  { id: 'c90', n: 'Archiviste', d: 'Possède 90 cartes différentes.', k: 'col', g: 90, sh: 250, b: 3 },
);
