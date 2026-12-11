'use strict';
/* ============ Équipement des adversaires IA ============
   Les héros de l'IA portent des objets selon leur niveau, comme un joueur qui progresse :
   - nombre d'objets : 1 tous les 10 niveaux (5 au niveau 50, un de moins tant que l'emplacement Jambes n'a pas d'objet permis à cette rareté) ; aucun en difficulté Recrue (ai 1) ; un de plus en Expert (ai 3) ;
   - rareté : Commun jusqu'au niveau 12, puis une rareté de plus tous les 12 niveaux (Légendaire dès le niveau 37, Mythique au niveau 49, jamais Céleste) ;
     un cran plus haut en Expert ;
   - emplacements remplis d'abord selon le rôle (un Gardien commence par le Torse, un Cogneur par les Mains…) ;
   - dans chaque emplacement, parmi les objets de la rareté visée ou de celle juste en dessous, celui qui convient le mieux au rôle ;
   - jamais d'objet qui donne Célérité ou Double frappe : mesuré en combats IA contre IA, ces deux mots-clés divisaient par deux
     la durée des combats de haut niveau (4,6 manches sans objets, 1,4 avec ; 3,6 sans ces deux mots-clés).
   Toujours les mêmes objets pour un même héros au même niveau : pas de hasard. */
const AI_SL = {
  G: ['torse', 'tete', 'acc', 'mains', 'jambes', 'gadget'],
  C: ['mains', 'jambes', 'torse', 'tete', 'acc', 'gadget'],
  T: ['gadget', 'tete', 'mains', 'jambes', 'acc', 'torse'],
  S: ['torse', 'gadget', 'acc', 'tete', 'jambes', 'mains'],
};
/* Intérêt d'un effet pour un rôle (par point d'effet). def et dsp (en %) : environ la moitié d'un % de PV, car une défense ne protège que d'une catégorie d'attaques. */
const AI_W = {
  G: { pv: 1.2, atq: 0.4, def: 0.6, dsp: 0.6, ar: 3, art: 5, rg: 3, up: 2, spd: 3, g: 14, s: 10, c: 2, d: 4 },
  C: { pv: 0.5, atq: 1.2, def: 0.25, dsp: 0.25, ar: 1, art: 2, rg: 1, up: 3, spd: 5, g: 2, s: 6, c: 10, d: 14 },
  T: { pv: 0.5, atq: 1.2, def: 0.25, dsp: 0.25, ar: 1, art: 2, rg: 1, up: 4, spd: 5, g: 0, s: 6, c: 8, d: 12 },
  S: { pv: 1.2, atq: 0.1, def: 0.6, dsp: 0.6, ar: 3, art: 5, rg: 5, up: 1, spd: 3, g: 4, s: 12, c: 1, d: 0 },
};
function aiItemScore(x, role) {
  const e = ITEMS[x].e || {}, w = AI_W[role] || AI_W.C;
  let s = 0;
  for (const k of ['pv', 'def', 'dsp', 'ar', 'art', 'rg', 'up', 'spd']) s += (e[k] || 0) * w[k];
  s += Math.max(e.atq || 0, e.tir || 0) * w.atq;   // ATQ et TIR : la stat d'attaque du héros
  for (const k of String(e.kw || '')) s += w[k] || 0;
  return s;
}
/* Objets d'un héros de l'IA : liste d'identifiants (un par emplacement), validée ensuite par itList. */
function aiItems(id, lv, ai) {
  const c = CARDS[id];
  if (!c || c.type !== 'hero' || ai === 1 || typeof ITEMS === 'undefined') return [];
  const ex = ai >= 3 ? 1 : 0, n = clamp(Math.floor(lv / 10) + ex, 0, 6), top = clamp(Math.floor((lv - 1) / 12) + ex, 0, 4);
  if (!n) return [];
  const out = [];
  for (const sl of (AI_SL[c.role] || AI_SL.C).slice(0, n)) {
    const cands = Object.keys(ITEMS).filter(x => ITEMS[x].sl === sl && ITEMS[x].tier <= top && ITEMS[x].tier >= top - 1 && !/[cd]/.test(ITEMS[x].e.kw || ''));
    if (!cands.length) continue;
    const pick = cands.sort((a, b) => aiItemScore(b, c.role) - aiItemScore(a, c.role) || a.localeCompare(b))[0];
    out.push(pick);
  }
  return out;
}
/* Pour mkLoadout : fonction id → objets, au niveau lv de l'adversaire et à sa difficulté ai. */
const aiItOf = (lv, ai) => id => aiItems(id, typeof lv === 'function' ? lv(id) : lv, ai);
