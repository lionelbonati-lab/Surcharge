'use strict';
/* ============ Extension « Héritage » : passifs, voleurs de passifs, deux factions, bonus de faction, artéfacts, chapitres 6 à 15 ============ */

/* ---------- Héros à passif (aura) : agit tant qu'il est en jeu ----------
   aura : { atq } pour vos héros, { fatq } pour les héros adverses (valeurs négatives = malus). */
const PASSIF = 'Passif : ';
hero('generatrice', 'Génératrice', 'foudre', 'R', 3, 36, 6, 9, 'S', 'acier', { c: '#ffd21f', cape: '#16131f', hair: '#2196e8', skin: '#e9c3a5', emblem: 'bolt', ec: '#16131f', hs: 'ponytail' }, k => `${PASSIF}vos héros ont +${k(3)} ATQ.`, { aura: { atq: 3 } });
hero('commandant', 'Commandant d’Acier', 'acier', 'R', 4, 52, 9, 6, 'G', 'foudre', { w: 52, c: '#5d6778', cape: '#ff8a3d', hat: '#3d404a', skin: '#c98f6b', emblem: 'shield', ec: '#ff8a3d', scar: 1 }, k => `${PASSIF}vos héros ont +${k(3)} ATQ.`, { kw: 'g', aura: { atq: 3 } });
hero('brumeuse', 'La Brumeuse', 'psy', 'E', 4, 40, 6, 10, 'S', 'givre', { c: '#5a3fa8', hood: '#b98cff', skin: '#d9e3ea', eye: '#6ef3ff', emblem: 'wave', ec: '#e9f7ff' }, k => `${PASSIF}les héros adverses ont −${k(3)} ATQ.`, { aura: { fatq: -3 } });
hero('amplificateur', 'DJ Ampli', 'neon', 'R', 3, 34, 7, 8, 'S', 'foudre', { c: '#16131f', hair: '#ff4fa3', maskc: '#6ef3ff', skin: '#a8704e', emblem: 'wave', ec: '#ff4fa3', grin: 1, hs: 'afro' }, k => `${PASSIF}vos héros ont +${k(2)} ATQ.`, { aura: { atq: 2 } });
hero('ameardente', 'Âme Ardente', 'brasier', 'E', 5, 48, 12, 8, 'C', 'psy', { c: '#e8392f', cape: '#ffb300', hair: '#ff8a3d', skin: '#d6a27e', eye: '#ffd21f', emblem: 'flame', ec: '#ffd21f', hs: 'spiky' }, k => `${PASSIF}vos héros ont +${k(4)} ATQ.`, { aura: { atq: 4 } });
hero('brisegivre', 'Brise-Givre', 'givre', 'R', 3, 46, 8, 6, 'G', 'acier', { w: 50, c: '#bfefff', full: 1, hc: '#5ad1ff', visor: 1, eye: '#ffffff', emblem: 'snow', ec: '#2196e8', mouth: 0 }, k => `${PASSIF}les héros adverses ont −${k(3)} ATQ.`, { kw: 'g', aura: { fatq: -3 } });
hero('tacticien', 'Le Tacticien', 'neutre', 'E', 4, 40, 7, 9, 'S', 'psy', { c: '#3b4a6b', hat: '#16131f', skin: '#e9c3a5', eye: '#ffd21f', emblem: 'target', ec: '#ffd21f' }, k => `${PASSIF}vos héros ont +${k(2)} ATQ ; les héros adverses −${k(1)} ATQ.`, { aura: { atq: 2, fatq: -1 } });

/* ---------- Ceux qui volent ou annulent les passifs ---------- */
const hasAura = t => !t.mute && !!(CARDS[t.id].aura || t.xa);
hero('ouvrefaille', 'Ouvre-Faille', 'neutre', 'E', 4, 36, 8, 9, 'T', 'psy', { c: '#2a1f4a', hair: '#e9e4ff', skin: '#c98f6b', emblem: 'spiral', ec: '#63d8c1' }, 'Portail : le héros le plus cher de votre main entre en jeu, sans payer son coût.');
hero('brouilleur', 'Brouilleur', 'neutre', 'R', 2, 30, 7, 8, 'T', 'neon', { k: 'drone', c: '#8d99ae', c2: '#ff4fa3', eye: '#6ef3ff' }, 'Entrée : annule le talent et le passif d’un héros adverse.', { target: 'foeUnit', ai: 'stun', enter: (G, u, t) => G.mute(t) });
hero('voleuse', 'Voleuse d’Âmes', 'neutre', 'E', 4, 40, 10, 10, 'T', 'psy', { c: '#16131f', hood: '#3a0d2e', skin: '#c3cfc7', eye: '#ff4fd8', maskc: '#ff4fd8', emblem: 'spiral', ec: '#ff4fd8' }, 'Entrée : vole le passif d’un héros adverse : il le perd, elle le gagne.', { target: 'foeUnit', tf: hasAura, ai: 'stun', enter: (G, u, t) => G.absorb(u, t) });
hero('cameleon', 'Caméléon', 'neon', 'R', 3, 34, 8, 8, 'C', 'psy', { k: 'beast', c: '#19b99a', c2: '#ff4fa3', eye: '#ffd21f' }, 'Entrée : copie le passif d’un autre héros, allié ou adverse.', { target: 'unit', tf: hasAura, ai: 'stun', enter: (G, u, t) => G.absorb(u, t, 1) });
hero('exorciste', 'Exorciste', 'psy', 'R', 3, 36, 6, 10, 'T', 'acier', { c: '#ffffff', cape: '#5a3fa8', hair: '#16131f', skin: '#8d5a3c', emblem: 'eye', ec: '#5a3fa8' }, 'Frappe : annule le talent et le passif du héros frappé.', { hit: (G, u, t) => { if (t && !t.isChef) G.mute(t); } });
obj('champneutre', 'Champ Neutralisant', 'neutre', 'E', 3, 'hex', () => 'Annule les talents et les passifs de tous les héros adverses.', (G, k, t, i) => G.foes(i).forEach(f => G.mute(f)), { aiok: (G, i) => G.foes(i).filter(f => !f.mute && (CARDS[f.id].aura || CARDS[f.id].end || CARDS[f.id].hit || f.g || f.d)).length >= 2 });

/* ---------- Nouvelles factions ---------- */
POWERS.hurlement = { n: 'Hurlement', icon: 'wave', ok: (G, i) => G.allies(i).length > 0, text: l => `Vos héros deviennent Survoltés (1 tour) et gagnent +${l} ATQ.`, use: (G, i, t, l) => G.allies(i).forEach(u => { G.up(u, 2); G.stat(u, l); }) };
POWERS.benediction = { n: 'Bénédiction', icon: 'plus', text: (l, k) => `Soigne ${k(3 + 2 * l)} PV à votre chef et à vos héros, qui gagnent ${k(2 + l)} Armure.`, use: (G, i, t, l, k) => { G.heal(G.chef(i), k(3 + 2 * l)); G.allies(i).forEach(u => { G.heal(u, k(3 + 2 * l)); G.ar(u, k(2 + l)); }); } };
Object.assign(CHEFS, {
  croc: { n: 'Croc', f: 'meute', pw: 'hurlement', alias: 'Celle qui mène la horde', bio: 'Garde forestière la nuit de l’Onde. Les bêtes de la forêt l’ont suivie en ville, et elle les a suivies au combat.', art: { c: '#6b4a2b', cape: '#3f5a3a', hair: '#e9e2cf', skin: '#c98f6b', eye: '#ffd21f', emblem: 'fist', ec: '#ffd21f', scar: 1, hs: 'long' } },
  aurore: { n: 'Aurore', f: 'celeste', pw: 'benediction', alias: 'La lumière qui ne s’éteint pas', bio: 'Infirmière de nuit, elle a reçu l’Onde comme une aube. Depuis, ses mains soignent… et ses ailes protègent.', art: { c: '#ffffff', cape: '#7fd6ff', hair: '#ffd21f', skin: '#f1cdb7', crown: '#ffd21f', eye: '#2196e8', emblem: 'plus', ec: '#ffb300', hs: 'bun' } },
});
FACTIONS.meute = { n: 'La Meute Sauvage', c: '#a0703c', chef: 'croc', d: 'Bêtes, passifs de meute et frappes en nombre. Types mêlés : Acier, Givre, Brasier, Foudre.' };
FACTIONS.celeste = { n: 'L’Ordre de l’Aube', c: '#7fd6ff', chef: 'aurore', d: 'Soins, Armure et passifs protecteurs. Types mêlés : Psy, Foudre, Acier.' };
PLAYABLE.push('meute', 'celeste');
/* La Meute Sauvage */
hero('louveteau', 'Louveteau', 'meute', 'C', 1, 26, 9, 4, 'C', 'acier', { k: 'beast', c: '#8d99ae', c2: '#e9e2cf', eye: '#ffd21f' }, '', { kw: 'c' });
hero('loupgris', 'Loup Gris', 'meute', 'C', 2, 38, 11, 5, 'C', 'acier', { k: 'beast', c: '#5d6778', c2: '#bfc7d1', eye: '#6ef3ff' }, 'Frappe : gagne +1 ATQ.', { hit: (G, u) => G.stat(u, 1) });
hero('ours', 'Ours des Cavernes', 'meute', 'C', 3, 58, 12, 5, 'G', 'givre', { k: 'beast', c: '#5a3a22', c2: '#8a6a4a', eye: '#ff5a36' }, '', { kw: 'g' });
hero('faucon', 'Faucon d’Orage', 'meute', 'R', 2, 26, 6, 11, 'T', 'brasier', { k: 'beast', c: '#b08a5a', c2: '#ffd21f', eye: '#16131f' }, k => `Entrée : inflige ${k(5)} dégâts Foudre à une cible ennemie.`, { target: 'foe', ai: 'dmg', an: 5, enter: (G, u, t) => G.hurt(t, G.sc(u, 5), 'foudre') });
hero('alpha', 'Loup Alpha', 'meute', 'R', 4, 50, 12, 6, 'C', 'brasier', { k: 'beast', c: '#2a2a35', c2: '#ff5a36', eye: '#ffd21f' }, k => `${PASSIF}vos héros ont +${k(3)} ATQ.`, { aura: { atq: 3 } });
hero('chamane', 'Chamane des Bois', 'meute', 'R', 3, 36, 5, 9, 'S', 'psy', { c: '#3f5a3a', hood: '#6b4a2b', skin: '#a8704e', eye: '#6df09a', emblem: 'heart', ec: '#6df09a' }, k => `Fin de tour : soigne ${k(4)} PV à vos héros.`, { end: (G, u) => G.allies(u.own).forEach(m => G.heal(m, G.sc(u, 4))) });
hero('tigredents', 'Tigre à Dents de Sabre', 'meute', 'E', 5, 60, 15, 6, 'C', 'givre', { k: 'beast', c: '#ff8a3d', c2: '#16131f', eye: '#6df09a' }, '', { kw: 'd' });
hero('fenrir', 'Fenrir', 'meute', 'L', 7, 92, 17, 8, 'C', 'foudre', { k: 'beast', c: '#e9f7ff', c2: '#5ad1ff', eye: '#ff4fd8' }, k => `${PASSIF}vos héros ont +${k(4)} ATQ ; les héros adverses −${k(2)} ATQ.`, { aura: { atq: 4, fatq: -2 } });
obj('pistage', 'Pistage', 'meute', 'C', 2, 'target', k => `Un héros allié gagne +${k(3)} ATQ et Célérité.`, (G, k, t) => { G.stat(t, k(3)); G.kw(t, 'c'); }, { target: 'allyUnit', ai: 'up' });
obj('appelmeute', 'Appel de la Meute', 'meute', 'R', 3, 'wave', () => 'Invoque deux Louveteaux.', (G, k, t, i) => { G.sum(i, 'louveteau'); G.sum(i, 'louveteau'); }, { ex: 1, aiok: (G, i) => heroCnt(i) <= 2 });
/* L'Ordre de l’Aube */
hero('novice', 'Novice de l’Aube', 'celeste', 'C', 1, 26, 5, 7, 'S', 'foudre', { c: '#ffffff', hair: '#ffd21f', skin: '#f6d7bd', emblem: 'plus', ec: '#7fd6ff', grin: 1 }, k => `Entrée : soigne ${k(8)} PV à votre chef.`, { enter: (G, u) => G.heal(G.chef(u.own), G.sc(u, 8)) });
hero('gardienlum', 'Gardien de Lumière', 'celeste', 'C', 2, 40, 7, 5, 'G', 'psy', { w: 50, c: '#ffe9a8', full: 1, hc: '#ffffff', visor: 1, eye: '#ffd21f', emblem: 'shield', ec: '#ffb300', mouth: 0 }, k => `Entrée : gagne ${k(6)} Armure.`, { kw: 'g', enter: (G, u) => G.ar(u, G.sc(u, 6)) });
hero('paladin', 'Paladine', 'celeste', 'C', 3, 48, 11, 6, 'C', 'foudre', { w: 48, c: '#7fd6ff', cape: '#ffffff', hair: '#ffd21f', skin: '#d6a27e', emblem: 'crown', ec: '#ffffff', hs: 'ponytail' }, k => `Frappe : soigne ${k(4)} PV à votre chef.`, { hit: (G, u) => G.heal(G.chef(u.own), G.sc(u, 4)) });
hero('archange', 'Archange', 'celeste', 'R', 4, 48, 10, 12, 'T', 'acier', { c: '#ffffff', cape: '#ffd21f', hair: '#fff6c9', skin: '#e9c3a5', eye: '#2196e8', emblem: 'star', ec: '#ffd21f', crown: '#ffd21f' }, '', { kw: 'c' });
hero('pretresse', 'Prêtresse de l’Aube', 'celeste', 'R', 3, 40, 7, 10, 'S', 'psy', { c: '#ffe9a8', hood: '#ffffff', skin: '#c98f6b', eye: '#ffb300', emblem: 'plus', ec: '#ffb300' }, k => `Fin de tour : soigne ${k(5)} PV à votre chef et à l’allié le plus blessé.`, { end: (G, u) => { G.heal(G.chef(u.own), G.sc(u, 5)); const m = G.allies(u.own).sort((a, b) => (b.maxHp - b.hp) - (a.maxHp - a.hp))[0]; if (m) G.heal(m, G.sc(u, 5)); } });
hero('seraphin', 'Séraphin', 'celeste', 'E', 5, 58, 12, 15, 'T', 'foudre', { w: 46, c: '#fff6c9', cape: '#7fd6ff', hair: '#ffffff', skin: '#f1cdb7', third: '#ffd21f', eye: '#ffd21f', emblem: 'star', ec: '#7fd6ff' }, k => `${PASSIF}vos héros ont +${k(3)} ATQ.`, { aura: { atq: 3 } });
hero('oracleaube', 'Oracle de l’Aube', 'celeste', 'E', 4, 40, 6, 10, 'S', 'psy', { c: '#7fd6ff', hood: '#fff6c9', skin: '#e9c3a5', eye: '#ffffff', emblem: 'eye', ec: '#ffd21f' }, k => `Entrée : purifie vos héros (retire les effets négatifs) ; ils gagnent ${k(5)} Armure.`, { enter: (G, u) => G.allies(u.own).forEach(m => { G.cleanse(m); G.ar(m, G.sc(u, 5)); }) });
hero('lumiere', 'Lumière Éternelle', 'celeste', 'L', 7, 80, 12, 14, 'S', 'foudre', { w: 48, c: '#ffffff', cape: '#ffd21f', hair: '#fff6c9', skin: '#f6d7bd', crown: '#ffd21f', third: '#7fd6ff', eye: '#ffd21f', emblem: 'star', ec: '#ffb300' }, k => `${PASSIF}vos héros ont +${k(3)} ATQ. Fin de tour : soigne ${k(5)} PV à vos héros.`, { aura: { atq: 3 }, end: (G, u) => G.allies(u.own).forEach(m => G.heal(m, G.sc(u, 5))) });
obj('eaubenite', 'Eau Bénite', 'celeste', 'C', 1, 'plus', k => `Soigne ${k(15)} PV à votre chef ou à un héros allié.`, (G, k, t) => G.heal(t, k(15)), { target: 'ally', ai: 'heal' });
obj('sanctuaire', 'Sanctuaire', 'celeste', 'R', 4, 'shield', k => `Vos héros gagnent Champ de force et ${k(5)} Armure.`, (G, k, t, i) => G.allies(i).forEach(u => { G.kw(u, 's'); G.ar(u, k(5)); }), { ex: 1, aiok: (G, i) => G.allies(i).length >= 2 });
/* Types des nouvelles factions : chaque héros garde un type existant. */
Object.entries({ louveteau: 'neutre', loupgris: 'givre', ours: 'acier', faucon: 'foudre', alpha: 'brasier', chamane: 'neutre', tigredents: 'acier', fenrir: 'givre',
  novice: 'psy', gardienlum: 'acier', paladin: 'acier', archange: 'foudre', pretresse: 'psy', seraphin: 'foudre', oracleaube: 'psy', lumiere: 'foudre' })
  .forEach(([id, ty]) => { const c = CARDS[id]; c.ty = ty; if (c.cov === ty) c.cov = ty === 'psy' ? 'foudre' : 'psy'; });
STARTER.meute = D('louveteau*2 loupgris*2 ours*2 faucon*2 alpha*2 chamane*2 pistage*2 appelmeute*2 mercenaire*2 grenade serum');
STARTER.celeste = D('novice*2 gardienlum*2 paladin*2 archange*2 pretresse*2 seraphin eaubenite*2 sanctuaire*2 mercenaire*2 grenade serum medecin');
PRESET.meute = D('louveteau*2 loupgris*2 ours*2 faucon*2 alpha*2 chamane*2 tigredents*2 fenrir pistage*2 appelmeute*2 grenade');
PRESET.celeste = D('novice*2 gardienlum*2 paladin*2 archange*2 pretresse*2 seraphin*2 oracleaube lumiere eaubenite*2 sanctuaire*2 serum');

/* ---------- Bonus de faction : actif si le deck compte au moins 10 cartes de la faction de son chef ---------- */
const FBONUS = {
  foudre: { n: 'Survoltage', d: 'Tes héros arrivent avec +2 ATQ.', enter: (G, i, k, u) => G.stat(u, 2) },
  acier: { n: 'Blindage', d: 'Tes héros arrivent avec 6 Armure.', enter: (G, i, k, u) => G.ar(u, k(6)) },
  psy: { n: 'Prescience', d: 'Tu commences avec une carte de plus en main.', start: (G, i) => G.draw(i, 1) },
  neon: { n: 'Pot-de-vin', d: '+1 Énergie à ton premier tour.', turn: (G, i) => { if (B.round === 1) G.energy(i, 1); } },   // marche aussi pour le second joueur (son bonus était déjà au plafond)
  brasier: { n: 'Rage', d: 'Tes héros arrivent avec +2 ATQ.', enter: (G, i, k, u) => G.stat(u, 2) },
  givre: { n: 'Permafrost', d: 'La jauge de dégâts de ton chef est plus grande (+15) : les coups la remplissent moins vite.', start: (G, i, k) => { const c = G.chef(i); c.maxHp += k(15); c.hp += k(15); } },
  meute: { n: 'Instinct de meute', d: 'Tes héros arrivent avec +1 ATQ.', enter: (G, i, k, u) => G.stat(u, 1) },
  celeste: { n: 'Grâce', d: 'Ton chef se soigne de 3 PV à chaque début de tour.', turn: (G, i, k) => G.heal(G.chef(i), k(3)) },
};

/* ---------- Artéfacts : 9 types, chacun en 6 raretés (Commun → Céleste), équipés sur les chefs de faction dans l'Armurerie ----------
   Un artéfact s'écrit « type:rareté » (ex. 'couronne:E'). On achète les Communs et les Rares (ART_PRICE) ; 4 exemplaires identiques
   (même type, même rareté) s'assemblent en 1 exemplaire de la rareté suivante. rar : rareté de l'artéfact avant les raretés multiples
   (anciennes sauvegardes, anciens codes sans rareté). Effets chiffrés : valeur du Rare × ART_MUL ; les autres montent par paliers (v).
   d(r) : texte à la rareté r ; start / turn / enter (G, i, k, u, r) ; pw(i, r) : Énergie retirée au coût du pouvoir du chef. */
const ART_MUL = { C: 0.7, R: 1, E: 1.35, L: 1.75, M: 2.25, X: 2.8 }, ART_PRICE = { C: 150, R: 450 };
const artN = (b, r) => Math.round(b * (ART_MUL[r] || 1));
const artNth = n => (n === 1 ? '1er' : n + 'ᵉ');
const ARTS = {
  couronne: { n: 'Couronne du Commandeur', icon: 'crown', rar: 'R', d: r => `La jauge de dégâts de ton chef est plus grande (+${artN(20, r)}) : les coups la remplissent moins vite.`,
    start: (G, i, k, u, r) => { const c = G.chef(i), n = k(artN(20, r)); c.maxHp += n; c.hp += n; } },
  egide: { n: 'Égide', icon: 'shield', rar: 'R', d: r => `Ton chef commence avec ${artN(15, r)} Armure.`, start: (G, i, k, u, r) => { G.chef(i).ar += k(artN(15, r)); } },
  amulette: { n: 'Amulette de Vie', icon: 'heart', rar: 'R', d: r => `Ton chef se soigne de ${artN(4, r)} PV à chaque début de tour.`, turn: (G, i, k, u, r) => G.heal(G.chef(i), k(artN(4, r))) },
  /* v : [cartes en plus dans la main de départ, tour où tu pioches une carte de plus (0 : aucun)]. */
  grimoire: { n: 'Grimoire des Ruses', icon: 'cards', rar: 'E', v: { C: [0, 3], R: [0, 2], E: [1, 0], L: [1, 3], M: [2, 0], X: [2, 2] },
    d: r => { const [s, t] = ARTS.grimoire.v[r]; return [s ? `Tu commences avec ${s > 1 ? s + ' cartes' : 'une carte'} de plus en main` : '', t ? `${s ? 'tu' : 'Tu'} pioches une carte de plus au début de ton ${artNth(t)} tour` : ''].filter(Boolean).join(', et ') + '.'; },
    start: (G, i, k, u, r) => { const s = ARTS.grimoire.v[r][0]; if (s) G.draw(i, s); },
    turn: (G, i, k, u, r) => { const t = ARTS.grimoire.v[r][1]; if (t && B.round === t) G.draw(i, 1); } },
  orbe: { n: 'Orbe d’Orage', icon: 'bolt', rar: 'E', d: r => `Début de tour : ${artN(3, r)} dégâts Foudre à un héros adverse au hasard.`,
    turn: (G, i, k, u, r) => { const f = G.rnd(G.foes(i)); if (f) G.hurt(f, k(artN(3, r)), 'foudre'); } },
  /* v : [Énergie en moins au début, Énergie en moins ensuite, à partir de ton n-ième tour]. */
  cape: { n: 'Cape du Stratège', icon: 'spiral', rar: 'E', v: { C: [0, 1, 4], R: [0, 1, 2], E: [1, 1, 1], L: [1, 2, 6], M: [1, 2, 4], X: [1, 2, 2] },
    d: r => { const [a, b, t] = ARTS.cape.v[r], c = n => (n >= POWER_COST ? 'ne coûte plus d’Énergie' : `coûte ${n} Énergie de moins`);
      return !a ? `À partir de ton ${artNth(t)} tour, le pouvoir de ton chef ${c(b)}.` : a === b ? `Le pouvoir de ton chef ${c(a)}.` : `Le pouvoir de ton chef ${c(a)}, puis ${c(b)} à partir de ton ${artNth(t)} tour.`; },
    pw: (i, r) => { const [a, b, t] = ARTS.cape.v[r]; return B && B.round >= t ? b : a; } },
  /* v : [+ATQ, Armure] pour chaque héros qui arrive. */
  etendard: { n: 'Étendard de Guerre', icon: 'up', rar: 'L', v: { C: [0, 2], R: [0, 3], E: [1, 3], L: [1, 4], M: [1, 6], X: [2, 7] },
    d: r => { const [s, a] = ARTS.etendard.v[r]; return `Tes héros arrivent avec ${s ? `+${s} ATQ et ` : ''}${a} Armure.`; },
    enter: (G, i, k, u, r) => { const [s, a] = ARTS.etendard.v[r]; if (s) G.stat(u, s); G.ar(u, k(a)); } },
  /* v : [Énergie max en plus dès ton 1er tour, tours avec +1 Énergie, Énergie max au-delà de 8]. */
  gantelet: { n: 'Gantelet de l’Onde', icon: 'fist', rar: 'L', v: { C: [0, 1, 0], R: [0, 2, 0], E: [0, 4, 0], L: [1, 0, 0], M: [1, 0, 1], X: [2, 0, 1] },
    d: r => { const [m, t, x] = ARTS.gantelet.v[r];
      return m ? `Ton Énergie maximale gagne +${m} dès ton premier tour${x ? ` et peut monter jusqu’à ${E_CAP + x}` : ''}.` : `+1 Énergie ${t > 1 ? `à chacun de tes ${t} premiers tours` : 'à ton premier tour'}.`; },
    turn: (G, i, k, u, r) => {
      const [m, t, x] = ARTS.gantelet.v[r], s = B.p[i];
      if (m && B.round === 1) { const n = Math.max(0, Math.min(m, E_CAP - 1 - s.emax)); if (n) { s.emax += n; G.energy(i, n); } }
      if (t && B.round <= t) G.energy(i, 1);
      if (x && s.emax >= E_CAP && s.emax < E_CAP + x) { s.emax++; G.energy(i, 1); }
    } },
  /* v : [Armure du chef, Armure de chaque héros] à chaque début de tour. */
  sablier: { n: 'Sablier Brisé', icon: 'hourglass', rar: 'L', v: { C: [1, 1], R: [2, 1], E: [2, 2], L: [3, 2], M: [4, 3], X: [5, 3] },
    d: r => { const [c, h] = ARTS.sablier.v[r]; return `Début de tour : ton chef gagne ${c} Armure et tes héros ${h} Armure.`; },
    turn: (G, i, k, u, r) => { const [c, h] = ARTS.sablier.v[r]; G.chef(i).ar += k(c); G.allies(i).forEach(x => G.ar(x, k(h))); } },
};
/* Code d'artéfact validé « type:rareté », ou '' ; un ancien code sans rareté prend la rareté d'avant (ARTS[type].rar). */
function artCode(x) {
  if (typeof x !== 'string' || x.length > 24) return '';
  const m = /^([a-z]+)(?::([CRELMX]))?$/.exec(x);
  return m && Object.prototype.hasOwnProperty.call(ARTS, m[1]) ? m[1] + ':' + (m[2] || ARTS[m[1]].rar) : '';
}
const artAt = (a, r) => artCode(a + ':' + r);
/* Artéfact d'un adversaire : au moins la rareté r (les combats réglés avec l'ancienne rareté la gardent). */
const artMin = (a, r) => artAt(a, RAR_ORD[Math.max(RAR_ORD.indexOf(ARTS[a].rar), RAR_ORD.indexOf(r))]);
/* Effets d'un artéfact équipé, rareté fixée : { a, r, n, icon, d, start, turn, enter, pw } (pour hooks() et pwCost()). */
const ART_FX = {};
function artObj(x) {
  const c = artCode(x);
  if (!c) return null;
  if (ART_FX[c]) return ART_FX[c];
  const [a, r] = c.split(':'), A = ARTS[a], o = { a, r, n: A.n, icon: A.icon, d: A.d(r) };
  for (const k of ['start', 'turn', 'enter']) if (A[k]) o[k] = (G, i, kk, u) => A[k](G, i, kk, u, r);
  if (A.pw) o.pw = i => A.pw(i, r);
  return (ART_FX[c] = o);
}
const artName = x => { const o = artObj(x); return o ? `${o.n} (${RAR[o.r].n})` : ''; };
/* Énergie retirée au coût du pouvoir du chef i par son artéfact. */
const artPw = i => { const o = B && B.p[i] && artObj(B.p[i].art); return o && o.pw ? o.pw(i) : 0; };

/* ---------- Histoire : chapitres 6 à 15 ---------- */
/* Deck d'un méchant : cartes de ses factions et mercenaires, plus de raretés hautes à mesure que l'histoire avance. */
function storyDeck(facs, seed, tier) {
  let h = seed * 7919 + 17;
  const rnd = () => (h = (h * 16807 + 11) % 2147483647) / 2147483647, rk = { C: 0, R: 1, E: 2, L: 3, M: 4, X: 5 };
  const pool = Object.values(CARDS).filter(c => c.rar !== 'T' && !c.season && (facs.includes(c.f) || c.f === 'neutre') && (!c.ex || c.f === facs[0]));
  const sorted = pool.map(c => [rnd() + rk[c.rar] * tier * 0.55 + (facs.includes(c.f) ? 0.45 : 0) - (c.type === 'hero' && c.cost >= 6 ? 0.3 : 0), c]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const deck = [], has = id => deck.filter(x => x === id).length;
  const add = c => { for (let j = has(c.id); j < maxCopies(c) && deck.length < DECK_SIZE; j++) deck.push(c.id); };
  const heroes = sorted.filter(c => c.type === 'hero');
  heroes.filter(c => c.cost <= 2).slice(0, 2).forEach(add);
  heroes.forEach(c => { if (deck.length < Math.round(DECK_SIZE * 0.72)) add(c); });   // une carte de chaque : environ 7 héros sur 10 (v187 : 10 héros et 4 objets dans un deck de 14)
  sorted.filter(c => c.type !== 'hero').forEach(add);
  heroes.forEach(add);
  return deck;
}
/* Méchants : [clé, nom, pouvoir, factions du deck, phrase, apparence]. */
const VILLAINS = [
  // Chapitre 6 · La Forêt Hurlante
  ['braconnier', 'Le Braconnier', 'renfort', ['meute', 'acier'], '« Belles bêtes. Elles feront de jolis trophées. »', { c: '#5d4a3a', hat: '#3f5a3a', skin: '#c98f6b', emblem: 'target', ec: '#e8392f', scar: 1 }],
  ['louvegarou', 'Loup-Garou', 'hurlement', ['meute', 'brasier'], '« GRRRR… la lune est pleine. »', { k: 'beast', c: '#3b2a1e', c2: '#8a6a4a', eye: '#ffd21f' }],
  ['druidesse', 'Druidesse Corrompue', 'suggestion', ['meute', 'psy'], '« La forêt t’avale. Ne résiste pas. »', { c: '#24401f', hood: '#3f6b3a', skin: '#a8c3a0', eye: '#ff4fd8', emblem: 'spiral', ec: '#c8e6a0' }],
  ['roicrocs', 'Le Roi des Crocs', 'hurlement', ['meute', 'givre'], '« La meute n’a qu’un roi. »', { w: 54, c: '#2a2a35', cape: '#8a2a0a', skin: '#8d5a3c', crown: '#e9e2cf', horns: '#e9e2cf', eye: '#ff5a36', emblem: 'fist', ec: '#e9e2cf' }],
  // Chapitre 7 · La Cité des Nuages
  ['inquisiteur', 'L’Inquisiteur', 'benediction', ['celeste', 'acier'], '« La lumière juge. Et elle te condamne. »', { c: '#ffffff', hood: '#7a1f2b', skin: '#e9c3a5', eye: '#ffd21f', emblem: 'eye', ec: '#7a1f2b' }],
  ['harpie', 'Reine Harpie', 'decharge', ['celeste', 'foudre'], '« De là-haut, tu es si petit. »', { c: '#5a7fb0', cape: '#ffd21f', hair: '#e9f7ff', skin: '#d9e3ea', eye: '#ff5a36', emblem: 'speed', ec: '#ffd21f' }],
  ['golemnuage', 'Golem de Nuées', 'rustine', ['celeste', 'givre'], '« … ORAGE … »', { k: 'mech', c: '#e9f7ff', c2: '#7fd6ff', eye: '#ffd21f' }],
  ['archonte', 'L’Archonte Déchu', 'benediction', ['celeste', 'psy'], '« J’ai été un héros. Regarde ce que la lumière m’a fait. »', { w: 50, c: '#3b3a4a', cape: '#ffd21f', hair: '#ffffff', skin: '#bcd7e6', crown: '#8d99ae', eye: '#ffd21f', emblem: 'star', ec: '#ffd21f' }],
  // Chapitre 8 · Les Égouts
  ['ratking', 'Le Roi des Rats', 'drones', ['neon', 'meute'], '« Mes enfants ont faim. »', { c: '#5d6778', hood: '#3b2a1e', skin: '#a8a090', eye: '#ff5a36', emblem: 'skull', ec: '#6df09a' }],
  ['toxine', 'Docteur Toxine', 'suggestion', ['psy', 'neon'], '« Une petite piqûre, et tout ira mieux. »', { c: '#6df09a', full: 1, hc: '#2a2a35', visor: 1, eye: '#6df09a', emblem: 'plus', ec: '#16131f', mouth: 0 }],
  ['egoutier', 'L’Égoutier', 'renfort', ['acier', 'givre'], '« Personne ne descend ici. Personne ne remonte. »', { w: 54, c: '#3f5a3a', hat: '#5d4a3a', skin: '#8d5a3c', emblem: 'wall', ec: '#ffd21f', scar: 1 }],
  ['hydre', 'L’Hydre Mécanique', 'neant', ['acier', 'neon'], '« COUPE UNE TÊTE… DEUX REPOUSSENT. »', { k: 'mech', c: '#19b99a', c2: '#3d404a', eye: '#ff4fd8' }],
  // Chapitre 9 · La Station Orbitale
  ['cosmonaute', 'Cosmonaute Perdue', 'decharge', ['foudre', 'givre'], '« Houston ? Houston, j’ai un intrus. »', { c: '#ffffff', full: 1, hc: '#e9f7ff', visor: 1, eye: '#2196e8', emblem: 'star', ec: '#e8392f', mouth: 0 }],
  ['ia', 'Intelligence ORBIS', 'drones', ['neon', 'foudre'], '« Probabilité de ta défaite : 99,7 %. »', { k: 'drone', c: '#16131f', c2: '#6ef3ff', eye: '#ff4fd8' }],
  ['xeno', 'Xéno', 'neant', ['psy', 'brasier'], '« Ssssh… ta planète a un goût délicieux. »', { k: 'beast', c: '#19b99a', c2: '#8a3ffc', eye: '#ffd21f' }],
  ['amiral', 'Amiral Nova', 'incendie', ['foudre', 'brasier', 'acier'], '« Feu à volonté ! »', { w: 52, c: '#1d3b6b', cape: '#ffd21f', hat: '#16131f', skin: '#d6a27e', emblem: 'star', ec: '#ffd21f', scar: 1 }],
  // Chapitre 10 · Le Désert de Verre
  ['nomade', 'La Nomade', 'decharge', ['brasier', 'meute'], '« Le désert ne pardonne pas. Moi non plus. »', { c: '#d6a27e', hood: '#ffb300', skin: '#a8704e', maskc: '#7a1f2b', emblem: 'speed', ec: '#ffd21f' }],
  ['scorpion', 'Scorpion de Verre', 'neant', ['givre', 'acier'], '« Clic. Clic. Clic. »', { k: 'beast', c: '#7fd6ff', c2: '#ffffff', eye: '#ff5a36' }],
  ['mirage', 'Mirage', 'suggestion', ['psy', 'celeste'], '« Suis-je vraiment là ? »', { c: '#ffe08a', cape: '#ff8a3d', hair: '#ffffff', skin: '#ffe9c9', eye: '#ff4fd8', emblem: 'wave', ec: '#ff4fd8' }],
  ['pharaon', 'Le Pharaon d’Acier', 'renfort', ['acier', 'celeste'], '« Agenouille-toi devant l’éternité. »', { w: 52, c: '#ffd21f', cape: '#2196e8', full: 1, hc: '#ffb300', crown: '#2196e8', eye: '#16131f', emblem: 'crown', ec: '#2196e8', mouth: 0 }],
  // Chapitre 11 · Le Musée Interdit
  ['gardiennuit', 'Gardien de Nuit', 'renfort', ['acier', 'psy'], '« Le musée est fermé. Pour toujours. »', { c: '#1d3b6b', hat: '#16131f', skin: '#c98f6b', eye: '#ffd21f', emblem: 'lock', ec: '#ffd21f' }],
  ['momie', 'La Momie', 'suggestion', ['psy', 'givre'], '« Mmmh… trois mille ans à t’attendre. »', { c: '#e9e2cf', full: 1, hc: '#e9e2cf', eye: '#6ef3ff', emblem: 'hourglass', ec: '#6ef3ff', mouth: 0 }],
  ['tableau', 'Le Tableau Vivant', 'neant', ['neon', 'psy'], '« Viens dans le cadre. Il y a de la place. »', { c: '#8a3ffc', cape: '#ffd21f', hair: '#e8392f', skin: '#f6d7bd', maskc: '#ffd21f', emblem: 'star', ec: '#ff4fa3' }],
  ['conservateur', 'Le Conservateur', 'blizzard', ['givre', 'celeste'], '« Chaque héros mérite sa vitrine. »', { w: 48, c: '#3d404a', cape: '#bfefff', hair: '#ffffff', skin: '#e9c3a5', eye: '#5ad1ff', emblem: 'snow', ec: '#bfefff', hs: 'swept' }],
  // Chapitre 12 · Le Miroir Brisé
  ['refletf', 'Reflet de Fulgur', 'decharge', ['foudre'], '« Je suis toi, en plus rapide. »', { c: '#16131f', cape: '#ffd21f', cowl: '#16131f', emblem: 'bolt', ec: '#ffd21f', skin: '#8d99ae', eye: '#ff4fd8' }],
  ['refleta', 'Reflet de Rempart', 'renfort', ['acier'], '« Rien ne passe. Pas même toi. »', { w: 54, c: '#16131f', full: 1, hc: '#3d404a', visor: 1, eye: '#ff4fd8', emblem: 'shield', ec: '#ff4fd8', mouth: 0 }],
  ['refletc', 'Reflet de Cendra', 'incendie', ['brasier'], '« Ton feu est le mien. »', { c: '#16131f', cape: '#8a2a0a', hair: '#8a3ffc', skin: '#8d99ae', eye: '#ff4fd8', emblem: 'flame', ec: '#ff4fd8' }],
  ['miroir', 'Le Maître des Miroirs', 'suggestion', ['psy', 'neon', 'celeste'], '« Combien de toi faudra-t-il briser ? »', { w: 48, c: '#d9e3ea', cape: '#8a3ffc', full: 1, hc: '#ffffff', crown: '#d9e3ea', eye: '#8a3ffc', emblem: 'eye', ec: '#8a3ffc', mouth: 0 }],
  // Chapitre 13 · L'Usine à Cauchemars
  ['contremaitre', 'Le Contremaître', 'rustine', ['acier', 'brasier'], '« Cadence ! Plus vite ! »', { w: 52, c: '#ff8a3d', hat: '#ffd21f', skin: '#a8704e', emblem: 'wall', ec: '#16131f', scar: 1 }],
  ['poupee', 'Poupée Mécanique', 'drones', ['neon', 'acier'], '« On joue ? On joue ? On joue ? »', { k: 'drone', c: '#ffb3d1', c2: '#ffffff', eye: '#16131f' }],
  ['croquemitaine', 'Le Croque-Mitaine', 'suggestion', ['psy', 'meute'], '« Je suis sous ton lit depuis toujours. »', { w: 50, c: '#16131f', hood: '#2a2a35', skin: '#3d404a', eye: '#ffd21f', emblem: 'skull', ec: '#ffd21f' }],
  ['reine-cauchemar', 'La Reine des Cauchemars', 'neant', ['psy', 'neon', 'brasier'], '« Dors. Et ne te réveille jamais. »', { w: 50, c: '#1d0d33', cape: '#ff4fd8', hair: '#16131f', skin: '#c3cfc7', crown: '#ff4fd8', third: '#ffd21f', eye: '#ff4fd8', emblem: 'spiral', ec: '#ff4fd8' }],
  // Chapitre 14 · La Tour de l'Onde
  ['sentinelleonde', 'Sentinelle de l’Onde', 'renfort', ['acier', 'foudre', 'givre'], '« Accès refusé. »', { k: 'mech', c: '#3d404a', c2: '#8a3ffc', eye: '#ff4fd8' }],
  ['jumeaux', 'Les Jumeaux de l’Onde', 'decharge', ['foudre', 'psy', 'neon'], '« Deux fois plus de pouvoir. Deux fois plus de douleur. »', { c: '#8a3ffc', hair: '#ffd21f', maskc: '#16131f', skin: '#e9c3a5', emblem: 'echo', ec: '#ffd21f' }],
  ['gardienne', 'La Gardienne des Clés', 'benediction', ['celeste', 'givre', 'acier'], '« Chaque étage est une épreuve. Celui-ci est le dernier pour toi. »', { c: '#ffffff', cape: '#8a3ffc', hood: '#ffe9a8', skin: '#d6a27e', eye: '#8a3ffc', emblem: 'lock', ec: '#ffd21f' }],
  ['architecte', 'L’Architecte', 'neant', ['neon', 'acier', 'psy', 'celeste'], '« J’ai construit cette ville. J’ai construit l’Onde. »', { w: 50, c: '#16131f', cape: '#ffd21f', hat: '#ffd21f', skin: '#c98f6b', eye: '#ffd21f', emblem: 'hex', ec: '#ffd21f' }],
  // Chapitre 15 · Le Cœur de l'Onde
  ['echo1', 'Écho de l’Onde', 'suggestion', ['psy', 'neon', 'givre'], '« … tu entends ? C’est ton cœur qui bat moins vite. »', { k: 'entropie' }],
  ['titanonde', 'Titan de l’Onde', 'incendie', ['brasier', 'meute', 'acier'], '« JE SUIS LA COLÈRE DE LA VILLE. »', { k: 'mech', c: '#1d0d33', c2: '#ff4fd8', eye: '#ffd21f' }],
  ['entropie2', 'Entropie Renaissante', 'neant', ['psy', 'neon', 'brasier', 'givre'], '« Tu croyais m’avoir vaincue ? Je suis revenue plus forte. »', { k: 'entropie' }],
  ['onde', 'L’Onde', 'neant', ['foudre', 'acier', 'psy', 'neon', 'brasier', 'givre', 'meute', 'celeste'], '« Je suis le pouvoir que tu portes. Je reprends tout. »', { w: 56, c: '#ffffff', cape: '#8a3ffc', full: 1, hc: '#16131f', crown: '#ffd21f', third: '#ff4fd8', eye: '#ffd21f', emblem: 'star', ec: '#8a3ffc', mouth: 0 }],
];
const NEW_ACTS = [
  ['La Forêt Hurlante', 'Au nord de la ville, la forêt s’est mise à hurler. Les bêtes de l’Onde sortent des bois, et quelqu’un les chasse.'],
  ['La Cité des Nuages', 'Une ville flotte au-dessus de Néo-Lutèce. Ses gardiens se disent envoyés par la lumière. Ils ne sont pas tous d’accord.'],
  ['Les Égouts', 'Sous la ville, quelque chose grouille. Les égouts mènent à un laboratoire que personne n’aurait dû construire.'],
  ['La Station Orbitale', 'Le signal vient de l’espace. Une station abandonnée tourne au-dessus de la ville et son équipage a changé.'],
  ['Le Désert de Verre', 'Là où l’Onde a frappé le plus fort, le sable a fondu en verre. Des ombres y marchent sous un soleil qui ne se couche plus.'],
  ['Le Musée Interdit', 'Chaque nuit, les œuvres du musée bougent. Et chaque matin, il manque un visiteur.'],
  ['Le Miroir Brisé', 'Un miroir géant s’est brisé dans le centre. De chaque éclat sort un double des héros de la ville.'],
  ['L’Usine à Cauchemars', 'Une usine produit des jouets qui ne dorment jamais. Les enfants de la ville non plus.'],
  ['La Tour de l’Onde', 'Une tour a poussé en une nuit au milieu de la ville. Tout en haut, quelqu’un attend.'],
  ['Le Cœur de l’Onde', 'Au sommet de la tour, l’Onde elle-même prend forme. La dernière partie commence.'],
];
VILLAINS.forEach(([key, n, pw, , , art]) => { CHEFS['v_' + key] = { n, pw, art: Object.assign({ id: key }, art) }; });
NEW_ACTS.forEach(([n, intro]) => ACTS.push({ n, intro }));
/* Réglés au simulateur : PV et tirage du deck de chaque méchant, pour une difficulté qui monte doucement. */
const STORY_SEED = [6,1,12,3,4,3,4,4,3,14,1,5,1,1,4,6,3,6,14,2,2,2,6,2,4,2,8,5,2,6,4,11,8,5,7,9,13,9,1,1];
const STORY_HP = [170,118,136,119,92,145,98,201,124,142,160,233,166,169,157,245,218,166,169,237,230,143,166,199,152,245,158,226,214,257,205,223,176,249,182,305,223,226,284,247];
const ART_REWARDS = { 4: 'couronne', 8: 'amulette', 12: 'grimoire', 16: 'orbe', 20: 'cape', 24: 'etendard', 28: 'egide', 32: 'gantelet', 36: 'sablier' };
VILLAINS.forEach(([key, , , facs, say], j) => {
  const ch = 6 + Math.floor(j / 4), pos = j % 4, boss = pos === 3, step = j;
  const lv = Math.min(50, 33 + Math.round(step * 17 / 23));
  const hp = STORY_HP[j];
  const art = step >= 20 ? artMin(['egide', 'couronne', 'amulette', 'orbe', 'grimoire', 'etendard', 'cape', 'gantelet'][step % 8], step >= 32 ? 'E' : 'C') : '';   // chapitres 14-15 : au moins Épique
  const rw = { b: boss ? 3 : 2, sh: 130 + step * 6 + (boss ? 150 : 0) };
  if (ART_REWARDS[j + 1]) rw.art = ART_REWARDS[j + 1];
  if (j === 3) rw.c = ['fenrir'];
  if (j === 7) rw.c = ['lumiere'];
  STORY.push({ id: 's' + (21 + j), ch, chef: 'v_' + key, hp, lv, plv: step < 8 ? 2 : 3, boss: boss ? 1 : 0, say, art, deck: storyDeck(facs, STORY_SEED[j] * 41 + j, Math.min(0.8, 0.2 + step / 50)), rw });
});

/* ---------- Quêtes ---------- */
QUESTS.push(
  { id: 'm2', n: 'Chef de meute', d: 'Remporte 5 parties avec la Meute Sauvage.', k: 'wins_meute', g: 5, plv: 'croc', sh: 40, f: 'meute' },
  { id: 'm3', n: 'Horde', d: 'Remporte 15 parties avec la Meute Sauvage.', k: 'wins_meute', g: 15, plv: 'croc', sh: 80, f: 'meute' },
  { id: 'ce2', n: 'Lumière naissante', d: 'Remporte 5 parties avec l’Ordre de l’Aube.', k: 'wins_celeste', g: 5, plv: 'aurore', sh: 40, f: 'celeste' },
  { id: 'ce3', n: 'Grand jour', d: 'Remporte 15 parties avec l’Ordre de l’Aube.', k: 'wins_celeste', g: 15, plv: 'aurore', sh: 80, f: 'celeste' },
  { id: 'st48', n: 'Briseur de miroirs', d: 'Bats le Maître des Miroirs (fin du chapitre 12).', k: 'story:s48', g: 1, sh: 400, b: 3 },
  { id: 'st28', n: 'Gardien du ciel', d: 'Bats l’Archonte Déchu (fin du chapitre 7).', k: 'story:s28', g: 1, sh: 300, b: 2 },
  { id: 'st60', n: 'Cœur battant', d: 'Bats l’Onde (fin du chapitre 15).', k: 'story:s60', g: 1, sh: 600, b: 5 },
);
