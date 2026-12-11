'use strict';
/* ============ Équipement des héros ============
   Chaque héros a 6 emplacements, un par type d'objet (IT_SL : Tête, Torse, Mains, Jambes, Accessoire, Gadget) :
   il ne porte qu'un objet de chaque type. Les objets vont aussi par familles (IT_FAM) : une famille a exactement un objet
   par rareté, de Commun à Céleste, et ses effets grandissent d'une rareté à l'autre. Le type ne dépend que de ce qu'est
   l'objet (sl) : une famille mélange les types, l'assemblage ne regarde que la famille.
   On achète les Communs et les Rares ; 4 exemplaires d'un objet s'assemblent en 1 exemplaire de l'objet de la rareté suivante
   de sa famille. On peut posséder plusieurs exemplaires d'un même objet : chaque exemplaire se porte par un héros.
   Effets (e) : pv / atq / def (DÉF) / dsp (DSP) en % ; ar = Armure à l'entrée en jeu ; rg = soin à chaque fin de tour ;
   art = Armure gagnée à chaque fin de tour ; up = tours de Survolté à l'entrée ; kw = mots-clés gagnés (une lettre par mot-clé, voir KW).
   spd = Vitesse en plus (combat simultané).
   Les valeurs ar, rg et art suivent le niveau du héros. sl : type (clé de IT_SL). p : description de l'objet pour le prompt d'image. */
/* Types d'objets = emplacements d'un héros, dans l'ordre d'affichage (o). icon : picto de icon(). */
const IT_SL = {
  tete: { n: 'Tête', icon: 'mask', o: 0, d: 'casques, masques, viseurs, couronnes' },
  torse: { n: 'Torse', icon: 'shield', o: 1, d: 'gilets, armures, capes, combinaisons' },
  mains: { n: 'Mains', icon: 'fist', o: 2, d: 'gants, poings, lames, armes et boucliers' },
  jambes: { n: 'Jambes', icon: 'speed', o: 3, d: 'bottes, réacteurs, ailes' },
  acc: { n: 'Accessoire', icon: 'star', o: 4, d: 'ceintures, emblèmes, bracelets, pendentifs' },
  gadget: { n: 'Gadget', icon: 'bolt', o: 5, d: 'appareils, soins, cristaux, énergie' },
};
const IT_SL_ORD = Object.keys(IT_SL).sort((a, b) => IT_SL[a].o - IT_SL[b].o);
const ITEM_SLOTS = IT_SL_ORD.length;   // 6 : un emplacement par type
const ITEM_PRICE = { C: 100, R: 300 };   // seuls les Communs et les Rares s'achètent : le reste s'assemble
const CRAFT_N = 4;                        // exemplaires assemblés pour monter d'une rareté
const ITEMS = {
  // Communs
  gants: { n: 'Gants renforcés', rar: 'C', sl: 'mains', icon: 'fist', e: { atq: 10 }, p: 'a pair of reinforced leather fighting gloves with metal knuckle plates' },
  lunette: { n: 'Lunette de visée', rar: 'C', sl: 'gadget', icon: 'target', e: { atq: 10 }, p: 'a compact sniper scope with a glowing red lens' },
  gilet: { n: 'Gilet matelassé', rar: 'C', sl: 'torse', icon: 'wall', e: { pv: 10 }, p: 'a padded protective vest with straps' },
  bouclierp: { n: 'Bouclier de poing', rar: 'C', sl: 'mains', icon: 'shield', e: { art: 1 }, p: 'a small round fist shield with a handle' },
  trousse: { n: 'Trousse de secours', rar: 'C', sl: 'gadget', icon: 'plus', e: { rg: 2 }, p: 'a red first aid kit pouch with a white cross' },
  bottes: { n: 'Bottes de course', rar: 'C', sl: 'jambes', icon: 'speed', e: { atq: 5 }, p: 'a pair of sleek running boots with speed stripes' },
  ceinture: { n: 'Ceinture utilitaire', rar: 'C', sl: 'acc', icon: 'hex', e: { pv: 6, rg: 1, dsp: 6 }, p: 'a superhero utility belt with pouches and a round buckle' },
  casque: { n: 'Casque de chantier', rar: 'C', sl: 'tete', icon: 'wall', e: { pv: 8, ar: 2, def: 10 }, p: 'a yellow hard hat helmet with a small headlamp' },
  boisson: { n: 'Boisson énergétique', rar: 'C', sl: 'gadget', icon: 'bolt', e: { up: 1 }, p: 'an energy drink can with a lightning bolt logo' },
  radio: { n: 'Talkie-walkie', rar: 'C', sl: 'gadget', icon: 'wave', e: { atq: 5, up: 1 }, p: 'a chunky walkie-talkie radio with an antenna' },
  // Rares
  poingacier: { n: 'Poing d’acier', rar: 'R', sl: 'mains', icon: 'fist', e: { atq: 18 }, p: 'a heavy steel power gauntlet with glowing blue joints' },
  viseur: { n: 'Viseur holographique', rar: 'R', sl: 'tete', icon: 'eye', e: { atq: 18 }, p: 'a futuristic holographic targeting visor with cyan projections' },
  armure: { n: 'Armure composite', rar: 'R', sl: 'torse', icon: 'wall', e: { pv: 18 }, p: 'a composite chest armor plate with layered panels' },
  plaques: { n: 'Plaques réactives', rar: 'R', sl: 'torse', icon: 'shield', e: { art: 2 }, p: 'a set of hexagonal reactive armor plates with small lights' },
  injecteur: { n: 'Injecteur de nanosoins', rar: 'R', sl: 'gadget', icon: 'plus', e: { rg: 4 }, p: 'a sci-fi medical injector pen filled with glowing green liquid' },
  cape: { n: 'Cape isolante', rar: 'R', sl: 'torse', icon: 'mask', e: { pv: 10, ar: 4, def: 15 }, p: 'a folded heroic cape made of shimmering insulating fabric' },
  batterie: { n: 'Batterie portative', rar: 'R', sl: 'gadget', icon: 'bolt', e: { up: 2 }, p: 'a portable power battery pack with crackling electricity' },
  lame: { n: 'Lame vibrante', rar: 'R', sl: 'mains', icon: 'blade', e: { atq: 10 }, p: 'a short vibro-blade knife with a humming energy edge' },
  lentille: { n: 'Lentille focalisante', rar: 'R', sl: 'gadget', icon: 'burst', e: { atq: 12, up: 1 }, p: 'a crystal focusing lens in a brass ring, beaming light' },
  masque: { n: 'Masque filtrant', rar: 'R', sl: 'tete', icon: 'mask', e: { pv: 12, rg: 2, dsp: 10 }, p: 'a sleek hero gas mask with twin filters' },
  // Épiques
  reacteurs: { n: 'Réacteurs dorsaux', rar: 'E', sl: 'jambes', icon: 'speed', e: { kw: 'c', atq: 12 }, p: 'a compact jetpack with two thrusters blasting flames' },
  embleme: { n: 'Emblème du rempart', rar: 'E', sl: 'acc', icon: 'shield', e: { kw: 'g', pv: 12, ar: 4, def: 20 }, p: 'a large golden shield emblem badge shaped like a fortress wall' },
  generateur: { n: 'Générateur de bouclier', rar: 'E', sl: 'gadget', icon: 'hex', e: { kw: 's', pv: 12, rg: 2, dsp: 12 }, p: 'a wrist-mounted force field generator projecting a hexagonal energy dome' },
  exo: { n: 'Exosquelette', rar: 'E', sl: 'torse', icon: 'wall', e: { pv: 20, atq: 10 }, p: 'a powered exoskeleton arm and leg frame with hydraulic pistons' },
  cristal: { n: 'Cristal d’Onde', rar: 'E', sl: 'gadget', icon: 'star', e: { atq: 15, up: 2 }, p: 'a floating violet energy crystal radiating waves' },
  coeur: { n: 'Cœur régénérant', rar: 'E', sl: 'gadget', icon: 'heart', e: { rg: 6 }, p: 'a glowing mechanical heart core with green healing light' },
  blindage: { n: 'Blindage adaptatif', rar: 'E', sl: 'torse', icon: 'wall', e: { art: 3, ar: 2 }, p: 'living adaptive armor plates that shift like scales, metallic blue' },
  griffes: { n: 'Griffes de choc', rar: 'E', sl: 'mains', icon: 'blade', e: { atq: 24, up: 1 }, p: 'a pair of electrified metal claws with sparks' },
  balistique: { n: 'Calculateur balistique', rar: 'E', sl: 'gadget', icon: 'target', e: { kw: 'c', atq: 22 }, p: 'a wrist-mounted ballistic computer with a small violet radar screen and a red laser pointer' },
  bobine: { n: 'Bobine Tesla', rar: 'E', sl: 'gadget', icon: 'bolt', e: { up: 2, atq: 6 }, p: 'a small handheld tesla coil crackling with violet electric arcs' },
  // Légendaires
  bracelets: { n: 'Bracelets jumeaux', rar: 'L', sl: 'acc', icon: 'blade', e: { kw: 'cd', atq: 12 }, p: 'two matching golden power bracelets glowing with twin energy trails' },
  couronne: { n: 'Couronne de l’Onde', rar: 'L', sl: 'tete', icon: 'crown', e: { pv: 22, atq: 14 }, p: 'a radiant golden crown with a glowing violet gem' },
  noyau: { n: 'Noyau de Surcharge', rar: 'L', sl: 'gadget', icon: 'burst', e: { up: 3, atq: 10 }, p: 'an unstable glowing energy core orb in a metal cage, crackling with power' },
  egide: { n: 'Égide éternelle', rar: 'L', sl: 'mains', icon: 'hex', e: { kw: 's', art: 3, ar: 3 }, p: 'an ancient ornate round shield with a glowing golden rune in the center' },
  seisme: { n: 'Gantelets sismiques', rar: 'L', sl: 'mains', icon: 'fist', e: { atq: 30, up: 2 }, p: 'a pair of massive stone-and-steel seismic gauntlets cracking the ground with glowing golden shockwaves' },
  canon: { n: 'Canon d’épaule', rar: 'L', sl: 'gadget', icon: 'burst', e: { kw: 'c', atq: 28, up: 1 }, p: 'a compact shoulder-mounted plasma cannon with a glowing golden barrel and a targeting light' },
  bastion: { n: 'Pavois du Bastion', rar: 'L', sl: 'mains', icon: 'wall', e: { kw: 'g', pv: 16, ar: 6, def: 25 }, p: 'a tall rectangular tower shield of riveted golden steel with a fortress emblem and a viewing slit' },
  elixir: { n: 'Élixir du phénix', rar: 'L', sl: 'gadget', icon: 'flame', e: { rg: 7, pv: 12 }, p: 'a glowing vial of swirling orange and gold elixir with a phoenix feather inside' },
  combinaison: { n: 'Combinaison de survie', rar: 'L', sl: 'torse', icon: 'mask', e: { kw: 's', pv: 18, rg: 3, dsp: 15 }, p: 'a sleek armored survival suit with glowing golden life-support tubes and a sealed helmet' },
  photon: { n: 'Projecteur à photons', rar: 'L', sl: 'gadget', icon: 'burst', e: { atq: 24, up: 2 }, p: 'a handheld photon projector with a glowing golden lens and cooling fins' },
  // Mythiques
  sceptre: { n: 'Sceptre du Néant', rar: 'M', sl: 'mains', icon: 'eye', e: { kw: 'd', atq: 28, up: 2 }, p: 'a dark obsidian royal scepter crowned with a swirling red and violet void orb' },
  armurefeu: { n: 'Armure de Magma', rar: 'M', sl: 'torse', icon: 'flame', e: { kw: 'g', pv: 24, ar: 10, def: 30 }, p: 'a heavy armor chestplate made of cooling magma rock with glowing red cracks' },
  marteau: { n: 'Marteau des Titans', rar: 'M', sl: 'mains', icon: 'fist', e: { kw: 'c', atq: 36, up: 2 }, p: 'a colossal war hammer with a crimson metal head and lightning runes' },
  plasma: { n: 'Arbalète à plasma', rar: 'M', sl: 'mains', icon: 'target', e: { kw: 'c', atq: 36, up: 2 }, p: 'a sleek plasma crossbow with crimson metal limbs and a glowing red energy bolt loaded' },
  cuirasse: { n: 'Cuirasse du Monarque', rar: 'M', sl: 'torse', icon: 'crown', e: { pv: 26, atq: 18, rg: 2 }, p: 'an ornate royal breastplate in gold and crimson enamel with a glowing ruby at the heart' },
  carapace: { n: 'Carapace de titane', rar: 'M', sl: 'torse', icon: 'hex', e: { kw: 's', art: 4, ar: 4 }, p: 'a heavy segmented titanium carapace backplate with glowing red hexagonal seams' },
  lotus: { n: 'Lotus de vie', rar: 'M', sl: 'gadget', icon: 'heart', e: { rg: 9, pv: 18 }, p: 'a luminous crimson lotus flower of living energy floating above a small stone pedestal' },
  turbine: { n: 'Turbine d’Onde', rar: 'M', sl: 'gadget', icon: 'wave', e: { up: 4, atq: 14 }, p: 'a compact wave turbine engine with spinning crimson blades and crackling energy' },
  sabres: { n: 'Sabres d’Onde', rar: 'M', sl: 'mains', icon: 'blade', e: { kw: 'cd', atq: 18 }, p: 'a pair of curved energy sabers with glowing crimson and violet blades' },
  capsule: { n: 'Capsule de stase', rar: 'M', sl: 'gadget', icon: 'hex', e: { kw: 's', pv: 24, rg: 5, dsp: 18 }, p: 'a small glowing stasis capsule with a frosted glass dome and crimson energy rings' },
  // Célestes
  aureole: { n: 'Auréole Céleste', rar: 'X', sl: 'tete', icon: 'star', e: { kw: 's', pv: 30, atq: 22, rg: 4 }, p: 'a floating iridescent halo ring shimmering with cyan, pink and gold prismatic light' },
  ailes: { n: 'Ailes d’Astre', rar: 'X', sl: 'jambes', icon: 'speed', e: { kw: 'cd', atq: 24, up: 2 }, p: 'a pair of crystalline star wings made of prismatic light shards, cyan pink and gold' },
  supernova: { n: 'Poing Supernova', rar: 'X', sl: 'mains', icon: 'burst', e: { kw: 'cd', atq: 45, up: 3 }, p: 'a radiant cosmic gauntlet of prismatic star crystal, cyan pink and gold, holding a tiny exploding supernova in its palm' },
  comete: { n: 'Œil de Comète', rar: 'X', sl: 'tete', icon: 'eye', e: { kw: 'cd', atq: 45, up: 3 }, p: 'a floating crystal monocle eye made of prismatic starlight, cyan pink and gold, trailing a comet tail' },
  citadelle: { n: 'Citadelle d’Astre', rar: 'X', sl: 'mains', icon: 'shield', e: { kw: 'gs', pv: 32, ar: 14, def: 40 }, p: 'a huge floating crystalline tower shield made of prismatic light panels, cyan pink and gold, with a glowing star crest' },
  prisme: { n: 'Bouclier prismatique', rar: 'X', sl: 'mains', icon: 'hex', e: { kw: 's', art: 6, ar: 6 }, p: 'a hovering hexagonal energy shield made of layered translucent prismatic panels, cyan pink and gold' },
  larme: { n: 'Larme d’Astre', rar: 'X', sl: 'acc', icon: 'star', e: { kw: 's', rg: 12, pv: 24 }, p: 'a floating teardrop-shaped prismatic star crystal, cyan pink and gold, dripping healing light' },
  etoile: { n: 'Étoile survoltée', rar: 'X', sl: 'gadget', icon: 'star', e: { kw: 'c', up: 5, atq: 20 }, p: 'a crackling prismatic lightning star, cyan pink and gold, bursting with electric arcs' },
  cocon: { n: 'Cocon d’Astre', rar: 'X', sl: 'torse', icon: 'star', e: { kw: 's', pv: 30, rg: 7, ar: 4, dsp: 22 }, p: 'a floating cocoon of woven prismatic starlight threads, cyan pink and gold, glowing softly' },
  soleil: { n: 'Soleil captif', rar: 'X', sl: 'gadget', icon: 'burst', e: { kw: 'cd', atq: 36, up: 3 }, p: 'a tiny captive sun held in a floating prismatic crystal cage, cyan pink and gold, radiating focused beams' },
};
/* Familles : un objet par rareté, de Commun (l[0]) à Céleste (l[5]). */
const IT_FAM = {
  force: { n: 'Force', icon: 'fist', d: 'ATQ, puis Survolté et Célérité (certains : Double frappe).', l: ['gants', 'poingacier', 'griffes', 'seisme', 'marteau', 'supernova'] },
  precision: { n: 'Précision', icon: 'target', d: 'ATQ, puis Célérité et Survolté (certains : Double frappe).', l: ['lunette', 'viseur', 'balistique', 'canon', 'plasma', 'comete'] },
  vitalite: { n: 'Vitalité', icon: 'heart', d: 'PV, puis ATQ et soin (certains : Champ de force).', l: ['gilet', 'armure', 'exo', 'couronne', 'cuirasse', 'aureole'] },
  rempart: { n: 'Rempart', icon: 'wall', d: 'PV, DÉF et Armure à l’entrée, puis Garde (certains : Champ de force).', l: ['casque', 'cape', 'embleme', 'bastion', 'armurefeu', 'citadelle'] },
  blindage: { n: 'Blindage', icon: 'shield', d: 'Armure à chaque fin de tour, puis Champ de force (certains : Armure à l’entrée).', l: ['bouclierp', 'plaques', 'blindage', 'egide', 'carapace', 'prisme'] },
  soin: { n: 'Soin', icon: 'plus', d: 'Soin à chaque fin de tour, puis PV (certains : Champ de force).', l: ['trousse', 'injecteur', 'coeur', 'elixir', 'lotus', 'larme'] },
  survolte: { n: 'Survolté', icon: 'bolt', d: 'Tours de Survolté, puis ATQ (certains : Célérité).', l: ['boisson', 'batterie', 'bobine', 'noyau', 'turbine', 'etoile'] },
  assaut: { n: 'Assaut', icon: 'speed', d: 'ATQ, puis Célérité et Double frappe (certains : Survolté).', l: ['bottes', 'lame', 'reacteurs', 'bracelets', 'sabres', 'ailes'] },
  survie: { n: 'Survie', icon: 'mask', d: 'PV, soin et DSP, puis Champ de force (certains : Armure à l’entrée).', l: ['ceinture', 'masque', 'generateur', 'combinaison', 'capsule', 'cocon'] },
  focus: { n: 'Focus', icon: 'eye', d: 'ATQ et Survolté, puis Double frappe (certains : Célérité).', l: ['radio', 'lentille', 'cristal', 'photon', 'sceptre', 'soleil'] },
};
for (const f in IT_FAM) IT_FAM[f].l.forEach((x, j) => { ITEMS[x].fam = f; ITEMS[x].tier = j; });
// Un objet ajouté sans type (ou avec un type inconnu) devient un Gadget : il reste équipable.
for (const x in ITEMS) if (!Object.prototype.hasOwnProperty.call(IT_SL, ITEMS[x].sl)) { console.warn('Objet sans type :', x); ITEMS[x].sl = 'gadget'; }
const isItem = x => typeof x === 'string' && Object.prototype.hasOwnProperty.call(ITEMS, x);
const itSl = x => (isItem(x) ? ITEMS[x].sl : '');   // type (emplacement) d'un objet
/* Objet de la rareté suivante dans la famille ('' au sommet). */
const itNext = x => { const I = ITEMS[x], l = I && IT_FAM[I.fam] && IT_FAM[I.fam].l; return l ? l[I.tier + 1] || '' : ''; };
const itPrev = x => { const I = ITEMS[x], l = I && IT_FAM[I.fam] && IT_FAM[I.fam].l; return l && I.tier > 0 ? l[I.tier - 1] : ''; };
/* Un objet porté s'écrit par son identifiant. Un ancien « id:niveau » est accepté : le niveau n'existe plus. */
const itId = s => String(s).split(':')[0];
/* Liste d'objets valide : connus, un seul de chaque type (le premier de la liste reste), donc 6 au plus et sans doublon.
   Sert partout : équipement du joueur (mkLoadout), loadouts reçus en duel en ligne (sideFromHello, parseLo), applyItems. */
const itList = a => {
  if (!Array.isArray(a)) return [];
  const out = [], seen = {};
  for (const s of a.slice(0, 12)) {
    if (typeof s !== 'string' || s.length > 32) continue;
    const x = itId(s), t = itSl(x);
    if (t && !seen[t]) { seen[t] = 1; out.push(x); }
  }
  return out.slice(0, ITEM_SLOTS);
};
const itKw = e => String(e.kw || '').split('').filter(k => KW[k]);
/* Texte des effets ; k : fonction d'échelle du niveau du héros (kOf(lv)), facultative. */
function itemText(x, k) {
  const e = itEff(x), K = k || (n => n), out = [];
  const kw = itKw(e).map(c => `<b>${KW[c][0]}</b>`);
  if (kw.length) out.push('Gagne ' + (kw.length > 1 ? kw.slice(0, -1).join(', ') + ' et ' + kw[kw.length - 1] : kw[0]));
  if (e.pv) out.push(`+${e.pv} % PV`);
  if (e.atq) out.push(`+${e.atq} % ATQ`);
  if (e.def) out.push(`+${e.def} % DÉF`);
  if (e.dsp) out.push(`+${e.dsp} % DSP`);
  if (e.spd) out.push(`+${e.spd} Vitesse`);
  if (e.ar) out.push(`entre en jeu avec ${K(e.ar)} Armure`);
  if (e.up) out.push(`entre Survolté ${e.up} tour${e.up > 1 ? 's' : ''}`);
  if (e.rg) out.push(`soigne ${K(e.rg)} PV à chaque fin de tour`);
  if (e.art) out.push(`gagne ${K(e.art)} Armure à chaque fin de tour`);
  const s = out.join(', ');
  return s.charAt(0).toUpperCase() + s.slice(1) + '.';
}
/* Applique l'équipement à une unité qui entre en jeu (mkUnit). Les % de PV, d'ATQ, de DÉF et de DSP se multiplient d'un objet à l'autre,
   avec un arrondi après chaque objet ; ar, rg et art s'additionnent ; Survolté garde la plus longue durée. eqStats (gear.js) en dépend. */
function applyItems(u, it, lv) {
  const k = kOf(lv);
  for (const x of itList(it)) {
    const e = itEff(x);
    if (e.pv) { u.maxHp = Math.round(u.maxHp * (1 + e.pv / 100)); u.hp = u.maxHp; }
    if (e.atq) u.atq = Math.round(u.atq * (1 + e.atq / 100));
    if (e.def) u.def = Math.max(1, Math.round((u.def || 0) * (1 + e.def / 100)));   // défense physique
    if (e.dsp) u.dsp = Math.max(1, Math.round((u.dsp || 0) * (1 + e.dsp / 100)));   // défense spéciale
    if (e.spd) u.spd = (u.spd || 0) + e.spd;   // Vitesse en combat simultané (spdOf, sim.js)
    if (e.ar) u.ar += k(e.ar);
    if (e.rg) u.rg = (u.rg || 0) + k(e.rg);
    if (e.art) u.art = (u.art || 0) + k(e.art);
    if (e.up) u.up = Math.max(u.up, e.up);
    for (const c of itKw(e)) u[c] = 1;
  }
}
/* Effets d'un objet : sa puissance ne dépend que de sa rareté dans sa famille. */
const itEff = x => (isItem(x) && ITEMS[x].e) || {};
