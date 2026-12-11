'use strict';
/* ============ Équipement des héros : inventaire, atelier, emplacements sur la fiche ============ */
const itLv = x => (META.it && META.it[x]) || 0;
const eqOf = id => ((META.eq && META.eq[id]) || []).filter(x => ITEMS[x] && itLv(x));
const eqLo = id => eqOf(id).map(x => x + ':' + itLv(x));
const wearer = x => Object.keys(META.eq || {}).find(h => (META.eq[h] || []).includes(x)) || '';
const IT_RN = { C: 'Commun', R: 'Rare', E: 'Épique', L: 'Légendaire', M: 'Mythique', X: 'Céleste' };
const itIcon = x => (typeof ILLUS_ITEM !== 'undefined' && ILLUS_ITEM[x]
  ? `<span class="it-ic r${ITEMS[x].rar}"><img src="illus/items/${ILLUS_ITEM[x]}" alt=""></span>`
  : typeof ITEM_ART !== 'undefined' && ITEM_ART[x] ? `<span class="it-ic art r${ITEMS[x].rar}">${itemSVG(x)}</span>`
  : `<span class="it-ic r${ITEMS[x].rar}">${icon(ITEMS[x].icon)}</span>`);
/* Niveau d'amélioration en chiffres (les étoiles servent à la rareté). */
const itStars = x => `<span class="it-lv">Niv. ${itLv(x)}/${ITEM_MAX}</span>`;
/* Butin de victoire : un objet pas encore possédé, les plus rares étant les moins fréquents. */
function itemDrop() {
  const W = { C: 55, R: 30, E: 12, L: 3, M: 0.8, X: 0.2 }, pool = Object.keys(ITEMS).filter(x => !itLv(x));
  if (!pool.length) return '';
  let t = pool.reduce((n, x) => n + W[ITEMS[x].rar], 0) * Math.random();
  for (const x of pool) { t -= W[ITEMS[x].rar]; if (t <= 0) { META.it[x] = 1; return x; } }
  META.it[pool[0]] = 1; return pool[0];
}
/* Bloc « Équipement » de la fiche d'un héros possédé. */
function gearHTML(id) {
  const eq = eqOf(id), k = kOf(hlv(id));
  const slot = i => {
    const x = eq[i];
    return x ? `<div class="it-slot on ir${ITEMS[x].rar}">${itIcon(x)}<div class="it-main"><b>${ITEMS[x].n}</b> ${rarStars(ITEMS[x].rar)} ${itStars(x)}<span>${itemText(x, k, itLv(x))}</span></div><button class="btn small alt" data-act="itoff" data-id="${id}" data-it="${x}">Retirer</button></div>`
      : `<button class="it-slot empty" data-act="itpick" data-id="${id}"><span class="it-ic">+</span><span>Emplacement libre</span></button>`;
  };
  return `<h3 class="sub">Équipement <small>${eq.length} / ${ITEM_SLOTS} · chaque objet ne se porte que par un héros</small></h3>
    <div class="it-slots">${[0, 1, 2].map(slot).join('')}</div>`;
}
/* Choix d'un objet pour un emplacement libre. */
function itPickHTML(id) {
  const own = Object.keys(ITEMS).filter(x => itLv(x)), k = kOf(hlv(id));
  return `${mhead('Équiper ' + esc(CARDS[id].name))}
    ${own.length ? `<div class="it-list">${own.map(x => { const w = wearer(x), here = w === id;
      return `<div class="it-row ir${ITEMS[x].rar}${here ? ' on' : ''}">${itIcon(x)}<div class="it-main"><b>${ITEMS[x].n}</b> ${rarStars(ITEMS[x].rar)} ${itStars(x)}<span>${itemText(x, k, itLv(x))}</span>${w && !here ? `<small class="muted">Porté par ${esc(CARDS[w].name)} : il le lui retire.</small>` : ''}</div>
      ${here ? '<span class="muted">Équipé</span>' : `<button class="btn small primary" data-act="itset" data-id="${id}" data-it="${x}">Équiper</button>`}</div>`; }).join('')}</div>`
      : '<p class="muted">Tu n’as encore aucun objet. Gagne des combats ou passe à l’Atelier.</p>'}
    <div class="row"><button class="btn small" data-act="sheet" data-id="${id}">Retour au héros</button><button class="btn small alt" data-act="go" data-to="gear">Atelier</button></div>`;
}
/* Atelier : tous les objets, achat et amélioration. */
SCR.gear = el => {
  const n = Object.keys(ITEMS).filter(x => itLv(x)).length, rars = RAR_ORD;
  el.innerHTML = `<div class="page">
    <h2 class="caption">Atelier · ${n} / ${Object.keys(ITEMS).length} objets</h2>
    <p class="narr">Chaque héros porte jusqu’à ${ITEM_SLOTS} objets, à équiper depuis sa fiche. Un objet ne se porte que par un seul héros à la fois. Améliore un objet jusqu’au niveau ${ITEM_MAX} : +25 % d’effet par niveau, et un tour de Survolté en plus au niveau ${ITEM_MAX}. Des objets se trouvent aussi après les victoires. Tu as ${META.sh} Éclats.</p>
    ${rars.map(r => `<h3 class="sub">${IT_RN[r]}s</h3><div class="it-list">${Object.keys(ITEMS).filter(x => ITEMS[x].rar === r).map(x => {
      const l = itLv(x), w = wearer(x), cost = l && l < ITEM_MAX ? itUpCost(x, l) : 0;
      const act = !l ? `<button class="btn small${META.sh >= ITEM_PRICE[r] ? ' primary' : ''}" data-act="itbuy" data-it="${x}">${icon('coin')} ${ITEM_PRICE[r]}</button>`
        : l < ITEM_MAX ? `<button class="btn small${META.sh >= cost ? ' primary' : ''}" data-act="itup" data-it="${x}">Niv. ${l + 1} · ${cost}</button>` : '<span class="muted">Niveau max</span>';
      return `<div class="it-row ir${ITEMS[x].rar}${l ? '' : ' lockd'}">${itIcon(x)}<div class="it-main"><b>${ITEMS[x].n}</b> ${rarStars(ITEMS[x].rar)} ${l ? itStars(x) : ''}<span>${itemText(x, null, l || 1)}</span>${w ? `<small class="muted">Porté par ${esc(CARDS[w].name)}</small>` : ''}</div>${act}</div>`;
    }).join('')}</div>`).join('')}
  </div>`;
};
Object.assign(ACT, {
  itpick: el => openModal(itPickHTML(el.dataset.id)),
  itset: el => {
    const id = el.dataset.id, x = el.dataset.it;
    if (!META.hl[id] || !itLv(x)) return;
    for (const h in META.eq) META.eq[h] = (META.eq[h] || []).filter(y => y !== x);   // un seul porteur
    const eq = eqOf(id); if (eq.length >= ITEM_SLOTS) { toast('Les 3 emplacements sont pris.'); return; }
    META.eq[id] = eq.concat(x); save(); SFX.play('buff'); toast(`${ITEMS[x].n} équipé sur ${CARDS[id].name}.`); openModal(sheetHTML(id));
  },
  itoff: el => { const id = el.dataset.id; META.eq[id] = eqOf(id).filter(y => y !== el.dataset.it); save(); openModal(sheetHTML(id)); },
  itbuy: el => {
    const x = el.dataset.it, p = ITEMS[x] && ITEM_PRICE[ITEMS[x].rar];
    if (!p || itLv(x)) return; if (META.sh < p) { toast(`Il te faut ${p} Éclats.`); return; }
    META.sh -= p; META.it[x] = 1; save(); draw(); showLoot([['it', x]], 'Acheté !');
  },
  itup: el => {
    const x = el.dataset.it, l = itLv(x); if (!l || l >= ITEM_MAX) return;
    const c = itUpCost(x, l); if (META.sh < c) { toast(`Il te faut ${c} Éclats.`); return; }
    META.sh -= c; META.it[x] = l + 1; save(); SFX.play('buff'); toast(`${ITEMS[x].n} passe au niveau ${l + 1} !`); draw();
  },
});
