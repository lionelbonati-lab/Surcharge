'use strict';
/* ============ Objets ajoutés : trois familles pour les emplacements les moins fournis ============
   Mobilité (Jambes), Talisman (Accessoire) et Vision (Tête) : un objet par rareté, de Commun à Céleste, tous du même type.
   Nouvel effet spd : Vitesse en plus en combat simultané (le plus rapide agit en premier).
   Chargé juste après items.js : mêmes règles (familles, assemblage par 4, achat des Communs et des Rares). Dessins : itemart2.js. */
Object.assign(ITEMS, {
  /* ---- Mobilité : Jambes ---- */
  jambieres: { n: 'Jambières de sprint', rar: 'C', sl: 'jambes', icon: 'speed', e: { spd: 1, pv: 4 }, p: 'a pair of light padded shin guards with velcro straps and knee caps, steel blue' },
  ressorts: { n: 'Bottes à ressorts', rar: 'R', sl: 'jambes', icon: 'speed', e: { spd: 1, atq: 8 }, p: 'a red sneaker boot mounted on a big coiled metal spring' },
  patins: { n: 'Patins magnétiques', rar: 'E', sl: 'jambes', icon: 'speed', e: { spd: 2, atq: 10 }, p: 'a violet high-tech boot hovering on two glowing cyan magnetic discs' },
  chevilles: { n: 'Propulseurs de chevilles', rar: 'L', sl: 'jambes', icon: 'speed', e: { kw: 'c', spd: 2, atq: 14 }, p: 'a golden armored boot with a small jet thruster on the heel blasting orange flames' },
  bottesonde: { n: 'Bottes d’Onde', rar: 'M', sl: 'jambes', icon: 'speed', e: { kw: 'c', spd: 3, atq: 18 }, p: 'a crimson armored boot trailing violet energy waves' },
  foulees: { n: 'Foulées d’Astre', rar: 'X', sl: 'jambes', icon: 'speed', e: { kw: 'c', spd: 3, atq: 26, up: 2 }, p: 'a crystalline prismatic boot made of starlight shards, cyan pink and gold, leaving sparkles' },
  /* ---- Talisman : Accessoire ---- */
  pendentif: { n: 'Trèfle porte-bonheur', rar: 'C', sl: 'acc', icon: 'star', e: { pv: 5, dsp: 10 }, p: 'a small green four-leaf clover pendant on a leather cord' },
  bague: { n: 'Bague de choc', rar: 'R', sl: 'acc', icon: 'star', e: { pv: 8, dsp: 15 }, p: 'a thick golden ring set with a faceted blue gem' },
  medaillon: { n: 'Médaillon d’Onde', rar: 'E', sl: 'acc', icon: 'star', e: { pv: 12, dsp: 20, up: 1 }, p: 'a round golden medallion with a violet wave emblem, on a short chain' },
  amulgarde: { n: 'Amulette du Gardien', rar: 'L', sl: 'acc', icon: 'hex', e: { kw: 's', pv: 16, dsp: 25 }, p: 'a golden shield-shaped amulet holding a glowing cyan hexagonal crystal' },
  chaine: { n: 'Chaîne du Titan', rar: 'M', sl: 'acc', icon: 'hex', e: { kw: 's', pv: 22, dsp: 30, up: 1 }, p: 'a heavy dark steel chain with a crimson padlock pendant glowing violet' },
  talisman: { n: 'Talisman d’Astre', rar: 'X', sl: 'acc', icon: 'star', e: { kw: 's', pv: 28, dsp: 40, up: 2 }, p: 'a floating prismatic star talisman, cyan pink and gold, surrounded by sparkles' },
  /* ---- Vision : Tête ---- */
  bandeau: { n: 'Bandeau de combat', rar: 'C', sl: 'tete', icon: 'eye', e: { atq: 6, up: 1 }, p: 'a red fighter headband tied at the side, its two tails fluttering' },
  lunettes: { n: 'Lunettes tactiques', rar: 'R', sl: 'tete', icon: 'eye', e: { atq: 12, up: 1 }, p: 'a pair of round orange-lensed tactical goggles on a dark strap' },
  heaume: { n: 'Heaume à visière', rar: 'E', sl: 'tete', icon: 'eye', e: { atq: 16, up: 2 }, p: 'a steel combat helmet with a glowing violet visor slit' },
  casqueradar: { n: 'Casque radar', rar: 'L', sl: 'tete', icon: 'eye', e: { kw: 'c', atq: 20, up: 2 }, p: 'a golden helmet with a small radar dish antenna on top, beeping' },
  diademe: { n: 'Diadème psionique', rar: 'M', sl: 'tete', icon: 'eye', e: { kw: 'd', atq: 26, up: 2 }, p: 'a crimson metal diadem with a violet gem radiating psychic waves' },
  couronnetoile: { n: 'Couronne d’Étoiles', rar: 'X', sl: 'tete', icon: 'crown', e: { kw: 'cd', atq: 34, up: 3, pv: 16 }, p: 'a prismatic crystal crown whose spikes end in small glowing stars, cyan pink and gold' },
});
Object.assign(IT_FAM, {
  mobilite: { n: 'Mobilité', icon: 'speed', d: 'Vitesse en partie simultanée, puis ATQ et Célérité (certains : PV, Survolté).', l: ['jambieres', 'ressorts', 'patins', 'chevilles', 'bottesonde', 'foulees'] },
  talisman: { n: 'Talisman', icon: 'star', d: 'PV et DSP (défense spéciale), puis Champ de force (certains : Survolté).', l: ['pendentif', 'bague', 'medaillon', 'amulgarde', 'chaine', 'talisman'] },
  vision: { n: 'Vision', icon: 'eye', d: 'ATQ et Survolté, puis Célérité et Double frappe (certains : PV).', l: ['bandeau', 'lunettes', 'heaume', 'casqueradar', 'diademe', 'couronnetoile'] },
});
for (const f of ['mobilite', 'talisman', 'vision']) IT_FAM[f].l.forEach((x, j) => { ITEMS[x].fam = f; ITEMS[x].tier = j; });
