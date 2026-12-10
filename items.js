'use strict';
/* ============ Équipement des héros ============
   Chaque héros a 3 emplacements. Un objet ne se porte que par un seul héros à la fois.
   Effets (e) : pv / atq / tir en % ; ar = Armure à l'entrée en jeu ; rg = soin à chaque fin de tour ;
   art = Armure gagnée à chaque fin de tour ; up = tours de Survolté à l'entrée ; kw = mot-clé gagné (voir KW).
   Les valeurs ar, rg et art suivent le niveau du héros. p : description de l'objet pour le prompt d'image. */
const ITEM_SLOTS = 3;
const ITEM_PRICE = { C: 150, R: 375, E: 800, L: 1750, M: 3750, X: 8000 }, ITEM_MAX = 5;
/* Amélioration : chaque niveau ajoute 25 % aux effets chiffrés ; au niveau 5, Survolté dure un tour de plus. */
const itUpCost = (x, l) => Math.round(ITEM_PRICE[ITEMS[x].rar] * 0.75 * l);
const itMul = l => 1 + 0.25 * ((l || 1) - 1);
/* Un objet porté s'écrit « id:niveau ». */
const itSplit = s => { const [x, l] = String(s).split(':'); return [x, Math.max(1, Math.min(ITEM_MAX, Math.round(+l) || 1))]; };
const ITEMS = {
  // Communs
  gants: { n: 'Gants renforcés', rar: 'C', icon: 'fist', e: { atq: 10 }, p: 'a pair of reinforced leather fighting gloves with metal knuckle plates' },
  lunette: { n: 'Lunette de visée', rar: 'C', icon: 'target', e: { tir: 10 }, p: 'a compact sniper scope with a glowing red lens' },
  gilet: { n: 'Gilet matelassé', rar: 'C', icon: 'wall', e: { pv: 10 }, p: 'a padded protective vest with straps' },
  bouclierp: { n: 'Bouclier de poing', rar: 'C', icon: 'shield', e: { ar: 3 }, p: 'a small round fist shield with a handle' },
  trousse: { n: 'Trousse de secours', rar: 'C', icon: 'plus', e: { rg: 2 }, p: 'a red first aid kit pouch with a white cross' },
  bottes: { n: 'Bottes de course', rar: 'C', icon: 'speed', e: { atq: 5, tir: 5 }, p: 'a pair of sleek running boots with speed stripes' },
  ceinture: { n: 'Ceinture utilitaire', rar: 'C', icon: 'hex', e: { pv: 6, atq: 6 }, p: 'a superhero utility belt with pouches and a round buckle' },
  casque: { n: 'Casque de chantier', rar: 'C', icon: 'wall', e: { pv: 8, ar: 2 }, p: 'a yellow hard hat helmet with a small headlamp' },
  boisson: { n: 'Boisson énergétique', rar: 'C', icon: 'bolt', e: { up: 1 }, p: 'an energy drink can with a lightning bolt logo' },
  radio: { n: 'Talkie-walkie', rar: 'C', icon: 'wave', e: { pv: 6, tir: 6 }, p: 'a chunky walkie-talkie radio with an antenna' },
  // Rares
  poingacier: { n: 'Poing d’acier', rar: 'R', icon: 'fist', e: { atq: 18 }, p: 'a heavy steel power gauntlet with glowing blue joints' },
  viseur: { n: 'Viseur holographique', rar: 'R', icon: 'eye', e: { tir: 18 }, p: 'a futuristic holographic targeting visor with cyan projections' },
  armure: { n: 'Armure composite', rar: 'R', icon: 'wall', e: { pv: 18 }, p: 'a composite chest armor plate with layered panels' },
  plaques: { n: 'Plaques réactives', rar: 'R', icon: 'shield', e: { art: 2 }, p: 'a set of hexagonal reactive armor plates with small lights' },
  injecteur: { n: 'Injecteur de nanosoins', rar: 'R', icon: 'plus', e: { rg: 3 }, p: 'a sci-fi medical injector pen filled with glowing green liquid' },
  cape: { n: 'Cape isolante', rar: 'R', icon: 'mask', e: { pv: 10, ar: 4 }, p: 'a folded heroic cape made of shimmering insulating fabric' },
  batterie: { n: 'Batterie portative', rar: 'R', icon: 'bolt', e: { up: 2 }, p: 'a portable power battery pack with crackling electricity' },
  lame: { n: 'Lame vibrante', rar: 'R', icon: 'blade', e: { atq: 12, tir: 6 }, p: 'a short vibro-blade knife with a humming energy edge' },
  lentille: { n: 'Lentille focalisante', rar: 'R', icon: 'burst', e: { tir: 12, up: 1 }, p: 'a crystal focusing lens in a brass ring, beaming light' },
  masque: { n: 'Masque filtrant', rar: 'R', icon: 'mask', e: { pv: 12, rg: 2 }, p: 'a sleek hero gas mask with twin filters' },
  // Épiques
  reacteurs: { n: 'Réacteurs dorsaux', rar: 'E', icon: 'speed', e: { kw: 'c', atq: 6 }, p: 'a compact jetpack with two thrusters blasting flames' },
  embleme: { n: 'Emblème du rempart', rar: 'E', icon: 'shield', e: { kw: 'g', pv: 10 }, p: 'a large golden shield emblem badge shaped like a fortress wall' },
  generateur: { n: 'Générateur de bouclier', rar: 'E', icon: 'hex', e: { kw: 's' }, p: 'a wrist-mounted force field generator projecting a hexagonal energy dome' },
  exo: { n: 'Exosquelette', rar: 'E', icon: 'wall', e: { pv: 15, atq: 15 }, p: 'a powered exoskeleton arm and leg frame with hydraulic pistons' },
  cristal: { n: 'Cristal d’Onde', rar: 'E', icon: 'star', e: { tir: 15, up: 2 }, p: 'a floating violet energy crystal radiating waves' },
  coeur: { n: 'Cœur régénérant', rar: 'E', icon: 'heart', e: { rg: 5 }, p: 'a glowing mechanical heart core with green healing light' },
  blindage: { n: 'Blindage adaptatif', rar: 'E', icon: 'wall', e: { art: 3 }, p: 'living adaptive armor plates that shift like scales, metallic blue' },
  griffes: { n: 'Griffes de choc', rar: 'E', icon: 'blade', e: { atq: 22, up: 1 }, p: 'a pair of electrified metal claws with sparks' },
  // Légendaires
  bracelets: { n: 'Bracelets jumeaux', rar: 'L', icon: 'blade', e: { kw: 'd', atq: 8 }, p: 'two matching golden power bracelets glowing with twin energy trails' },
  couronne: { n: 'Couronne de l’Onde', rar: 'L', icon: 'crown', e: { pv: 15, atq: 15, tir: 15 }, p: 'a radiant golden crown with a glowing violet gem' },
  noyau: { n: 'Noyau de Surcharge', rar: 'L', icon: 'burst', e: { atq: 20, up: 3 }, p: 'an unstable glowing energy core orb in a metal cage, crackling with power' },
  egide: { n: 'Égide éternelle', rar: 'L', icon: 'hex', e: { kw: 's', ar: 8, rg: 3 }, p: 'an ancient ornate round shield with a glowing golden rune in the center' },
  // Mythiques
  sceptre: { n: 'Sceptre du Néant', rar: 'M', icon: 'eye', e: { kw: 'd', tir: 20, up: 2 }, p: 'a dark obsidian royal scepter crowned with a swirling red and violet void orb' },
  armurefeu: { n: 'Armure de Magma', rar: 'M', icon: 'flame', e: { kw: 'g', pv: 25, art: 4 }, p: 'a heavy armor chestplate made of cooling magma rock with glowing red cracks' },
  marteau: { n: 'Marteau des Titans', rar: 'M', icon: 'fist', e: { atq: 35, ar: 6, kw: 'c' }, p: 'a colossal war hammer with a crimson metal head and lightning runes' },
  // Célestes
  aureole: { n: 'Auréole Céleste', rar: 'X', icon: 'star', e: { kw: 's', pv: 25, atq: 20, tir: 20, rg: 6 }, p: 'a floating iridescent halo ring shimmering with cyan, pink and gold prismatic light' },
  ailes: { n: 'Ailes d’Astre', rar: 'X', icon: 'speed', e: { kw: 'd', atq: 25, tir: 25, up: 3 }, p: 'a pair of crystalline star wings made of prismatic light shards, cyan pink and gold' },
};
/* Liste d'objets valide : connus, sans doublon, 3 au plus. */
const itList = a => { if (!Array.isArray(a)) return []; const seen = {}, out = []; for (const s of a) { if (typeof s !== 'string') continue; const [x, l] = itSplit(s); if (!ITEMS[x] || seen[x]) continue; seen[x] = 1; out.push(x + ':' + l); } return out.slice(0, ITEM_SLOTS); };
/* Texte des effets ; k : fonction d'échelle du niveau (kOf(lv)), facultative. */
function itemText(x, k, lv) {
  const e = itEff(x, lv), K = k || (n => n), out = [];
  if (e.kw && KW[e.kw]) out.push(`Gagne <b>${KW[e.kw][0]}</b>`);
  if (e.pv) out.push(`+${e.pv} % PV`);
  if (e.atq) out.push(`+${e.atq} % ATQ`);
  if (e.tir) out.push(`+${e.tir} % TIR`);
  if (e.ar) out.push(`entre en jeu avec ${K(e.ar)} Armure`);
  if (e.up) out.push(`entre Survolté ${e.up} tour${e.up > 1 ? 's' : ''}`);
  if (e.rg) out.push(`soigne ${K(e.rg)} PV à chaque fin de tour`);
  if (e.art) out.push(`gagne ${K(e.art)} Armure à chaque fin de tour`);
  const s = out.join(', ');
  return s.charAt(0).toUpperCase() + s.slice(1) + '.';
}
/* Applique l'équipement à une unité qui entre en jeu. */
function applyItems(u, it, lv) {
  const k = kOf(lv);
  for (const x of itList(it)) {
    const [id, l] = itSplit(x), e = itEff(id, l);
    if (e.pv) { u.maxHp = Math.round(u.maxHp * (1 + e.pv / 100)); u.hp = u.maxHp; }
    if (e.atq) u.atq = Math.round(u.atq * (1 + e.atq / 100));
    if (e.tir) u.tir = Math.round(u.tir * (1 + e.tir / 100));
    if (e.ar) u.ar += k(e.ar);
    if (e.rg) u.rg = (u.rg || 0) + k(e.rg);
    if (e.art) u.art = (u.art || 0) + k(e.art);
    if (e.up) u.up = Math.max(u.up, e.up);
    if (e.kw) u[e.kw] = 1;
  }
}
/* Effets d'un objet à un niveau donné. */
function itEff(x, l) {
  const e = (ITEMS[x] || {}).e || {}, m = itMul(l), o = {};
  for (const k in e) o[k] = k === 'kw' ? e[k] : k === 'up' ? e[k] + ((l || 1) >= ITEM_MAX ? 1 : 0) : Math.round(e[k] * m);
  return o;
}
