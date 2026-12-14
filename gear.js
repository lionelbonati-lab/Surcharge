'use strict';
/* ============ Équipement : objets des héros (Atelier) et artéfacts des chefs (Armurerie) ============
   Inventaire en exemplaires : META.inv = { idObjet: nombre }, META.ark = { 'type:rareté': nombre }.
   Porté : META.eq = { idHéros: [idObjet, …] } (un objet par type, donc 6 au plus, voir IT_SL) ; META.artq = { faction: 'type:rareté' }.
   On ne porte jamais plus d'exemplaires qu'on en possède. Seuls les exemplaires libres (portés par personne) s'assemblent :
   l'Atelier et l'Armurerie le disent, et le bouton « Assembler » n'apparaît qu'avec 4 exemplaires libres. */
const hasKey = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const itN = x => (isItem(x) && hasKey(META.inv, x) && Math.max(0, META.inv[x] | 0)) || 0;
const wearers = x => Object.keys(META.eq || {}).filter(h => Array.isArray(META.eq[h]) && META.eq[h].includes(x));
const itFree = x => itN(x) - wearers(x).length;
/* Objets portés par un héros : possédés, un par type (itList). */
const eqOf = id => itList(((META.eq && Array.isArray(META.eq[id]) && META.eq[id]) || []).filter(x => itN(x) > 0));
const eqLo = id => eqOf(id);   // équipement d'un héros pour mkLoadout : liste d'identifiants
const eqSlot = (id, sl) => eqOf(id).find(x => ITEMS[x].sl === sl) || '';   // objet porté dans l'emplacement sl, ou ''
const arN = c => (hasKey(META.ark, c) && Math.max(0, META.ark[c] | 0)) || 0;
const arWearers = c => Object.keys(META.artq || {}).filter(f => META.artq[f] === c);
const arFree = c => arN(c) - arWearers(c).length;
const invKinds = () => Object.keys(META.inv || {}).filter(x => itN(x) > 0).length;
const arkKinds = () => Object.keys(META.ark || {}).filter(c => arN(c) > 0).length;
const itAdd = x => { if (!isItem(x)) return ''; (META.inv || (META.inv = {}))[x] = itN(x) + 1; return x; };
/* Donne un exemplaire de l'artéfact a à la rareté r ; renvoie son code « type:rareté ». */
function artGive(a, r) { const c = artAt(a, r); if (!c) return ''; (META.ark || (META.ark = {}))[c] = arN(c) + 1; return c; }
const itIcon = x => (typeof ILLUS_ITEM !== 'undefined' && ILLUS_ITEM[x]
  ? `<span class="it-ic img r${ITEMS[x].rar}">${itemSVG(x)}</span>`
  : typeof ITEM_ART !== 'undefined' && ITEM_ART[x] ? `<span class="it-ic art r${ITEMS[x].rar}">${itemSVG(x)}</span>`
  : `<span class="it-ic r${ITEMS[x].rar}">${icon(ITEMS[x].icon)}</span>`);
const cntTag = n => (n ? `<span class="it-lv">×${n}</span>` : '');
/* Butin de victoire : un objet Commun (3 fois sur 4) ou Rare d'une famille au hasard. Les autres raretés s'assemblent. */
function itemDrop() {
  const r = Math.random() < 0.25 ? 'R' : 'C', pool = Object.keys(ITEMS).filter(x => ITEMS[x].rar === r);
  return itAdd(pool[Math.floor(Math.random() * pool.length)]);
}

/* ---------- Sauvegarde : passage aux exemplaires, nettoyage (appelé par repair()) ---------- */
/* Ancienne sauvegarde : META.it = { objet: niveau 1 à 5 } et META.arts = { type: 1 }. Chaque objet devient 1 exemplaire
   (et les Volts dépensés en améliorations sont rendus), chaque artéfact 1 exemplaire à sa rareté d'avant.
   Les anciennes listes sont vidées ensuite : la conversion et le remboursement n'ont lieu qu'une fois. */
function gearFix() {
  let ch = 0;
  if (!META.inv || typeof META.inv !== 'object') { META.inv = {}; ch = 1; }
  if (!META.ark || typeof META.ark !== 'object') { META.ark = {}; ch = 1; }
  if (!META.eq || typeof META.eq !== 'object') { META.eq = {}; ch = 1; }
  if (!META.artq || typeof META.artq !== 'object') { META.artq = {}; ch = 1; }
  const inv = META.inv, ark = META.ark;
  if (META.it && typeof META.it === 'object' && Object.keys(META.it).length) {
    const OLD = { C: 150, R: 375, E: 800, L: 1750, M: 3750, X: 8000 };   // anciens prix : amélioration du niveau l à l+1 = prix × 0,75 × l
    let back = 0;
    for (const x of Object.keys(META.it)) {
      const l = Math.max(0, Math.min(5, Math.round(+META.it[x]) || 0));
      if (!l || !isItem(x)) continue;
      inv[x] = itN(x) + 1;
      for (let j = 1; j < l; j++) back += Math.round(OLD[ITEMS[x].rar] * 0.75 * j);
    }
    META.it = {};
    if (back > 0) {
      META.sh = (META.sh || 0) + back; META.gnote = (META.gnote || 0) + back;
      setTimeout(() => { try { toast(`Atelier : les niveaux d’objets disparaissent, ${back} Volts te sont rendus.`); } catch (e) {} }, 1500);
    }
    ch = 1;
  }
  if (META.arts && typeof META.arts === 'object' && Object.keys(META.arts).length) {
    for (const a of Object.keys(META.arts)) if (META.arts[a] && hasKey(ARTS, a)) { const c = a + ':' + ARTS[a].rar; ark[c] = arN(c) + 1; }
    META.arts = {}; ch = 1;
  }
  // Exemplaires : nombres entiers positifs d'objets et d'artéfacts connus.
  // Un objet inconnu (venu d'une version plus récente du jeu) est gardé tel quel : un ancien client ne doit pas l'effacer.
  for (const x of Object.keys(inv)) { const n = Math.floor(+inv[x]) || 0; if (n <= 0 || x.length > 32) { delete inv[x]; ch = 1; } else if (n !== inv[x]) { inv[x] = n; ch = 1; } }
  for (const c of Object.keys(ark)) { const n = Math.floor(+ark[c]) || 0; if (artCode(c) !== c || n <= 0) { delete ark[c]; ch = 1; } else if (n !== ark[c]) { ark[c] = n; ch = 1; } }
  // Objets portés : connus, possédés, un par type (donc sans doublon, 6 au plus), jamais plus de porteurs que d'exemplaires.
  // Ancienne sauvegarde (3 emplacements libres) : de deux objets du même type, le premier reste porté, l'autre redevient libre.
  const used = {};
  let tyOut = 0;
  for (const h of Object.keys(META.eq)) {
    const l = Array.isArray(META.eq[h]) ? META.eq[h] : [], out = [];
    for (const s of l) {
      const x = typeof s === 'string' ? itId(s) : '';
      if (!isItem(x) || out.includes(x) || (used[x] || 0) >= itN(x)) continue;
      if (out.some(y => ITEMS[y].sl === ITEMS[x].sl) || out.length >= ITEM_SLOTS) { if (CARDS[h]) tyOut++; continue; }
      out.push(x); used[x] = (used[x] || 0) + 1;
    }
    if (!CARDS[h] || !out.length) { delete META.eq[h]; ch = 1; }
    else if (out.length !== l.length || out.some((x, j) => x !== l[j])) { META.eq[h] = out; ch = 1; }
  }
  if (tyOut) setTimeout(() => { try { toast(`Équipement : un objet par type maintenant. ${tyOut} objet${tyOut > 1 ? 's' : ''} du même type qu’un autre ${tyOut > 1 ? 'ont été rangés' : 'a été rangé'} dans ton inventaire.`); } catch (e) {} }, 1600);
  // Artéfacts portés : codes « type:rareté » (un ancien code prend sa rareté d'avant), jamais plus de chefs que d'exemplaires.
  const ua = {};
  for (const f of Object.keys(META.artq)) {
    const c = artCode(META.artq[f]);
    if (!c || (ua[c] || 0) >= arN(c)) { delete META.artq[f]; ch = 1; continue; }
    if (c !== META.artq[f]) { META.artq[f] = c; ch = 1; }
    ua[c] = (ua[c] || 0) + 1;
  }
  return ch;
}

/* Stats finales d'un héros avec son équipement, aux règles des combats : mkLoadout (niveau, itList) puis mkUnit et applyItems.
   id : carte de héros ; lv : niveau (par défaut celui du héros, hlv) ; it : liste d'objets (par défaut son équipement, eqLo ;
   [] pour l'arène, où mkLoadout n'applique pas d'objets). Renvoie { pv, atq, def, dsp, ar, rg, art, up, spd, kw } : PV max, ATQ, DÉF, DSP ;
   Armure à l'entrée en jeu ; PV soignés et Armure gagnée à chaque fin de tour ; tours de Survolté à l'entrée ;
   kw = lettres des mots-clés du héros en jeu (ceux de sa carte et ceux de ses objets), dans l'ordre de KW.
   null si id n'est pas un héros. Hors combat : sans bonus de faction, artéfact, implant ni effet de plateau. */
function eqStats(id, lv, it) {
  const c = CARDS[id];
  if (!c || c.type !== 'hero') return null;
  const L = clamp(+lv || hlv(id) || 1, 1, MAX_LV), st = heroStats(c, L);
  const u = { hp: st.pv, maxHp: st.pv, atq: st.atq, def: st.def, dsp: st.dsp, up: 0, ar: 0 };
  for (const k of String(c.kw || '')) u[k] = 1;
  applyItems(u, it === undefined ? eqLo(id) : it, L);
  return { pv: u.maxHp, atq: u.atq, def: u.def, dsp: u.dsp, ar: u.ar, rg: u.rg || 0, art: u.art || 0, up: u.up, spd: u.spd || 0, kw: Object.keys(KW).filter(k => u[k]) };
}

/* ---------- Fiche d'un héros : 6 emplacements (un par type) et choix d'un objet ---------- */
const slIc = s => icon(IT_SL[s].icon);
const slTag = s => `<span class="gs-tag">${slIc(s)}${IT_SL[s].n}</span>`;          // étiquette d'un emplacement
const slChip = s => `<span class="gs-chip">${slIc(s)}${IT_SL[s].n}</span>`;        // type d'un objet, dans une liste
/* Objets possédés, du plus rare au plus commun, puis par famille. */
const itOwned = () => RAR_ORD.slice().reverse().flatMap(r => Object.values(IT_FAM).map(F => F.l[RAR_ORD.indexOf(r)])).filter(x => itN(x) > 0);
const ownOfSl = s => itOwned().filter(x => ITEMS[x].sl === s);
function gearHTML(id) {
  const eq = eqOf(id), k = kOf(hlv(id));
  const slot = s => {
    const x = eqSlot(id, s), I = x && ITEMS[x];
    if (x) return `<div class="it-slot gs-slot on ir${I.rar}">${slTag(s)}${itIcon(x)}<div class="it-main"><div><b>${I.n}</b> ${rarStars(I.rar)}</div><span>${itemText(x, k)}</span></div>
      <div class="gs-acts"><button class="btn small" data-act="itpick" data-id="${id}" data-sl="${s}">Changer</button><button class="btn small alt" data-act="itoff" data-id="${id}" data-it="${x}">Retirer</button></div></div>`;
    const n = ownOfSl(s).length;
    return `<button class="it-slot gs-slot empty" data-act="itpick" data-id="${id}" data-sl="${s}">${slTag(s)}<span class="it-ic">${slIc(s)}</span><span class="it-main"><b>Libre</b><span>${n ? `Touche pour choisir parmi ${n} objet${n > 1 ? 's' : ''}.` : 'Aucun objet de ce type pour l’instant.'}</span></span><span class="gs-plus">+</span></button>`;
  };
  return `<h3 class="sub">Équipement <small>${eq.length} / ${ITEM_SLOTS} · un objet par type · chaque exemplaire se porte par un seul héros</small></h3>
    <div class="it-slots gs-slots">${IT_SL_ORD.map(slot).join('')}</div>`;
}
/* Choix d'un objet pour le héros id ; sl : type de l'emplacement visé ('' : tous les objets). */
function itPickHTML(id, sl) {
  sl = hasKey(IT_SL, sl) ? sl : '';
  const own = itOwned(), k = kOf(hlv(id)), mine = eqOf(id), list = own.filter(x => !sl || ITEMS[x].sl === sl);
  const tabs = `<div class="filters gs-tabs">${IT_SL_ORD.map(s => `<button class="pill${s === sl ? ' on' : ''}" data-act="itpick" data-id="${id}" data-sl="${s}">${slIc(s)} ${IT_SL[s].n} <small>${eqSlot(id, s) ? '✓' : own.filter(x => ITEMS[x].sl === s).length}</small></button>`).join('')}</div>`;
  const row = x => {
    const n = itN(x), here = mine.includes(x), free = itFree(x), w = wearers(x).filter(h => h !== id), rep = here ? '' : eqSlot(id, ITEMS[x].sl);
    const atkOnly = CARDS[id].role === 'S' && !Object.keys(itEff(x)).some(e => !['atq', 'kw'].includes(e) || (e === 'kw' && /[gs]/.test(itEff(x).kw)));
    const note = here ? '' : [atkOnly ? 'Inutile pour un Soutien : il n’attaque pas.' : '', free > 0 ? `${free} exemplaire${free > 1 ? 's' : ''} libre${free > 1 ? 's' : ''} sur ${n}` : `Tous tes exemplaires sont portés : il le retire à ${esc(CARDS[w[0]].name)}.`, rep ? `Remplace ${ITEMS[rep].n}.` : ''].filter(Boolean).join(' · ');
    return `<div class="it-row ir${ITEMS[x].rar}${here ? ' on' : ''}">${itIcon(x)}<div class="it-main"><div><b>${ITEMS[x].n}</b> ${rarStars(ITEMS[x].rar)} ${cntTag(n)}${sl ? '' : ' ' + slChip(ITEMS[x].sl)}</div><span>${itemText(x, k)}</span>${note ? `<small class="muted">${note}</small>` : ''}</div>
      ${here ? `<button class="btn small alt" data-act="itoff" data-id="${id}" data-it="${x}" data-pick="${sl}">Retirer</button>` : `<button class="btn small primary" data-act="itset" data-id="${id}" data-it="${x}">Équiper</button>`}</div>`;
  };
  const shop = sl ? Object.keys(ITEMS).filter(x => ITEMS[x].sl === sl && ITEM_PRICE[ITEMS[x].rar]) : [];
  const none = !sl ? 'Tu n’as encore aucun objet. Gagne des parties ou passe à l’Atelier.'
    : `Tu n’as aucun objet ${IT_SL[sl].n} (${IT_SL[sl].d}).${shop.length ? ` À l’Atelier : ${shop.map(x => `${ITEMS[x].n} (${ITEM_PRICE[ITEMS[x].rar]} Volts)`).join(', ')}.` : ''}`;
  return `${mhead(`Équiper ${esc(CARDS[id].name)}${sl ? ` · ${IT_SL[sl].n}` : ''}`)}
    ${tabs}
    ${list.length ? `<div class="it-list">${list.map(row).join('')}</div>` : `<p class="muted">${none}</p>`}
    <div class="row"><button class="btn small" data-act="sheet" data-id="${id}">Retour au héros</button><button class="btn small alt" data-act="itfil" data-sl="${sl}">Atelier${sl ? ' · ' + IT_SL[sl].n : ''}</button></div>`;
}

/* ---------- Atelier : familles d'objets, achat des Communs et des Rares, assemblage 4 → 1 ---------- */
const actCol = a => (a ? `<div style="display:flex;flex-direction:column;gap:4px;align-items:stretch;flex:none">${a}</div>` : '');
function itRowHTML(x) {
  const I = ITEMS[x], n = itN(x), w = wearers(x), free = n - w.length, nx = itNext(x), pv = itPrev(x), p = ITEM_PRICE[I.rar];
  const acts = (p ? `<button class="btn small${META.sh >= p ? ' primary' : ''}" data-act="itbuy" data-it="${x}">${icon('coin')} ${p}</button>` : '')
    + (nx && free >= CRAFT_N ? `<button class="btn small primary" data-act="itcraft" data-it="${x}">Assembler ${CRAFT_N} → 1</button>` : '');
  const nsl = nx && ITEMS[nx].sl !== I.sl ? ` (${IT_SL[ITEMS[nx].sl].n})` : '';   // l'objet suivant de la famille peut changer de type
  const sub = [
    w.length ? `Porté par ${w.map(h => esc(CARDS[h] ? CARDS[h].name : h)).join(', ')}` : '',
    n && nx ? `${Math.max(0, free)} / ${CRAFT_N} libres pour ${ITEMS[nx].n}${nsl}` : '',
    !n && !p && pv ? `S’obtient en assemblant ${CRAFT_N} × ${ITEMS[pv].n}` : '',
  ].filter(Boolean).join(' · ');
  return `<div class="it-row ir${I.rar}${n ? '' : ' lockd'}">${itIcon(x)}<div class="it-main"><div><b>${I.n}</b> ${rarStars(I.rar)} ${cntTag(n)} ${slChip(I.sl)}</div><span>${itemText(x)}</span>${sub ? `<small class="muted">${sub}</small>` : ''}</div>${actCol(acts)}</div>`;
}
let GEAR_SL = '';   // filtre de l'Atelier par type ('' : tous les types), le temps de la session
SCR.gear = el => {
  const note = META.gnote ? `<p class="note">Les niveaux d’amélioration des objets ont disparu : la puissance d’un objet vient maintenant de sa rareté. Les ${META.gnote} Volts que tu avais dépensés en améliorations t’ont été rendus.</p>` : '';
  if (META.gnote) { delete META.gnote; save(); }
  const f = hasKey(IT_SL, GEAR_SL) ? GEAR_SL : '', all = Object.keys(ITEMS);
  const cnt = s => { const l = all.filter(x => ITEMS[x].sl === s); return `${l.filter(x => itN(x) > 0).length}/${l.length}`; };
  const tabs = `<div class="filters gs-tabs"><button class="pill${f ? '' : ' on'}" data-act="itfil" data-sl="">Tous les types</button>${IT_SL_ORD.map(s => `<button class="pill${f === s ? ' on' : ''}" data-act="itfil" data-sl="${s}">${slIc(s)} ${IT_SL[s].n} <small>${cnt(s)}</small></button>`).join('')}</div>`;
  const fams = Object.values(IT_FAM).map(F => {
    const l = F.l.filter(x => !f || ITEMS[x].sl === f);
    const k = 'g-' + F.n, own = l.filter(x => itN(x) > 0).length;
    return l.length ? `<details class="fold" data-k="${esc(k)}"${OPENK[k] || f ? ' open' : ''}><summary><h3 class="sub">${F.n} <small class="fcnt">${own} / ${l.length}</small> <small>${F.d}</small></h3></summary><div class="it-list gs-grid">${l.map(itRowHTML).join('')}</div></details>` : '';
  }).join('');
  el.innerHTML = `<div class="page">
    <h2 class="caption">Atelier · ${invKinds()} / ${all.length} objets</h2>
    <p class="note">En partie, tes objets agissent contre l’IA (histoire, épreuves, patrouille, duels contre l’IA) : le héros qui les porte arrive plus fort, avec un Bouclier, plus de portée… En duel en ligne et à deux, on joue à armes égales, sans objets.</p>
    ${note}
    <p class="narr">Chaque héros a ${ITEM_SLOTS} emplacements, un par type : ${IT_SL_ORD.map(s => IT_SL[s].n).join(', ').replace(/, ([^,]*)$/, ' et $1')}. Il ne porte qu’un objet de chaque type : en équiper un autre du même type remplace le premier. Équipe-les depuis la fiche du héros. Les objets vont aussi par familles, du Commun au Céleste. Tu peux acheter les Communs et les Rares. Pour les autres, assemble ${CRAFT_N} exemplaires d’un objet : tu obtiens l’objet de la rareté suivante de sa famille, qui n’est pas toujours du même type. Seuls les exemplaires libres s’assemblent : retire d’abord ceux que portent tes héros. Des objets Communs et Rares se gagnent aussi en partie. Tu as ${META.sh} Volts.</p>
    ${tabs}
    ${f ? `<p class="narr gs-fnote">${slIc(f)} ${IT_SL[f].n} : ${IT_SL[f].d}. Chaque famille ne montre que ses objets de ce type.</p>` : ''}
    ${fams}
  </div>`;
};

/* ---------- Armurerie : 9 artéfacts en 6 raretés, achat C et R, assemblage 4 → 1, un artéfact par chef ---------- */
const ART_AC = { C: '#d8dee6', R: '#5ad1ff', E: '#b98cff', L: '#ffd21f', M: '#ff7a8a', X: '#7fe9ff' };
const artIc = (a, r) => { const dr = (typeof ILLUS_ARTE !== 'undefined' && ILLUS_ARTE[a]) || (typeof ART_ART !== 'undefined' && ART_ART[a]); return `<span class="art-ic${dr ? ' drawn' : ''}" style="--ac:${ART_AC[r] || ART_AC.C}">${dr ? artefactSVG(a, r) : icon(ARTS[a].icon)}</span>`; };
const chefN = f => CHEFS[FACTIONS[f].chef].n;
function artRowHTML(a, r) {
  const c = a + ':' + r, n = arN(c), w = arWearers(c), free = n - w.length, p = ART_PRICE[r], j = RAR_ORD.indexOf(r), up = RAR_ORD[j + 1];
  const acts = (p ? `<button class="btn small${META.sh >= p ? ' primary' : ''}" data-act="artbuy" data-id="${c}">${icon('coin')} ${p}</button>` : '')
    + (up && free >= CRAFT_N ? `<button class="btn small primary" data-act="artcraft" data-id="${c}">Assembler ${CRAFT_N} → 1</button>` : '')
    + (n ? `<button class="btn small" data-act="artpick" data-id="${c}">Équiper</button>` : '');
  const sub = [
    w.length ? `Porté par ${w.map(chefN).join(', ')}` : '',
    n && up ? `${Math.max(0, free)} / ${CRAFT_N} libres pour la rareté ${RAR[up].n}` : '',
    !n && !p && j > 0 ? `S’obtient en assemblant ${CRAFT_N} exemplaires ${RAR[RAR_ORD[j - 1]].n}` : '',
  ].filter(Boolean).join(' · ');
  return `<div class="it-row ir${r}${n ? '' : ' lockd'}"><div class="it-main"><div>${rarStars(r)} <b>${RAR[r].n}</b> ${cntTag(n)}</div><span>${ARTS[a].d(r)}</span>${sub ? `<small class="muted">${sub}</small>` : ''}</div>${actCol(acts)}</div>`;
}
SCR.armory = el => {
  const fs = facs();
  const src = a => { const s = STORY.find(x => x.rw && x.rw.art === a); return s ? `Bats ${CHEFS[s.chef].n.replace(/^(Le |La |Les |L’)/, m => m.toLowerCase())} (histoire, chapitre ${s.ch}) : un exemplaire Rare offert.` : ''; };
  el.innerHTML = `<div class="page">
    <h2 class="caption">Armurerie</h2>
    <p class="note">En partie, l’artéfact du chef de ta faction agit contre l’IA (histoire, épreuves, patrouille, duels contre l’IA) : accumulateurs déjà chargés, énergie en plus, Boucliers… Touche sa pastille, sous ton portrait, pendant la partie pour relire son effet. En duel en ligne et à deux, on joue à armes égales, sans artéfact.</p>
    <p class="narr">Un artéfact se porte par le chef d’une faction et agit à chaque partie de cette faction. Il en existe ${Object.keys(ARTS).length}, chacun en ${RAR_ORD.length} raretés : plus il est rare, plus son effet est fort. Tu peux acheter les Communs et les Rares. Assemble ${CRAFT_N} exemplaires identiques (même artéfact, même rareté) pour obtenir 1 exemplaire de la rareté suivante. Seuls les exemplaires libres s’assemblent : retire d’abord ceux que portent tes chefs. Tu as ${META.sh} Volts.</p>
    <h3 class="sub">Tes chefs</h3>
    <div class="it-list">${fs.map(f => { const c = artOf(f), o = c && artObj(c);
      return `<div class="it-row${o ? ' ir' + o.r : ''}">${o ? artIc(o.a, o.r) : ''}<div class="it-main"><div><b>${chefN(f)}</b> <span class="muted">· ${FACTIONS[f].n}</span></div><span>${o ? `<b>${o.n}</b> ${rarStars(o.r)} · ${o.d}` : 'Aucun artéfact.'}</span></div>${o ? `<button class="btn small alt" data-act="artoff" data-f="${f}">Retirer</button>` : ''}</div>`; }).join('')}</div>
    <h3 class="sub">Artéfacts</h3>
    <div class="artlist">${Object.keys(ARTS).map(a => {
      const best = RAR_ORD.slice().reverse().find(r => arN(a + ':' + r) > 0) || 'C', on = RAR_ORD.some(r => arWearers(a + ':' + r).length);
      return `<div class="panel${on ? ' ok' : ''}" style="align-items:flex-start">${artIc(a, best)}<div class="art-main"><b>${ARTS[a].n}</b>${src(a) ? `<p class="muted">${src(a)}</p>` : ''}
        <details class="fold" data-k="a-${a}"${OPENK['a-' + a] ? ' open' : ''}><summary class="fsum">${RAR_ORD.reduce((t, r) => t + arN(a + ':' + r), 0)} possédé(s) · ${RAR_ORD.length} raretés</summary><div class="it-list" style="margin-top:6px">${RAR_ORD.map(r => artRowHTML(a, r)).join('')}</div></details></div></div>`;
    }).join('')}</div>
    <h3 class="sub">Bonus de faction</h3><p class="narr">Un deck qui compte au moins ${FB_MIN} cartes de la faction de son chef reçoit son bonus, dans toutes les parties (en ligne comprise).</p>
    ${PLAYABLE.map(f => `<div class="fbline" style="margin:4px 0"><b>${FACTIONS[f].n}</b> · ${FBONUS[f].n} : ${FBONUS[f].d}</div>`).join('')}
  </div>`;
};
/* Choix du chef qui porte l'artéfact c. */
function artPickHTML(c) {
  const o = artObj(c), free = arFree(c), w = arWearers(c);
  return `${mhead('Équiper : ' + o.n)}
    <div class="arte-hd">${typeof arteDrawn === 'function' && arteDrawn(o.a, o.r) ? `<span class="arte-big">${artefactSVG(o.a, o.r)}</span>` : ''}<p>${rarStars(o.r)} <b>${RAR[o.r].n}</b> · ${o.d}</p></div>
    <p class="muted">${free > 0 ? `${free} exemplaire${free > 1 ? 's' : ''} libre${free > 1 ? 's' : ''} sur ${arN(c)}. Un chef ne porte qu’un artéfact : le nouveau remplace l’ancien.` : `Tous tes exemplaires sont portés : l’équiper sur un autre chef le retire à ${chefN(w[0])}.`}</p>
    <div class="it-list">${facs().map(f => { const cur = artOf(f), on = cur === c, co = cur && artObj(cur);
      return `<div class="it-row${on ? ' on' : ''}"><div class="it-main"><div><b>${chefN(f)}</b> <span class="muted">· ${FACTIONS[f].n}</span></div><span>${co ? `Porte : ${co.n} ${rarStars(co.r)}` : 'Aucun artéfact.'}</span></div>
        ${on ? '<span class="muted">Équipé</span>' : `<button class="btn small primary" data-act="artequip" data-id="${c}" data-f="${f}">Équiper</button>`}</div>`; }).join('')}</div>
    <div class="row"><button class="btn small" data-act="close">Fermer</button></div>`;
}

Object.assign(ACT, {
  itpick: el => { if (CARDS[el.dataset.id]) openModal(itPickHTML(el.dataset.id, el.dataset.sl)); },
  /* Équiper : un objet par type, le nouveau prend la place de l'ancien du même type, qui redevient libre. */
  itset: el => {
    const id = el.dataset.id, x = el.dataset.it;
    if (!META.hl[id] || !itN(x)) return;
    const eq = eqOf(id);
    if (eq.includes(x)) return;
    const old = eq.find(y => ITEMS[y].sl === ITEMS[x].sl) || '';
    let from = '';
    if (itFree(x) <= 0) { from = wearers(x).find(h => h !== id); if (!from) return; META.eq[from] = META.eq[from].filter(y => y !== x); }   // tous portés : on le reprend à un autre héros
    META.eq[id] = old ? eq.map(y => (y === old ? x : y)) : eq.concat(x);
    save(); SFX.play('buff');
    toast(`${CARDS[id].name} porte ${ITEMS[x].n}${old ? ` à la place de ${ITEMS[old].n}` : ''}${from ? ` (repris à ${CARDS[from].name})` : ''}.`);
    openModal(sheetHTML(id));
  },
  itoff: el => {
    const id = el.dataset.id; META.eq[id] = eqOf(id).filter(y => y !== el.dataset.it); save();
    openModal(el.dataset.pick !== undefined ? itPickHTML(id, el.dataset.pick) : sheetHTML(id));
  },
  itfil: el => { GEAR_SL = hasKey(IT_SL, el.dataset.sl) ? el.dataset.sl : ''; SFX.play('click'); if (CUR === 'gear') { closeModal(); draw(); } else go('gear'); },
  itbuy: el => {
    const x = el.dataset.it, p = isItem(x) && ITEM_PRICE[ITEMS[x].rar];
    if (!p) return;
    if (META.sh < p) { toast(`Il te faut ${p} Volts.`); return; }
    META.sh -= p; itAdd(x); save(); draw();
    if (itN(x) === 1) showLoot([['it', x]], 'Acheté !'); else { SFX.play('buff'); toast(`${ITEMS[x].n} acheté : tu en as ${itN(x)}.`); }
  },
  itcraft: el => {
    const x = el.dataset.it, nx = isItem(x) && itNext(x);
    if (!nx) return;
    if (itFree(x) < CRAFT_N) { toast(`Il te faut ${CRAFT_N} exemplaires libres : retire-les d’abord de tes héros.`); return; }
    META.inv[x] = itN(x) - CRAFT_N; if (META.inv[x] <= 0) delete META.inv[x];
    itAdd(nx); save(); draw(); showLoot([['it', nx]], 'Assemblé !');
  },
  artbuy: el => {
    const c = artCode(el.dataset.id), [a, r] = c ? c.split(':') : [], p = r && ART_PRICE[r];
    if (!p) return;
    if (META.sh < p) { toast(`Il te faut ${p} Volts.`); return; }
    META.sh -= p; artGive(a, r); save(); draw();
    if (arN(c) === 1) showLoot([['art', c]], 'Acheté !'); else { SFX.play('buff'); toast(`${artName(c)} acheté : tu en as ${arN(c)}.`); }
  },
  artcraft: el => {
    const c = artCode(el.dataset.id), [a, r] = c ? c.split(':') : [], up = r && RAR_ORD[RAR_ORD.indexOf(r) + 1];
    if (!up) return;
    if (arFree(c) < CRAFT_N) { toast(`Il te faut ${CRAFT_N} exemplaires libres : retire-les d’abord de tes chefs.`); return; }
    META.ark[c] = arN(c) - CRAFT_N; if (META.ark[c] <= 0) delete META.ark[c];
    const nc = artGive(a, up); save(); draw(); showLoot([['art', nc]], 'Assemblé !');
  },
  artpick: el => { const c = artCode(el.dataset.id); if (c && arN(c)) openModal(artPickHTML(c), true); },
  artequip: el => {
    const c = artCode(el.dataset.id), f = el.dataset.f;
    if (!c || !arN(c) || !facs().includes(f) || META.artq[f] === c) return;
    if (arFree(c) <= 0) { const w = arWearers(c).find(g => g !== f); if (!w) return; delete META.artq[w]; }   // tous portés : on le reprend à un autre chef
    META.artq[f] = c; save(); SFX.play('buff'); toast(`${artName(c)} équipé sur ${chefN(f)}.`); closeModal(); draw();
  },
  artoff: el => { delete META.artq[el.dataset.f]; save(); draw(); },
});
