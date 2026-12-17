'use strict';
/* Surcharge — mise en page des menus (v174).
   Écran de chargement, barre de navigation du bas, accueil, choix du deck, collection (decks en haut, tri à gauche,
   filtres à droite), édition de deck (un appui : voir la carte ; un appui long : l'ajouter ou la retirer) et plein écran sur téléphone. */

ICONS.gear = 'M10.3 2h3.4l.5 2.6 1.6.7 2.2-1.5 2.4 2.4-1.5 2.2.7 1.6 2.6.5v3.4l-2.6.5-.7 1.6 1.5 2.2-2.4 2.4-2.2-1.5-1.6.7-.5 2.6h-3.4l-.5-2.6-1.6-.7-2.2 1.5-2.4-2.4 1.5-2.2-.7-1.6L2 13.7v-3.4l2.6-.5.7-1.6-1.5-2.2 2.4-2.4 2.2 1.5 1.6-.7zM12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z';
ICONS.funnel = 'M2.5 3.5h19l-7.3 8.8v6.4l-4.4 2.3v-8.7z';
ICONS.sort = { s: 'M4 6h10M4 12h7M4 18h4M18 4v16m0 0-3.5-3.5M18 20l3.5-3.5' };
ICONS.menu = { s: 'M4 6h16M4 12h16M4 18h16' };
const LAY_V = 324;

/* ---------- Plein écran : sur téléphone, les barres du système se cachent pendant le jeu ; un glissement depuis le bord les fait revenir un instant. ---------- */
const FSC = { last: 0 };
const fsOn = () => META.fs !== 0;
const fsActive = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function fsTry() {
  if (!fsOn() || fsActive() || Date.now() - FSC.last < 2500) return;
  const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen;
  if (!f || !(document.fullscreenEnabled || document.webkitFullscreenEnabled)) return;
  FSC.last = Date.now();
  try { const p = f.call(d, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) {}
}
document.addEventListener('pointerup', e => { if (e.pointerType === 'touch') fsTry(); }, true);

/* ---------- Petites pièces communes ---------- */
const avatarHTML = (chef, cls) => {
  const src = typeof ILLUS_CHEF !== 'undefined' && ILLUS_CHEF[chef];
  const a = src && typeof ILLUS_CHEF_AV !== 'undefined' && ILLUS_CHEF_AV[chef];   // v207 : tête ailleurs qu'en haut au milieu (créatures, robots)
  const st = a ? ` style="width:${a[2]}%;left:${(50 - a[0] * a[2]).toFixed(1)}%;top:${(50 - a[1] * a[2] * 1.5).toFixed(1)}%;transform:none"` : '';
  return `<span class="avatar${cls ? ' ' + cls : ''}">${src ? `<img src="illus/${src}" alt="" decoding="async"${st}>` : CHEFS[chef] ? figure(CHEFS[chef].art) : ''}</span>`;
};
/* Boîte d'un deck : le dos de carte aux couleurs de la faction, son logo, le portrait de son chef. */
const deckBoxHTML = f => {
  const F = FACTIONS[f], ok = unlocked(f), n = deckOf(f).length;
  return `<span class="dbox${ok ? '' : ' lock'}${META.fac === f ? ' cur' : ''}" style="--hc:${F.c}"><span class="db-back">${facLogo(f, 'db-logo')}</span>${avatarHTML(F.chef, 'db-chef')}${ok && n < DECK_SIZE ? `<i class="db-n">${n}/${DECK_SIZE}</i>` : ''}${ok ? '' : `<i class="db-lock">${icon('lock')}</i>`}</span>`;
};
/* Une carte en tout petit (rangée du deck) : son dessin et son coût. */
const miniHTML = (id, o) => {
  o = o || {}; const c = CARDS[id], hero = c.type === 'hero';
  let art = '';
  if (hero) {
    const a = Object.assign(heroArt(c, hlv(id)), { cut: 1 }); art = figure(a);
    // v185 : un héros détouré sans repère de tête reçoit la tête estimée sur sa silhouette (comme sur le terrain).
    if (/figcut/.test(art) && !/--hy/.test(art) && typeof chHeadEst === 'function') { const src = (/src="([^"]+)"/.exec(art) || [])[1], st = src ? chHeadEst(src) : ''; if (st) art = art.replace(/<img /, `<img style="${st}" `); }
  }
  else art = typeof sortImg === 'function' && sortImg(id) ? `<img class="mi-img" src="${sortImg(id)}" alt="" loading="lazy">` : icon(c.icon || 'star');
  const fond = hero && typeof ILLUS_FOND !== 'undefined' && ILLUS_FOND[c.rar] ? ` style="background-image:url('illus/${ILLUS_FOND[c.rar]}')"` : '';
  const tag = o.act ? 'button' : 'span';
  return `<${tag} class="mini rar-${c.rar} ${hero ? 'hero' : 'obj'}${o.cls ? ' ' + o.cls : ''}"${o.act ? ` data-act="${o.act}" data-id="${id}"` : ''}${o.attr || ''} title="${esc(c.name)}"><span class="mi-art"${fond}>${art}</span><b class="mi-cost">${cCost(c)}</b></${tag}>`;
};
const deckSort = d => d.slice().sort((a, b) => cCost(CARDS[a]) - cCost(CARDS[b]) || CARDS[a].name.localeCompare(CARDS[b].name));
/* v187 : la partie deck montre aussi les vraies cartes (règle : les cartes s'affichent partout comme la vraie carte). */
const deckStripHTML = (d, o) => `<div class="cards mini dstrip">${deckSort(d).map(id => cardHTML(id, o)).join('')}${'<span class="dk-slot"></span>'.repeat(Math.max(0, DECK_SIZE - d.length))}</div>`;

/* ---------- Barre de navigation du bas ---------- */
const NAVB = [
  { k: 'rewards', ic: 'star', t: 'Récompenses', on: ['rewards', 'quests', 'season', 'boosters', 'ach'], b: () => rewBadge() },
  { k: 'collection', ic: 'cards', t: 'Collection', on: ['collection', 'decks', 'deck', 'dpick'] },
  { k: 'hub', ic: 'bolt', t: 'Accueil', on: ['hub'] },
  { k: 'modes', ic: 'blade', t: 'Modes', on: ['modes', 'story', 'duel', 'trials', 'patrol'], b: () => (patBadge() ? '!' : '') },
  { k: 'team', ic: 'shield', t: 'Équipement', on: ['team', 'gear', 'armory'] },
];
const NAV_OFF = ['title', 'pick', 'battle', 'charge', 'result'];
function drawNav() {
  let n = document.getElementById('nav');
  if (!n) { n = document.createElement('nav'); n.id = 'nav'; n.setAttribute('aria-label', 'Navigation'); SCREEN.after(n); }
  const off = NAV_OFF.includes(CUR) || !META.fac;
  n.hidden = off; document.body.classList.toggle('hasnav', !off);
  if (off) return;
  n.innerHTML = NAVB.map(x => { const b = x.b ? x.b() : ''; return `<button class="nv${x.on.includes(CUR) ? ' on' : ''}${x.k === 'hub' ? ' home' : ''}" data-act="go" data-to="${x.k}">${icon(x.ic)}<span>${x.t}</span>${b ? `<i class="badge">${b}</i>` : ''}</button>`; }).join('');
}
const drawBase = draw;
draw = function () { drawBase(); drawNav(); if (CUR !== 'collection' && CUR !== 'deck') sideClose(); };
const drawHudBase = drawHud;
drawHud = function () { drawHudBase(); if (CUR === 'hub' || CUR === 'deck' || CUR === 'dpick') HUD.hidden = true; };
Object.assign(BACK, { collection: 'hub', decks: 'collection', deck: 'collection', dpick: 'hub', team: 'hub', rewards: 'hub', modes: 'hub' });

/* ---------- Réglages ---------- */
function settingsHTML() {
  const row = (act, ic, t, v) => `<button class="setr" data-act="${act}">${icon(ic)}<span>${t}</span>${v ? `<b>${v}</b>` : ''}</button>`;
  return `${mhead('Réglages')}<div class="setl">
    ${row('setsnd', 'wave', 'Son', SFX.on ? 'Activé' : 'Coupé')}
    ${row('setmus', 'wave', 'Musique', SFX.musicOn ? 'Activée' : 'Coupée')}
    ${row('setfs', 'up', 'Plein écran sur téléphone', fsOn() ? 'Activé' : 'Désactivé')}
    ${row('setname', 'mask', 'Nom de code et factions', esc(myName()))}
    ${row('cloud', 'up', 'Sauvegarde', META.g && typeof gUser === 'function' && gUser() ? 'Compte Google' : META.cloud ? 'En ligne' : 'Sur cet appareil')}
    ${row('help', 'question', 'Règles du jeu', '')}
    ${row('settitle', 'star', 'Écran titre', '')}
  </div>`;
}
Object.assign(ACT, {
  settings: () => { SFX.play('click'); openModal(settingsHTML(), true); },
  setsnd: () => { SFX.on = !SFX.on; META.sfx = SFX.on; save(); SFX.play('click'); openModal(settingsHTML(), true); },
  setmus: () => { SFX.musicOn = !SFX.musicOn; META.mus = SFX.musicOn; save(); SFX.play('click'); openModal(settingsHTML(), true); },
  setfs: () => {
    META.fs = fsOn() ? 0 : 1; save(); FSC.last = 0;
    if (!fsOn() && fsActive()) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} }
    openModal(settingsHTML(), true);
  },
  setname: () => go('pick'),
  settitle: () => go('title'),
});

/* ---------- Accueil ---------- */
let HUBF = 0;
function hubFeats() {
  const L = [], S = SEASONS[seasonIdx()], next = STORY.find(s => !META.done[s.id]), run = runOf();
  if (!META.seas[S.key]) L.push({ k: 'season', tag: 'Saison', t: S.n, d: `Les cartes de ${monthName(S.key)} t’attendent : ${S.cards.length} à récupérer, une par faction.`, b: 'Récupérer', to: 'season',
    art: `<div class="hx-cards">${S.cards.slice(0, 3).map(id => cardHTML(id, { lv: 1 })).join('')}</div>` });
  if (next) L.push({ k: 'story', tag: 'Histoire', t: `Chapitre ${next.ch} · ${ACTS[next.ch - 1].n}`, d: ACTS[next.ch - 1].intro, b: 'Continuer', to: 'story', act: 'hsneo', bg: skyline(next.ch), art: `<div class="hx-fig">${figure(CHEFS[next.chef].art)}</div>` });
  const hn = typeof hsNext === 'function' && hsNext();   // v218 : le récit du héros en cours
  if (hn) { const H = HS[hn.f], P = H.p[hn.k], rid = hsRecruit(hn.f, hn.k);
    L.push({ k: 'hstory', tag: 'Récit · ' + CHEFS[FACTIONS[hn.f].chef].n, t: H.t, d: `Partie ${hn.k + 1} sur ${HS_N} : ${CHEFS[P.foe].n}.${rid && !owned(rid) ? ` À gagner : ${CARDS[rid].name}.` : ''}`, b: hn.k ? 'Continuer' : 'Commencer', to: 'story', act: 'hsgo', f: hn.f, bg: skyline(1 + (hashStr(hn.f) + hn.k) % ACTS.length), art: `<div class="hx-fig">${figure(CHEFS[FACTIONS[hn.f].chef].art)}</div>` }); }
  L.push({ k: 'patrol', tag: 'Patrouille de nuit', t: run ? 'Patrouille en cours' : 'La ronde de la nuit', d: run ? `${PAT_ACTS[run.act].n} · ${run.hp} PV. Reprends ta ronde là où tu l’as laissée.` : 'Traverse la ville de partie en partie, ramasse des reliques et tiens jusqu’au boss.', b: run ? 'Reprendre' : 'Partir', to: 'patrol', bg: skyline(9) });
  if (trialOpen()) L.push({ k: 'trials', tag: 'Épreuves', t: 'Une épreuve par faction', d: `Des parties sans fin, de plus en plus dures : jusqu’où tiendras-tu ? ${OHM.trial} Ohms la partie.`, b: 'Voir', to: 'trials', bg: skyline(5) });
  if (META.done.s1) { const i = L.findIndex(x => x.k === 'hstory'), j = L.findIndex(x => x.k === 'story'); if (i > j && j >= 0) L.splice(j, 0, L.splice(i, 1)[0]); }   // le récit du héros passe avant la campagne
  return L;
}
SCR.hub = el => {
  const F = FACTIONS[META.fac], qr = qready(), L = hubFeats();
  if (HUBF >= L.length) HUBF = 0;
  const ft = L[HUBF];
  el.innerHTML = `<div class="hubx" style="--hc:${F.c}">
    <div class="hx-top">
      <button class="hx-ic" data-act="settings" aria-label="Réglages">${icon('gear')}</button>
      <button class="hx-cur hx-money" data-act="money" title="Tes monnaies : Volts et Ohms"><span>${icon('volt')}<b>${META.sh}</b></span><span>${ohmI()}<b>${META.ohm || 0}</b></span></button>
      <button class="hx-me" data-act="go" data-to="ach" title="Tes titres">${avatarHTML(F.chef, 'hx-av')}<b>${esc(myName())}</b><small>${esc(myTitle())}</small></button>
      <button class="hx-cur" data-act="go" data-to="boosters" title="Boosters">${icon('cards')}<b>${META.bo}</b></button>
      <button class="hx-ic hx-q" data-act="go" data-to="quests" aria-label="Quêtes">${icon('target')}<span>Quêtes</span>${qr ? `<i class="badge">${qr}</i>` : ''}</button>
    </div>
    <div class="hx-feat k-${ft.k}"${ft.bg ? ` style="background-image:linear-gradient(180deg, rgba(20,14,40,.15), rgba(20,14,40,.75)), url('${ft.bg}')"` : ''}>
      ${ft.art || ''}
      <div class="hx-ft"><span class="hx-tag">${ft.tag}</span><h2>${ft.t}</h2><p>${ft.d}</p><button class="btn primary" data-act="${ft.act || 'go'}" data-to="${ft.to}"${ft.f ? ` data-f="${ft.f}"` : ''}>${ft.b}</button></div>
      ${L.length > 1 ? `<div class="hx-dots">${L.map((x, i) => `<button class="${i === HUBF ? 'on' : ''}" data-act="hubf" data-f="${i}" aria-label="${esc(x.tag)}"></button>`).join('')}</div>` : ''}
    </div>
    <div class="hx-play">
      <button class="hx-deck" data-act="go" data-to="dpick" aria-label="Choisir un deck">${deckBoxHTML(META.fac)}<small>${esc(F.n)}</small></button>
      <button class="hx-go" data-act="playai"><b>Jouer</b><small>Duel contre l’IA · palier ${duelPal()}</small></button>
      <button class="hx-lv" data-act="go" data-to="deck" data-arg="${META.fac}" title="Niveau du deck : modifier le deck"><span class="hx-hex"><b>${deckLv(META.fac)}</b></span><small>Niveau</small></button>
    </div>
  </div>`;
  setTimeout(() => { achCheck(); loginPop(); }, 500);
};
ACT.hubf = el => { HUBF = +el.dataset.f; SFX.play('click'); draw(); };
/* Un glissement sur la bannière passe à la suivante. */
(() => {
  let x0 = null;
  document.addEventListener('pointerdown', e => { x0 = CUR === 'hub' && e.target.closest && e.target.closest('.hx-feat') ? e.clientX : null; }, true);
  document.addEventListener('pointerup', e => {
    if (x0 == null || CUR !== 'hub') return; const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) < 50) return; const n = hubFeats().length; HUBF = (HUBF + (dx < 0 ? 1 : n - 1)) % n; draw();
  }, true);
})();
/* L'équipement : l'Armurerie (v177 : l'Atelier et les objets de héros sont mis de côté ; la page reste, sans lien). */
SCR.team = el => {
  el.innerHTML = `<div class="page"><h2 class="caption">Équipement</h2><div class="tiles modes">
    ${hubTile('armory', 'shield', 'Armurerie', `${arkKinds()} / ${Object.keys(ARTS).length * RAR_ORD.length} artéfacts · bonus de faction`)}
  </div></div>`;
};

/* ---------- Choix du deck ---------- */
let DPK = '';
SCR.dpick = el => {
  if (!DPK || !FACTIONS[DPK] || !PLAYABLE.includes(DPK)) DPK = META.fac;
  const f = DPK, F = FACTIONS[f], ok = unlocked(f), d = deckOf(f);
  el.innerHTML = `<div class="page dpk">
    <h2 class="caption">Choisir un deck</h2>
    <div class="panel dpk-sel" style="--hc:${F.c}">
      <div class="row">${facLogo(f, 'deck-logo')}<b class="dpk-n">${esc(F.n)}</b><span class="hud-fill"></span>${ok ? `<button class="btn small" data-act="go" data-to="deck" data-arg="${f}">Modifier</button>` : ''}</div>
      ${ok ? `${deckStripHTML(d, { act: 'czoom' })}<p class="muted dpk-i">${d.length} / ${DECK_SIZE} cartes · niveau ${d.length ? deckLv(f) : 1} · chef : ${esc(CHEFS[F.chef].n)}</p>`
        : `<p class="dpk-i">${esc(F.n)} n’a pas encore rejoint ta ville. Bats ses membres dans l’histoire, ou recrute-la tout de suite.</p><button class="btn primary" data-act="recruit" data-f="${f}">${icon('volt')} Recruter · ${RECRUIT} Volts</button>`}
    </div>
    <div class="dpk-grid">${PLAYABLE.map(g => `<button class="dpk-b${g === f ? ' sel' : ''}" data-act="dpk" data-f="${g}">${deckBoxHTML(g)}<b>${esc(FACTIONS[g].n)}</b></button>`).join('')}</div>
    <div class="dpk-bar"><button class="btn alt" data-act="go" data-to="hub">Annuler</button><button class="btn primary" data-act="dpkok"${ok ? '' : ' disabled'}>Équiper</button></div>
  </div>`;
};
Object.assign(ACT, {
  dpk: el => { DPK = el.dataset.f; SFX.play('click'); draw(); },
  dpkok: () => {
    const f = DPK; if (!unlocked(f)) return;
    if (!deckOk(f)) { toast(`Ce deck n’a que ${deckOf(f).length} cartes sur ${DECK_SIZE} : complète-le d’abord.`); go('deck', f); return; }
    META.fac = f; save(); SFX.play('buff'); toast(`Deck ${FACTIONS[f].n} équipé.`); go('hub');
  },
});

/* ---------- Collection : decks en haut, toutes les cartes en dessous ; tri (à gauche) et filtres (à droite) ---------- */
const CSORT = { k: 'cost', up: 1 };
const CFL0 = () => ({ q: '', fx: [], e: [], f: [], r: [], k: '', show: '' });
let CFL = CFL0(), CFLD = null;
const CS_KEYS = [['name', 'A-Z', 'Nom'], ['cost', 'bolt', 'Énergie'], ['f', 'fist', 'Force'], ['new', 'star', 'Plus récent'], ['rar', 'crown', 'Rareté'], ['lv', 'up', 'Niveau'], ['up', 'plus', 'Améliorable']];
const FXF = [
  ['arr', 'Arrivée', d => d.fx.some(e => e.w === 'arr')],
  ['fin', 'Fin de manche', d => d.fx.some(e => e.w === 'fin')],
  ['post', 'Après la charge', d => d.fx.some(e => e.w === 'post')],
  ['perm', 'Permanent', d => d.fx.some(e => e.w === 'perm')],
  ['none', 'Sans effet', d => !d.fx.length && !Object.keys(d.kw || {}).length],
  ['kill', 'Détruit', d => d.fx.some(e => ['kill', 'eat', 'duel'].includes(e.a))],
  ['move', 'Déplace', d => d.fx.some(e => ['push', 'swp', 'port', 'rtn', 'rtd', 'back'].includes(e.a)) || !!(d.kw && d.kw.mob)],
  ['frz', 'Gèle', d => d.fx.some(e => e.a === 'frz')],
  ['brn', 'Brûle', d => d.fx.some(e => e.a === 'brn')],
  ['draw', 'Cartes', d => d.fx.some(e => ['draw', 'pick', 'stl', 'thf', 'mill', 'cpy'].includes(e.a))],
  ['nrg', 'Énergie', d => d.fx.some(e => ['nrg', 'nrgmax', 'hcost'].includes(e.a))],
  ['shd', 'Protège', d => !!(d.kw && (d.kw.shd || d.kw.gar || d.kw.imm)) || d.fx.some(e => ['shd', 'prot'].includes(e.a))],
];
const CORDER = {}; Object.keys(CARDS).forEach((id, i) => { CORDER[id] = i; });
const canUp = id => { const c = CARDS[id], h = META.hl[id]; return c.type === 'hero' && owned(id) && h && h.lv < MAX_LV && META.sh >= trainCost(id, 1).cost; };
const cfN = F => F.fx.length + F.e.length + F.f.length + F.r.length + (F.q ? 1 : 0) + (F.k ? 1 : 0) + (F.show ? 1 : 0);
function cfOk(c, F) {
  const d = chCard(c.id);
  if (F.q) { const q = F.q.toLowerCase(); if (!c.name.toLowerCase().includes(q) && !String(d.txt || '').replace(/<[^>]+>/g, '').toLowerCase().includes(q)) return false; }
  if (F.fx.length && !F.fx.every(k => { const x = FXF.find(y => y[0] === k); return x && x[2](d); })) return false;
  if (F.e.length && !F.e.includes(Math.max(1, Math.min(6, cCost(c))))) return false;
  if (F.f.length && !F.f.includes(c.f)) return false;
  if (F.r.length && !F.r.includes(c.rar)) return false;
  if (F.k && (F.k === 'hero') !== (c.type === 'hero')) return false;
  if (F.show === 'own' && !owned(c.id)) return false;
  if (F.show === 'miss' && owned(c.id)) return false;
  if (F.show === 'up' && !canUp(c.id)) return false;
  return true;
}
function cSorted(list) {
  const nm = (a, b) => a.name.localeCompare(b.name), R = r => RAR_ORD.indexOf(r), s = CSORT.up ? 1 : -1;
  const key = {
    name: (a, b) => nm(a, b),
    cost: (a, b) => cCost(a) - cCost(b) || nm(a, b),
    f: (a, b) => (chCard(a.id).f - chCard(b.id).f) || cCost(a) - cCost(b) || nm(a, b),
    new: (a, b) => CORDER[b.id] - CORDER[a.id],
    rar: (a, b) => R(b.rar) - R(a.rar) || cCost(a) - cCost(b) || nm(a, b),
    lv: (a, b) => (owned(b.id) && b.type === 'hero' ? hlv(b.id) : 0) - (owned(a.id) && a.type === 'hero' ? hlv(a.id) : 0) || nm(a, b),
    up: (a, b) => canUp(b.id) - canUp(a.id) || (owned(b.id) ? 1 : 0) - (owned(a.id) ? 1 : 0) || cCost(a) - cCost(b) || nm(a, b),
  }[CSORT.k] || ((a, b) => cCost(a) - cCost(b));
  return list.slice().sort((a, b) => s * key(a, b));
}
const allCards = () => Object.values(CARDS).filter(c => c.rar !== 'T' && released(c));
const fabsHTML = () => `<button class="fab fab-l" data-act="csort" aria-label="Trier">${icon('sort')}<small>${(CS_KEYS.find(k => k[0] === CSORT.k) || CS_KEYS[1])[2]}</small></button>
  <button class="fab fab-r${cfN(CFL) ? ' on' : ''}" data-act="cfilt" aria-label="Filtres">${icon('funnel')}${cfN(CFL) ? `<i class="badge">${cfN(CFL)}</i>` : ''}</button>`;
const cfBar = () => cfN(CFL) ? `<div class="cf-on"><span>${cfN(CFL)} filtre${cfN(CFL) > 1 ? 's' : ''}${CFL.q ? ` · « ${esc(CFL.q)} »` : ''}</span><button class="pill" data-act="cfclear">Effacer</button></div>` : '';
SCR.collection = el => {
  const all = allCards(), L = cSorted(all.filter(c => cfOk(c, CFL))), n = L.filter(c => owned(c.id)).length;
  el.innerHTML = `<div class="page colx">
    <div class="cx-head"><h2 class="caption">Collection</h2><span class="hud-fill"></span><span class="cx-cnt">${colSize()} / ${all.length}</span></div>
    <div class="cx-decks" aria-label="Tes decks">${PLAYABLE.map(f => `<button class="cx-d" data-act="${unlocked(f) ? 'go' : 'dpkgo'}" data-to="deck" data-arg="${f}" data-f="${f}">${deckBoxHTML(f)}<small>${esc(FACTIONS[f].n)}</small></button>`).join('')}</div>
    ${cfBar()}
    <p class="cx-sub muted">${L.length} carte${L.length > 1 ? 's' : ''} · ${n} obtenue${n > 1 ? 's' : ''}. Touche une carte pour la voir en grand.</p>
    <div class="cards mini cx-grid"></div>
    ${fabsHTML()}
  </div>`;
  el.querySelector('.cx-grid').innerHTML = L.map(c => cardHTML(c.id, { act: 'czoom', cls: owned(c.id) ? '' : 'lockd' })).join('').replace(/<img /g, '<img loading="lazy" ') || '<p class="narr">Aucune carte ne correspond à ces filtres.</p>';
};
ACT.dpkgo = el => { DPK = el.dataset.f; go('dpick'); };
ACT.cfclear = () => { CFL = CFL0(); SCREEN.scrollTop = 0; draw(); };

/* Panneaux latéraux : le tri glisse depuis la gauche, les filtres depuis la droite. */
function sideOpen(html, side) {
  sideClose();
  const w = document.createElement('div'); w.id = 'side'; w.className = 'side-' + side;
  w.innerHTML = `<div class="side-bg" data-act="sideclose"></div><div class="side-p panel">${html}</div>`;
  document.getElementById('app').appendChild(w);
  void w.offsetWidth; w.classList.add('in');
}
function sideClose() { const w = document.getElementById('side'); if (w) w.remove(); }
function sortHTML() {
  return `<div class="side-h"><h3>Trier par</h3><button class="side-dir" data-act="csdir" aria-label="${CSORT.up ? 'Ordre croissant' : 'Ordre décroissant'}">${icon(CSORT.up ? 'down' : 'up')}</button></div>
    <div class="side-list">${CS_KEYS.map(([k, ic, t]) => `<button class="side-o${CSORT.k === k ? ' on' : ''}" data-act="csk" data-k="${k}">${ic === 'A-Z' ? '<i class="az">A-Z</i>' : icon(ic)}<span>${t}</span></button>`).join('')}</div>
    <button class="btn alt side-x" data-act="sideclose">Fermer</button>`;
}
function filtHTML() {
  const F = CFLD, on = (a, v) => (Array.isArray(F[a]) ? F[a].includes(v) : F[a] === v) ? ' on' : '';
  const chip = (a, v, t, st) => `<button class="pill${on(a, v)}" data-act="cft" data-a="${a}" data-v="${v}"${st ? ` style="${st}"` : ''}>${t}</button>`;
  const facL = Object.keys(FACTIONS).filter(f => allCards().some(c => c.f === f));
  return `<div class="side-h"><h3>Filtres</h3></div>
    <div class="side-s"><label class="side-lb" for="cfq">Recherche</label><input id="cfq" class="side-q" type="search" placeholder="Nom ou effet…" value="${esc(F.q)}" autocomplete="off" spellcheck="false"></div>
    <div class="side-s"><span class="side-lb">Effets</span><div class="side-g">${FXF.map(x => chip('fx', x[0], x[1])).join('')}</div></div>
    <div class="side-s"><span class="side-lb">Énergie</span><div class="side-g en">${[1, 2, 3, 4, 5, 6].map(e => chip('e', e, e === 1 ? '≤1' : e === 6 ? '6+' : e)).join('')}</div></div>
    <div class="side-s"><span class="side-lb">Type</span><div class="side-g">${chip('k', 'hero', 'Héros')}${chip('k', 'obj', 'Objets')}</div></div>
    <div class="side-s"><span class="side-lb">Rareté</span><div class="side-g">${RAR_ORD.map(r => chip('r', r, esc(RAR[r].n), `--tc:${RAR[r].c}`)).join('')}</div></div>
    <div class="side-s"><span class="side-lb">Faction</span><div class="side-g fac">${facL.map(f => `<button class="pill fpill${on('f', f)}" data-act="cft" data-a="f" data-v="${f}" title="${esc(FACTIONS[f].n)}" aria-label="${esc(FACTIONS[f].n)}">${facLogo(f, 'fp-logo')}</button>`).join('')}</div></div>
    <div class="side-s"><span class="side-lb">Montrer</span><div class="side-g">${chip('show', 'own', 'Obtenues')}${chip('show', 'miss', 'Non obtenues')}${chip('show', 'up', 'Améliorables')}</div></div>
    <div class="side-b"><button class="btn small" data-act="cfreset">Effacer</button><button class="btn primary" data-act="cfapply">Rechercher</button></div>`;
}
Object.assign(ACT, {
  sideclose: () => sideClose(),
  csort: () => { SFX.play('click'); sideOpen(sortHTML(), 'l'); },
  csk: el => { CSORT.k = el.dataset.k; SFX.play('click'); sideClose(); SCREEN.scrollTop = 0; draw(); },
  csdir: () => { CSORT.up = CSORT.up ? 0 : 1; SFX.play('click'); draw(); sideOpen(sortHTML(), 'l'); },
  cfilt: () => { SFX.play('click'); CFLD = JSON.parse(JSON.stringify(CFL)); sideOpen(filtHTML(), 'r'); },
  cft: el => {
    const a = el.dataset.a, v = a === 'e' ? +el.dataset.v : el.dataset.v, q = document.getElementById('cfq');
    if (q) CFLD.q = q.value.trim();
    if (Array.isArray(CFLD[a])) { const i = CFLD[a].indexOf(v); if (i < 0) CFLD[a].push(v); else CFLD[a].splice(i, 1); } else CFLD[a] = CFLD[a] === v ? '' : v;
    const p = document.querySelector('#side .side-p'), st = p ? p.scrollTop : 0;
    if (p) { p.innerHTML = filtHTML(); p.scrollTop = st; }
  },
  cfreset: () => { CFLD = CFL0(); const p = document.querySelector('#side .side-p'); if (p) p.innerHTML = filtHTML(); },
  cfapply: () => { const q = document.getElementById('cfq'); if (q) CFLD.q = q.value.trim(); CFL = CFLD; sideClose(); SCREEN.scrollTop = 0; draw(); },
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'cfq') ACT.cfapply(); if (e.key === 'Escape') sideClose(); });

/* ---------- Édition de deck : le deck en haut, ta collection en dessous.
   Un appui sur une carte l'affiche en grand ; un appui long l'ajoute au deck (ou l'en retire). ---------- */
SCR.deck = (el, f) => {
  f = f || META.fac; if (!FACTIONS[f]) f = META.fac;
  const F = FACTIONS[f], deck = deckOf(f), set = new Set(deck), heroes = deck.filter(id => CARDS[id].type === 'hero').length;
  const avg = deck.length ? (deck.reduce((s, id) => s + cCost(CARDS[id]), 0) / deck.length).toFixed(1) : '0';
  const fbOn = deck.filter(id => CARDS[id].f === f).length >= FB_MIN;
  const pool = cSorted(allCards().filter(c => owned(c.id) && canDeck(c.id, f) && cfOk(c, CFL)));
  el.innerHTML = `<div class="page dked" style="--hc:${F.c}">
    <div class="dk-head"><button class="hx-ic" data-act="go" data-to="collection" aria-label="Retour">◀</button><h2 class="caption">${facLogo(f, 'dk-logo')}${esc(F.n)}</h2><button class="hx-ic" data-act="dkmenu" data-f="${f}" aria-label="Menu du deck">${icon('menu')}</button></div>
    <div class="dk-deck${deck.length === DECK_SIZE ? ' ok' : ''}">
      <div class="dk-info"><b>${deck.length} / ${DECK_SIZE}</b><span>${heroes} héros · ${deck.length - heroes} objets · coût moyen ${avg}</span><span class="dk-fb${fbOn ? ' on' : ''}" data-act="dkfb" data-f="${f}">${icon('star')}${fbOn ? 'Bonus actif' : 'Bonus ' + deck.filter(id => CARDS[id].f === f).length + '/' + FB_MIN}</span></div>
      ${deckStripHTML(deck, { act: 'dkz', attr: ` data-f="${f}" data-lp="dktog"` })}
    </div>
    ${cfBar()}
    <p class="dk-tip muted">Un appui : voir la carte. <b>Appui long : l’ajouter ou la retirer.</b></p>
    <div class="cards mini dk-pool">${pool.map(c => cardHTML(c.id, { act: 'dkz', cls: set.has(c.id) ? 'indeck' : '', attr: ` data-f="${f}" data-lp="dktog"` })).join('').replace(/<img /g, '<img loading="lazy" ') || '<p class="narr">Aucune de tes cartes ne correspond à ces filtres.</p>'}</div>
    ${fabsHTML()}
  </div>`;
};
function dkToggle(f, id) {
  const d = deckOf(f).slice(), i = d.indexOf(id);
  if (i >= 0) { d.splice(i, 1); META.decks[f] = d; save(); SFX.play('click'); toast(`${CARDS[id].name} retiré du deck.`); return true; }
  if (d.length >= DECK_SIZE) { toast('Le deck est complet : retire d’abord une carte (appui long).'); return false; }
  if (!owned(id) || !canDeck(id, f)) return false;
  d.push(id); META.decks[f] = d; save(); SFX.play('card'); toast(`${CARDS[id].name} ajouté au deck.`); return true;
}
function dkZoomHTML(f, id) {
  const inD = deckOf(f).includes(id), c = CARDS[id];
  return `<div class="czoom">${cardHTML(id, { act: c.type === 'hero' ? 'sheet' : 'close' })}${typeof chSumHTML === 'function' ? chSumHTML(id) : ''}
    <div class="row center"><button class="btn${inD ? '' : ' primary'}" data-act="dkzt" data-f="${f}" data-id="${id}">${inD ? 'Retirer du deck' : 'Ajouter au deck'}</button>${c.type === 'hero' ? `<button class="btn alt" data-act="sheet" data-id="${id}">Fiche</button>` : ''}<button class="btn alt" data-act="close">Fermer</button></div></div>`;
}
Object.assign(ACT, {
  dkz: el => { SFX.play('click'); openModal(dkZoomHTML(el.dataset.f, el.dataset.id), true); MODAL.querySelector('.mbox').classList.add('zoombox'); },
  dkzt: el => { dkToggle(el.dataset.f, el.dataset.id); closeModal(); draw(); },
  dktog: el => { if (dkToggle(el.dataset.f, el.dataset.id)) { if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) {} draw(); } },
  dkfb: el => openModal(`${mhead('Bonus et artéfact')}${fbHTML(el.dataset.f, deckOf(el.dataset.f))}`, true),
  dkmenu: el => {
    const f = el.dataset.f, row = (act, ic, t, extra) => `<button class="setr" data-act="${act}" data-f="${f}"${extra || ''}>${icon(ic)}<span>${t}</span></button>`;
    openModal(`${mhead('Deck · ' + esc(FACTIONS[f].n))}<div class="setl">
      ${META.fac === f ? '' : row('dkuse', 'bolt', 'Jouer ce deck')}
      ${row('deckauto', 'spiral', 'Deck auto')}
      ${deckOf(f).length < DECK_SIZE ? row('deckfill', 'plus', 'Compléter le deck') : ''}
      ${row('dkcopy', 'cards', 'Copier le code du deck')}
      ${row('dkpaste', 'down', 'Coller un code de deck')}
      ${row('deckreset', 'hourglass', 'Revenir au deck de base')}
      ${row('dkclear', 'skull', 'Vider le deck')}
    </div>`, true);
  },
  dkuse: el => { const f = el.dataset.f; if (!deckOk(f)) { toast(`Il faut ${DECK_SIZE} cartes.`); return; } META.fac = f; save(); closeModal(); toast(`Deck ${FACTIONS[f].n} équipé.`); draw(); },
  dkclear: el => { META.decks[el.dataset.f] = []; save(); closeModal(); toast('Deck vidé.'); draw(); },
  dkcopy: el => {
    const code = 'SC1-' + deckOf(el.dataset.f).join('.');
    const done = () => { closeModal(); toast('Code du deck copié.'); };
    try { navigator.clipboard.writeText(code).then(done, () => openModal(`${mhead('Code du deck')}<textarea class="dkcode" readonly>${esc(code)}</textarea>`, true)); }
    catch (e) { openModal(`${mhead('Code du deck')}<textarea class="dkcode" readonly>${esc(code)}</textarea>`, true); }
  },
  dkpaste: el => {
    const f = el.dataset.f;
    openModal(`${mhead('Coller un code')}<p class="muted">Colle ici le code d’un deck (il commence par SC1-). Seules les cartes que tu possèdes y entreront.</p><textarea id="dkin" class="dkcode" placeholder="SC1-…"></textarea><div class="row center"><button class="btn primary" data-act="dkpasteok" data-f="${f}">Importer</button></div>`, true);
  },
  dkpasteok: el => {
    const f = el.dataset.f, t = ((document.getElementById('dkin') || {}).value || '').trim();
    if (!/^SC1-/.test(t)) { toast('Ce n’est pas un code de deck Surcharge.'); return; }
    const ids = [...new Set(t.slice(4).split('.'))].filter(id => CARDS[id] && owned(id) && canDeck(id, f)).slice(0, DECK_SIZE);
    if (!ids.length) { toast('Aucune carte de ce code n’est dans ta collection.'); return; }
    META.decks[f] = ids; save(); closeModal(); toast(`${ids.length} carte${ids.length > 1 ? 's' : ''} importée${ids.length > 1 ? 's' : ''}.`); draw();
  },
});
/* Appui long : sur un élément [data-lp], un appui tenu 0,45 s lance son action et remplace le simple appui. */
(() => {
  let T = null, el0 = null, x0 = 0, y0 = 0, fired = 0;
  const stop = () => { clearTimeout(T); T = null; if (el0) el0.classList.remove('lp-hold'); el0 = null; };
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest && e.target.closest('[data-lp]'); if (!el || e.button > 0) return;
    stop(); el0 = el; x0 = e.clientX; y0 = e.clientY; fired = 0; el.classList.add('lp-hold');
    T = setTimeout(() => { const f = ACT[el.dataset.lp]; fired = Date.now(); stop(); if (f) f(el); }, 450);
  }, true);
  document.addEventListener('pointermove', e => { if (el0 && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) stop(); }, true);
  ['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, stop, true));
  document.addEventListener('click', e => { if (fired && Date.now() - fired < 700) { fired = 0; e.stopPropagation(); e.preventDefault(); } }, true);
  // v207 : à la souris, le clic droit fait comme l'appui long (zoom de la carte, fiche du héros…).
  document.addEventListener('contextmenu', e => { const el = e.target.closest && e.target.closest('[data-lp]'); if (!el) return; e.preventDefault();
    if (fired && Date.now() - fired < 1500) return;   // au doigt, l'appui long a déjà agi (le téléphone envoie aussi un clic droit)
    stop(); const f = ACT[el.dataset.lp]; if (f) f(el); });
})();

/* ---------- Écran de chargement : une grande illustration, le logo et la barre de progression. ---------- */
(function loadScreen() {
  const F = FACTIONS[META.fac] || FACTIONS[PLAYABLE[Math.floor(Math.random() * PLAYABLE.length)]];
  const chefImg = typeof ILLUS_CHEF !== 'undefined' && ILLUS_CHEF[F.chef] ? 'illus/' + ILLUS_CHEF[F.chef] : '';
  const urls = [chefImg].concat(typeof ILLUS_FOND !== 'undefined' ? Object.values(ILLUS_FOND).map(x => 'illus/' + x) : [])
    .concat(deckOf(META.fac || '').filter(id => CARDS[id] && CARDS[id].type === 'hero' && typeof ILLUS_CUT !== 'undefined' && ILLUS_CUT[id]).slice(0, 10).map(id => 'illus/' + ILLUS_CUT[id]))
    .filter(Boolean);
  let bg = ''; try { bg = skyline(1 + Math.floor(Math.random() * 12)); } catch (e) {}
  const el = document.createElement('div'); el.id = 'load'; el.style.setProperty('--hc', F.c);
  el.innerHTML = `<div class="ld-bg"${bg ? ` style="background-image:url('${bg}')"` : ''}></div><div class="ld-dots"></div>
    ${chefImg ? `<img class="ld-fig" src="${chefImg}" alt="">` : ''}
    <span class="ld-v">v${LAY_V}</span>
    <div class="ld-logo"><h1 class="logo">Surcharge</h1><p>Néo-Lutèce Comics</p></div>
    <div class="ld-bar"><span class="ld-pc">0 %</span><div class="ld-track"><i></i></div><small>Chargement…</small></div>`;
  document.body.appendChild(el);
  const fig = el.querySelector('.ld-fig'); if (fig) fig.onload = () => fig.classList.add('in');
  const total = urls.length + 1; let got = 0, shown = 0, end = false;
  const t0 = Date.now(), bar = el.querySelector('.ld-track i'), pc = el.querySelector('.ld-pc');
  const step = () => { got++; };
  urls.forEach(u => { const i = new Image(); i.onload = i.onerror = step; i.src = u; });
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(step, step);
  const tick = () => {
    if (end) return;
    const real = got / total, minT = Math.min(1, (Date.now() - t0) / 1300);
    shown = Math.max(shown, Math.min(real, minT, 1));
    if (Date.now() - t0 > 7000) shown = 1;
    bar.style.width = (shown * 100).toFixed(1) + '%'; pc.textContent = Math.round(shown * 100) + ' %';
    if (shown >= 1) { end = true; setTimeout(finish, 250); return; }
    setTimeout(tick, 40);
  };
  const finish = () => {
    if (META.fac && CUR === 'title') go('hub');
    el.classList.add('out'); setTimeout(() => el.remove(), 450);
  };
  setTimeout(tick, 40);
})();
drawNav();

/* ---------- v208 — Accueil sur ordinateur (demande de l'utilisateur : « on a de la place, c'est trop copié du téléphone ») ----------
   Sur un écran large, l'accueil devient un tableau de bord en trois colonnes : ton équipe et le bouton Jouer à gauche,
   l'affiche et les modes de jeu au centre, les quêtes du jour, la saison et les récompenses à droite.
   La navigation passe en colonne à gauche (feuille de style). Sur téléphone, rien ne change.
   v210 (demande de l'utilisateur : « les récompenses et les boosters apparaissent chacun 2x ») : chaque entrée n'est montrée qu'une fois.
   Les Boosters sont dans l'en-tête, les Récompenses dans la navigation de gauche, les quêtes dans la colonne de droite. */
const uiWide = () => innerWidth >= 1100 && innerWidth / innerHeight >= 1.25;
let HUBW = null;
const hubPhone = SCR.hub;
SCR.hub = el => {
  HUBW = uiWide();
  if (!HUBW) return hubPhone(el);
  const F = FACTIONS[META.fac], L = hubFeats(), S = SEASONS[seasonIdx()];
  if (HUBF >= L.length) HUBF = 0;
  const ft = L[HUBF], done = STORY.filter(s => META.done[s.id]).length, run = runOf();
  const qst = (k, q) => qPer(k).c[q.id] ? 2 : pqv(k, q) >= q.g ? 0 : 1;
  const qrow = (k, q) => { const v = pqv(k, q), s = qst(k, q);
    return `<button class="hd-q${s === 2 ? ' done' : s === 0 ? ' ready' : ''}" data-act="go" data-to="quests"><b>${q.n}</b><small>${s === 2 ? 'Récupérée ✓' : s === 0 ? 'À récupérer' : Math.min(v, q.g) + ' / ' + q.g}</small><span class="track"><i style="width:${Math.min(100, v / q.g * 100)}%"></i></span></button>`; };
  const tile = (to, ic, t, d, b) => `<button class="hd-tile" data-act="go" data-to="${to}">${icon(ic)}<span><b>${t}</b><small>${d}</small></span>${b ? `<i class="badge">${b}</i>` : ''}</button>`;
  const tr = META.cnt.trials || 0;
  el.innerHTML = `<div class="hubd" style="--hc:${F.c}">
    <header class="hd-top">
      <button class="hd-me" data-act="go" data-to="ach" title="Tes titres">${avatarHTML(F.chef, 'hx-av')}<span><b>${esc(myName())}</b><small>${esc(myTitle())}</small></span></button>
      <span class="hd-sp"></span>
      <button class="hx-cur hx-money" data-act="money" title="Tes monnaies : Volts et Ohms"><span>${icon('volt')}<b>${META.sh}</b></span><span>${ohmI()}<b>${META.ohm || 0}</b></span></button>
      <button class="hx-cur" data-act="go" data-to="boosters" title="Boosters">${icon('cards')}<b>${META.bo}</b></button>
      <button class="hx-ic" data-act="settings" aria-label="Réglages">${icon('gear')}</button>
    </header>
    <section class="hd-team" aria-label="Ton équipe">
      <div class="hd-chef">${figure(CHEFS[F.chef].art)}</div>
      <h3>${esc(F.n)}</h3>
      <div class="hd-deck">
        <button class="hx-deck" data-act="go" data-to="dpick" aria-label="Choisir un deck">${deckBoxHTML(META.fac)}<small>Changer de deck</small></button>
        <button class="hx-lv" data-act="go" data-to="deck" data-arg="${META.fac}" title="Niveau du deck : modifier le deck"><span class="hx-hex"><b>${deckLv(META.fac)}</b></span><small>Niveau · modifier</small></button>
      </div>
      <button class="hx-go" data-act="playai"><b>Jouer</b><small>Duel contre l’IA · palier ${duelPal()}</small></button>
    </section>
    <section class="hd-mid">
      <div class="hx-feat k-${ft.k}"${ft.bg ? ` style="background-image:linear-gradient(180deg, rgba(20,14,40,.15), rgba(20,14,40,.75)), url('${ft.bg}')"` : ''}>
        ${ft.art || ''}
        <div class="hx-ft"><span class="hx-tag">${ft.tag}</span><h2>${ft.t}</h2><p>${ft.d}</p><button class="btn primary" data-act="${ft.act || 'go'}" data-to="${ft.to}"${ft.f ? ` data-f="${ft.f}"` : ''}>${ft.b}</button></div>
        ${L.length > 1 ? `<div class="hx-dots">${L.map((x, i) => `<button class="${i === HUBF ? 'on' : ''}" data-act="hubf" data-f="${i}" aria-label="${esc(x.tag)}"></button>`).join('')}</div>` : ''}
      </div>
      <div class="hd-tiles">
        ${tile('story', 'flame', 'Histoire', typeof hsSum === 'function' ? `Récits ${hsSum()}/${PLAYABLE.length * HS_N} · Néo-Lutèce ${done}/${STORY.length}` : done >= STORY.length ? 'Néo-Lutèce est libérée' : `Chapitre ${STORY[done].ch} · ${done}/${STORY.length} parties`)}
        ${tile('patrol', 'eye', 'Patrouille de nuit', run ? `En cours · ${run.hp} PV` : `Réputation ${patMeta().rep}`, patBadge())}
        ${tile('trials', 'hourglass', 'Épreuves', trialOpen() ? `Sans fin · ${tr} cycle${tr > 1 ? 's' : ''}` : 'Après le chapitre 1')}
        ${tile('duel', 'blade', 'Duel', 'Contre l’IA ou en ligne')}
        ${typeof dlyOf === 'function' ? tile('defi', 'burst', 'Défi du jour', dlySub(), dlyWon() ? '' : 1) : ''}
        ${typeof ENIGMES !== 'undefined' ? tile('enigmes', 'question', 'Énigmes', `${pzCount()} / ${ENIGMES.length} résolues`) : ''}
      </div>
    </section>
    <aside class="hd-side">
      <div class="hd-box"><h3>Quêtes du jour<small>nouvelles dans ${untilTxt(msToMidnight())}</small></h3>${DAILYQ.slice().sort((a, b) => qst('d', a) - qst('d', b)).slice(0, 3).map(q => qrow('d', q)).join('')}</div>
      <div class="hd-box"><h3>Quêtes de la semaine<small>jusqu’à lundi</small></h3>${WEEKLYQ.slice().sort((a, b) => qst('w', a) - qst('w', b)).slice(0, 3).map(q => qrow('w', q)).join('')}</div>
      <div class="hd-box"><h3>Saison<small>${esc(S.n)}</small></h3><p>${META.seas[S.key] ? `Tes ${S.cards.length} cartes de ${monthName(S.key)} sont dans ta collection.` : `${S.cards.length} cartes de ${monthName(S.key)} t’attendent, une par faction.`}</p><button class="btn small${META.seas[S.key] ? '' : ' primary'}" data-act="go" data-to="season">${META.seas[S.key] ? 'Voir la saison' : 'Récupérer'}</button></div>
      ${typeof rkBox === 'function' ? rkBox() : ''}
    </aside>
  </div>`;
  setTimeout(() => { achCheck(); loginPop(); }, 500);
};
addEventListener('resize', () => { if (CUR === 'hub' && HUBW !== null && uiWide() !== HUBW) draw(); });

/* ---------- v324 (l'utilisateur : « on ne doit pas défiler sur un écran, tout doit passer sur chaque écran sans défilement ») ----------
   Après chaque dessin d'écran ou de fenêtre : si le contenu dépasse, la plus haute liste (au moins 5 éléments semblables, sur plusieurs
   rangées) passe en pages (‹ › et glissement du doigt) ; ce qui dépasse encore est resserré (zoom) pour tenir en entier. */
const FIT_PG = {}, FIT_OWN = ['charge', 'battle', 'hub', 'title'];
const fitVis = c => !c.hidden && c.offsetHeight > 0 && !/^(fixed|absolute|sticky)$/.test(getComputedStyle(c).position) && !c.classList.contains('fitpg');
function fitPage(box, root, key, extra) {
  const H = box.clientHeight, kids = [...root.children].filter(fitVis);
  const head = kids[0] && (/^(H1|H2)$/.test(kids[0].tagName) || kids[0].classList.contains('mhead')) ? kids.shift() : null;
  const avail = H - (box.scrollHeight - root.getBoundingClientRect().height) - (head ? head.getBoundingClientRect().height : 0) - 60 - extra;
  const flat = [], cont = [];
  const add = (e, dep) => { const k = [...e.children].filter(fitVis);
    if (dep < 3 && k.length >= 2 && e.getBoundingClientRect().height > avail * .8) { cont.push(e); k.forEach(c => add(c, dep + 1)); } else flat.push(e); };
  kids.forEach(e => add(e, 0));
  if (avail < 80 || flat.length < 2) return 0;
  const R = flat.map(e => { const r = e.getBoundingClientRect(); return [r.top, r.bottom]; }), pg = [0];
  let s = 0; for (let i = 1; i < flat.length; i++) if (R[i][1] - R[s][0] > avail) { if (/^H[2-4]$/.test(flat[i - 1].tagName) && i - 1 > s) i--; pg.push(i); s = i; }
  if (pg.length < 2) return 0;
  const N = pg.length, p = Math.max(0, Math.min(N - 1, FIT_PG[key] || 0)), a = pg[p], b = p + 1 < N ? pg[p + 1] : flat.length; FIT_PG[key] = p;
  flat.forEach((e, i) => { if (i < a || i >= b) { e.hidden = true; e.dataset.fith = 1; } });
  cont.reverse().forEach(c => { if (![...c.children].some(fitVis)) { c.hidden = true; c.dataset.fith = 1; } });
  const g = document.createElement('div'); g.className = 'fitpg'; g.dataset.k = key;
  g.innerHTML = `<button class="btn small alt" data-fp="-1"${p ? '' : ' disabled'}>‹</button><span>${p + 1} / ${N}</span><button class="btn small alt" data-fp="1"${p < N - 1 ? '' : ' disabled'}>›</button>`;
  root.appendChild(g); root.dataset.fitk = key; return N;
}
const fitReset = box => { box.querySelectorAll('.fitpg').forEach(e => e.remove()); box.querySelectorAll('[data-fith]').forEach(e => { e.hidden = false; delete e.dataset.fith; }); };
function fitBox(box, key) {
  if (!box || !box.isConnected) return;
  fitReset(box);
  box.querySelectorAll('[data-fitz]').forEach(e => { e.style.zoom = ''; delete e.dataset.fitz; });
  if (box.dataset.fitz) { box.style.zoom = ''; box.style.maxHeight = ''; delete box.dataset.fitz; }
  const H = box.clientHeight; if (!H || box.scrollHeight <= H + 2) return;
  const root = box.children.length === 1 ? box.firstElementChild : box;
  const few = box.scrollHeight < H * 1.6 && root.querySelectorAll(".tile, .panel, .card, button").length <= 8;   // un menu de quelques grandes tuiles : resserré plutôt que coupé
  if (box.scrollHeight - H > H * .3 && !few) {   // en pages ; recommencé avec moins de place tant que ça dépasse
    let extra = 0; for (let t = 0; t < 4; t++) { if (!fitPage(box, root, key, extra)) break; const o = box.scrollHeight - box.clientHeight; if (o <= 2) break; fitReset(box); extra += o + 4; if (t === 3) fitPage(box, root, key, extra); }
  }
  if (box.scrollHeight > box.clientHeight + 2) {   // ce qui dépasse encore : resserré pour tenir
    if (root === box) {   // une fenêtre : la fenêtre entière, sa hauteur maximale compensée
      const z = Math.max(.5, box.clientHeight / box.scrollHeight); box.style.zoom = z.toFixed(3); box.style.maxHeight = (100 / z).toFixed(1) + '%'; box.dataset.fitz = 1;
    } else { const c = root, z = Math.max(.5, box.clientHeight / box.scrollHeight); c.style.zoom = z.toFixed(3); c.dataset.fitz = 1;
      if (box.scrollHeight > box.clientHeight + 2) c.style.zoom = Math.max(.45, z * box.clientHeight / box.scrollHeight).toFixed(3); }
  }
}
let FIT_T = 0;
function fitNow() {
  if (!FIT_OWN.includes(CUR)) fitBox(SCREEN, CUR);
  if (!MODAL.hidden) fitBox(MODAL.querySelector('.mbox'), 'm:' + ((MODAL.querySelector('h2') || {}).textContent || ''));
}
function fitSoon() { clearTimeout(FIT_T); FIT_T = setTimeout(fitNow, 40); }
{ const d0 = draw; draw = function () { d0(); fitSoon(); }; }
{ const o0 = openModal; openModal = function (h, n) { o0(h, n); fitSoon(); }; }
addEventListener('resize', fitSoon);
document.addEventListener('load', e => { if (e.target && e.target.tagName === 'IMG') fitSoon(); }, true);
const fitGo = (k, d) => { FIT_PG[k] = (FIT_PG[k] || 0) + d; fitNow(); };
document.addEventListener('click', e => { const b = e.target.closest('.fitpg [data-fp]'); if (!b) return; e.stopPropagation(); fitGo(b.parentNode.dataset.k, +b.dataset.fp); }, true);
{ let sx = 0, sy = 0, sk = '';
  document.addEventListener('touchstart', e => { const l = e.target.closest('[data-fitk]'); sk = l ? l.dataset.fitk : ''; const t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
  document.addEventListener('touchend', e => { if (!sk) return; const t = e.changedTouches[0], dx = t.clientX - sx; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(t.clientY - sy) * 1.5) fitGo(sk, dx < 0 ? 1 : -1); sk = ''; }, { passive: true });
}
