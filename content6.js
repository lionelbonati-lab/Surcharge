'use strict';
/* ============ Raretés Mythique (M) et Céleste (X) ============
   Un héros Mythique par faction ; trois héros Célestes, Mercenaires jouables par toutes les factions. Une seule copie par deck. */

/* ---------- Mythiques ---------- */
hero('tonnerre', 'Seigneur Tonnerre', 'foudre', 'M', 7, 84, 13, 19, 'T', 'psy', { w: 50, c: '#1b2f6b', cape: '#ffd21f', hair: '#ffffff', skin: '#c98f6b', crown: '#ffd21f', eye: '#6ef3ff', emblem: 'bolt', ec: '#ffd21f', third: '#6ef3ff' },
  k => `Entrée : inflige ${k(12)} dégâts Foudre à tous les ennemis ; vos héros deviennent Survoltés (2 tours).`,
  { enter: (G, u) => { G.enemies(u.own).forEach(t => G.hurt(t, G.sc(u, 12), 'foudre')); G.allies(u.own).forEach(m => G.up(m, 2)); } });
hero('airain', 'Colosse d’Airain', 'acier', 'M', 7, 120, 16, 8, 'G', 'givre', { w: 58, c: '#8d99ae', cape: '#ff8a3d', full: 1, hc: '#c9d1db', visor: 1, eye: '#ff8a3d', crown: '#ffb300', emblem: 'shield', ec: '#ff8a3d', mouth: 0 },
  k => `Entrée : vos héros et votre chef gagnent ${k(10)} Armure. Fin de tour : gagne ${k(6)} Armure.`,
  { kw: 'g', enter: (G, u) => { G.allies(u.own).forEach(m => G.ar(m, G.sc(u, 10))); G.ar(G.chef(u.own), G.sc(u, 10)); }, end: (G, u) => G.ar(u, G.sc(u, 6)) });
hero('neant', 'Reine du Néant', 'psy', 'M', 7, 82, 9, 18, 'S', 'neon', { w: 46, c: '#16131f', cape: '#8a3ffc', hair: '#b98cff', skin: '#d9c7e8', crown: '#ff4fa3', eye: '#ff4fa3', emblem: 'eye', ec: '#b98cff', third: '#ff4fa3' },
  k => `Entrée : Sonne tous les héros adverses et leur applique ${k(8)} Tourment.`,
  { enter: (G, u) => foesOf(G, u).forEach(t => { G.stun(t); G.tor(t, G.sc(u, 8)); }) });
hero('volcanis', 'Volcanis', 'brasier', 'M', 7, 86, 14, 18, 'T', 'acier', { w: 54, c: '#3b1a10', cape: '#ff5a36', hair: '#ffb300', skin: '#8d5a3c', crown: '#ff5a36', eye: '#ffd21f', emblem: 'flame', ec: '#ff5a36', third: '#ffd21f', hs: 'spiky' },
  k => `Fin de tour : inflige ${k(6)} dégâts Brasier à tous les ennemis et leur applique ${k(3)} Brûlure.`,
  { end: (G, u) => G.enemies(u.own).forEach(t => { G.hurt(t, G.sc(u, 6), 'brasier'); if (!t.isChef) G.brn(t, G.sc(u, 3)); }) });
hero('zeroabs', 'Zéro Absolu', 'givre', 'M', 7, 88, 11, 18, 'T', 'psy', { w: 48, c: '#e9f7ff', cape: '#1d3b6b', hair: '#bfefff', skin: '#b9d3e3', crown: '#5ad1ff', eye: '#2196e8', emblem: 'snow', ec: '#1d3b6b' },
  k => `Entrée : inflige ${k(10)} dégâts Givre à tous les ennemis et Gèle les héros adverses (2 tours).`,
  { enter: (G, u) => { G.enemies(u.own).forEach(t => G.hurt(t, G.sc(u, 10), 'givre')); foesOf(G, u).forEach(t => G.frz(t, 2)); } });
hero('binaire', 'Spectre Binaire', 'neon', 'M', 7, 78, 11, 19, 'T', 'psy', { w: 46, c: '#120a1f', cape: '#6ef3ff', hair: '#ff4fa3', skin: '#f1cdb7', visor: 1, eye: '#6ef3ff', crown: '#ff4fa3', emblem: 'hex', ec: '#6ef3ff', third: '#ff4fa3' },
  'Entrée : +2 Énergie et piochez 2 cartes ; les héros adverses sont Fissurés (2 tours).',
  { enter: (G, u) => { G.energy(u.own, 2); G.draw(u.own, 2); foesOf(G, u).forEach(t => G.vuln(t, 2)); } });
hero('behemoth', 'Béhémoth', 'meute', 'M', 7, 124, 21, 8, 'C', 'givre', { k: 'beast', c: '#3d2a1a', c2: '#ff5a36', eye: '#ffd21f' },
  'Entrée : Affaiblit tous les héros adverses (2 tours).',
  { ty: 'givre', kw: 'd', enter: (G, u) => foesOf(G, u).forEach(t => G.weak(t, 2)) });
hero('astreaube', 'Astre de l’Aube', 'celeste', 'M', 7, 96, 12, 16, 'S', 'foudre', { w: 50, c: '#fff6c9', cape: '#ff8a3d', hair: '#ffd21f', skin: '#e9b98f', crown: '#ffd21f', third: '#7fd6ff', eye: '#ff8a3d', emblem: 'star', ec: '#ff8a3d' },
  k => `Entrée : purifie vos héros. Fin de tour : soigne ${k(8)} PV à vos héros et à votre chef.`,
  { ty: 'foudre', enter: (G, u) => G.allies(u.own).forEach(m => G.cleanse(m)), end: (G, u) => { G.allies(u.own).forEach(m => G.heal(m, G.sc(u, 8))); G.heal(G.chef(u.own), G.sc(u, 8)); } });

/* ---------- Célestes (Mercenaires : toutes les factions) ---------- */
hero('origine', 'L’Origine', 'neutre', 'X', 8, 120, 14, 22, 'S', 'foudre', { w: 50, c: '#ffffff', cape: '#7fe9ff', hair: '#fff3a0', skin: '#f6d7bd', crown: '#ff9be8', third: '#7fe9ff', eye: '#ff9be8', emblem: 'star', ec: '#7fe9ff' },
  k => `${PASSIF}vos héros ont +${k(4)} ATQ et +${k(4)} TIR ; les héros adverses −${k(2)} ATQ et −${k(2)} TIR.`,
  { ty: 'psy', aura: { atq: 4, tir: 4, fatq: -2, ftir: -2 } });
hero('firmament', 'Firmament', 'neutre', 'X', 8, 110, 15, 24, 'T', 'brasier', { w: 48, c: '#1b2f6b', cape: '#fff3a0', hair: '#7fe9ff', skin: '#c98f6b', crown: '#fff3a0', third: '#ff9be8', eye: '#7fe9ff', emblem: 'burst', ec: '#fff3a0' },
  k => `Entrée : inflige ${k(16)} dégâts Foudre à tous les ennemis, chef compris.`,
  { ty: 'foudre', kw: 'c', enter: (G, u) => { G.enemies(u.own).forEach(t => G.hurt(t, G.sc(u, 16), 'foudre')); G.hurt(G.chef(1 - u.own), G.sc(u, 16), 'foudre'); } });
hero('eternite', 'Gardienne Éternelle', 'neutre', 'X', 8, 150, 16, 12, 'G', 'givre', { w: 56, c: '#e6fbff', cape: '#ff9be8', full: 1, hc: '#fff3a0', visor: 1, eye: '#7fe9ff', crown: '#fff3a0', emblem: 'hex', ec: '#ff9be8', mouth: 0 },
  k => `Fin de tour : vos héros gagnent ${k(6)} Armure et sont soignés de ${k(6)} PV.`,
  { ty: 'acier', kw: 'gs', end: (G, u) => G.allies(u.own).forEach(m => { G.ar(m, G.sc(u, 6)); G.heal(m, G.sc(u, 6)); }) });
if (typeof SPECIES !== 'undefined') SPECIES.behemoth = 'golem';

/* Chaque personnage non-héros (chef de faction, méchant) connaît sa clé, pour trouver son image (ILLUS_CHEF). */
for (const k in CHEFS) if (CHEFS[k].art) CHEFS[k].art.chef = k;
