'use strict';
/* ============ Terrains et durée du combat ============
   Un combat dure RMAX manches (6). Les chefs n'ont plus de PV : chacun a une jauge de dégâts (chef.maxHp en donne la taille)
   qui se remplit avec les dégâts reçus et peut déborder. À la fin de la dernière manche, le camp qui a le plus rempli la jauge adverse gagne.
   Chaque combat se joue sur un terrain tiré au hasard (ou choisi dans le Duel contre l'IA). Un terrain fixe la durée
   (5, 6 ou 7 manches) et ajoute une règle, la même pour les deux camps. Champs lus par le moteur :
   r manches · bg fond (palette de skyline) · i icône · e Énergie max · hand cartes de départ · draw pioche par manche ·
   surge vitesse de la Surcharge · big réduction du coût des héros à 7 et 8 · dmg toutes les attaques · rng tirs · mel mêlée ·
   open les tirs visent le chef derrière ses héros · end(G, i) fin de manche d'un camp · enter(G, i, k, u) héros posé. */
const RMAX = 6;
const TERR = {
  toits: { n: 'Toits de Néo-Lutèce', r: 6, bg: 1, i: 'target', d: 'Les attaques à distance font +20 % de dégâts.', rng: 1.2 },
  ruelle: { n: 'Ruelle des Néons', r: 6, bg: 2, i: 'fist', d: 'Les attaques au corps à corps font +20 % de dégâts.', mel: 1.2 },
  metro: { n: 'Métro abandonné', r: 7, bg: 3, i: 'wall', d: '7 manches. Les attaques à distance font −20 % de dégâts.', rng: 0.8 },
  centrale: { n: 'Centrale électrique', r: 6, bg: 12, i: 'bolt', d: 'Énergie max +1 pour les deux camps, dès la première manche.', e: 1 },
  labo: { n: 'Laboratoire secret', r: 6, bg: 8, i: 'crown', d: 'Les héros à 7 et 8 Énergie coûtent 2 de moins.', big: 2 },
  pont: { n: 'Pont suspendu', r: 5, bg: 5, i: 'burst', d: '5 manches. Les tirs peuvent viser le chef adverse, même derrière ses héros.', open: 1 },
  bunker: { n: 'Bunker', r: 7, bg: 11, i: 'shield', d: '7 manches. Les héros posés ont +25 % de PV.',
    enter: (G, i, k, u) => { if (u) { const n = Math.round(u.maxHp * 0.25); u.maxHp += n; u.hp += n; } } },
  marche: { n: 'Marché couvert', r: 6, bg: 7, i: 'coin', d: 'Chaque camp commence avec 2 cartes de plus en main.', hand: 2 },
  antenne: { n: 'Grande Antenne', r: 6, bg: 9, i: 'wave', d: 'Chaque camp pioche 2 cartes par manche au lieu d’une.', draw: 1 },
  tempete: { n: 'Tempête magnétique', r: 5, bg: 9, i: 'volt', d: '5 manches. La Surcharge se remplit deux fois plus vite.', surge: 2 },
  lac: { n: 'Lac gelé', r: 7, bg: 4, i: 'snow', d: '7 manches. Toutes les attaques font −15 % de dégâts.', dmg: 0.85 },
  raffinerie: { n: 'Raffinerie en feu', r: 5, bg: 10, i: 'flame', d: '5 manches. Fin de manche : chaque héros perd 8 % de ses PV max.',
    end: (G, i) => G.allies(i).forEach(u => G.dmg(u, Math.max(1, Math.round(u.maxHp * 0.08)))) },
  jardin: { n: 'Jardin suspendu', r: 7, bg: 6, i: 'heart', d: '7 manches. Fin de manche : chaque héros récupère 10 % de ses PV max.',
    end: (G, i) => G.allies(i).forEach(u => G.heal(u, Math.max(1, Math.round(u.maxHp * 0.1)))) },
  gare: { n: 'Gare de triage', r: 6, bg: 7, i: 'speed', d: 'Les héros posés ont Célérité : ils agissent dès leur manche d’arrivée.',
    enter: (G, i, k, u) => { if (u && !u.c) G.kw(u, 'c'); } },
  casse: { n: 'Casse auto', r: 6, bg: 11, i: 'lock', d: 'Les héros posés arrivent avec une Armure égale à 20 % de leurs PV.',
    enter: (G, i, k, u) => { if (u) G.ar(u, Math.max(1, Math.round(u.maxHp * 0.2))); } },
};
/* Terrain du combat en cours (null hors combat). */
const terr = () => (B && TERR[B.terr]) || null;
const tv = (key, def) => { const T = terr(); return T && T[key] != null ? T[key] : def; };
const terrPick = id => (TERR[id] ? id : pick(Object.keys(TERR)));
/* Coût réel d'une carte en main (Laboratoire secret : les héros à 7 et 8 coûtent moins). */
const costOf = (i, id) => { const c = CARDS[id], b = tv('big', 0); return c.type === 'hero' && b && c.cost >= 7 ? c.cost - b : c.cost; };
/* Mêlée, tirs, toutes les attaques : multiplicateur du terrain sur une attaque de héros. */
const terrMul = m => tv('dmg', 1) * (m && m.k === 'd' ? tv('rng', 1) : m && m.k === 'm' ? tv('mel', 1) : 1);

/* ---------- Score : dégâts reçus par le chef d'un camp (points), et part de sa jauge remplie (%, peut dépasser 100) ---------- */
const chefTaken = i => { const c = B.p[i].chef; return Math.max(0, Math.round((c.hp0 || c.maxHp) - c.hp)); };
const chefDmg = i => Math.round(chefTaken(i) / B.p[i].chef.maxHp * 100);
const chefFr = i => chefTaken(i) / B.p[i].chef.maxHp;   // pour départager sans arrondi
const lastRound = () => !!(B && B.rmax && B.round >= B.rmax);
/* Fin de la dernière manche : la jauge adverse la plus remplie gagne ; égalité : les PV des héros restés debout, puis les K.O. */
function dmgEnd() {
  const a = chefFr(1), b = chefFr(0), ha = ptsArmy(0), hb = ptsArmy(1);
  const w = a !== b ? (a > b ? 0 : 1) : ha !== hb ? (ha > hb ? 0 : 1) : B.st[0].kills !== B.st[1].kills ? (B.st[0].kills > B.st[1].kills ? 0 : 1) : 1 - B.first;
  B.over = 1; B.winner = w; B.why = 'dmg';
  ev('txt', 'c' + (1 - w), `Jauge remplie : ${chefDmg(1 - w)} % contre ${chefDmg(w)} %`, 'sup'); ev('over', w);
}

/* ---------- Écran ---------- */
/* Pastille de la barre adverse : icône du terrain et manche en cours. */
function terrChip() {
  const T = terr();
  if (!T || !B.rmax) return '';
  const r = Math.min(B.round, B.rmax);
  return `<button class="vchip terr${r >= B.rmax ? ' last' : ''}" data-act="terrinfo" aria-label="${esc(T.n)} : manche ${r} sur ${B.rmax}">${icon(T.i)}${r}<small>/${B.rmax}</small></button>`;
}
function terrInfo() {
  const T = terr();
  if (!T) return;
  const me = VIEW, r = Math.min(B.round, B.rmax);
  openModal(`${mhead(esc(T.n))}<p class="terrbig">${icon(T.i)} ${esc(T.d)}</p>
    <p>Manche <b>${r} / ${B.rmax}</b>. Les chefs n’ont pas de PV : leur jauge se remplit avec les dégâts reçus. À la fin de la manche ${B.rmax}, le camp qui a le plus rempli la jauge adverse gagne.</p>
    <p>Jauge du chef adverse : <b>${chefTaken(1 - me)} dégâts (${chefDmg(1 - me)} %)</b>. Celle de ton chef : <b>${chefTaken(me)} (${chefDmg(me)} %)</b>.</p>`);
}
ACT.terrinfo = () => terrInfo();
/* Annonce de début de combat. */
const terrD = T => T.d.replace(/^\d manches\. /, '');   // la règle sans la durée (déjà écrite à côté)
const terrIntro = () => { const T = terr(); return T ? [T.n, `${T.r} manches · ${terrD(T)}`] : null; };
/* Ligne de l'écran de fin. */
function terrSub(me) {
  if (!B || B.why !== 'dmg') return '';
  return `Fin des ${B.rmax} manches. Tu as rempli la jauge du chef adverse à ${chefDmg(1 - me)} % (${chefTaken(1 - me)} dégâts), il a rempli la tienne à ${chefDmg(me)} % (${chefTaken(me)})${chefFr(0) === chefFr(1) ? ' : égalité, départagée par les héros restés debout' : ''}.`;
}

/* ---------- Choix du terrain dans le Duel contre l'IA ---------- */
function terrRow() {
  const id = DU.terr || '', T = TERR[id];
  return `<div class="row"><span class="lbl">Terrain</span><button class="pill on" data-act="terrpick">${T ? icon(T.i) + ' ' + esc(T.n) : icon('question') + ' Au hasard'}</button></div>
    ${T ? `<p class="muted simnote">${icon(T.i)} ${esc(T.d)}</p>` : `<p class="muted simnote">${icon('hourglass')} ${RMAX} manches en général (5 à 7 selon le terrain) : remplis le plus possible la jauge de dégâts du chef adverse.</p>`}`;
}
ACT.terrpick = () => {
  const cur = DU.terr || '';
  openModal(`${mhead('Choisis le terrain')}<div class="terrlist">
    <button class="terrbtn${cur ? '' : ' on'}" data-act="terrset" data-f="">${icon('question')}<b>Au hasard</b><small>Un des ${Object.keys(TERR).length} terrains.</small></button>
    ${Object.keys(TERR).map(k => { const T = TERR[k]; return `<button class="terrbtn${cur === k ? ' on' : ''}" data-act="terrset" data-f="${k}">${icon(T.i)}<b>${esc(T.n)} · ${T.r} manches</b><small>${esc(terrD(T))}</small></button>`; }).join('')}
  </div>`);
};
ACT.terrset = el => { DU.terr = TERR[el.dataset.f] ? el.dataset.f : ''; closeModal(); draw(); };
