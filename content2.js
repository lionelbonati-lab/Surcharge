'use strict';
/* ============ Extension « Renforts » : nouveaux héros, armes, objets réservés à leur faction, chapitre 5 ============
   Règle de deck : toute carte se joue dans n'importe quelle faction, sauf les objets marqués « ex » (réservés). */

/* Objets réservés à leur faction (ceux de base, plus un nouveau par faction plus bas). */
['survolt', 'rivets', 'emprise', 'potdevin', 'firestorm', 'verglas'].forEach(id => { CARDS[id].ex = 1; });

/* ---------- Les Survoltés ---------- */
hero('paratonnerre', 'Paratonnerre', 'foudre', 'R', 3, 50, 8, 8, 'G', 'acier', { w: 52, c: '#3b4a6b', cape: '#ffd21f', full: 1, hc: '#8d99ae', cyclops: 1, eye: '#ffd21f', emblem: 'bolt', ec: '#ffd21f', mouth: 0 },
  k => `Fin de tour : votre chef gagne ${k(4)} Armure et ${k(3)} dégâts Foudre frappent un ennemi au hasard.`, { kw: 'g', end: (G, u) => { G.ar(G.chef(u.own), G.sc(u, 4)); G.hurt(G.rnd(G.enemies(u.own)), G.sc(u, 3), 'foudre'); } });
hero('flash', 'Flash Rouge', 'foudre', 'E', 5, 44, 14, 9, 'C', 'psy', { c: '#e8392f', cowl: '#e8392f', skin: '#e9b98f', emblem: 'bolt', ec: '#ffd21f', grin: 1, hs: 'swept' }, '', { kw: 'cd' });
obj('bobine', 'Bobine Tesla', 'foudre', 'E', 4, 'bolt', k => `Inflige ${k(8)} dégâts Foudre à tous les ennemis, chef compris.`, (G, k, t, i) => G.enemies(i).forEach(x => G.hurt(x, k(8), 'foudre')), { ex: 1 });

/* ---------- La Garde d'Acier ---------- */
hero('riveteuse', 'Riveteuse', 'acier', 'C', 2, 32, 7, 9, 'T', 'foudre', { c: '#ff8a3d', hair: '#3b2a1e', skin: '#d6a27e', emblem: 'wall', ec: '#16131f', hs: 'bun' },
  k => `Entrée : inflige ${k(7)} dégâts Acier à un héros adverse.`, { target: 'foeUnit', ai: 'dmg', an: 7, enter: (G, u, t) => G.hurt(t, G.sc(u, 7), 'acier') });
hero('bastion', 'Bastion Mobile', 'acier', 'E', 6, 86, 12, 8, 'G', 'psy', { k: 'mech', c: '#5d6778', c2: '#ff8a3d', eye: '#6ef3ff' },
  k => `Fin de tour : vos autres héros gagnent ${k(4)} Armure.`, { kw: 'g', end: (G, u) => others(G, u).forEach(m => G.ar(m, G.sc(u, 4))) });
obj('forteresse', 'Forteresse', 'acier', 'R', 3, 'wall', k => `Vos héros gagnent Garde et ${k(8)} Armure.`, (G, k, t, i) => G.allies(i).forEach(u => { G.kw(u, 'g'); G.ar(u, k(8)); }), { ex: 1, aiok: (G, i) => G.allies(i).length >= 2 });

/* ---------- Le Cercle Onirique ---------- */
hero('somnambule', 'Somnambule', 'psy', 'C', 2, 30, 6, 9, 'S', 'givre', { c: '#5a3fa8', hair: '#e9f7ff', skin: '#e9c3a5', eye: '#ffd21f', emblem: 'hourglass', ec: '#e9f7ff', mouth: 0 },
  k => `Entrée : Affaiblit un héros adverse et lui applique ${k(5)} Tourment.`, { target: 'foeUnit', ai: 'weak', enter: (G, u, t) => { G.weak(t, 2); G.tor(t, G.sc(u, 5)); } });
hero('psyche', 'Psyché', 'psy', 'L', 7, 70, 9, 16, 'T', 'neon', { w: 46, c: '#1d0d33', cape: '#8a3ffc', hair: '#ff4fa3', skin: '#f1cdb7', third: '#6ef3ff', crown: '#b98cff', eye: '#6ef3ff', emblem: 'eye', ec: '#ff4fa3' },
  k => `Entrée : Sonne tous les héros adverses et leur applique ${k(6)} Tourment.`, { enter: (G, u) => foesOf(G, u).forEach(f => { G.stun(f); G.tor(f, G.sc(u, 6)); }) });
obj('labyrinthe', 'Labyrinthe Mental', 'psy', 'E', 3, 'spiral', () => 'Sonne un héros adverse et l’Affaiblit (2 tours).', (G, k, t) => { G.stun(t); G.weak(t, 2); }, { ex: 1, target: 'foeUnit', ai: 'stun' });

/* ---------- Le Syndicat Néon ---------- */
hero('glitch', 'Glitch', 'neon', 'C', 1, 22, 8, 8, 'C', 'psy', { c: '#16131f', hair: '#6ef3ff', maskc: '#ff4fa3', skin: '#f0c8a0', emblem: 'hex', ec: '#6ef3ff', hs: 'spiky' }, 'Dernier mot : piochez 1 carte.', { kw: 'c', death: (G, u) => G.draw(u.own, 1) });
hero('hologramme', 'Hologramme', 'neon', 'R', 3, 34, 8, 11, 'T', 'foudre', { c: '#6ef3ff', full: 1, hc: '#b98cff', eye: '#ffffff', emblem: 'echo', ec: '#ff4fa3', mouth: 0 }, 'Entrée : invoque un Drone.', { enter: (G, u) => G.sum(u.own, 'drone') });
obj('virus', 'Virus', 'neon', 'R', 2, 'skull', k => `Efface le talent d’un héros adverse et lui inflige ${k(6)} dégâts Néon.`, (G, k, t) => { G.mute(t); G.hurt(t, k(6), 'neon'); }, { ex: 1, target: 'foeUnit', ai: 'dmg', an: 6 });

/* ---------- Les Incendiaires ---------- */
hero('salamandre', 'Salamandre', 'brasier', 'C', 2, 30, 10, 6, 'C', 'givre', { k: 'beast', c: '#ff5a36', c2: '#ffd21f', eye: '#16131f' }, k => `Frappe : applique ${k(3)} Brûlure au héros frappé.`, { hit: (G, u, t) => { if (t && !t.isChef) G.brn(t, G.sc(u, 3)); } });
hero('phenix', 'Phénix', 'brasier', 'L', 7, 64, 13, 14, 'T', 'psy', { w: 46, c: '#ff5a36', cape: '#ffd21f', hair: '#ffb300', skin: '#e9b98f', crown: '#ff8a3d', eye: '#fff6c9', emblem: 'flame', ec: '#ffd21f', hs: 'spiky' },
  k => `Dernier mot : inflige ${k(10)} dégâts Brasier à tous les ennemis et renaît en Braise.`, { death: (G, u) => { G.enemies(u.own).forEach(x => G.hurt(x, G.sc(u, 10), 'brasier')); G.sum(u.own, 'braise'); } });
obj('lanceflammes', 'Lance-flammes', 'brasier', 'R', 3, 'flame', k => `Inflige ${k(10)} dégâts Brasier à un héros adverse, la moitié à ses voisins, et applique ${k(4)} Brûlure à la cible.`, (G, k, t) => { G.zone(t, k(10), 'brasier', 0.5); G.brn(t, k(4)); }, { ex: 1, target: 'foeUnit', ai: 'dmg', an: 10 });

/* ---------- Le Front Polaire ---------- */
hero('yeti', 'Yéti', 'givre', 'R', 4, 58, 13, 5, 'C', 'acier', { k: 'beast', c: '#e9f7ff', c2: '#5ad1ff', eye: '#2196e8' }, 'Frappe : Gèle le héros frappé (1 tour).', { hit: (G, u, t) => { if (t && !t.isChef) G.frz(t, 1); } });
hero('sorciereneige', 'Sorcière des Neiges', 'givre', 'E', 5, 50, 7, 13, 'S', 'psy', { c: '#1d3b6b', hood: '#e9f7ff', skin: '#bcd7e6', eye: '#5ad1ff', emblem: 'snow', ec: '#e9f7ff' },
  k => `Fin de tour : soigne ${k(5)} PV à vos héros et Gèle un héros adverse au hasard (1 tour).`, { end: (G, u) => { G.allies(u.own).forEach(m => G.heal(m, G.sc(u, 5))); const f = G.rnd(foesOf(G, u)); if (f) G.frz(f, 1); } });
obj('eredeglace', 'Ère de Glace', 'givre', 'E', 5, 'snow', () => 'Gèle tous les héros adverses (2 tours).', (G, k, t, i) => G.foes(i).forEach(f => G.frz(f, 2)), { ex: 1, aiok: (G, i) => G.foes(i).length >= 2 });

/* ---------- Mercenaires et armes (jouables partout) ---------- */
hero('ombre', 'Ombre Errante', 'neutre', 'R', 3, 34, 13, 7, 'C', 'psy', { c: '#16131f', hood: '#2a2a35', skin: '#8d5a3c', eye: '#ff4fa3', emblem: 'blade', ec: '#ff4fa3' }, '', { kw: 'c' });
hero('robomedic', 'Robot Infirmier', 'neutre', 'C', 2, 30, 4, 8, 'S', 'acier', { k: 'drone', c: '#ffffff', c2: '#e8392f', eye: '#6df09a' },
  k => `Fin de tour : soigne ${k(5)} PV à votre allié le plus blessé.`, { end: (G, u) => { const m = G.allies(u.own).concat([G.chef(u.own)]).sort((a, b) => (b.maxHp - b.hp) - (a.maxHp - a.hp))[0]; G.heal(m, G.sc(u, 5)); } });
hero('chasseuse', 'Chasseuse de Primes', 'neutre', 'E', 5, 50, 10, 14, 'T', 'foudre', { c: '#5d4a3a', hat: '#3b2a1e', skin: '#c98f6b', eye: '#ffd21f', emblem: 'target', ec: '#ffd21f', scar: 1 },
  k => `Entrée : inflige ${k(12)} dégâts à une cible ennemie.`, { target: 'foe', ai: 'dmg', an: 12, enter: (G, u, t) => G.hurt(t, G.sc(u, 12), 'neutre') });
obj('katana', 'Katana', 'neutre', 'R', 2, 'blade', () => 'Arme : un héros allié gagne +4 ATQ.', (G, k, t) => G.stat(t, 4, 0), { target: 'allyUnit', ai: 'up' });
obj('blaster', 'Blaster', 'neutre', 'R', 2, 'target', () => 'Arme : un héros allié gagne +4 TIR.', (G, k, t) => G.stat(t, 0, 4), { target: 'allyUnit', ai: 'up' });
obj('bouclierplasma', 'Bouclier Plasma', 'neutre', 'R', 3, 'shield', k => `Un héros allié gagne ${k(10)} Armure et Champ de force.`, (G, k, t) => { G.ar(t, k(10)); G.kw(t, 's'); }, { target: 'allyUnit', ai: 'ar' });

/* ---------- Histoire : chapitre 5 ---------- */
Object.assign(CHEFS, {
  champion: { n: 'Le Champion', pw: 'renfort', art: { w: 56, c: '#ffd21f', cape: '#e8392f', skin: '#a8704e', hs: 'cap', hair: '#16131f', emblem: 'crown', ec: '#e8392f', grin: 1 } },
  marionnette: { n: 'La Marionnettiste', pw: 'suggestion', art: { c: '#3a0d2e', hair: '#ff4fa3', maskc: '#ffffff', skin: '#f6d7bd', emblem: 'spiral', ec: '#ff4fa3' } },
  forge: { n: 'Forge-Tonnerre', pw: 'decharge', art: { k: 'mech', c: '#3d404a', c2: '#ffd21f', eye: '#ff5a36' } },
  omega: { n: 'Commissaire Oméga', pw: 'neant', art: { w: 54, c: '#16131f', cape: '#8a3ffc', full: 1, hc: '#0b0b12', visor: 1, eye: '#ff4fd8', crown: '#8a3ffc', emblem: 'hex', ec: '#ff4fd8', mouth: 0 } },
});
ACTS.push({ n: 'Le Grand Tournoi', intro: 'La ville respire, alors quelqu’un a eu une idée : un tournoi pour couronner les meilleurs héros. Sauf que l’organisateur a une autre idée derrière la tête.' });
STORY.push(
  { id: 's17', ch: 5, chef: 'champion', hp: 120, lv: 28, plv: 3, say: '« Le public veut du spectacle. Donnons-lui le tien, à terre. »', deck: D('recrue*2 bouclier*2 sentinelle*2 riveteuse*2 enclume*2 bastion titan colosse*2 forteresse plastron*2 katana*2'), rw: { b: 2, sh: 120 } },
  { id: 's18', ch: 5, chef: 'marionnette', hp: 100, lv: 26, plv: 2, say: '« Tes héros dansent déjà. Ils ne le savent pas encore. »', deck: D('apprentie*2 somnambule*2 marchand*2 cauchemar*2 oracle*2 hypno*2 labyrinthe migraine*2 ombre*2 serum grappin'), rw: { b: 2, sh: 120 } },
  { id: 's19', ch: 5, chef: 'forge', hp: 120, lv: 29, plv: 3, say: '« CALIBRAGE TERMINÉ. PUISSANCE MAXIMALE. »', deck: D('coursier*2 paratonnerre*2 foudroyeur*2 dynamo*2 tempete flash zenith hologramme*2 bobine*2 arc*2 blaster*2'), rw: { b: 2, sh: 140 } },
  { id: 's20', ch: 5, chef: 'omega', hp: 160, lv: 31, plv: 3, boss: 1, say: '« Le tournoi n’était qu’un appât. Les plus forts, réunis au même endroit… parfait. »', deck: D('glitch*2 hologramme*2 chasseuse*2 yeti*2 sorciereneige flash bastion psyche atlas virus*2 bombefrag*2 ondechoc'), rw: { b: 3, sh: 300, c: ['psyche', 'phenix'] } },
);

/* ---------- Quêtes ---------- */
QUESTS.push(
  { id: 'st20', n: 'Vainqueur du Tournoi', d: 'Bats le Commissaire Oméga.', k: 'story:s20', g: 1, sh: 300, b: 3 },
  { id: 'c110', n: 'Collectionneur fou', d: 'Possède 110 cartes différentes.', k: 'col', g: 110, sh: 300, b: 3 },
  { id: 'k200', n: 'Rouleau compresseur', d: 'Mets 200 héros adverses K.O.', k: 'kills', g: 200, sh: 200, b: 2 },
);
