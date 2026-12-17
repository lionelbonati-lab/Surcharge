'use strict';
/* ============ Hors combat : sauvegarde, collection, progression, quêtes, saisons, menus ============ */

const KEY = 'surcharge3', BOOSTER_PRICE = 300, ARENA_LV = 25;
const KIND = { m: ['Mêlée', 'fist'], d: ['Distance', 'target'], s: ['Statut', 'star'] };
const DEF = () => ({ v: 3, name: '', fac: null, col: {}, hl: {}, alt: {}, sh: 0, bo: 0, ohm: OHM.start, qd: null, qw: null, decks: {}, done: {}, cnt: {}, claimed: {}, plv: {}, seas: {}, daily: { d: '', w: 0, c: 0 }, sfx: true, fu: {}, auto: false, aet: true, arts: {}, artq: {}, comic: {}, tips: {}, hs: {}, skin: {}, trial: {}, pat: {}, fin: {}, it: {}, eq: {}, inv: {}, ark: {} });
let META = DEF(), REPAIRED = 0;
/* Répare une sauvegarde : cartes disparues retirées, niveau créé pour chaque héros possédé, decks nettoyés. */
function repair() {
  const d = DEF();
  for (const k of Object.keys(d)) if (d[k] && typeof d[k] === 'object' && (!META[k] || typeof META[k] !== 'object')) META[k] = d[k];
  // v215 : paliers du duel contre l'IA. Un joueur qui avait déjà gagné des duels garde de l'avance : un palier ouvert de plus par 3 duels gagnés, jusqu'au palier 5.
  if (!(META.duelT >= 1)) META.duelT = 1 + Math.min(4, Math.floor(((META.cnt && META.cnt.duelwins) || 0) / 3));
  // v154 : l'Ouvre-Faille (elle fait entrer les héros à 7 et 8) est offerte une fois à chaque joueur.
  if (META.fac && !(META.gift && META.gift.faille)) { META.gift = Object.assign({}, META.gift, { faille: 1 }); if (CARDS.ouvrefaille && !META.col.ouvrefaille) META.col.ouvrefaille = 1; REPAIRED = 1; }
  // v256 : le Père Noël est offert à chaque joueur qui joue entre le 24 décembre et le 6 janvier.
  { const d = new Date(); if (META.fac && (d.getMonth() === 11 && d.getDate() >= 24 || d.getMonth() === 0 && d.getDate() <= 6) && !(META.gift && META.gift.noel)) { META.gift = Object.assign({}, META.gift, { noel: 1 }); if (CARDS.perenoel && !META.col.perenoel) META.col.perenoel = 1; REPAIRED = 1; } }
  for (const id of Object.keys(META.col)) {
    if (!CARDS[id]) { delete META.col[id]; continue; }
    const h = META.hl[id];
    if (h && h.hs) { META.sh += h.hs; delete h.hs; REPAIRED = 1; }   // v305 (demande de l'utilisateur) : plus d'éclats ; ceux qui restent deviennent des Volts (1 pour 1, leur valeur à l'entraînement)
    if (CARDS[id].type === 'hero' && !(h && h.lv)) META.hl[id] = Object.assign({}, h || {}, { lv: 1, xp: (h && h.xp) || 0 });
    // Ancienne sauvegarde : un 2ᵉ exemplaire devient de l'XP (ou des Volts pour un objet).
    if (META.col[id] > 1) { const x = META.col[id] - 1; META.col[id] = 1; for (let i = 0; i < x; i++) dupGain(id); REPAIRED = 1; }
  }
  // Les decks de base ont changé (une seule carte de chaque) : chaque faction recrutée reçoit les cartes de son deck de base.
  for (const f of Object.keys(META.fu || {})) if (STARTER[f]) grantDeck(STARTER[f]);
  // Une seule carte de chaque par deck : un deck avec des doubles les perd et se complète avec d'autres cartes de la collection.
  for (const f of Object.keys(META.decks)) if (Array.isArray(META.decks[f])) {
    const all = META.decks[f].filter(id => CARDS[id]), one = [...new Set(all)];
    META.decks[f] = one;
    if (one.length < all.length) { META.decks[f] = autoFill(f); REPAIRED = 1; }
    if (META.decks[f].length > DECK_SIZE) { META.decks[f] = trimDeck(META.decks[f]); REPAIRED = 1; }   // v185 : decks de 14 cartes
  }
  if (META.fac && !FACTIONS[META.fac]) META.fac = PLAYABLE[0];
  if (typeof gearFix === 'function' && gearFix()) REPAIRED = 1;   // objets et artéfacts : exemplaires, ancienne sauvegarde (gear.js)
}
function load() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && raw.v === 3) META = Object.assign(DEF(), raw); } catch (e) {}
  // Ancienne sauvegarde : les factions qu'elle avait déjà restent débloquées.
  repair();
  if (REPAIRED) { REPAIRED = 0; save(); }
  if (META.fac && raw && !raw.fu) { META.fu = {}; Object.keys(META.decks).forEach(f => { META.fu[f] = 1; }); if (META.done.s8) META.fu.neon = 1; save(); }
  if (META.fac && syncUnlocks().length) save();
  SFX.on = META.sfx !== false; SFX.musicOn = META.mus !== false;
}
function save() { META.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(META)); } catch (e) {} cloudSoon(); }

/* ---------- Sauvegarde en ligne (site autonome avec Firebase) : compte Google, ou code ---------- */
let CLOUD_T = 0, CLOUD_ST = '', PENDING = null;
const cloudOn = () => !!window.SC_CLOUD;
const gUser = () => cloudOn() && window.SC_CLOUD.user;
const linked = () => !!((META.g && gUser()) || META.cloud);
const fmtCode = c => (c || '').toUpperCase().replace(/^(.{5})/, '$1-');
function cloudSoon() { if (!cloudOn() || !linked()) return; clearTimeout(CLOUD_T); CLOUD_T = setTimeout(cloudPush, 2500); }
async function cloudPush() {
  if (!cloudOn() || !linked() || !META.fac) return false;
  const text = JSON.stringify(META);
  try {
    if (META.g && gUser()) await window.SC_CLOUD.gPut(text);
    if (META.cloud) await window.SC_CLOUD.put(META.cloud, text);
    CLOUD_ST = 'ok'; return true;
  } catch (e) { CLOUD_ST = 'err'; return false; }
}
function parseSave(text) {
  try { const o = JSON.parse(text); if (o && o.v === 3 && o.fac && FACTIONS[o.fac] && typeof o.col === 'object') return Object.assign(DEF(), o); } catch (e) {}
  return null;
}
function applySave(o, keep) {
  const g = META.g, code = META.cloud;
  META = o; META.g = keep.g !== undefined ? keep.g : g; META.cloud = keep.c !== undefined ? keep.c : code; repair();
  try { localStorage.setItem(KEY, JSON.stringify(META)); } catch (e) {}
  load(); CLOUD_ST = 'ok';
}
/* La version la plus récente gagne : celle de l'appareil part en ligne, ou celle en ligne remplace l'appareil. */
async function reconcile(r) {
  const o = r && parseSave(r.text);
  if (!o) { if (META.fac) await cloudPush(); return; }
  if ((o.t || 0) > (META.t || 0) + 1000 && CUR !== 'battle') { applySave(o, {}); toast('Progression mise à jour depuis ta sauvegarde en ligne.'); draw(); }
  else if ((META.t || 0) > (o.t || 0) + 1000) await cloudPush();
  else CLOUD_ST = 'ok';
}
async function cloudBoot() {
  if (!cloudOn()) return;
  try {
    if (META.g) { const u = await window.SC_CLOUD.gStart(); if (u) await reconcile(await window.SC_CLOUD.gGet()); else CLOUD_ST = 'out'; }
    if (META.cloud) await reconcile(await window.SC_CLOUD.get(META.cloud));
    if (CUR === 'hub' || CUR === 'title') draw();
  } catch (e) { CLOUD_ST = 'err'; }
}
function cloudHTML(note) {
  const st = CLOUD_ST === 'ok' ? 'Synchronisée' : CLOUD_ST === 'err' ? 'Échec de la dernière synchronisation (pas de réseau ?)' : 'En attente';
  if (!cloudOn()) return `${mhead('Sauvegarde')}<p>La sauvegarde en ligne fonctionne sur le site du jeu. Ici, ta progression reste dans ce navigateur.</p>
    <h3>Recommencer</h3><p>Efface toute la progression de cet appareil.</p><button class="btn alt" data-act="resetask">Recommencer à zéro</button>`;
  const u = gUser();
  const google = META.g && u ? `<p>Connecté avec <b>${esc(u.name)}</b>. Ta partie est sauvegardée sur ton compte Google et se met à jour toute seule. Sur un autre appareil, connecte-toi avec le même compte.</p>
      <p class="muted">${st}.</p><div class="row"><button class="btn" data-act="cloudsync">Synchroniser maintenant</button><button class="btn alt" data-act="glogout">Se déconnecter</button></div>`
    : `<p>${META.g ? 'Tu as été déconnecté de ton compte Google. Reconnecte-toi pour reprendre la synchronisation.' : 'Connecte-toi avec ton compte Google : ta partie te suivra sur tous tes appareils.'}</p>
      <button class="btn primary" data-act="glogin">${icon('up')} Se connecter avec Google</button>`;
  const code = META.cloud ? `<p>Ton code de sauvegarde :</p><div class="bigcode">${fmtCode(META.cloud)}</div><p class="muted">Ne le donne pas : il donne accès à ta partie.</p>`
    : `${META.fac ? '<button class="btn" data-act="cloudnew">Créer un code de sauvegarde</button>' : ''}`;
  return `${mhead('Sauvegarde')}${note ? `<p class="note">${note}</p>` : ''}
    <h3>Compte Google</h3>${google}
    <h3>Ou avec un code</h3><p>Sans compte : un code de 10 caractères à recopier sur l’autre appareil.</p>${code}
    <div class="row"><input id="ccode" class="codein" maxlength="11" placeholder="XXXXX-XXXXX" autocomplete="off" spellcheck="false"><button class="btn" data-act="cloudget">Récupérer avec un code</button></div>
    <h3>Recommencer</h3><p>Efface toute la progression de cet appareil et repart du choix de la première faction.</p><button class="btn alt" data-act="resetask">Recommencer à zéro</button>`;
}

/* ---------- Collection et progression ---------- */
const owned = id => META.col[id] || 0;
/* Finitions rares d'un héros : 1 Hors-cadre (un bout du héros sort de la carte), 2 Variante (autres couleurs), 3 les deux. */
const FIN_RATE = { 1: 1 / 40, 2: 1 / 600, 3: 1 / 3000 };
const finOf = id => (META.fin && META.fin[id]) || (META.shiny && META.shiny[id] ? 2 : 0);
const altOf = id => (finOf(id) >= 2 && !(META.vsel && META.vsel[id] === 0) ? altIdx(id) : -1);   // v274 : vsel[id] = 0, le joueur garde l'image classique
const FIN_CAP = { 1: '✦ HORS-CADRE ! ✦', 2: '✦✦ VARIANTE ! ✦✦', 3: '✦✦✦ VARIANTE HORS-CADRE !!! ✦✦✦' };
const hlv = id => (META.hl[id] ? META.hl[id].lv : 1);
/* Factions : une au départ, les autres se recrutent en battant un adversaire de l'histoire, ou avec des Volts. */
const BASE_FAC = ['foudre', 'acier', 'psy'], RECRUIT = 1000;
const FUNLOCK = { foudre: 's2', acier: 's3', psy: 's6', neon: 's8', brasier: 's13', givre: 's14', meute: 's17', celeste: 's19' };
/* Artéfact équipé sur le chef d'une faction (un seul par chef), code « type:rareté ». */
const artOf = f => { const a = META.artq && artCode(META.artq[f]); return a && META.ark && META.ark[a] > 0 ? a : ''; };
/* Costume choisi pour un héros (s’il est toujours débloqué à son niveau). */
const skinOf = id => 0;   // v274 (demande de l'utilisateur) : plus de costumes, la fiche montre la variante
const canDeck = (id, f) => { const c = CARDS[id]; return c.rar !== 'T' && (!c.ex || c.f === f); };
const unlocked = f => f === 'neutre' || !!(META.fu && META.fu[f]);
function lockText(f) { const s = STORY.find(x => x.id === FUNLOCK[f]); return `Bats ${CHEFS[s.chef].n} (histoire, chapitre ${s.ch}) pour recruter cette faction, ou recrute-la tout de suite pour ${RECRUIT} Volts.`; }
function unlockFac(f) {
  if (unlocked(f)) return false;
  META.fu[f] = 1;
  if (!META.decks[f]) { grantDeck(STARTER[f]); META.decks[f] = STARTER[f].slice(); }
  return true;
}
function syncUnlocks() { const out = []; for (const f in FUNLOCK) if (META.done[FUNLOCK[f]] && unlockFac(f)) out.push(f); return out; }
const facs = () => PLAYABLE.filter(unlocked);
const avgLv = () => { const v = Object.values(META.hl); return v.length ? v.reduce((n, x) => n + x.lv, 0) / v.length : 1; };
const myName = () => META.name || 'Recrue';
const plvOf = chef => META.plv[chef] || 1;
/* La collection garde une seule carte de chaque héros ou objet, et un deck aussi. */
function addCopy(id) {
  if (!owned(id) && CARDS[id].type === 'hero') META.hl[id] = { lv: Math.max(1, Math.round(avgLv() * 0.8)), xp: 0 };
  META.col[id] = 1;
}
/* v307 : héros joués avec leur pouvoir alternatif (choisi sur la fiche, à partir du niveau ALT_LV). */
const altOn = id => !!(META.alt && META.alt[id] && typeof CHX2 !== 'undefined' && CHX2[id] && hlv(id) >= ALT_LV);
const myAlt = deck => (deck || []).filter(altOn);
/* Carte déjà obtenue : un héros gagne de l'XP ; un objet, ou un héros déjà au niveau maximum, donne des Volts. */
function dupGain(id) {
  const c = CARDS[id], h = META.hl[id];
  // v271 (demande de l'utilisateur) : un héros en double donne directement de l'XP
  if (c.type === 'hero' && h && h.lv < MAX_LV) { const n = RAR[c.rar].dup, lv0 = h.lv, x0 = h.xp, up = addXp(id, n); return { xp: n, lv0, x0, lv1: h.lv, x1: h.xp, up }; }
  META.sh += RAR[c.rar].dup;
  return { sh: RAR[c.rar].dup };
}
/* Ajoute une carte à la collection ; renvoie ce qu'a rapporté un double (null pour une nouvelle carte). */
function grant(id) {
  if (owned(id)) return dupGain(id);
  addCopy(id);
  return null;
}
function grantDeck(deck) { for (const id of new Set(deck)) if (!owned(id)) addCopy(id); }
/* Les decks écrits avec des doubles (départ, IA, histoire) gardent une carte de chacune et sont complétés avec d'autres cartes
   de leurs factions (la principale d'abord, puis les autres, puis les neutres ; les plus courantes et les moins chères d'abord),
   en gardant leur part de héros. top : rareté la plus haute admise pour compléter. */
/* v185 : decks de 14 cartes. Un deck trop long garde sa part de héros et l'allure de sa courbe de coût
   (on garde des cartes réparties du moins cher au plus cher, dans chaque type). */
function trimDeck(d) {
  if (d.length <= DECK_SIZE) return d;
  const isH = id => CARDS[id].type === 'hero', hs = d.filter(isH), os = d.filter(id => !isH(id));
  const nh = Math.min(hs.length, Math.max(DECK_SIZE - os.length, Math.round(DECK_SIZE * hs.length / d.length)));
  const pick = (l, k) => {
    const s = l.slice().sort((a, b) => CARDS[a].cost - CARDS[b].cost || a.localeCompare(b));
    if (k >= s.length) return s; if (k <= 0) return []; if (k === 1) return [s[s.length >> 1]];
    return Array.from({ length: k }, (_, i) => s[Math.round(i * (s.length - 1) / (k - 1))]);
  };
  return [...pick(hs, nh), ...pick(os, DECK_SIZE - nh)];
}
function soloDeck(deck, top) {
  const out = [...new Set(deck)].filter(id => CARDS[id]);
  if (out.length >= DECK_SIZE) return trimDeck(out);
  const rk = { C: 0, R: 1, E: 2, L: 3, M: 4, X: 5 }, lim = rk[top || 'E'], n = {};
  deck.forEach(id => { const f = CARDS[id] && CARDS[id].f; if (f) n[f] = (n[f] || 0) + 1; });
  const main = Object.keys(n).filter(f => f !== 'neutre').sort((a, b) => n[b] - n[a])[0] || 'neutre';
  const near = c => (c.f === main ? 0 : c.f === 'neutre' ? 2 : 1);
  const pool = Object.values(CARDS).filter(c => !out.includes(c.id) && c.rar !== 'T' && !c.season && rk[c.rar] <= lim && (n[c.f] || c.f === 'neutre') && (!c.ex || c.f === main))
    .sort((a, b) => near(a) - near(b) || rk[a.rar] - rk[b.rar] || a.cost - b.cost || a.id.localeCompare(b.id));
  const wantH = Math.round(DECK_SIZE * deck.filter(id => CARDS[id] && CARDS[id].type === 'hero').length / deck.length);
  const heroes = () => out.filter(id => CARDS[id].type === 'hero').length;
  for (const c of pool) {
    if (out.length >= DECK_SIZE) break;
    if (c.type === 'hero' ? heroes() < wantH : out.length - heroes() < DECK_SIZE - wantH) out.push(c.id);
  }
  for (const c of pool) { if (out.length >= DECK_SIZE) break; if (!out.includes(c.id)) out.push(c.id); }
  return out;
}
/* v215 (audit) : decks de base refaits avec le deck auto (courbe d'énergie, archétype, 10 héros et 4 sorts, communes et rares).
   Avec les anciens, en parties IA contre IA : Néon 28 % de victoires, Céleste 78 %. Avec ceux-ci et les cartes rééquilibrées : 39 à 61 %. */
Object.assign(STARTER, {
  foudre: 'coursier kitsurvie etincelante etincelle gilet medecin arcvolt bouclierplasma dynamo generatrice paratonnerre voltige foudroyeur orage',
  acier: 'kitsurvie plastron recrue blindage ferrailleur medic soudeuse bouclier bouclierplasma enclume blindor commandant sentinelle colosse',
  psy: 'apprentie kitsurvie gilet insomnie oracle somnambule cauchemar cauchemareveille exorciste marchand bombefrag miroir colosse hypno',
  brasier: 'allumette kitsurvie boxeur cracheur cracheuse pyromane salamandre brasero essence flambeur lanceflammes artificiere bombefrag colosse',
  givre: 'congel flocon kitsurvie bucheron lamegivre morsurefroid patineuse bouclierplasma brisegivre glacier cryo yeti colosse iceberg',
  neon: 'potdevin kitsurvie voyou brouilleur hackeuse virus bouclierplasma casseur pirate pyro hacktiviste sniper colosse mecha',
  meute: 'chacal hurlelune hyene kitsurvie louveteau appelmeute faucon loupgris medecin bouclierplasma chamane chasseurprime ours alpha',
  celeste: 'eaubenite kitsurvie novice ange gardienlum medecin robomedic aube paladin pretresse templier archange sanctuaire colosse',
});
for (const f in STARTER) if (typeof STARTER[f] === 'string') STARTER[f] = STARTER[f].split(' ').filter(id => CARDS[id]);
for (const f in STARTER) STARTER[f] = soloDeck(STARTER[f], 'R');
for (const f in PRESET) PRESET[f] = soloDeck(PRESET[f]);
STORY.forEach(s => { s.deck = soloDeck(s.deck); });
function firstSetup(f) {
  META.fu = {}; unlockFac(f);
  META.bo = 1;
}
const deckOf = f => META.decks[f] || [];
const deckOk = f => deckOf(f).length === DECK_SIZE;
const deckLv = f => loLevel(mkLoadout(deckOf(f), hlv));
const equipped = id => { const h = META.hl[id]; return h && h.mv && !CARDS[id].pwn ? h.mv.filter(m => knownMoves(CARDS[id], h.lv).includes(m)).slice(0, 4) : autoMoves(CARDS[id], hlv(id)); };
const myLo = (deck, arena) => mkLoadout(deck, id => (arena ? ARENA_LV : hlv(id)), id => (META.hl[id] && META.hl[id].mv) || null, arena, eqLo);
/* v306 (demande de l'utilisateur) : paliers de niveau d'un héros, chacun rapporte un cadeau une fois. */
const LV_GIFT = { 5: { sh: 50 }, 10: { sh: 100 }, 20: { b: 1 }, 30: { b: 1 }, 40: { b: 2 }, 50: { b: 3 } };
function lvGift(from, to) { const g = { sh: 0, b: 0 }; for (const l in LV_GIFT) if (from < +l && to >= +l) { g.sh += LV_GIFT[l].sh || 0; g.b += LV_GIFT[l].b || 0; } return g; }
const giftTxt = g => [g.sh ? `+${g.sh} Volts` : '', g.b ? `+${g.b} booster${g.b > 1 ? 's' : ''}` : ''].filter(Boolean).join(' et ');
function addXp(id, xp) {
  const h = META.hl[id];
  if (!h || h.lv >= MAX_LV || xp <= 0) return null;
  const from = h.lv, c = CARDS[id];
  h.xp += xp;
  while (h.lv < MAX_LV && h.xp >= xpNeed(h.lv)) { h.xp -= xpNeed(h.lv); h.lv++; }
  if (h.lv >= MAX_LV) h.xp = 0;
  if (h.lv === from) return null;
  const learned = c.pwn ? [] : knownMoves(c, h.lv).slice(movesKnown(from));
  if (learned.length && h.mv) h.nw = 1;
  const gift = lvGift(from, h.lv); META.sh += gift.sh; META.bo += gift.b;
  if (gift.sh || gift.b) setTimeout(() => toast(`${c.name} niveau ${h.lv} : ${giftTxt(gift)}`), 400);
  return { id, from, to: h.lv, learned, gift, pw: c.pwn && ptier(h.lv) > ptier(from) ? ptier(h.lv) : 0 };   // pw : nouveau palier du pouvoir
}
/* Volts nécessaires pour gagner n niveaux. */
const TRAIN_MUL = 3;   // Volts par point d'XP à l'entraînement
function trainCost(id, n) {
  const h = META.hl[id]; let lv = h.lv, cost = -h.xp;
  for (let i = 0; i < n && lv < MAX_LV; i++) cost += xpNeed(lv++);
  return { cost: Math.max(0, cost) * TRAIN_MUL, to: lv };
}

/* ---------- Saisons : la date de l'appareil décide du mois en cours ---------- */
const monthKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
function seasonIdx() { const k = monthKey(new Date()); let i = 0; SEASONS.forEach((s, j) => { if (s.key <= k) i = j; }); return i; }
const released = c => !c.season || SEASONS.findIndex(s => s.key === c.season) <= seasonIdx();
const monthName = key => { const p = key.split('-'); return new Date(+p[0], +p[1] - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); };

/* ---------- Boosters ---------- */
const boosterPool = () => Object.values(CARDS).filter(c => c.rar !== 'T' && !c.gift && released(c) && unlocked(c.f));
/* Rareté Légendaire ou au-dessus (Mythique, Céleste). */
const RAR_TOP = { L: 1, M: 1, X: 1 };
/* Un booster : 3 cartes, dont au moins une Rare. forceL : la dernière carte est au moins Légendaire (ouverture ×10). */
function openBooster(forceL) {
  const pool = boosterPool(), out = [];
  for (let i = 0; i < 3; i++) {
    const r = Math.random() * 100;
    let rar = r < 0.3 ? 'X' : r < 1.3 ? 'M' : r < 4 ? 'L' : r < 14 ? 'E' : r < 41 ? 'R' : 'C';
    if (i === 2 && rar === 'C') rar = 'R';
    if (i === 2 && forceL && !RAR_TOP[rar]) rar = 'L';
    let cands = pool.filter(c => c.rar === rar && !out.some(p => p.id === c.id));
    if (!cands.length) cands = pool;
    const fresh = cands.filter(c => !owned(c.id));
    const c = pick(fresh.length && Math.random() < 0.75 ? fresh : cands);
    const isNew = !owned(c.id);
    /* Finition rare (purement visuelle, gardée pour toujours) : on garde la plus rare obtenue. */
    let fin = 0;
    if (c.type === 'hero') { const x = Math.random(); fin = x < FIN_RATE[3] ? 3 : x < FIN_RATE[3] + FIN_RATE[2] ? 2 : x < FIN_RATE[3] + FIN_RATE[2] + FIN_RATE[1] ? 1 : 0; }
    if (fin && fin > finOf(c.id)) { META.fin[c.id] = fin; META.cnt.fin = (META.cnt.fin || 0) + 1; } else fin = 0;
    const got = grant(c.id);   // v271 : une finition nouvelle sur un héros déjà obtenu donne aussi son XP
    out.push({ id: c.id, isNew, fin, got, tot: 0 });
  }
  META.bo--;
  save();
  return out;
}
/* Ouvre n boosters d'un coup ; à 10, au moins une carte Légendaire (ou plus rare) est assurée, sur le dernier booster si besoin. */
const BOOST_X = 10;
function openBoosters(n) {
  const out = [];
  for (let k = 0; k < n; k++) out.push(openBooster(n >= BOOST_X && k === n - 1 && !out.some(b => b.some(p => RAR_TOP[CARDS[p.id].rar]))));
  return out;
}

/* ---------- Quêtes ---------- */
const today = () => { const d = new Date(); return monthKey(d) + '-' + String(d.getDate()).padStart(2, '0'); };
function daily() { if (META.daily.d !== today()) META.daily = { d: today(), w: 0, c: 0 }; return META.daily; }
const colSize = () => Object.keys(META.col).filter(id => META.col[id] > 0).length;
const qval = q => (q.k.startsWith('story:') ? (META.done[q.k.slice(6)] ? 1 : 0) : q.k === 'col' ? colSize() : q.k === 'maxlv' ? Math.max(1, ...Object.values(META.hl).map(h => h.lv)) : META.cnt[q.k] || 0);
const qshown = q => !q.f || unlocked(q.f);
/* v191 : quêtes journalières et hebdomadaires. META.qd / META.qw : { k : le jour ou le lundi de la semaine, v : compteurs, c : récupérées }. */
const weekKey = () => { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return monthKey(d) + '-' + String(d.getDate()).padStart(2, '0'); };
function qPer(k) {
  const key = k === 'd' ? today() : weekKey(), f = k === 'd' ? 'qd' : 'qw';
  if (!META[f] || META[f].k !== key) META[f] = { k: key, v: {}, c: {} };
  return META[f];
}
function qTick(stat, n) { if (n) ['d', 'w'].forEach(k => { const o = qPer(k); o.v[stat] = (o.v[stat] || 0) + n; }); }
const QPER = { d: DAILYQ, w: WEEKLYQ };
const pqv = (k, q) => qPer(k).v[q.k] || 0;
const pqReady = k => QPER[k].filter(q => !qPer(k).c[q.id] && pqv(k, q) >= q.g).length;
const oqReady = () => QUESTS.filter(q => qshown(q) && !META.claimed[q.id] && qval(q) >= q.g).length;
const qready = () => pqReady('d') + pqReady('w') + oqReady();
const untilTxt = ms => { const m = Math.max(1, Math.round(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mn = m % 60; return d ? `${d} j ${h} h` : h ? `${h} h ${String(mn).padStart(2, '0')}` : `${mn} min`; };
const msToMidnight = () => { const d = new Date(), t = new Date(d); t.setHours(24, 0, 0, 0); return t - d; };
const msToMonday = () => { const d = new Date(), t = new Date(d); t.setHours(24, 0, 0, 0); t.setDate(t.getDate() + 6 - (d.getDay() + 6) % 7); return t - d; };
/* Les Ohms (v191) : payer une épreuve ou une patrouille de nuit. */
const ohmI = () => '<i class="ohm-i" aria-hidden="true">Ω</i>';
/* v192 : recharge de 1 Ohm par heure jusqu'au plafond (META.ohmT : l'heure à partir de laquelle la prochaine recharge se compte). */
function ohmSync() {
  const now = Date.now(), o = META.ohm || 0;
  if (!META.ohmT || o >= OHM.cap) { META.ohmT = now; return false; }
  const n = Math.floor((now - META.ohmT) / OHM.hour); if (n <= 0) return false;
  META.ohm = Math.min(OHM.cap, o + n); META.ohmT = META.ohm >= OHM.cap ? now : META.ohmT + n * OHM.hour;
  return true;
}
const ohmNextTxt = () => (META.ohm || 0) >= OHM.cap ? 'plein' : `+1 dans ${untilTxt(META.ohmT + OHM.hour - Date.now())}`;
function ohmPay(n, what) {
  ohmSync();
  if ((META.ohm || 0) < n) { SFX.play('nope'); ACT.money(null, `Il te faut <b>${n} Ohms</b> pour ${what} : tu en as ${META.ohm || 0}.`); return false; }
  if (META.ohm >= OHM.cap) META.ohmT = Date.now();   // on repasse sous le plafond : la recharge repart de maintenant
  META.ohm -= n; return true;
}
setInterval(() => { if (ohmSync()) { save(); if (['hub', 'trials', 'patrol', 'quests'].includes(CUR) && MODAL.hidden) draw(); } }, 30000);

/* ---------- Petits morceaux d'affichage ---------- */
const FXL = $('#fx'), SCREEN = $('#screen'), HUD = $('#hud'), MODAL = $('#modal');
const tyChip = ty => `<span class="tchip" style="--tc:${TYPES[ty].c}">${icon(TYPES[ty].i)}${TYPES[ty].n}</span>`;
const rarChip = r => `<span class="tchip" style="--tc:${RAR[r].c}">${RAR[r].n}</span>`;
const RSTARS = { C: '★', R: '★★', E: '★★★', L: '★★★★', M: '★★★★★', X: '✦✦✦✦✦✦' };
/* Icône à droite du titre du pouvoir : Gardien bouclier, Soutien croix de soin ; sinon poing pour des dégâts physiques,
   et pour des dégâts spéciaux éclat (Cogneur) ou cible (Tireur).
   La catégorie est celle du pouvoir s’il fait des dégâts, sinon celle de l’attaque simple ; un Soutien n’attaque pas. */
const ROLE_ICO = { C: 'burst', T: 'target', S: 'plus', G: 'shield' };   // C et T : quand les dégâts sont spéciaux
const physAtk = c => { const p = c.pmv && MOVES[c.pmv]; return mcat(p && p.k !== 's' ? p : MOVES[basicMove(c)]) === 'p'; };
const roleIco = c => {
  const phys = c.role !== 'G' && c.role !== 'S' && physAtk(c);
  return `<i class="c-role" title="${ROLES[c.role].n}${phys ? ' · attaque physique' : ''}">${icon(phys ? 'fist' : ROLE_ICO[c.role])}</i>`;
};
/* Tout le jeu se joue en mode Charge (charge.js) : son coût, sa carte et sa fiche remplacent ceux du combat classique. */
const CHG = () => typeof chCard === 'function';
const cCost = c => CHG() && c.rar !== 'T' ? chCard(c.id).cost : c.cost;
function cardHTML(id, o) {
  o = o || {};
  const c = CARDS[id], hero = c.type === 'hero', lv = o.lv || (hero ? hlv(id) : 1);
  const col = (FACTIONS[c.f] || FACTIONS.neutre).c;   // v199 (règle de l'utilisateur) : plus de types : la couleur de la carte est celle de sa faction
  const kws = c.kw ? c.kw.split('').map(k => `<b>${KW[k][0]}</b>`).join(', ') : '';
  // Ligne de titre du cadre du texte : héros, le nom du pouvoir (et sa recharge s’il est actif), son rôle en icône à droite ;
  // objet : pas de titre, seulement son effet (un objet réservé porte le logo de sa faction, comme un héros).
  const pwh = hero ? (c.pwn ? `<b class="c-pwn${c.pwn.length + (c.pmv ? 3 : 0) > 16 ? ' lg' : ''}"><span>${esc(c.pwn)}</span>${c.pmv ? `<small title="Recharge : ${MOVES[c.pmv].cd} tours">${icon('hourglass')}${MOVES[c.pmv].cd}</small>` : ''}${roleIco(c)}</b>` : '')
    : '';
  const sart = !hero && typeof ILLUS_SORT !== 'undefined' && ILLUS_SORT.includes(id);   // objet illustré (illus/sort-<id>.jpg)
  const txt = pwh + ([kws, esc(cardText(c, lv))].filter(Boolean).join('. ') || (hero ? '<i>Pas de talent : tout est dans ses attaques.</i>' : ''));
  const st = hero ? heroStats(c, lv) : null;
  const tag = o.act ? 'button' : 'div';
  const fin = hero ? (o.fin !== undefined ? o.fin : finOf(id)) : 0, art = hero ? Object.assign(heroArt(c, lv), { cut: 1 }) : null;
  if (hero && o.fin !== undefined) art.alt = fin >= 2 ? altIdx(id) : -1;
  return `<${tag} class="card f-${c.f} rar-${c.rar}${fin ? ' fin' + fin : ''}${fin === 1 || fin === 3 ? ' pop' : ''}${hero && txt.replace(/<[^>]+>/g, '').length > 75 ? ' tl' : ''}${hero && evoOf(lv) ? " evo" + evoOf(lv) : ""} ${hero ? 'hero' : 'obj'}${hero && !(c.art && ['beast', 'drone', 'mech'].includes(c.art.k)) ? ' hum' : ''}${o.cls ? ' ' + o.cls : ''}" style="--sc:${col}"${o.act ? ` data-act="${o.act}"` : ''} data-id="${id}"${o.attr || ''}>
    <span class="c-cost${o.cost != null && o.cost < c.cost ? ' cheap' : ''}">${o.cost != null ? o.cost : c.cost}</span>
    <span class="c-name${c.name.length > 17 ? ' long xlong' : c.name.length > 13 ? ' long' : ''}">${esc(c.name)}</span>${fin === 1 || fin === 3 ? `<span class="c-name c-nameup${c.name.length > 17 ? ' long xlong' : c.name.length > 13 ? ' long' : ''}" aria-hidden="true">${esc(c.name)}</span>` : ''}
    <span class="c-artw"><span class="c-art"${hero && typeof ILLUS_FOND !== 'undefined' && ILLUS_FOND[c.rar] ? ` style="background:url('illus/${ILLUS_FOND[c.rar]}') 50% calc(var(--py, .5) * 100%) / cover"` : sart ? ` style="background:url('${sortImg(id)}') 50% 50% / cover"` : ''}>${hero ? figure(typeof ILLUS_FOND !== 'undefined' && ILLUS_FOND[c.rar] ? Object.assign({}, art, { nob: 1 }) : art) : sart ? '' : icon(c.icon)}${hero && evoOf(lv) ? `<i class="evofx" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b><b></b></i>` : ""}${c.rar === 'L' || c.rar === 'E' || fin >= 2 ? '<i class="holo"></i>' : ''}${fin >= 2 ? '<i class="finfx" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></i>' : ''}</span>${fin === 1 || fin === 3 ? `<span class="c-pop ${(() => { const pk = illusPick(art); return pk && !pk.cut ? 'img' : 'vec'; })()}" aria-hidden="true"><span class="c-popin"><span class="c-art c-ghost">${figure(Object.assign({}, art, { nob: 1 }))}</span></span></span>` : ''}</span>
    ${hero ? `<span class="c-stats n${(c.role === 'S' ? 3 : 4) + (typeof baseSpd === 'function' ? 1 : 0)}"><b class="c-pv" title="PV">${icon('heart')}${st.pv}</b>${c.role === 'S' ? '' : `<b class="c-atq" title="ATQ">${icon(atkIco(c))}${st.atq}</b>`}<b class="c-def" title="DÉF : défense physique">${icon('shield')}${st.def}</b><b class="c-dsp" title="DSP : défense spéciale">${icon('hex')}${st.dsp}</b>${typeof baseSpd === 'function' ? `<b class="c-spd" title="Vitesse">${icon('speed')}${baseSpd(id)}</b>` : ''}</span>` : ''}
    <span class="c-text${(n => n > 118 ? ' long xl xxl' : n > 90 ? ' long xl' : n > 56 ? ' long' : '')(txt.replace(/<[^>]+>/g, '').length)}"><span>${txt}</span></span>
    ${o.badge ? `<span class="c-badge">${o.badge}</span>` : ''}
  </${tag}>`;
}
/* Pastille de catégorie d'une attaque de dégâts : Physique (contre la DÉF) ou Spéciale (contre la DSP). short : « Phy » / « Spé ». */
const catChip = (m, short) => {
  if (!m || (m.k === 's' && !m.cat)) return '';
  const k = mcat(m), C = CAT[k];
  return `<span class="catp cat-${k}" title="Attaque ${C[0].toLowerCase()} : ses dégâts se mesurent à la ${C[2]} de la cible">${k === 'p' ? icon('fist') : ''}${short ? C[0].slice(0, 3) : C[0]}</span>`;
};
function moveRow(id, lv, extra) {
  const m = MOVES[id], T = TYPES[m.t];
  return `<div class="mrow${extra && extra.cls ? ' ' + extra.cls : ''}" style="--tc:${T.c}">
    <span class="mv-c">${m.c}</span>
    <div class="mr-main"><b>${esc(m.n)}</b><span class="mv-i">${icon(KIND[m.k][1])}${KIND[m.k][0]} · ${T.n}${catChip(m)}${m.k !== 's' ? ` · puissance <b>${m.p}${m.hits ? ' ×' + (typeof m.hits === 'function' ? m.hits(ptier(lv)) : m.hits) : ''}</b>` : ''}${m.all ? ' · tous les ennemis' : ''}</span>${moveText(m, lv) ? `<small>${esc(moveText(m, lv))}</small>` : ''}</div>
    ${extra && extra.right ? extra.right : ''}
  </div>`;
}
/* Fiche d'un héros à pouvoir : son histoire, son pouvoir (actif ou passif) et ses paliers, puis son attaque simple. */
function pwSheetHTML(c, lv) {
  const t = ptier(lv), m = c.pmv && MOVES[c.pmv], kw = c.kw ? c.kw.split('').map(x => KW[x][0]).join(', ') + '. ' : '';
  return `<h3 class="sub">Histoire</h3><p class="pwbio">${esc(c.bio || '')}</p>
    <h3 class="sub">Pouvoir <small>${m ? `actif · gratuit, à la place de son attaque · recharge ${m.cd} tour${m.cd > 1 ? 's' : ''}` : 'passif · toujours en marche'}</small></h3>
    <div class="mrow on pwrow" style="--tc:${TYPES[c.ty].c}"><span class="mv-c">${icon('star')}</span>
      <div class="mr-main"><b>${esc(c.pwn)}</b>${m ? `<span class="mv-i">${icon(m.k === 's' ? 'star' : KIND[m.k][1])}${m.k === 's' ? 'Pouvoir' : KIND[m.k][0]} · ${TYPES[m.t].n}${catChip(m)}${m.k !== 's' ? ` · puissance <b>${m.p}${m.hits ? ' ×' + (typeof m.hits === 'function' ? m.hits(t) : m.hits) : ''}</b>` : ''}</span>` : ''}<small>${esc(kw + cardText(c, lv))}</small></div></div>
    <div class="pwtiers">${PW_LV.map((L, j) => `<p class="${t > j ? 'got' : 'lockd'}">${icon(t > j ? 'star' : 'lock')} <b>Niveau ${L}</b> · ${esc(c.pwu[j])}</p>`).join('')}</div>
    ${c.role === 'S' ? `<h3 class="sub">Attaque <small>aucune</small></h3><p class="pwbio">Soutien : il n’attaque pas et ne riposte pas. Son pouvoir agit tout seul tant qu’il est en jeu.</p>` : `<h3 class="sub">Attaque simple <small>gratuite</small></h3>
    <div class="mlist">${moveRow(basicMove(c), lv, { cls: 'on' })}</div>`}`;
}
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; FXL.appendChild(d); setTimeout(() => d.remove(), 1700); }
async function splash(text, color) {
  const el = $('#splash');
  el.style.setProperty('--hc', color || '#ffd21f'); el.innerHTML = `<span>${esc(text)}</span>`; el.hidden = false;
  await sleep(880);
  el.hidden = true;
}
function openModal(html, narrow) { delete MODAL.dataset.lock; MODAL.innerHTML = `<div class="mbox panel${narrow ? ' narrow' : ''}">${html}</div>`; MODAL.hidden = false; }
function closeModal() { MODAL.hidden = true; MODAL.innerHTML = ''; delete MODAL.dataset.lock; }
const mhead = t => `<div class="mhead"><h2>${t}</h2><button class="btn small alt" data-act="close">Fermer</button></div>`;

/* ---------- Navigation ---------- */
let CUR = 'title', ARG = null;
const SCR = {}, ACT = {};
const BACK = { charge: 'duel', modes: 'hub', trials: 'modes', armory: 'team', team: 'hub', rewards: 'hub', gear: 'team', ach: 'rewards', hub: 'title', story: 'modes', duel: 'modes', collection: 'team', decks: 'team', deck: 'decks', quests: 'rewards', season: 'rewards', boosters: 'rewards', result: 'hub', pick: 'hub' };
function go(name, arg) {
  if (name !== 'battle' && typeof tipClear === 'function') tipClear();
  CUR = name; ARG = arg === undefined ? null : arg;
  if (typeof SFX !== 'undefined') SFX.music(name === 'charge' || name === 'battle' ? 'battle' : 'menu');   // musique : partie ou menus
  closeModal(); SCREEN.scrollTop = 0; draw();
}
/* v207 — Ordinateur : sur un écran large en paysage, les menus grandissent avec la fenêtre (zoom de #app ; 1 sur téléphone et tablette).
   La partie et l'écran titre gardent leur propre mise en page, déjà calculée sur la taille de l'écran. */
function uiZoom() {
  const w = innerWidth, h = innerHeight, wide = w >= 1100 && w / h >= 1.25, own = CUR === 'charge' || CUR === 'battle';
  const z = own || !wide ? 1 : Math.max(1, Math.min(w / 1280, h / 760, 1.8));
  const zc = wide && CUR === 'charge' ? Math.max(1, Math.min(w / 1366, h / 768, 1.9)) : 1;   // en partie : les bandeaux et les fenêtres seulement
  document.documentElement.style.setProperty('--uiz', z.toFixed(3));
  document.documentElement.style.setProperty('--chz', zc.toFixed(3));
}
addEventListener('resize', uiZoom);
function draw() {
  const top = SCREEN.scrollTop;
  uiZoom();
  drawHud();
  SCREEN.className = 's-' + CUR;
  if (CUR !== 'charge' && typeof chAmbOff === 'function') chAmbOff();   // le fond animé des terrains ne sert qu'en partie
  try { SCR[CUR](SCREEN, ARG); }
  catch (e) {
    console.error(e);
    if (CUR === 'hub' || CUR === 'title') throw e;
    try { repair(); save(); } catch (e2) {}
    SCREEN.innerHTML = `<div class="page end"><h1>Oups</h1><p class="narr">Cet écran n’a pas pu s’ouvrir. Ta sauvegarde vient d’être vérifiée : réessaie.</p><p class="muted" style="font-size:.8rem">${esc(String(e && e.message || e))}</p><button class="btn primary" data-act="go" data-to="${CUR}">Réessayer</button> <button class="btn" data-act="go" data-to="hub">Accueil</button></div>`;
  }
  SCREEN.scrollTop = top;
}
function drawHud() {
  if (typeof ohmSync === 'function' && ohmSync()) save();
  if (CUR === 'title' || CUR === 'battle' || CUR === 'charge' || CUR === 'result' || (CUR === 'pick' && !META.fac)) { HUD.hidden = true; return; }
  HUD.hidden = false;
  const F = FACTIONS[META.fac] || FACTIONS.foudre;
  HUD.innerHTML = `<button class="hud-btn" data-act="go" data-to="${BACK[CUR] || 'hub'}">◀ Retour</button>
    <span class="hud-hero" style="--hc:${F.c}">${F.n}</span>
    <span class="hud-fill"></span>
    <span class="hud-stat gold" title="Volts : ils servent à entraîner tes héros">${icon('volt')}${META.sh}</span><span class="hud-stat ohm" title="Ohms : une partie d’épreuve ou une patrouille de nuit en coûte">${ohmI()}${META.ohm || 0}</span>
    <button class="hud-btn" data-act="go" data-to="boosters">${icon('cards')}${META.bo}</button>
    <button class="hud-btn" data-act="help">?</button>
    <button class="hud-btn" data-act="sound" aria-label="Son">${SFX.on ? '♪' : '✕♪'}</button>`;
}

/* ---------- Écrans ---------- */
SCR.title = el => {
  el.innerHTML = `<div class="cover">
    <div class="cover-strip"><span>Néo-Lutèce Comics</span><span>Jeu de cartes à factions</span></div>
    <h1 class="logo">Surcharge</h1>
    <p class="tagline">Monte ton équipe. Charge tes accumulateurs. Tiens la ville.</p>
    <div class="blurb">${PLAYABLE.length} factions<br>50 niveaux<br>${Object.keys(CARDS).filter(x => CARDS[x].type === 'hero' && !CARDS[x].tok).length} héros</div>
    <div class="cover-art">${['cendra', 'fulgur', 'boreal'].map(id => figure(CHEFS[id].art)).join('')}</div>
    <div class="cover-actions">
      <button class="btn primary big" data-act="start">${META.fac ? 'Continuer' : 'Jouer'}</button>
      <button class="btn alt" data-act="help">Règles</button>
      ${cloudOn() && !linked() ? '<button class="btn alt" data-act="cloud">Se connecter · reprendre une partie</button>' : ''}
      <claude-share></claude-share>
    </div>
  </div>`;
};
function ficheHTML(f) {
  const F = FACTIONS[f], ch = CHEFS[F.chef], p = POWERS[ch.pw], l = plvOf(F.chef), on = META.fac === f;
  const fresh = !META.fac, lock = fresh ? !BASE_FAC.includes(f) : !unlocked(f);
  const why = fresh ? 'Se recrute plus tard, en avançant dans l’histoire.' : lockText(f);
  const btn = !lock ? `<button class="btn${on ? ' primary' : ''}" data-act="choose" data-f="${f}">${on ? 'Faction active' : fresh ? 'Commencer avec elle' : 'Mener cette faction'}</button>`
    : fresh ? '' : `<button class="btn${META.sh >= RECRUIT ? '' : ' alt'}" data-act="recruit" data-f="${f}">${icon('lock')} Recruter · ${RECRUIT} ${icon('volt')}</button>`;
  return `<div class="panel fiche${lock ? ' locked' : ''}" style="--hc:${F.c}">
    <div class="fiche-top">${facLogo(f, 'fi-logo')}${figure(ch.art)}<div><h2 style="font-size:${Math.min(2.1, 16 / Math.max(...F.n.split(/[ ’]/).map(w => w.length))).toFixed(2)}rem">${F.n}</h2><p>${ch.n}, ${ch.alias.toLowerCase()}</p></div></div>
    <dl><dt>Style</dt><dd>${F.d}</dd>
    <dt>Bonus de faction</dt><dd>${lock ? why : (typeof CH_FB !== 'undefined' && CH_FB[f] ? CH_FB[f] : '') + ` <span class="muted">(avec au moins ${FB_MIN} cartes de la faction dans le deck)</span>`}</dd></dl>
    ${btn}
  </div>`;
}
SCR.pick = el => {
  const fresh = !META.fac;
  el.innerHTML = `<div class="page">
    <h2 class="caption">${fresh ? 'Choisis ta première faction' : 'Tes factions'}</h2>
    <p class="narr">${fresh ? 'L’Onde a frappé Néo-Lutèce : des pouvoirs pour les uns, le chaos pour tous. Choisis la faction avec laquelle tu commences. Les autres te rejoindront au fil de l’histoire, quand tu auras battu leurs rivaux, ou plus tôt contre des Volts.'
      : `Tu as recruté ${facs().length} faction${facs().length > 1 ? 's' : ''} sur ${PLAYABLE.length}. Change de faction avant chaque partie ; les autres se recrutent dans l’histoire ou contre ${RECRUIT} Volts.`}</p>
    <label class="namebox">Ton nom de code <input id="pname" maxlength="14" value="${esc(META.name)}" placeholder="Recrue" autocomplete="off" spellcheck="false"></label>
    <div class="fiches">${PLAYABLE.map(ficheHTML).join('')}</div>
  </div>`;
};
/* ---------- Succès et titres ---------- */
const cardTotal = () => Object.values(CARDS).filter(c => c.rar !== 'T' && released(c)).length;
const ACH = [
  { id: 'w1', t: 'Débutant prometteur', d: 'Remporte ta première partie.', v: () => META.cnt.wins || 0, g: 1 },
  { id: 'w25', t: 'Vétéran', d: 'Remporte 25 parties.', v: () => META.cnt.wins || 0, g: 25 },
  { id: 'w100', t: 'Légende de Néo-Lutèce', d: 'Remporte 100 parties.', v: () => META.cnt.wins || 0, g: 100 },
  { id: 'k50', t: 'Briseur de héros', d: 'Détruis 50 héros adverses.', v: () => META.cnt.kills || 0, g: 50 },
  { id: 'k500', t: 'Fléau des capes', d: 'Détruis 500 héros adverses.', v: () => META.cnt.kills || 0, g: 500 },
  { id: 'd5', t: 'Duelliste', d: 'Remporte 5 duels contre d’autres joueurs.', v: () => META.cnt.duelwins || 0, g: 5 },
  { id: 'd25', t: 'Champion de l’arène', d: 'Remporte 25 duels contre d’autres joueurs.', v: () => META.cnt.duelwins || 0, g: 25 },
  { id: 's12', t: 'Sauveur de la ville', d: 'Bats Entropie (fin du chapitre 3).', v: () => (META.done.s12 ? 1 : 0), g: 1 },
  { id: 's16', t: 'Briseur de glace', d: 'Bats l’Hiver Éternel (fin du chapitre 4).', v: () => (META.done.s16 ? 1 : 0), g: 1 },
  { id: 's20', t: 'Vainqueur du Tournoi', d: 'Bats le Commissaire Oméga (fin du chapitre 5).', v: () => (META.done.s20 ? 1 : 0), g: 1 },
  { id: 'fac', t: 'Unificateur', d: `Recrute les ${PLAYABLE.length} factions.`, v: () => PLAYABLE.filter(unlocked).length, g: () => PLAYABLE.length },
  { id: 'col60', t: 'Collectionneur', d: 'Possède 60 cartes différentes.', v: colSize, g: 60 },
  { id: 'colall', t: 'Archiviste ultime', d: 'Possède toutes les cartes sorties.', v: colSize, g: cardTotal },
  { id: 'lv25', t: 'Éveilleur', d: 'Fais évoluer un héros au niveau 25 (Éveillé).', v: () => Math.max(1, ...Object.values(META.hl).map(h => h.lv)), g: 25 },
  { id: 'lv50', t: 'Maître ultime', d: 'Monte un héros au niveau 50 (Ultime).', v: () => Math.max(1, ...Object.values(META.hl).map(h => h.lv)), g: 50 },
  { id: 'log7', t: 'Fidèle au poste', d: 'Récupère la récompense du jour 7 jours d’affilée.', v: () => ((META.login && META.login.n) || 0) + 1, g: 7 },
];
const ACH_SH = 50;
const achG = a => (typeof a.g === 'function' ? a.g() : a.g);
const achDone = a => !!(META.ach && META.ach[a.id]);
const myTitle = () => { const a = ACH.find(x => x.id === META.title && achDone(x)); return a ? a.t : 'Recrue de l’Onde'; };
/* Vérifie les succès : chaque nouveau succès rapporte des Volts et débloque un titre. */
function achCheck() {
  if (!META.fac) return;
  META.ach = META.ach || {};
  const news = ACH.filter(a => !META.ach[a.id] && a.v() >= achG(a));
  if (!news.length) return;
  news.forEach(a => { META.ach[a.id] = 1; META.sh += ACH_SH; });
  save(); SFX.play('buff');
  toast(news.length > 1 ? `${news.length} succès débloqués ! +${news.length * ACH_SH} Volts` : `Succès : ${news[0].t} ! +${ACH_SH} Volts`);
}
/* ---------- Armurerie (artéfacts des chefs) : voir gear.js ---------- */
SCR.ach = el => {
  achCheck();
  const n = ACH.filter(achDone).length;
  el.innerHTML = `<div class="page">
    <h2 class="caption">Succès · ${n} / ${ACH.length}</h2>
    <p class="narr">Chaque succès rapporte ${ACH_SH} Volts et débloque un titre, affiché sous ton nom. Touche un titre débloqué pour le porter.</p>
    ${ACH.map(a => { const v = Math.min(a.v(), achG(a)), ok = achDone(a), on = META.title === a.id;
      return `<div class="panel quest${ok ? ' ready' : ''}"><div class="q-main"><b>${a.t}</b><span>${a.d}</span><div class="track"><i style="width:${v / achG(a) * 100}%"></i></div></div>
      <div class="q-side">${ok ? `<button class="btn small${on ? ' primary' : ''}" data-act="title" data-id="${a.id}">${on ? 'Titre porté' : 'Porter'}</button>` : `<span class="muted">${v} / ${achG(a)}</span>`}</div></div>`; }).join('')}
  </div>`;
};
/* ---------- Récompense de connexion quotidienne (7 jours d'affilée) ---------- */
const LOGIN_RW = [{ sh: 30 }, { sh: 40 }, { b: 1 }, { sh: 60 }, { sh: 80 }, { sh: 50, b: 1 }, { sh: 100, b: 2 }];
const rwText = r => [r.sh ? `${r.sh} Volts` : '', r.oh ? `${r.oh} Ohms` : '', r.b ? `${r.b} booster${r.b > 1 ? 's' : ''}` : ''].filter(Boolean).join(' + ');
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return monthKey(d) + '-' + String(d.getDate()).padStart(2, '0'); };
let LOGIN_SHOWN = false;
function loginDue() { const L = META.login || {}; return L.d !== today(); }
function loginPop() {
  if (LOGIN_SHOWN || !loginDue() || !MODAL.hidden || CUR !== 'hub') return;   // jamais par-dessus un combat lancé entre-temps
  LOGIN_SHOWN = true;
  const L = META.login || {}, n = L.d === yesterday() ? ((L.n || 0) + 1) % 7 : 0;
  openModal(`${mhead('Récompense du jour')}
    <div class="dailyb">${LOGIN_RW.map((r, i) => `<span class="${i < n ? 'got' : i === n ? 'now' : ''}">Jour ${i + 1}<br>${rwText(r)}</span>`).join('')}</div>
    <div class="row center"><button class="btn primary big" data-act="loginclaim" data-n="${n}">Récupérer ${rwText(LOGIN_RW[n])}</button></div>`, true);
}
const hubTile = (to, ic, t, sub, badge, cls) => `<button class="tile${cls ? ' ' + cls : ''}" data-act="go" data-to="${to}">${icon(ic)}<b>${t}</b><span>${sub}</span>${badge ? `<i class="badge">${badge}</i>` : ''}</button>`;
const patBadge = () => (runOf() || patMeta().dd[todayKey()] ? '' : 'Jour');
/* Les modes de jeu réunis sur un seul écran. */
SCR.modes = el => {
  const done = STORY.filter(s => META.done[s.id]).length;
  el.innerHTML = `<div class="page">
    <h2 class="caption">Modes de jeu</h2>
    <div class="tiles modes">
      ${hubTile('story', 'flame', 'Histoire', (done >= STORY.length ? 'Néo-Lutèce est libérée' : `Chapitre ${STORY[done].ch} · ${done}/${STORY.length} parties`) + (typeof hsSum === 'function' ? ` · Récits ${hsSum()}/${PLAYABLE.length * HS_N}` : ''))}
      ${hubTile('patrol', 'eye', 'Patrouille de nuit', runOf() ? `En cours · ${PAT_ACTS[runOf().act].n} · ${runOf().hp} PV` : `Roguelite · Réputation ${patMeta().rep}`, patBadge())}
      ${hubTile('trials', 'hourglass', 'Épreuves', trialOpen() ? `Une par faction · sans fin · ${META.cnt.trials || 0} cycle${(META.cnt.trials || 0) > 1 ? 's' : ''}` : 'Après le chapitre 1')}
      ${hubTile('duel', 'blade', 'Duel', 'Contre l’IA ou en ligne')}
      ${typeof dlyOf === 'function' ? hubTile('defi', 'burst', 'Défi du jour', dlySub(), dlyWon() ? '' : 1) : ''}
      ${typeof ENIGMES !== 'undefined' ? hubTile('enigmes', 'question', 'Énigmes', `${pzCount()} / ${ENIGMES.length} résolues`) : ''}
    </div>
  </div>`;
};
/* Accueil simplifié : trois entrées (Jouer, Mon équipe, Récompenses), chacune ouvre son écran de tuiles. */
const rewBadge = () => { const S = SEASONS[seasonIdx()]; return (+qready() || 0) + (META.seas[S.key] ? 0 : S.cards.length) + (META.bo || 0) + (typeof rkBadge === 'function' ? rkBadge() : 0); };
SCR.team = el => {
  el.innerHTML = `<div class="page"><h2 class="caption">Mon équipe</h2><div class="tiles modes">
    ${hubTile('decks', 'spiral', 'Decks', `${facs().length} faction${facs().length > 1 ? 's' : ''} · ${FACTIONS[META.fac] ? 'active : ' + FACTIONS[META.fac].n : ''}`)}
    ${hubTile('collection', 'cards', 'Collection', `${colSize()} cartes · niveaux, attaques, équipement`)}
    ${hubTile('armory', 'shield', 'Armurerie', `${arkKinds()} / ${Object.keys(ARTS).length * RAR_ORD.length} artéfacts · bonus de faction`)}
  </div></div>`;
};
SCR.rewards = el => {
  const S = SEASONS[seasonIdx()], qr = qready();
  el.innerHTML = `<div class="page"><h2 class="caption">Récompenses</h2><div class="tiles modes">
    ${hubTile('quests', 'target', 'Quêtes', 'Volts et boosters', qr || '')}
    ${hubTile('season', 'hourglass', 'Saison', `${S.n} · ${monthName(S.key)}`, META.seas[S.key] ? '' : S.cards.length)}
    ${typeof rkTile === 'function' ? rkTile() : ''}
    ${hubTile('boosters', 'star', 'Boosters', META.bo ? `${META.bo} à ouvrir` : 'Aucun pour l’instant', META.bo || '')}
    ${hubTile('ach', 'crown', 'Succès', `${ACH.filter(achDone).length} / ${ACH.length} · titres`)}
  </div></div>`;
};
SCR.hub = el => {
  const F = FACTIONS[META.fac], ch = CHEFS[F.chef], done = STORY.filter(s => META.done[s.id]).length, S = SEASONS[seasonIdx()], qr = qready();
  const tile = hubTile;
  el.innerHTML = `<div class="page">
    <div class="panel hubtop" style="--hc:${F.c}">
      <div class="hubfig">${figure(ch.art)}</div>
      <div><h2>${esc(myName())}</h2><p class="ptitle" data-act="go" data-to="ach">« ${myTitle()} »</p><p>Tu mènes <b>${F.n}</b> avec ${ch.n}. Deck de niveau ${deckLv(META.fac)}.</p>
      <div class="row"><button class="btn small alt" data-act="go" data-to="pick">Changer de faction</button></div></div>
    </div>
    <div class="tiles hub3">
      ${tile('modes', 'blade', 'Jouer', runOf() ? 'Patrouille en cours · Histoire, Duel, Épreuves' : 'Histoire · Patrouille · Épreuves · Duel · Défi · Énigmes', patBadge(), 'big')}
      ${tile('team', 'cards', 'Mon équipe', `${colSize()} cartes · decks, artéfacts, objets`)}
      ${tile('rewards', 'star', 'Récompenses', 'Quêtes · Saison · Boosters · Succès', rewBadge() || '')}
      <button class="tile" data-act="cloud">${icon('up')}<b>Sauvegarde</b><span>${META.g && gUser() ? 'Compte Google' : META.cloud ? 'En ligne · ' + fmtCode(META.cloud) : cloudOn() ? 'Seulement sur cet appareil' : 'Sur cet appareil'}</span></button>
    </div>
  </div>`;
  setTimeout(() => { achCheck(); loginPop(); }, 500);
};
/* ---------- BD entre les chapitres : une planche de quatre cases ---------- */
const RETORTS = ['« Pas dans ma ville. »', '« Tu as choisi le mauvais quartier. »', '« On va voir qui tombe en premier. »', '« Range tes jouets, ça va mal finir. »',
  '« J’ai connu pire. Beaucoup pire. »', '« Mes héros sont prêts. Et toi ? »', '« Encore un qui se croit plus fort que l’Onde… »', '« Tu parles trop. »',
  '« Néo-Lutèce a des défenseurs. Tu vas les rencontrer. »', '« Je compte jusqu’à trois. Non, en fait, je ne compte pas. »', '« Personne ne touche à mes amis. »', '« Ce soir, c’est toi qui finis à la une. »'];
/* v326 (l'utilisateur : « les méchants et les héros apparaissent devant un fond uni ; mets en fond les images des terrains de la partie ») :
   le décor dessiné du terrain (illus/terrains/<terrain>-p.jpg) derrière les personnages des scènes de l'histoire. */
const tbg = t => typeof CH_TIMG !== 'undefined' && CH_TIMG[t] ? ` data-tbg style="--tbg:url('illus/scenes/${t}-p.jpg')"` : '';   // v327 : les vues de face dessinées par l'utilisateur (avant les vues de dessus)
const storyTerr = s => s && typeof STORY_TE !== 'undefined' && STORY_TE[s.id] ? STORY_TE[s.id].split(' ')[0] : '';
function comicHTML(ch) {
  const a = ACTS[ch - 1], list = STORY.filter(s => s.ch === ch), first = list[0], boss = list.find(s => s.boss) || list[list.length - 1];
  const me = CHEFS[FACTIONS[META.fac].chef], v = CHEFS[first.chef], b = CHEFS[boss.chef];
  return `<div class="comic">
    <div class="cpanel wide" style="background-image:url('${skyline(ch)}')"><span class="ccap">Chapitre ${ch} · ${a.n}</span><span class="ccap low">${a.intro}</span></div>
    <div class="cpanel"${tbg(storyTerr(first))}><div class="cfig">${figure(v.art)}</div><div class="cbub">${first.say}</div></div>
    <div class="cpanel me"${tbg(storyTerr(first))}><div class="cfig flip">${figure(me.art)}</div><div class="cbub">${RETORTS[(ch * 7 + list.length) % RETORTS.length]}</div><span class="ccap low">${me.n}</span></div>
    <div class="cpanel dark"${tbg(storyTerr(boss))}><div class="cfig shadow">${figure(b.art)}</div><span class="ccap low">Et dans l’ombre, ${b.n} attend son heure…</span></div>
  </div>`;
}
ACT.comic = el => {
  const ch = +el.dataset.ch, s = el.dataset.id;
  META.comic = META.comic || {}; if (!META.comic[ch]) { META.comic[ch] = 1; save(); }
  openModal(`${mhead('Chapitre ' + ch)}${comicHTML(ch)}<div class="row center"><button class="btn primary big" data-act="${s ? 'fight' : 'close'}"${s ? ` data-id="${s}"` : ''}>${s ? 'Jouer !' : 'Fermer'}</button></div>`);
};
/* v173 : un chapitre à la fois (onglets numérotés), pour que la page tienne sur l'écran. Le chapitre en cours s'ouvre de lui-même. */
let STCH = 0, STNX = '';
SCR.story = el => {
  const next = STORY.find(s => !META.done[s.id]);
  const chOf = i => STORY.filter(s => s.ch === i + 1), isOpen = i => chOf(i).some(s => META.done[s.id] || (next && next.id === s.id));
  const cur = next ? next.ch - 1 : ACTS.length - 1, nk = next ? next.id : '';
  if (STNX !== nk || !STCH || !isOpen(STCH - 1)) { STCH = cur + 1; STNX = nk; }
  const ai = STCH - 1, a = ACTS[ai], list = chOf(ai);
  const tabs = ACTS.map((x, i) => { const op = isOpen(i), all = chOf(i).every(s => META.done[s.id]);
    return `<button class="pill${i === ai ? ' on' : ''}" data-act="stch" data-f="${i + 1}"${op ? '' : ' disabled'} title="Chapitre ${i + 1} · ${esc(x.n)}">${i + 1}${all ? ' ✓' : ''}</button>`; }).join('');
  el.innerHTML = `<div class="page">
    <div class="filters sttabs">${tabs}</div>
    <div class="row"><h2 class="caption">Chapitre ${ai + 1} · ${a.n}</h2><span class="hud-fill"></span><button class="btn small" data-act="comic" data-ch="${ai + 1}">${icon('cards')} Lire la BD</button></div><p class="narr">${a.intro}</p>
    <div class="strip">${list.map(s => {
      const ch = CHEFS[s.chef], st = META.done[s.id] ? 'past' : next && next.id === s.id ? 'now' : 'next';
      return `<div class="case ${st}"><span class="case-n">${s.boss ? 'Boss' : 'Partie'}</span>
        <button class="node${s.boss ? ' node-boss' : ''}" data-act="fight" data-id="${s.id}"${st === 'next' ? ' disabled' : ''}><span class="nface">${figure(ch.art)}</span><span>${ch.n}${META.done[s.id] ? ' ✓' : ''}</span></button></div>`;
    }).join('')}</div>
    <div class="row center">${ai > 0 && isOpen(ai - 1) ? `<button class="btn small" data-act="stch" data-f="${ai}">◀ Chapitre ${ai}</button>` : ''}${ai + 1 < ACTS.length && isOpen(ai + 1) ? `<button class="btn small" data-act="stch" data-f="${ai + 2}">Chapitre ${ai + 2} ▶</button>` : ''}</div>
  </div>`;
};
const DU = { ai: 'rnd', lvl: 2, pal: 0, p2: 'acier', rule: 'arena', code: '', ccode: '', grid: 2, sim: true, vic: '', terr: '' };   // un seul mode de combat : le Simultané
SCR.duel = el => {
  if (!unlocked(DU.p2)) DU.p2 = META.fac;
  const fb = (cur, act, withRnd) => (withRnd ? ['rnd'] : []).concat(withRnd ? PLAYABLE : facs()).map(f => `<button class="pill${cur === f ? ' on' : ''}" data-act="${act}" data-f="${f}"${f !== 'rnd' ? ` style="--tc:${FACTIONS[f].c}"` : ''}>${f === 'rnd' ? 'Au hasard' : FACTIONS[f].n}</button>`).join('');
  /* v173 : un onglet par façon de jouer, pour que la page tienne sur l'écran. */
  const tab = ['ai', 'net', 'coop', 'loc'].includes(DU.tab) ? DU.tab : 'ai';
  const tabs = [['ai', 'Contre l’IA'], ['net', 'En ligne'], ['coop', 'Coopération'], ['loc', 'À deux']].map(([k, n]) => `<button class="pill${tab === k ? ' on' : ''}" data-act="dutab" data-f="${k}">${n}</button>`).join('');
  el.innerHTML = `<div class="page">
    <h2 class="caption">Duel <small class="muted dfac">Tu joues ${FACTIONS[META.fac].n}</small></h2>
    <div class="filters dtabs">${tabs}</div>
    ${tab === 'ai' ? `<div class="panel duelbox"><h3>Contre l’IA</h3>
      <div class="row"><span class="lbl">Adversaire</span>${fb(DU.ai, 'duai', true)}</div>
      ${typeof DUEL_T !== 'undefined' ? (() => { const top = duelTop(), t = duelPal(), T = DUEL_T[t - 1];
        return `<div class="row wrap"><span class="lbl">Palier</span>${DUEL_T.map((x, k) => k < top ? `<button class="pill${k + 1 === t ? ' on' : ''}" data-act="dupal" data-f="${k + 1}" title="${x.n}">${k + 1}</button>` : `<button class="pill" disabled aria-disabled="true" title="${x.n} : gagne le palier ${k} pour l’ouvrir">${icon('lock')}${k + 1}</button>`).join('')}</div>
      <p class="muted">Palier ${t} · <b>${T.n}</b> : IA ${T.ai === 1 ? 'prudente' : 'normale'}, cartes adverses jusqu’à la rareté ${RAR[T.rar].n.toLowerCase()}${T.art ? `, chef adverse avec un artéfact ${RAR[T.art].n.toLowerCase()}` : ''}${T.a0 ? `, ${T.a0} charge${T.a0 > 1 ? 's' : ''} d’avance sur chacun de ses accumulateurs` : ''}. Victoire : ${8 + 4 * t} Volts${t === top && t < DUEL_T.length ? ' et le palier suivant' : ''}.</p>`; })() : ''}

      <button class="btn primary" data-act="playai">Jouer</button></div>` : ''}
    ${tab === 'net' ? `<div class="panel duelbox"><h3>En ligne</h3>
      ${typeof rkDuelHTML === 'function' ? rkDuelHTML() : ''}
      <div class="row"><button class="btn primary" data-act="netrnd">Adversaire au hasard</button></div>
      <p class="muted">${ONLINE.web ? 'Ou joue contre un ami : crée une partie et donne-lui le code ; il ouvre le jeu sur son appareil, n’importe où, et saisit le code.' : 'Au hasard : un joueur qui a ouvert cette page et cherche aussi un adversaire. Ou joue contre un ami : crée une partie et donne-lui le code. Il doit avoir ouvert cette page avec un compte invité par toi, via le bouton Partager, avec le droit d’interagir.'}</p>
      <div class="row"><button class="btn" data-act="nethost">Créer une partie</button>
      <span class="lbl">ou</span><input id="code" class="code" maxlength="4" placeholder="CODE" aria-label="Code de la partie à rejoindre" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(DU.code)}"><button class="btn" data-act="netjoin">Rejoindre</button></div></div>` : ''}
    ${tab === 'coop' ? `<div class="panel duelbox"><h3>Coopération en ligne</h3>
      <div class="row"><button class="btn primary" data-act="coprnd">Coéquipier au hasard</button></div>
      <p class="muted">Ou joue avec un ami : crée une partie et donne-lui le code.</p>
      <div class="row"><button class="btn" data-act="cophost">Créer une partie</button>
      <span class="lbl">ou</span><input id="ccode" class="code" maxlength="4" placeholder="CODE" aria-label="Code de la partie à rejoindre" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(DU.ccode || '')}"><button class="btn" data-act="copjoin">Rejoindre</button></div></div>` : ''}
    ${tab === 'loc' ? `<div class="panel duelbox"><h3>À deux sur cet appareil</h3>
      <p>Chacun prépare sa manche à son tour, sans regarder celle de l’autre : l’appareil passe de main en main, puis les cartes se révèlent. Le joueur 1 joue ${FACTIONS[META.fac].n}.</p>
      <div class="row"><span class="lbl">Joueur 2</span>${fb(DU.p2, 'dup2', false)}</div>
      <button class="btn primary" data-act="playlocal">Jouer à deux</button></div>` : ''}
  </div>`;
};
let TAB = null;
/* Decks : un deck par faction débloquée ; la faction active est celle que tu joues. */
SCR.decks = el => {
  el.innerHTML = `<div class="page"><h2 class="caption">Decks</h2>
    <p class="narr">Un deck de ${DECK_SIZE} cartes par faction. Ta faction active est celle que tu joues dans l’histoire, les épreuves et les duels.</p>
    <div class="decklist">${facs().map(f => {
      const d = deckOf(f), on = META.fac === f, F = FACTIONS[f], ch = CHEFS[F.chef], nh = d.filter(id => CARDS[id] && CARDS[id].type === 'hero').length;
      return `<div class="panel deckrow${on ? ' on' : ''}" style="--tc:${F.c}">
        ${facLogo(f, 'dr-logo')}<div class="dr-main"><b>${F.n}</b>${on ? '<span class="tchip dr-on">Active</span>' : ''}
          <span class="muted">${ch ? 'Chef : ' + esc(ch.n) + ' · ' : ''}${d.length} / ${DECK_SIZE} cartes · ${nh} héros · niveau moyen ${d.length ? deckLv(f) : 1}</span></div>
        <div class="dr-btns">${on ? '' : `<button class="btn small" data-act="deckfac" data-f="${f}">Jouer cette faction</button>`}<button class="btn small primary" data-act="go" data-to="deck" data-arg="${f}">Modifier</button></div>
      </div>`;
    }).join('')}</div>
  </div>`;
};
ACT.deckfac = el => { if (!unlocked(el.dataset.f)) return; META.fac = el.dataset.f; save(); SFX.play('buff'); drawHud(); draw(); };
/* Collection (v133) : toutes les cartes du jeu, triées par coût. Deux filtres seulement, collés en haut de l'écran :
   la faction (liste ; un objet réservé est rangé dans sa faction) et la rareté (losanges de couleur, comme sur les cartes :
   un appui choisit la rareté, un second appui sur le même losange retire le filtre). */
let CF = { r: '' };
function colList() {
  const nm = (a, b) => a.name.localeCompare(b.name);
  return Object.values(CARDS).filter(c => c.rar !== 'T' && released(c) && (TAB === 'all' || c.f === TAB) && (!CF.r || c.rar === CF.r))
    .sort((a, b) => cCost(a) - cCost(b) || nm(a, b));
}
const colCard = c => {
  const n = owned(c.id), h = META.hl[c.id];
  return cardHTML(c.id, { act: 'czoom', cls: n ? '' : 'lockd', badge: n ? (c.type === 'hero' && h ? `Niv. ${h.lv}${h.nw ? ' ★' : ''}` : '') : 'Non obtenue' });
};
/* Collection : toucher une carte l'agrandit. Un héros a aussi sa fiche (toucher la grande carte, ou le bouton) ; un objet n'en a pas. */
function zoomHTML(id) {
  const c = CARDS[id], hero = c.type === 'hero', n = owned(id);
  return `<div class="czoom">${cardHTML(id, { act: hero ? 'sheet' : 'close', cls: n ? '' : 'lockd' })}${typeof chSumHTML === 'function' ? chSumHTML(id) : ''}
    <div class="row center">${hero ? `<button class="btn primary" data-act="sheet" data-id="${id}">Voir la fiche</button>` : ''}<button class="btn alt" data-act="close">Fermer</button></div>
    ${n ? '' : '<p class="muted center">Pas encore dans ta collection.</p>'}</div>`;
}
ACT.czoom = el => { SFX.play('click'); openModal(zoomHTML(el.dataset.id), true); MODAL.querySelector('.mbox').classList.add('zoombox'); };
SCR.collection = el => {
  const all = Object.values(CARDS).filter(c => c.rar !== 'T' && released(c));
  const facs = Object.keys(FACTIONS).filter(f => all.some(c => c.f === f)), rars = RAR_ORD.filter(r => all.some(c => c.rar === r));
  if (TAB !== 'all' && !facs.includes(TAB)) TAB = 'all';
  el.innerHTML = `<div class="page">
    <div class="colhead">
      <div class="row"><h2 class="caption">Collection</h2><span class="hud-fill"></span><span class="muted">${colSize()} / ${all.length} cartes obtenues</span></div>
      <div class="row colfil"><select class="colfac" aria-label="Faction"><option value="all">Toutes les factions</option>${facs.map(f => `<option value="${f}"${TAB === f ? ' selected' : ''}>${esc(FACTIONS[f].n)}${f !== 'neutre' && PLAYABLE.includes(f) && !unlocked(f) ? ' 🔒' : ''}</option>`).join('')}</select>
        <span class="colrar" role="group" aria-label="Rareté">${rars.map(r => `<button class="rard${CF.r === r ? ' on' : ''}" data-act="crar" data-r="${r}" style="--rc:${RAR[r].c}" title="${RAR[r].n}" aria-label="${RAR[r].n}" aria-pressed="${CF.r === r}"></button>`).join('')}</span></div>
      <div class="colcount muted"></div>
    </div>
    <p class="narr">${TAB === 'all' ? 'Toutes les cartes du jeu, de toutes les factions.' : FACTIONS[TAB].d} Touche un héros pour voir ses attaques, l’entraîner ou changer son équipement.</p>
    <div class="cards colgrid"></div>
  </div>`;
  const L = colList(), n = L.filter(c => owned(c.id)).length;
  el.querySelector('.colgrid').innerHTML = L.map(colCard).join('').replace(/<img /g, '<img loading="lazy" ') || '<p class="narr">Aucune carte de cette rareté ici.</p>';
  el.querySelector('.colcount').textContent = `${L.length} carte${L.length > 1 ? 's' : ''} affichée${L.length > 1 ? 's' : ''} · ${n} obtenue${n > 1 ? 's' : ''}${CF.r ? ' · ' + RAR[CF.r].n : ''}`;
  el.querySelector('.colfac').addEventListener('change', e => { TAB = e.target.value; SCREEN.scrollTop = 0; draw(); });
};
ACT.crar = el => { CF.r = CF.r === el.dataset.r ? '' : el.dataset.r; SCREEN.scrollTop = 0; draw(); };
let DF = { k: '', r: '', fa: '' };
const dfOk = id => { const c = CARDS[id]; return (!DF.k || c.type === DF.k) && (!DF.r || c.rar === DF.r) && (!DF.fa || c.f === DF.fa); };
/* Valeur d'une carte pour le remplissage automatique : héros selon leurs stats au niveau actuel, objets selon leur rareté. */
const cardVal = id => { const c = CARDS[id], rk = { C: 1, R: 2, E: 3, L: 4, M: 5, X: 6 }[c.rar] || 1; if (c.type !== 'hero') return 18 + rk * 9; const s = heroStats(c, hlv(id)); return s.atq * 2.8 + s.pv / 3 + rk * 4 - c.cost * 2; };
/* ---------- v215 (demande de l'utilisateur) : deck auto pour le mode Charge ----------
   Il suit une courbe d'énergie (6 manches, 1 à 6 Énergie : surtout des cartes à 1-3) et un archétype : la famille d'effets la plus
   forte parmi tes cartes (Gel, Brûlure, Bouclier…). Les cartes de l'archétype passent devant, à force égale. La valeur d'une carte
   se lit sur ses règles du mode Charge (force, portée, effets), plus sur les anciennes stats de combat. */
const DK_ARCH = {
  gel: { n: 'Gel', a: ['frz'], t: ['frozen'], q: ['frz'], m: ['frz'], w: ['ffrz'] },
  brul: { n: 'Brûlure', a: ['brn'], t: ['burning'], q: ['brn'], m: ['brn'], w: ['fbrn'] },
  bouc: { n: 'Bouclier', a: ['shd', 'prot', 'ward', 'pacc'], t: ['shielded'], m: ['shd'], k: ['shd', 'imm', 'gar'], w: ['shb'] },
  nombre: { n: 'Nombre', a: ['sum', 'rez'], t: ['toks', 'drone', 'louveteau', 'dead'], m: ['dead', 'allies'], w: ['join', 'jn'] },
  mob: { n: 'Mobilité', a: ['mob', 'port', 'swp'], k: ['mob'], m: ['mob'], w: ['mvs', 'mv'] },
  esprit: { n: 'Repousser', a: ['push', 'hcost', 'pick', 'thf', 'mill'], m: ['fhand'], w: ['psh'] },
  soin: { n: 'Soins et sorts', a: ['cln'], m: ['sp'], w: ['heal', 'spl'] },
  ctrl: { n: 'Contrôle', a: ['kill', 'sil', 'slp', 'stl', 'drn', 'dis', 'rtd'], w: ['fd'] },
  renf: { n: 'Renfort', a: ['dbl', 'rng'] },
  charge: { n: 'Vol de charge', a: ['chg', 'vol', 'nrgv'], t: ['accE', 'accs', 'accEs', 'acc'] },
};
const DK_FOE = { face: 1, faceN: 1, foes: 1, foe: 1, frozen: 1, burning: 1, weak: 1, row: 1, rnd2: 1, rnd3: 1, rnd4: 1 };
function dkTags(id) {
  const d = chCard(id), out = new Set();
  for (const k in DK_ARCH) {
    const A = DK_ARCH[k];
    if ((A.k || []).some(x => d.kw[x])) out.add(k);
    d.fx.forEach(e => {
      if (e.a === 'rng' && e.n < 0) { if (k === 'ctrl') out.add(k); return; }   // v232 : une portée retirée (Brouilleur) est du contrôle, pas un renfort
      if (k === 'bouc' && e.a === 'give' && ['shd', 'imm', 'gar'].includes(e.k)) out.add(k);
      if ((A.a || []).includes(e.a) || (A.t || []).includes(e.t) || (A.q || []).includes(e.q) || (A.m || []).includes(e.m) || (A.w || []).includes(e.w)) out.add(k);
      if (k === 'renf' && e.w === 'perm' && e.a === 'pow' && e.n > 0 && !DK_FOE[e.t] && e.t !== 'self') out.add(k);
    });
  }
  return out;
}
const DK_N = { self: 1, face: 1, adjbest: 1, strong: 1, weak: 1, weakA: 1, it: 1, foe: 1, acc: 1, accE: 1, adj: 2, faceN: 2, row: 2, both: 2, accs: 2, accEs: 2, rnd2: 2, allies: 3, foes: 3, rnd3: 3, rnd4: 4, frozen: 1, burning: 1, shielded: 2, toks: 2, fwd: 1, col: 2 };   // v232 : « tes héros avec Bouclier » vaut plusieurs héros (1,2 avant : le Blindage n'entrait dans aucun deck)
const DK_A = { mir: 4, gft: 2, pow: 1, chg: 1, frz: 2.5, brn: 1.5, kill: 5, sil: 2, slp: 1.5, shd: 1.5, prot: 2, dbl: 4, stl: 1, drn: 1, cln: 1, push: 1.5, draw: 2, drawS: 2, nrg1: 1.5, nrgmax: 3, hcost: 1.5, rez: 3, rng: 1.5, mob: 1, vol: 2, hpow: 1, give: 1.2, ward: 1.2, pacc: 3, frc: 2, cst: 2, nrgv: 3, drawH: 2, arm: 2.5, holo: 4, thx: 4, bal: 3, inv: 3, sap: 1.5, bnk: 6 };   // v232 : les nouvelles actions ; v233 : armes, copie, vol de pouvoir
const DK_W = { perm: 1.6, fin: 1.2, die: 0.5, mvs: 0.8, post: 0.8, deb: 1.2, jn: 1.2, fd: 0.9, frv: 1.5 };   // v232 : Début de manche, Voisin arrivé, Adverse détruit
const DK_NX = { pow: 1, chg: 1, brn: 1, stl: 1, vol: 1, drn: 1, frc: 1, sap: 1 };   // effets dont le nombre compte (force, charge, brûlure…)
/* Valeur d'une carte au-dessus de ce que vaut d'ordinaire son coût (un héros commun : force 2 × coût + 1, portée 1). */
function dkVal(id) {
  const d = chCard(id), c = CARDS[id];
  let v = d.hero ? d.f + (d.r >= 2 ? 1.5 : 0) + (d.r >= 3 ? 0.5 : 0) - (2 * d.cost + 1) : -1.2 * d.cost - 0.5;
  d.fx.forEach(e => {
    const n = Math.abs(e.n || 0) || 1, tg = DK_N[e.t] || 1, w = DK_W[e.w] || 1;
    let x = e.a === 'sum' ? (e.n || 1) * ((e.n2 || (CARDS[e.t] && chCard(e.t).f) || 2)) : DK_NX[e.a] ? n * tg * (DK_A[e.a] || 1) : (DK_A[e.a] || 1.5) * tg;
    if (e.a === 'kill' && e.t === 'self') x = -3;   // il se détruit lui-même
    if (e.q || e.m) x *= e.m ? 0.8 : 0.6;   // effet sous condition, ou qui dépend du reste du plateau
    v += x * w;
  });
  ['shd', 'imm'].forEach(k => d.kw[k] && (v += 1.5)); ['gar', 'mob', 'elus'].forEach(k => d.kw[k] && (v += 1)); if (d.kw.vis) v += 0.5;
  return v + ({ C: 0, R: 0.3, E: 0.6, L: 0.9, M: 1.2, X: 1.5 }[c.rar] || 0);
}
const DK_CURVE = { 1: 2, 2: 3, 3: 3, 4: 2, 5: 2, 6: 2 };   // 14 cartes : 8 à 1-3 Énergie, de quoi jouer dès la 1re manche
const DK_H = 10;   // 10 héros et 4 sorts : seuls les héros marquent au décompte
const dkB = id => Math.max(1, Math.min(6, chCard(id).cost));
/* L'archétype d'un deck : la famille qui a le plus de bonnes cartes de la faction parmi celles que tu peux y mettre (3 au moins). */
function dkArch(ids, f) {
  let best = '', bs = 0;
  for (const k in DK_ARCH) {
    const L = ids.filter(id => (!f || CARDS[id].f === f) && dkTags(id).has(k)).map(id => dkVal(id) + 4).sort((a, b) => b - a);
    if (L.length < 3) continue;
    const s = L.slice(0, 6).reduce((a, b) => a + Math.max(0, b), 0);
    if (s > bs) { bs = s; best = k; }
  }
  return best;
}
/* Construit un deck de f à partir d'une liste de cartes (pool) : o.keep (cartes déjà dans le deck), o.rnd (hasard pour varier),
   o.jit (ampleur de ce hasard). Rend { deck, arch }. */
function dkBuild(f, pool, o) {
  o = o || {};
  const keep = (o.keep || []).filter(id => CARDS[id]), d = keep.slice();
  pool = [...new Set(pool)].filter(id => CARDS[id] && !d.includes(id));
  const arch = dkArch(pool.concat(d), f), J = {};
  const jit = id => (o.rnd ? (J[id] !== undefined ? J[id] : (J[id] = o.rnd() * (o.jit || 2))) : 0);
  const adj = id => dkVal(id) + (CARDS[id].f === f ? 1.5 : 0) + (arch && dkTags(id).has(arch) ? 2.5 : 0) + jit(id);
  const order = pool.slice().sort((a, b) => adj(b) - adj(a));
  const nB = b => d.filter(id => dkB(id) === b).length, nH = () => d.filter(id => chCard(id).hero).length, nS = () => d.length - nH();
  const fits = (id, loose) => {
    const h = chCard(id).hero, b = dkB(id);
    if (h ? nH() >= DK_H + 1 : nS() >= DECK_SIZE - DK_H) return false;
    return nB(b) < DK_CURVE[b] + (loose ? 1 : 0);
  };
  // D'abord les petits coûts (de quoi jouer dès les premières manches), puis la courbe entière, puis un peu de souplesse.
  for (const b of [1, 2, 3]) for (const id of order) { if (d.length >= DECK_SIZE || nB(b) >= DK_CURVE[b]) break; if (!d.includes(id) && dkB(id) === b && fits(id, false)) d.push(id); }
  for (const loose of [false, true]) for (const id of order) { if (d.length >= DECK_SIZE) break; if (!d.includes(id) && fits(id, loose)) d.push(id); }
  // Il manque des cartes : d'abord des héros (seuls les héros marquent au décompte), puis le reste.
  for (const h of [1, 0]) for (const id of order) { if (d.length >= DECK_SIZE) break; if (!d.includes(id) && !!chCard(id).hero === !!h && (!h || nH() < DK_H + 1)) d.push(id); }
  for (const id of order) { if (d.length >= DECK_SIZE) break; if (!d.includes(id)) d.push(id); }
  // Bonus de faction : au moins FB_MIN cartes de la faction, en remplaçant les cartes neutres les plus faibles (jamais celles que tu avais mises) par des cartes de la faction de même coût.
  if (typeof FB_MIN === 'number') {
    const facN = () => d.filter(id => CARDS[id].f === f).length;
    const spare = order.filter(id => !d.includes(id) && CARDS[id].f === f);
    const same = (a, b) => !!chCard(a).hero === !!chCard(b).hero;   // un héros remplace un héros, un sort un sort
    while (facN() < FB_MIN && spare.length) {
      const out = d.filter(id => CARDS[id].f !== f && !keep.includes(id) && spare.some(s => same(s, id))).sort((a, b) => adj(a) - adj(b));
      if (!out.length) break;
      const x = out[0], at = k => spare.findIndex(id => same(id, x) && Math.abs(dkB(id) - dkB(x)) <= k);   // même coût d'abord, sinon un d'écart
      const j = [0, 1].map(at).find(v => v >= 0);
      d[d.indexOf(x)] = spare.splice(j !== undefined ? j : spare.findIndex(id => same(id, x)), 1)[0];
    }
  }
  return { deck: d, arch };
}
function autoFill(f, fresh) {
  if (typeof chCard !== 'function') return autoFillOld(f, fresh);
  const keep = fresh ? [] : deckOf(f).filter(id => CARDS[id]);
  const R = dkBuild(f, Object.keys(META.col).filter(id => CARDS[id] && owned(id) && canDeck(id, f)), { keep });
  autoFill.arch = R.arch;
  return R.deck;
}
function autoFillOld(f, fresh) {
  const d = fresh ? [] : deckOf(f).slice(), cnt = {};
  d.forEach(id => { cnt[id] = (cnt[id] || 0) + 1; });
  const pool = Object.keys(META.col).filter(id => canDeck(id, f)).sort((a, b) => cardVal(b) - cardVal(a) + (CARDS[b].f === f) * 6 - (CARDS[a].f === f) * 6);
  const heroes = () => d.filter(id => CARDS[id].type === 'hero').length;
  const costly = () => d.filter(id => CARDS[id].cost >= 6).length, cheap = () => d.filter(id => CARDS[id].type === 'hero' && CARDS[id].cost <= 2).length;
  /* Deck auto : d'abord 10 cartes de la faction (pour son bonus), quelques héros à 1-2 Énergie, pas plus de 3 cartes à 6 Énergie ou plus. */
  const facN = () => d.filter(id => CARDS[id].f === f).length;
  const passes = fresh ? ['fac', 'cheap', true, false, null] : [true, false, null];
  for (const wantHero of passes) for (const id of pool) {
    if (d.length >= DECK_SIZE) break;
    const c = CARDS[id];
    if (wantHero === 'fac' && (c.f !== f || facN() >= FB_MIN || (c.type === 'hero' && heroes() >= 9))) continue;
    if (wantHero === 'cheap' && (c.type !== 'hero' || c.cost > 2 || cheap() >= 5)) continue;
    if (wantHero === true && (c.type !== 'hero' || heroes() >= 14)) continue;
    if (wantHero === false && c.type === 'hero') continue;
    if (wantHero !== null && c.cost >= 6 && costly() >= 3) continue;
    while (d.length < DECK_SIZE && (cnt[id] || 0) < (owned(id) ? maxCopies(c) : 0)) {
      d.push(id); cnt[id] = (cnt[id] || 0) + 1;
      if ((wantHero === 'fac' && facN() >= FB_MIN) || (wantHero === true && heroes() >= 14) || (wantHero === 'cheap' && cheap() >= 5) || (c.cost >= 6 && wantHero !== null && costly() >= 3)) break;
    }
  }
  return d;
}
/* Courbe d'énergie : nombre de cartes par coût, héros en jaune, objets en bleu. */
function curveHTML(deck) {
  const n = [0, 1, 2, 3, 4, 5, 6, 7].map(c => { const at = deck.filter(id => Math.min(7, cCost(CARDS[id])) === c); return [at.filter(id => CARDS[id].type === 'hero').length, at.length]; });
  const mx = Math.max(4, ...n.map(x => x[1])), avg = deck.length ? (deck.reduce((s, id) => s + cCost(CARDS[id]), 0) / deck.length).toFixed(1) : '0';
  return `<div class="panel"><div class="row"><b>Courbe d’énergie</b><span class="hud-fill"></span><span class="muted">coût moyen ${avg} · <i style="color:#b08a00">■</i> héros <i style="color:#2aa7d8">■</i> objets</span></div>
    <div class="energy-curve">${n.map(([h, t], c) => `<div title="${t} carte${t > 1 ? 's' : ''} à ${c}${c === 7 ? '+' : ''} Énergie">${t || ''}<i class="o" style="height:${(t - h) / mx * 80}px"></i><i style="height:${h / mx * 80}px;border-top:${t - h ? 0 : 2}px solid"></i><span>${c}${c === 7 ? '+' : ''}</span></div>`).join('')}</div></div>`;
}
function fbHTML(f, deck) {
  const b = FBONUS[f], n = deck.filter(id => CARDS[id].f === f).length, on = n >= FB_MIN, a = artOf(f);
  return `<div class="fbline${on ? ' on' : ''}">${icon('star')} Bonus de faction « ${b.n} » : ${b.d} ${on ? '<b>Actif.</b>' : `<span>${n} / ${FB_MIN} cartes ${FACTIONS[f].n} dans le deck pour l’activer.</span>`}</div>
    <div class="fbline${a ? ' on' : ''}" data-act="go" data-to="armory" style="margin-top:6px;cursor:pointer">${a && typeof arteDrawn === 'function' && arteDrawn(artObj(a).a, artObj(a).r) ? `<span class="fb-arte">${artefactSVG(artObj(a).a, artObj(a).r)}</span>` : icon(a ? artObj(a).icon : 'crown')} Artéfact du chef : ${a ? `<b>${artObj(a).n}</b> ${rarStars(artObj(a).r)} · ${artObj(a).d}` : 'aucun. Équipe-en un dans l’Armurerie.'}</div>`;
}
SCR.deck = (el, f) => {
  f = f || META.fac;
  const deck = deckOf(f), cnt = {};
  deck.forEach(id => { cnt[id] = (cnt[id] || 0) + 1; });
  const order = (a, b) => cCost(CARDS[a]) - cCost(CARDS[b]) || CARDS[a].name.localeCompare(CARDS[b].name);
  const inDeck = Object.keys(cnt).sort(order);
  const pool = Object.keys(META.col).filter(id => owned(id) && (cnt[id] || 0) < maxCopies(CARDS[id]) && canDeck(id, f)).sort(order), shown = pool.filter(dfOk);
  const heroes = deck.filter(id => CARDS[id].type === 'hero').length;
  el.innerHTML = `<div class="page">
    <div class="row">${facLogo(f, 'deck-logo')}<h2 class="caption">Deck · ${FACTIONS[f].n}</h2><span class="hud-fill"></span><button class="btn small primary" data-act="deckauto" data-f="${f}">${icon('spiral')} Deck auto</button><button class="btn small" data-act="deckfill" data-f="${f}"${deck.length >= DECK_SIZE ? ' disabled' : ''}>Compléter</button><button class="btn small alt" data-act="deckreset" data-f="${f}">Deck de base</button></div>
    <div class="panel deckbar${deck.length === DECK_SIZE ? ' ok' : ''}"><b>${deck.length} / ${DECK_SIZE} cartes</b><span>${heroes} héros · ${deck.length - heroes} objets · niveau moyen ${deck.length ? deckLv(f) : 1}</span><span class="muted">${deck.length === DECK_SIZE ? 'Deck prêt.' : 'Il faut exactement ' + DECK_SIZE + ' cartes, toutes différentes, pour jouer.'}</span></div>
    ${curveHTML(deck)}${fbHTML(f, deck)}
    <h3 class="sub">Dans le deck <small>touche une carte pour la retirer</small></h3>
    <div class="cards small">${inDeck.map(id => cardHTML(id, { act: 'deckdel', attr: ` data-f="${f}"` })).join('') || '<p class="narr">Le deck est vide.</p>'}</div>
    <h3 class="sub">Réserve <small>touche une carte pour l’ajouter · tous les héros et objets se jouent dans n’importe quelle faction, sauf les objets « Réservé »</small></h3>
    <div class="filters">${[['', 'Tout'], ['hero', 'Héros'], ['obj', 'Objets']].map(([v, n]) => `<button class="pill${DF.k === v ? ' on' : ''}" data-act="df" data-k="k" data-v="${v}">${n}</button>`).join('')}${[['', 'Toutes raretés'], ['C', '★'], ['R', '★★'], ['E', '★★★'], ['L', '★★★★']].map(([v, n]) => `<button class="pill${DF.r === v ? ' on' : ''}" data-act="df" data-k="r" data-v="${v}">${n}</button>`).join('')}</div>
    <div class="filters"><button class="pill${DF.fa ? '' : ' on'}" data-act="df" data-k="fa" data-v="">Toutes factions</button>${Object.keys(FACTIONS).filter(x => DF.fa === x || pool.some(id => CARDS[id].f === x)).map(x => `<button class="pill${DF.fa === x ? ' on' : ''}" style="--tc:${FACTIONS[x].c}" data-act="df" data-k="fa" data-v="${x}">${FACTIONS[x].n}</button>`).join('')}</div>
    <div class="cards small">${shown.map(id => cardHTML(id, { act: 'deckadd', attr: ` data-f="${f}"` })).join('') || '<p class="narr">Toutes tes cartes jouables sont déjà dans le deck.</p>'}</div>
  </div>`;
};
/* v191 : trois onglets : Journalières, Hebdomadaires, Autres. */
let QTAB = '';
SCR.quests = el => {
  const reward = q => [q.sh ? `${icon('volt')}${q.sh} Volts` : '', q.oh ? `${ohmI()}${q.oh} Ohms` : '', q.b ? `${icon('cards')}${q.b} booster${q.b > 1 ? 's' : ''}` : ''].filter(Boolean).map(x => `<span class="q-rw1">${x}</span>`).join('');   // v270 : icône et texte restent ensemble
  const N = { d: pqReady('d'), w: pqReady('w'), o: oqReady() };
  if (!QTAB) QTAB = N.d ? 'd' : N.w ? 'w' : N.o ? 'o' : 'd';
  const row = (id, n, desc, v, g, rw, claimed) => `<div class="panel quest${claimed ? ' done' : v >= g ? ' ready' : ''}"><div class="q-main"><b>${n}</b><span>${desc}</span><div class="track"><i style="width:${Math.min(100, v / g * 100)}%"></i></div></div>
    <div class="q-side"><span class="q-rw">${rw}</span>${claimed ? '<span class="muted">Récupérée ✓</span>' : `<button class="btn small${v >= g ? ' primary' : ''}" data-act="claim" data-id="${id}"${v >= g ? '' : ' disabled'}>${v >= g ? 'Récupérer' : Math.min(v, g) + ' / ' + g}</button>`}</div></div>`;
  const tab = (k, t) => `<button class="pill qtab${QTAB === k ? ' on' : ''}" data-act="qtab" data-k="${k}">${t}${N[k] ? `<i class="badge">${N[k]}</i>` : ''}</button>`;
  let body = '';
  if (QTAB === 'o') {
    const qs = QUESTS.filter(qshown).sort((a, b) => (META.claimed[a.id] ? 2 : qval(a) >= a.g ? 0 : 1) - (META.claimed[b.id] ? 2 : qval(b) >= b.g ? 0 : 1));
    body = `<p class="narr">Les grandes quêtes : elles ne reviennent pas. Les Volts entraînent tes héros et les boosters agrandissent ta collection.</p>
    ${qs.filter(q => !META.claimed[q.id]).map(q => row(q.id, q.n, q.d, qval(q), q.g, reward(q), 0)).join('')}
    ${qs.some(q => META.claimed[q.id]) ? `<details class="fold" data-k="q-done"${OPENK['q-done'] ? ' open' : ''}><summary class="fsum">Quêtes récupérées (${qs.filter(q => META.claimed[q.id]).length})</summary>${qs.filter(q => META.claimed[q.id]).map(q => row(q.id, q.n, q.d, qval(q), q.g, reward(q), 1)).join('')}</details>` : ''}`;
  } else {
    const k = QTAB, o = qPer(k), st = q => o.c[q.id] ? 2 : pqv(k, q) >= q.g ? 0 : 1;
    body = `<p class="narr">${k === 'd' ? `Nouvelles quêtes dans <b>${untilTxt(msToMidnight())}</b>.` : `Nouvelles quêtes lundi, dans <b>${untilTxt(msToMonday())}</b>.`} Elles rapportent des ${ohmI()} <b>Ohms</b> en plus de la recharge (+1 par heure) : une partie d’épreuve en coûte ${OHM.trial}, une patrouille de nuit ${OHM.patrol}.</p>
    ${QPER[k].slice().sort((a, b) => st(a) - st(b)).map(q => row(q.id, q.n, q.d, pqv(k, q), q.g, reward(q), o.c[q.id])).join('')}`;
  }
  el.innerHTML = `<div class="page quests">
    <h2 class="caption">Quêtes</h2>
    <div class="qtabs">${tab('d', 'Journalières')}${tab('w', 'Hebdomadaires')}${tab('o', 'Autres')}</div>
    ${body}
  </div>`;
};
ACT.qtab = el => { QTAB = el.dataset.k; SFX.play('click'); draw(); };
/* Les monnaies (v191) : un seul bouton sur l'accueil, qui les explique. */
ACT.money = (el, why) => {
  if (!why) SFX.play('click');
  ohmSync();
  openModal(`${mhead('Tes monnaies')}<div class="money">
    ${why ? `<p class="money-why">${why}</p>` : ''}
    <div class="panel"><h3>${ohmI()} Ohms · ${META.ohm || 0}<small class="ohm-next">${ohmNextTxt()}</small></h3>
      <p>Ta résistance : une partie d’<b>épreuve</b> coûte ${OHM.trial} Ohms, une <b>patrouille de nuit</b> ${OHM.patrol} Ohms. Ils se rechargent seuls : <b>+1 par heure</b>, jusqu’à ${OHM.cap}. Les quêtes journalières et hebdomadaires en donnent aussi, même au-delà.</p>
      <div class="ohm-buy">${OHM.buy.map(([n, c]) => `<button class="btn${META.sh >= c ? ' primary' : ''}" data-act="ohmbuy" data-n="${n}"${META.sh >= c ? '' : ' disabled'}>+${n} ${ohmI()} · ${icon('volt')}${c} Volts</button>`).join('')}</div></div>
    <div class="panel"><h3>${icon('volt')} Volts · ${META.sh}</h3><p>Ils font progresser tes héros, recrutent de nouvelles factions et achètent des Ohms. Tu en gagnes à chaque partie, avec les quêtes et la récompense du jour.</p></div>
  </div>`, true);
};
ACT.ohmbuy = el => {
  const P = OHM.buy.find(([n]) => n === +el.dataset.n); if (!P) return;
  const [n, c] = P;
  if (META.sh < c) { SFX.play('nope'); toast(`Il te faut ${c} Volts.`); return; }
  META.sh -= c; META.ohm = (META.ohm || 0) + n; if (META.ohm >= OHM.cap) META.ohmT = Date.now();
  save(); SFX.play('coin'); toast(`+${n} Ohm${n > 1 ? 's' : ''} !`);
  drawHud(); if (CUR === 'hub' || CUR === 'trials' || CUR === 'patrol') draw();
  ACT.money(null, '');
};
SCR.season = el => {
  const i = seasonIdx(), S = SEASONS[i], nx = SEASONS[i + 1], got = META.seas[S.key];
  el.innerHTML = `<div class="page">
    <h2 class="caption">Saison · ${S.n}</h2>
    <p class="narr">Chaque mois, une nouvelle carte arrive dans chaque faction. Celles de ${monthName(S.key)} sont offertes ; les cartes des saisons passées se trouvent dans les boosters.</p>
    <div class="cards">${S.cards.map(id => cardHTML(id, { act: 'sheet', lv: CARDS[id].type === 'hero' && owned(id) ? hlv(id) : 1 })).join('')}</div>
    <div class="row center">${got ? '<span class="caption">Cartes récupérées ✓</span>' : `<button class="btn primary big" data-act="seasonclaim">Récupérer les ${S.cards.length} cartes</button>`}</div>
    ${nx ? `<div class="panel"><h3>Le mois prochain · ${nx.n}</h3><p>${monthName(nx.key)} : ${nx.cards.map(id => `une carte ${FACTIONS[CARDS[id].f].n}`).join(', ')}.</p></div>` : '<div class="panel"><h3>À suivre</h3><p>De nouvelles saisons seront ajoutées au fil des mises à jour.</p></div>'}
    ${i > 0 ? `<div class="panel"><h3>Saisons passées</h3><p>${SEASONS.slice(0, i).map(s => `${s.n} (${monthName(s.key)})`).join(' · ')}</p></div>` : ''}
  </div>`;
};
let PULL = null;
const voltSVG = cls => `<svg class="${cls || 'dm-shard'}" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICONS.volt}" fill="#ffd21f" stroke="#16131f" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
/* Carte tirée d'un booster ; si elle était déjà dans la collection, elle est grisée et barrée en oblique de ce qu'elle a rapporté. */
/* v274 : fiche du héros : l'image classique et la variante (grisée tant qu'on ne la possède pas). */
function vrow(id, c, lv) {
  const has = finOf(id) >= 2, cur = altOf(id) >= 0 ? 1 : 0;
  const th = k => { const f = figure(Object.assign(heroArt(c, lv, 0), { cut: 1, alt: k ? altIdx(id) : -1 })), n = k ? 'Variante' : 'Classique';
    if (k && !has) return `<span class="vthumb lockv" title="1 chance sur 600 par carte de booster"><span class="vt-img">${f}</span><b>${icon('lock')} ${n}</b></span>`;
    return `<button class="vthumb${cur === k ? ' on' : ''}" data-act="vsel" data-id="${id}" data-k="${k}"><span class="vt-img">${f}</span><b>${n}</b></button>`; };
  return `<div class="row vrow">${th(0)}${th(1)}</div>`;
}
/* v271 : remplit les barres d'XP des héros reçus en double, niveau après niveau. */
function pxpRun() {
  document.querySelectorAll('.pcard.xpg').forEach(async (E, k) => {
    const bar = E.querySelector('.pxp-t i'), lab = E.querySelector('.pxp-h em'), up = E.querySelector('.pxp-up'); if (!bar || !bar.animate) return;
    let lv = +E.dataset.lv0, x = +E.dataset.x0, n = +E.dataset.n; const slot = E.closest('.slot'), i = slot ? +getComputedStyle(slot).getPropertyValue('--i') || 0 : k;
    await new Promise(r => setTimeout(r, 450 + i * 160));
    while (n > 0 && lv < MAX_LV) {
      const need = xpNeed(lv), take = Math.min(n, need - x), a = x / need * 100, b = (x + take) / need * 100;
      await bar.animate([{ width: a + '%' }, { width: b + '%' }], { duration: Math.max(250, (b - a) * 9), easing: 'ease-out', fill: 'forwards' }).finished.catch(() => 0);
      bar.style.width = b + '%'; n -= take; x += take;
      if (x >= need) { lv++; x = 0; lab.textContent = `Niv. ${lv}`; up.textContent = `Niveau ${lv} !`; E.classList.remove('lvup'); void E.offsetWidth; E.classList.add('lvup'); SFX.play('buff'); await new Promise(r => setTimeout(r, 380)); if (lv < MAX_LV) bar.style.width = '0%'; }
    }
    if (lv >= MAX_LV) { bar.style.width = '100%'; lab.textContent = `Niv. ${lv}`; }
  });
}
function pullCard(p) {
  const c = CARDS[p.id], card = cardHTML(p.id, { act: 'sheet' });
  if (p.isNew || !p.got) return card;
  if (p.got.xp) { const g = p.got, a = g.x0 / xpNeed(g.lv0);   // v271 : la barre d'XP monte sur la carte, le nouveau niveau s'affiche
    return `<div class="pcard xpg" data-lv0="${g.lv0}" data-x0="${g.x0}" data-n="${g.xp}">${card}<div class="pxp"><span class="pxp-h"><b>+${g.xp} XP</b><em>Niv. ${g.lv0}</em></span><span class="pxp-t"><i style="width:${(a * 100).toFixed(1)}%"></i></span><span class="pxp-up"></span></div></div>`; }
  return `<div class="pcard dup">${card}<span class="dupmark" style="--sc:#ffd21f"><span class="dm-band">${voltSVG()}<span class="dm-t"><b>+${p.got.sh}</b> Volts obtenus</span></span></span></div>`;
}
SCR.boosters = el => {
  el.innerHTML = `<div class="page">
    <h2 class="caption">Boosters</h2>
    <p class="narr">Trois cartes par booster, dont au moins une Rare. Tu gardes une seule carte de chaque héros ou objet : un héros déjà obtenu lui donne de l’<b>XP</b>, et un objet déjà obtenu se change en Volts.</p>
    <div class="row center"><button class="btn primary big" data-act="openb" data-n="1"${META.bo ? '' : ' disabled'}>Ouvrir un booster (${META.bo})</button>
    <button class="btn primary big" data-act="openb" data-n="${BOOST_X}"${META.bo >= BOOST_X ? '' : ' disabled'} title="Dix boosters d’un coup, avec au moins une carte Légendaire">Ouvrir ×${BOOST_X} · Légendaire assurée</button></div>
    <div class="row center"><button class="btn" data-act="buyb" data-n="1"${META.sh >= BOOSTER_PRICE ? '' : ' disabled'}>Acheter 1 · ${BOOSTER_PRICE} Volts</button>
    <button class="btn" data-act="buyb" data-n="${BOOST_X}"${META.sh >= BOOSTER_PRICE * BOOST_X ? '' : ' disabled'}>Acheter ${BOOST_X} · ${BOOSTER_PRICE * BOOST_X} Volts</button></div>
    ${PULL ? `<div class="pulls${PULL.length > 1 ? ' many' : ''}">${PULL.map((b, j) => `<div class="cards pull">${b.map((p, i) => `<div class="slot" style="--i:${j * 3 + i}">${pullCard(p)}${p.fin ? `<span class="caption fincap f${p.fin}">${FIN_CAP[p.fin]}</span>` : ''}${p.isNew || !p.got ? '<span class="caption">Nouvelle carte !</span>' : ''}${rarChip(CARDS[p.id].rar)}</div>`).join('')}</div>`).join('')}</div>` : ''}
    <div class="panel"><h3>Chances par carte</h3><p>Commun 59 % · Rare 27 % · Épique 10 % · Légendaire 2,7 % · Mythique 1 % · Céleste 0,3 % ; la 3e carte est au moins Rare. En ouvrant ${BOOST_X} boosters d’un coup, au moins une carte Légendaire est assurée. On gagne des boosters dans l’histoire et les quêtes.</p><p>✦ <b>Finitions rares</b> (pour toujours, purement visuelles) : un héros peut sortir <b>Hors-cadre</b> (il déborde de la carte, 1 sur 40), en <b>Variante</b> (couleurs alternatives et reflets arc-en-ciel, 1 sur 600), ou en <b>Variante hors-cadre</b> (1 sur 3000). Tu en as ${Object.keys(META.fin).length}.</p></div>
  </div>`;
};
SCR.result = (el, r) => {
  if (!r) { go('hub'); return; }
  el.innerHTML = `<div class="page end${r.win ? '' : ' lost'}">
    <h1>${r.title}</h1>
    <p class="narr">${r.sub}</p>
    <div class="panel score"><table>
      ${r.sh ? `<tr><td>Volts</td><td>+${r.sh}</td></tr>` : ''}
      ${r.bo ? `<tr><td>Boosters</td><td>+${r.bo}</td></tr>` : ''}
      <tr><td>Expérience des héros entrés en jeu</td><td>+${r.xp}</td></tr>
    </table></div>
    ${r.ms && typeof msResHTML === 'function' ? msResHTML(r) : ''}${r.rk && typeof rkResHTML === 'function' ? rkResHTML(r.rk) : ''}${r.unlock ? `<div class="caption">${r.unlock}</div>` : ''}
    ${r.cards && r.cards.length ? `<div class="panel rcards"><h3>${r.cdup ? 'Carte déjà dans ta collection' : 'Nouvelle carte'}</h3><div class="rc-row">${r.cards.filter(id => CARDS[id]).map(id => cardHTML(id, { act: 'czoom' })).join('')}</div>
      ${r.cdup ? '<p class="muted">Tu l’avais déjà : elle compte comme un doublon de booster.</p>' : r.cardf && unlocked(r.cardf) ? r.cards.map(id => (deckOf(r.cardf).includes(id) || !canDeck(id, r.cardf) ? '' : `<button class="btn small primary" data-act="hsadd" data-id="${id}" data-f="${r.cardf}">Ajouter à mon deck ${typeof facDe === "function" ? facDe(r.cardf) : FACTIONS[r.cardf].n}</button>`)).join('') : ''}</div>` : ''}
    ${r.lesson ? `<div class="panel endtip lesson"><b>${icon('star')} Leçon</b><p>${r.lesson}</p></div>` : ''}
    ${r.tip ? `<div class="panel endtip"><b>${icon('eye')} Conseil</b><p>${r.tip}</p></div>` : ''}
    ${r.loot && r.loot.length && typeof lootRowHTML === 'function' ? `<h3 class="sub center">Butin</h3>${lootRowHTML(r.loot)}` : ''}
    ${r.ups.length ? `<div class="panel ups"><h3>Montées de niveau</h3>${r.ups.slice(0, 14).map(u => `<p><b>${esc(CARDS[u.id].name)}</b> niv. ${u.from} → ${u.to}${evoOf(u.to) > evoOf(u.from) ? ` · <b class="evotag">évolue : ${EVO_N[evoOf(u.to)]} !</b>` : ''}${u.gift && (u.gift.sh || u.gift.b) ? ` · <b class="evotag">${giftTxt(u.gift)}</b>` : ''}</p>`).join('')}${r.ups.length > 14 ? `<p class="muted">… et ${r.ups.length - 14} autres héros.</p>` : ''}</div>` : ''}
    <div class="row center"><button class="btn primary big" data-act="go" data-to="${r.back}">Continuer</button>${r.retry ? `<button class="btn" data-act="${r.ract || 'fight'}" data-id="${r.retry}">Revanche</button>` : ''}</div>
  </div>`;
  if (r.loot && r.loot.length && !r.lootSeen && typeof showLoot === 'function') { r.lootSeen = 1; setTimeout(() => { if (CUR === 'result') showLoot(r.loot); }, 650); }
};

/* ---------- Fenêtres : fiche de carte, règles ---------- */
/* Stats du héros dans sa fiche : celles de son niveau, plus ce que donne son équipement (eqStats, gear.js). */
function heroStatGrid(c, lv, h) {
  const st = heroStats(c, lv), E = h && typeof eqStats === 'function' ? eqStats(c.id, lv) : null;
  const plus = (k, b) => E && E[k] > b ? `<small>+${E[k] - b}</small>` : '';
  const row = (ic, n, v, extra, cls, tt) => `<span class="shs${cls ? ' ' + cls : ''}"${tt ? ` title="${tt}"` : ''}>${icon(ic)}<i>${n}</i><b>${v}</b>${extra || ''}</span>`;
  const out = [row('heart', 'PV', E ? E.pv : st.pv, plus('pv', st.pv), 'pv')];
  if (c.role !== 'S') out.push(row(atkIco(c), 'ATQ', E ? E.atq : st.atq, plus('atq', st.atq), 'atq'));
  out.push(row('shield', 'DÉF', E ? E.def : st.def, plus('def', st.def), 'def', 'Défense physique : réduit les dégâts des attaques physiques'));
  out.push(row('hex', 'DSP', E ? E.dsp : st.dsp, plus('dsp', st.dsp), 'dsp', 'Défense spéciale : réduit les dégâts des attaques spéciales'));
  if (typeof baseSpd === 'function') out.push(row('speed', 'Vitesse', baseSpd(c.id) + (E ? E.spd : 0), E && E.spd ? `<small>+${E.spd}</small>` : '', 'spd'));
  if (E) {
    if (E.ar) out.push(row('wall', 'Armure à l’entrée', E.ar));
    if (E.art) out.push(row('wall', 'Armure par tour', E.art));
    if (E.rg) out.push(row('plus', 'Soin par tour', E.rg));
    if (E.up) out.push(row('bolt', 'Survolté à l’entrée', E.up + ' tour' + (E.up > 1 ? 's' : '')));
  }
  const kw = E && E.kw ? String(E.kw).split('').filter(k => KW[k] && !(c.kw || '').includes(k)).map(k => KW[k][0]) : [];
  return `<div class="shstats">${out.join('')}</div>${kw.length ? `<p class="muted">Son équipement lui donne aussi : <b>${kw.join(', ')}</b>.</p>` : ''}${E ? '' : h ? '' : '<p class="muted">Stats au niveau 1, sans équipement.</p>'}`;
}
function sheetHTML(id) {
  const c = CARDS[id], n = owned(id);
  if (c.type !== 'hero') return `${mhead(esc(c.name))}<div class="sheet"><div class="cards">${cardHTML(id)}</div><div class="sh-info"><div class="row">${rarChip(c.rar)}<span class="tchip" style="--tc:${FACTIONS[c.f].c}">${FACTIONS[c.f].n}</span></div>${n ? '' : '<p class="muted">Tu ne possèdes pas encore cette carte.</p>'}</div></div>`;
  const h = META.hl[id], lv = h ? h.lv : 1, eq = h ? equipped(id) : autoMoves(c, 1), ls = learnset(c), st = heroStats(c, lv);
  const T = Object.assign({}, TYPES[c.ty], { c: (FACTIONS[c.f] || FACTIONS.neutre).c }), purse = META.sh, tmax = h && lv < MAX_LV ? trainCost(id, MAX_LV) : null;
  // Attaques et pouvoir : sous le héros, dans la colonne de gauche.
  const moves = CHG() ? chSheetHTML(id) : c.pwn ? pwSheetHTML(c, lv) : `<h3 class="sub">Attaques <small>${h ? `${eq.length} équipée${eq.length > 1 ? 's' : ''} sur 4` : '2 au départ, puis une tous les 5 niveaux'}</small></h3>
    <div class="mlist">${ls.map((m, i) => {
      const need = i < 2 ? 1 : (i - 1) * 5, known = h && lv >= need, on = known && eq.includes(m);
      return moveRow(m, lv, { cls: known ? (on ? 'on' : '') : 'lockd', right: known ? `<button class="btn small${on ? ' primary' : ' alt'}" data-act="equip" data-id="${id}" data-m="${m}">${on ? 'Équipée' : 'Équiper'}</button>` : `<span class="mr-lock">${icon('lock')}Niv. ${need}</span>` });
    }).join('')}</div>`;
  // Bouton Volts : un appui dépense tout ce qui est possible, plusieurs niveaux d'un coup si besoin.
  const shBtn = tmax ? `<button class="shbtn" data-act="train" data-id="${id}"${purse >= TRAIN_MUL ? '' : ' disabled'} title="Entraîner : ${META.sh} Volts" aria-label="Entraîner : ${META.sh} Volts">${voltSVG('shb-ico')}<b class="shb-v">${icon('volt')}${META.sh > 9999 ? Math.floor(META.sh / 1000) + 'k' : META.sh}</b></button>` : '';
  return `${mhead(esc(c.name))}
    <div class="sheet"><div class="sh-left"><div class="sh-hero rar-${c.rar}" style="--sc:${T.c}"><span class="sh-cost" title="Coût en Énergie">${cCost(c)}</span>${typeof facLogo === 'function' ? `<span class="sh-fac" title="${esc(FACTIONS[c.f].n)}" aria-label="Faction : ${esc(FACTIONS[c.f].n)}">${facLogo(c.f)}</span>` : ''}${figure(Object.assign(heroArt(c, lv), { cut: 1 }))}</div>
    <div class="sh-moves">${moves}</div></div>
    <div class="sh-info">
      <div class="row">${CHG() ? `${rarChip(c.rar)}<span class="tchip" style="--tc:${FACTIONS[c.f].c}">${FACTIONS[c.f].n}</span>` : `${tyChip(c.ty)}${rarChip(c.rar)}<span class="tchip">${ROLES[c.role].n}</span>`}</div>
      ${CHG() ? '' : heroStatGrid(c, lv, h)}
      ${h ? vrow(id, c, lv) : ''}
      ${CHG() ? '' : `<p>${T.beats.length ? `Fort contre ${typeNames(T.beats)}, fragile face à ${typeNames(weakTo(c.ty))}.` : 'Type Neutre : ni force ni faiblesse.'}</p>`}
      ${h ? `<div class="lvrow"><p class="lvline"><b>Niveau ${lv}</b> / ${MAX_LV}${lv < MAX_LV ? ` · ${h.xp} / ${xpNeed(lv)} XP` : ' · maximum'}${(n => n ? `<br><small>Niveau ${n} : ${giftTxt(lvGift(n - 1, n))}</small>` : '')(Object.keys(LV_GIFT).map(Number).find(l => l > lv))}</p>${shBtn}</div>
      <div class="track"><i style="width:${lv < MAX_LV ? h.xp / xpNeed(lv) * 100 : 100}%"></i></div>
      <p class="muted">${CHG() ? '' : c.pwn ? (PW_LV.find(l => l > lv) ? `Prochain palier du pouvoir au niveau ${PW_LV.find(l => l > lv)}.` : 'Pouvoir au maximum.') : `Prochaine attaque au niveau ${lv >= MAX_LV ? '—' : (Math.floor(lv / 5) + 1) * 5}.`}</p>` : '<p class="muted">Tu ne possèdes pas encore ce héros.</p>'}
    </div></div>
    ${h && !CHG() && typeof gearHTML === 'function' ? gearHTML(id) : ''}
    ${CHG() ? '' : `<h3 class="sub">Aperçu des niveaux <small>${c.pwn ? 'stats et paliers du pouvoir' : 'stats et attaques gagnées'}</small></h3>
    <div class="lvtab"><table><tr><th>Niv.</th><th>PV</th>${c.role !== 'S' ? '<th>ATQ</th>' : ''}<th title="Défense physique">DÉF</th><th title="Défense spéciale">DSP</th><th>${c.pwn ? 'Pouvoir' : 'Nouvelle attaque'}</th></tr>${[1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50].map(L => {
      const s = heroStats(c, L), nm = c.pwn ? [] : L === 1 ? ls.slice(0, 2) : ls[L / 5 + 1] ? [ls[L / 5 + 1]] : [];
      if (c.pwn) { const j = PW_LV.indexOf(L); return `<tr class="${L <= lv && h ? 'got' : ''}${h && L === Math.floor(lv / 5) * 5 ? ' cur' : ''}"><td>${L}</td><td>${s.pv}</td>${c.role !== 'S' ? `<td>${s.atq}</td>` : ''}<td>${s.def}</td><td>${s.dsp}</td><td>${L === 1 ? esc(c.pwn) : j >= 0 ? `<b>Palier ${j + 1}</b> : ${esc(c.pwu[j])}` : '—'}${evoOf(L) && !evoOf(L - 1) ? ` <b class="evotag">Évolution : ${EVO_N[evoOf(L)]}</b>` : ''}</td></tr>`; }
      return `<tr class="${L <= lv && h ? 'got' : ''}${h && L === Math.floor(lv / 5) * 5 ? ' cur' : ''}"><td>${L}</td><td>${s.pv}</td>${c.role !== 'S' ? `<td>${s.atq}</td>` : ''}<td>${s.def}</td><td>${s.dsp}</td><td>${nm.map(m => MOVES[m] ? `<span class="tchip" style="--tc:${TYPES[MOVES[m].t].c}">${MOVES[m].n}</span>` : '').join(' ') || (evoOf(L) && !evoOf(L - 1) ? '' : '—')}${evoOf(L) && !evoOf(L - 1) ? ` <b class="evotag">Évolution : ${EVO_N[evoOf(L)]}</b>` : ''}</td></tr>`;
    }).join('')}</table></div>`}`;
}
/* Page Règles du menu : le mode Charge (v166). Les règles détaillées en partie restent dans CH_RULES (charge.js). */
function helpHTML() {
  const sec = (t, ps) => `<div class="rsec"><h4>${t}</h4>${ps.map(p => `<p>${p}</p>`).join('')}</div>`;
  const or = (a, w) => a.slice(0, -1).join(', ') + ' ' + w + ' ' + a[a.length - 1];
  const list = a => a.map(([n, d]) => `<b>${n}</b> : ${d}`).join('<br>');
  const ok = typeof CH_TERR !== 'undefined';
  if (!ok) return `${mhead('Règles')}<div class="help"><p>Règles indisponibles.</p></div>`;
  const terr = Object.values(CH_TERR).filter(t => t.n);
  return `${mhead('Règles')}
    <div class="help">
    ${sec('1. Le but', [`Une partie dure <b>${CH_ROUNDS} manches</b>. Chaque camp a <b>deux accumulateurs</b> : tes points, c’est leur charge additionnée. Un seul décompte, à la fin de la dernière manche : <b>le plus de points gagne</b>. À égalité, personne ne gagne (contre l’IA, ça compte comme une défaite).`, 'Pas d’attaque, pas de points de vie : tes héros chargent tes accumulateurs, et on se gêne avec les effets des cartes. Un accumulateur que l’adversaire vide peut passer <b>en négatif</b>.'])}
    ${sec('2. Le plateau', ['Chaque camp a <b>11 cases</b> en hexagones, sur trois rangées (4, 3 et 4 cases). Une <b>rangée</b> est horizontale ; une <b>ligne</b> est verticale, d’un camp à l’autre. Ton camp est en bas, celui de l’adversaire en haut. Tes deux accumulateurs sont aux deux bouts de ta rangée du milieu.', `Un héros a une <b>force</b> ${icon('fist')} et une <b>portée</b> ${icon('target')}. La portée compte les cases jusqu’à un accumulateur. Au décompte final, chaque accumulateur reçoit la force de tes héros qui l’atteignent, en plus de la charge que les cartes y ont mise ou retirée. Un héros qui atteint les deux compte sur les deux : la case centrale les atteint dès la portée 2.`, 'Pendant la partie, chaque accumulateur affiche sa charge <b>si la partie finissait maintenant</b>, et le score en haut de l’écran aussi.', '<b>En face</b> : le héros adverse sur la case d’en face, sinon le plus proche sur la même ligne. <b>Voisins</b> : les cases qui touchent la sienne.'])}
    ${sec('3. Les cartes', [`Ton deck compte <b>${DECK_SIZE} cartes</b>, une seule fois chacune : seul un pouvoir (voler une carte, prendre celles du deck adverse…) peut t'en donner une deuxième. Tu commences avec ${CH_HAND0} cartes au hasard et tu en pioches 1 par manche. Ta main tient ${CH_HANDMAX} cartes au plus : quand elle est pleine, tu ne pioches pas.`, `<b>Énergie</b> : autant que le numéro de la manche, ${CH_NMAX} au plus, plus les bonus des cartes et du terrain. Jouer une carte coûte son prix en Énergie (le chiffre en haut à gauche).`, '<b>Héros</b> : il se pose sur une case vide de ton camp et y reste. Un héros <b>Mobile</b> (flèche verte) peut changer de case une fois par manche.', '<b>Sorts</b> : un sort d’<b>attaque</b> (il vise l’adversaire) se pose sur n’importe quelle case du <b>camp adverse</b> et touche le héros visé, sa ligne ou l’accumulateur le plus proche. Les autres (défense, soin, énergie, pioche…) se posent sur n’importe quelle case de <b>ton camp</b>. Un sort ne prend pas la case et s’efface à la fin de la manche.', 'Dans ta main, un coût en <b>vert</b> a été baissé par un effet, en <b>rouge</b> il a été monté. La force d’un héros en main peut aussi changer. Ces bonus restent tant que la carte est en main.'])}
    ${sec('4. Une manche', [`<b>Préparation</b> : les deux joueurs préparent leur manche <b>en même temps</b>, chacun sur son camp. Tu ne vois pas où l’adversaire pose ses cartes, ni pendant la préparation ni pendant la révélation (chacune n’apparaît qu’au moment où elle se révèle), sauf avec un héros à <b>Voyance</b> sur ton terrain : ses cases prises apparaissent alors face cachée. Tu as <b>${CH_TURN_S} secondes</b> à la première manche, puis ${CH_TURN_UP} de plus à chaque manche (${CH_TURN_S + CH_TURN_UP * (CH_ROUNDS - 1)} s à la dernière). Touche <b>Fin du tour</b> (en bas à droite) quand tu as fini, sinon ta manche se termine toute seule. Un <b>appui long</b> sur ce bouton lance le <b>mode auto</b> : l’IA joue pour toi (touche le bouton Auto pour l’arrêter). ↶ Annuler reprend ton dernier coup tant que tu n’as pas fini.`, '<b>Révélation</b> : les cartes se révèlent une à une, d’abord toutes celles du joueur qui mène (celui qui gagnerait si la partie finissait maintenant), puis celles de l’autre, dans l’ordre où elles ont été posées. À la première manche et en cas d’égalité, c’est tiré au sort. Les effets d’Arrivée touchent ce qui est sur le terrain à ce moment-là. Une carte qui n’est plus dans la main (défaussée, volée) n’est pas jouée.', '<b>Fin de manche</b> : les effets de fin de manche, puis la Brûlure, puis les effets « après la manche ». À la dernière manche, après la Brûlure : le décompte final. Il n’y a pas de décompte avant.', 'Avant de poser, regarde les chiffres sur les cases : c’est ce que le coup change au décompte, effets compris. Garde le doigt sur une case (ou survole-la) pour voir la partie après le coup. Le menu (en bas à gauche) propose le mode auto (l’IA joue à ta place), les règles de la partie et l’abandon.'])}
    ${sec('5. Les effets', [`<b>Quand</b> : ${or(Object.values(CH_WHEN), 'et')}. Permanent agit tant que la carte est sur le terrain ; Fin de manche agit à la fin de chaque manche, avant le décompte à la dernière ; Début de manche agit au début de chaque manche suivante ; En main agit à chaque manche que la carte passe dans ta main.`, '<b>Les combos</b> : « Allié… » réagit à ce qui arrive à tes autres héros (arrivée, déplacement, soin, Bouclier brisé), « Voisin arrivé » à un allié qui se pose sur une case voisine, « Adverse… » à ce qui arrive aux héros adverses (gel, brûlure, repoussé, destruction), « Sort joué » et « Charge volée » à tes propres coups. D’autres effets comptent ce que tu as construit : « par Bouclier allié », « par héros adverse gelé », « par invoqué allié »… Un héros gelé ou réduit au silence ne réagit plus.', 'Les effets visent des héros (en face, voisins, rangée opposée, ligne, au hasard, le plus fort, le plus faible…), des accumulateurs (charger, vider, voler de la charge), ou <b>les mains et les decks</b>, les tiens comme ceux de l’adversaire : piocher, défausser une carte au hasard, détruire le dessus d’un deck, prendre des cartes dans le deck adverse, voler une carte en main, changer la force ou le coût des cartes en main, renvoyer un héros dans la main ou dans le deck de son joueur.', `<b>Conditions</b> : certains effets n’agissent que ${or([...new Set(Object.values(CH_COND))], 'ou')}.`])}
    ${sec('6. Mots-clés et états', [list(Object.values(CH_KW)), list([['Gelé', 'tant qu’il est gelé, il ne gagne pas de force et ses effets Fin de manche et Permanent sont bloqués ; le gel fond à la fin de la manche ; encore gelé au décompte final, il compte quand même avec la force qu’il a'], ['Brûlure', 'il perd 1 force par brûlure à chaque fin de manche, puis une brûlure s’éteint : il faut l’entretenir'], ['Endormi', 'ses effets et ses mots-clés sont en pause jusqu’à ce qu’il soit soigné'], ['Silence', 'il perd ses effets et ses mots-clés'], ['Soin', 'retire Gel, Brûlure et Endormi']]), 'Sur le terrain, la force est verte quand elle dépasse celle de la carte, rouge quand elle est plus basse. Hexagone d’énergie bleu : Bouclier. Bleu glacé : Gelé. Orange : Brûlure.', 'Un cercle qui pulse autour d’un héros, c’est son <b>aura</b> (effet Permanent) : sa taille montre ce qu’elle touche (sa case, ses voisins ou tout son camp). Verte, elle renforce ; rouge, elle affaiblit ; cyan, elle protège ; bleue, elle donne de la portée. En pointillé : un de tes héros visé par une aura adverse.', 'Un fin <b>cercle jaune</b> autour de chaque héros montre sa <b>portée</b> : il englobe les accumulateurs que ce héros atteint. Il disparaît après la révélation ; seules les auras restent.'])}
    ${sec('7. Les terrains', [`Chaque partie se joue sur un terrain tiré au hasard parmi ${terr.length}, avec une règle pour les deux camps. Touche le numéro de manche (en haut, au milieu) pour la relire. Les cases favorisées portent son icône.`, terr.map(t => `${icon(t.i)}<b>${t.n}</b> : ${t.d}`).join('<br>'), ...(typeof CH_EV !== 'undefined' ? [`<b>L’événement de mi-partie</b> : au début de la manche ${CH_EVR}, une deuxième règle tombe, la même pour les deux camps, jusqu’à la fin de la partie. Elle est tirée au hasard parmi ${Object.keys(CH_EV).length}.`, Object.values(CH_EV).map(t => `${icon(t.i)}<b>${t.n}</b> : ${t.d}`).join('<br>')] : [])])}
    ${sec('8. Les modes de jeu', ['<b>Histoire, Épreuves et Patrouille</b> : contre l’IA, chaque adversaire avec son propre deck.', '<b>Duel contre l’IA</b> : tu choisis la faction adverse et la difficulté.', '<b>Duel à deux sur cet appareil</b> : chacun prépare sa manche à son tour. Un écran de passage cache la main de l’autre ; passe l’appareil quand il apparaît. Pas de mode auto.', '<b>Duel en ligne</b> : « Adversaire au hasard » te met en face du premier joueur qui cherche une partie ; ou crée une partie et donne son code à un ami, qui la rejoint avec ce code. Les deux joueurs doivent avoir la même version du jeu. Si ton adversaire quitte la partie, tu gagnes.', 'Abandonner une partie compte comme une défaite.'])}
    ${sec('9. Récompenses et progression', ['Chaque partie rapporte des Volts (plus en cas de victoire) et de l’expérience aux héros <b>entrés en jeu</b>, jusqu’au niveau 50. Aux niveaux 5, 10, 20, 30, 40 et 50, le héros rapporte des Volts ou des boosters. Le niveau d’un héros ne change ni sa force ni sa portée : en partie, une carte vaut la même chose pour tout le monde.', 'Ta collection garde <b>une seule carte</b> de chaque héros ou sort, et un deck ne contient qu’une fois chaque carte.', `Un héros déjà obtenu, tiré à nouveau dans un booster, gagne de l’<b>XP</b> (10 pour un Commun, 20 pour un Rare, 40 pour un Épique…). Un sort déjà obtenu donne des Volts.`])}
    ${sec('10. Patrouille de nuit', ['Un mode à part : trois quartiers, une carte à embranchements, un boss au bout de chacun. Tu pars avec un petit deck de 10 cartes et tu choisis une carte après chaque victoire. Ta collection ne compte pas : tout le monde part à égalité.', 'Tes PV de patrouille se gardent d’une partie à l’autre : une victoire en coûte un peu, selon les points marqués par l’adversaire ; une défaite en coûte plus. Après une défaite, tu passes sans butin, ou tu peux retenter le boss. À 0 PV, la patrouille s’arrête. Planques, marchands et événements t’aident à tenir.', 'Chaque patrouille, même perdue, rapporte de la <b>Réputation</b> et des Volts. Réussir une patrouille débloque le niveau d’<b>Alerte</b> suivant, jusqu’à 10. La <b>Patrouille du jour</b> est la même pour tout le monde, un essai par jour, avec un classement.'])}
    ${sec('11. Artéfacts et bonus de faction', ['Contre l’IA (histoire, épreuves, patrouille, duels contre l’IA), le chef de ta faction porte un <b>artéfact</b> de l’Armurerie : charge de départ sur les accumulateurs, énergie ou cartes en plus, Boucliers, cartes chères moins chères… Son icône est à côté de ton portrait : touche-la pour relire son effet. L’IA a aussi les siens, selon son niveau.', `<b>Bonus de faction</b> : un deck qui compte au moins ${FB_MIN} cartes de la faction de son chef reçoit son bonus (la liste est à l’Armurerie). Il ne dépend que du deck : il vaut dans toutes les parties.`, 'En duel en ligne et à deux, on joue à armes égales : pas d’artéfact (le bonus de faction, lui, compte). Les objets de héros sont mis de côté : ils ne jouent plus en partie.'])}
    </div>`;
}

/* ---------- Actions ---------- */
Object.assign(ACT, {
  go: el => { SFX.play('click'); if (CUR === 'result' || CUR === 'battle') netReset(); go(el.dataset.to, el.dataset.arg); },
  close: () => closeModal(),
  cloud: () => openModal(cloudHTML(), true),
  cloudnew: async () => {
    const A = 'abcdefghjkmnpqrstuvwxyz23456789';
    let c = ''; const r = new Uint32Array(10); crypto.getRandomValues(r); r.forEach(x => { c += A[x % A.length]; });
    META.cloud = c; save(); clearTimeout(CLOUD_T);
    openModal(cloudHTML('Envoi en cours…'), true);
    const ok = await cloudPush();
    if (!ok) { META.cloud = ''; save(); }
    openModal(cloudHTML(ok ? 'Partie sauvegardée en ligne !' : 'Impossible de joindre le serveur. Vérifie ta connexion et réessaie.'), true); drawHud(); if (CUR === 'hub') draw();
  },
  cloudsync: async () => { const ok = await cloudPush(); openModal(cloudHTML(ok ? 'Synchronisé.' : 'Échec : pas de réseau ?'), true); },
  cloudget: async () => {
    const c = (($('#ccode') || {}).value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (c.length !== 10) { toast('Le code compte 10 caractères.'); return; }
    let r = null;
    try { r = await window.SC_CLOUD.get(c); } catch (e) { openModal(cloudHTML('Impossible de joindre le serveur.'), true); return; }
    const o = r && parseSave(r.text);
    if (!o) { openModal(cloudHTML('Aucune partie trouvée avec ce code.'), true); return; }
    PENDING = { o, c };
    openModal(`${mhead('Reprendre cette partie ?')}<p><b>${esc(o.name || 'Recrue')}</b> · ${FACTIONS[o.fac].n} · ${Object.keys(o.done || {}).length} parties d’histoire gagnées.</p>
      <p>La partie de cet appareil sera remplacée.</p><div class="row"><button class="btn primary" data-act="cloudapply">Reprendre</button><button class="btn alt" data-act="cloud">Annuler</button></div>`, true);
  },
  cloudapply: () => {
    if (!PENDING) return;
    const p = PENDING; PENDING = null;
    applySave(p.o, p.g ? { g: 1 } : { c: p.c });
    SFX.on = META.sfx !== false; SFX.musicOn = META.mus !== false; toast('Partie récupérée !'); go('hub');
    if (p.g) cloudPush();
  },
  gkeep: async () => { PENDING = null; META.g = 1; save(); clearTimeout(CLOUD_T); const ok = await cloudPush(); openModal(cloudHTML(ok ? 'La partie de cet appareil est maintenant sur ton compte.' : 'Échec : pas de réseau ?'), true); },
  glogin: async () => {
    openModal(cloudHTML('Connexion…'), true);
    let u = null, r = null;
    try { u = await window.SC_CLOUD.gSignIn(); } catch (e) {
      const c = (e && e.code) || '';
      const app = /^app\//.test(c), det = /popup-closed|cancelled/.test(c) ? '' : String((e && e.detail) || (app ? '' : c)).slice(0, 160);   // v219 : le détail technique aide à régler la connexion de l'appli Android
      openModal(cloudHTML((/popup-closed|cancelled/.test(c) ? 'Connexion annulée.' : c === 'app/no-account' ? 'Ajoute d’abord un compte Google à ton téléphone (Paramètres › Comptes), puis réessaie.' : /unauthorized-domain|operation-not-allowed|configuration/.test(c) ? `La connexion Google n’est pas encore activée pour ${app ? 'l’application' : 'ce site'}.` : 'Connexion impossible. Vérifie ta connexion et réessaie.') + (det ? `<br><small class="muted">${esc(det)}</small>` : '')), true); return;
    }
    if (!u) return; // redirection vers Google en cours
    try { r = await window.SC_CLOUD.gGet(); } catch (e) { openModal(cloudHTML('Connecté, mais impossible de lire ta sauvegarde.'), true); return; }
    const o = r && parseSave(r.text);
    if (!o) {
      META.g = 1; save(); clearTimeout(CLOUD_T); const ok = await cloudPush();
      openModal(cloudHTML(META.fac ? (ok ? 'Ta partie est maintenant sauvegardée sur ton compte Google.' : 'Connecté. Échec du premier envoi : pas de réseau ?') : 'Connecté ! Choisis ta faction : ta partie sera sauvegardée sur ton compte.'), true); drawHud(); if (CUR === 'hub' || CUR === 'title') draw(); return;
    }
    if (!META.fac) { applySave(o, { g: 1 }); toast(`Bon retour, ${o.name || 'Recrue'} !`); go('hub'); return; }
    PENDING = { o, g: 1 };
    openModal(`${mhead('Deux parties trouvées')}<p>Ton compte contient déjà une partie : <b>${esc(o.name || 'Recrue')}</b> · ${FACTIONS[o.fac].n} · ${Object.keys(o.done || {}).length} parties d’histoire gagnées.</p>
      <p>Cet appareil a la sienne : <b>${esc(META.name || 'Recrue')}</b> · ${FACTIONS[META.fac].n} · ${Object.keys(META.done || {}).length} parties gagnées. Laquelle gardes-tu ? L’autre sera remplacée.</p>
      <div class="row"><button class="btn primary" data-act="cloudapply">Celle du compte</button><button class="btn" data-act="gkeep">Celle de cet appareil</button></div>`, true);
  },
  glogout: async () => { try { await window.SC_CLOUD.gSignOut(); } catch (e) {} META.g = 0; save(); openModal(cloudHTML('Déconnecté. Ta partie reste sur cet appareil et sur ton compte.'), true); if (CUR === 'hub') draw(); },
  resetask: () => openModal(`${mhead('Tout effacer ?')}<p>Toute la progression de cet appareil sera effacée : cartes, niveaux, histoire, Volts.${META.cloud ? ' Ta sauvegarde en ligne reste récupérable avec ton code ' + fmtCode(META.cloud) + '.' : ''}</p>
    <div class="row"><button class="btn primary" data-act="resetgo">Oui, tout effacer</button><button class="btn alt" data-act="cloud">Annuler</button></div>`, true),
  resetgo: () => { clearTimeout(CLOUD_T); META = DEF(); try { localStorage.removeItem(KEY); } catch (e) {} closeModal(); go('title'); },
  help: () => openModal(helpHTML()),
  sound: () => { SFX.on = !SFX.on; META.sfx = SFX.on; save(); SFX.play('click'); drawHud(); },
  start: () => { SFX.play('click'); go(META.fac ? 'hub' : 'pick'); },
  choose: el => {
    const inp = $('#pname');
    if (inp) META.name = inp.value.trim().slice(0, 14);
    if (!META.fac) { if (!BASE_FAC.includes(el.dataset.f)) return; firstSetup(el.dataset.f); }
    if (!unlocked(el.dataset.f)) return;
    META.fac = el.dataset.f; save(); SFX.play('buff'); go('hub');
  },
  recruit: el => {
    const f = el.dataset.f;
    if (unlocked(f)) return;
    if (META.sh < RECRUIT) { toast(`Il te faut ${RECRUIT} Volts (tu en as ${META.sh}).`); return; }
    META.sh -= RECRUIT; unlockFac(f); save(); SFX.play('coin');
    toast(`${FACTIONS[f].n} rejoint ta collection !`); draw();
  },
  tab: el => { TAB = el.dataset.f; draw(); },
  sheet: el => CARDS[el.dataset.id].type === 'hero' ? openModal(sheetHTML(el.dataset.id)) : ACT.czoom(el),   // un objet n'a pas de fiche : il s'agrandit
  vsel: el => { const id = el.dataset.id, k = +el.dataset.k; if (!CARDS[id] || finOf(id) < 2) return; META.vsel = META.vsel || {}; if (k) delete META.vsel[id]; else META.vsel[id] = 0; save(); SFX.play('buff'); draw(); openModal(sheetHTML(id)); },
  altp: el => { const id = el.dataset.id, k = +el.dataset.k; if (!CARDS[id] || typeof CHX2 === 'undefined' || !CHX2[id] || (k && hlv(id) < ALT_LV)) return; META.alt = META.alt || {}; if (k) META.alt[id] = 1; else delete META.alt[id]; save(); SFX.play('buff'); draw(); openModal(sheetHTML(id)); },
  skin: el => { const id = el.dataset.id, k = +el.dataset.k; if (!CARDS[id] || !SKINS_ALT[k] || hlv(id) < SKINS_ALT[k].lv) return; META.skin[id] = k; save(); SFX.play('buff'); draw(); openModal(sheetHTML(id)); },
  train: el => {
    // Un appui dépense le plus de Volts possible : jusqu'au niveau max, en multiples de TRAIN_MUL (1 point d'XP).
    const id = el.dataset.id, h = META.hl[id];
    if (!h || h.lv >= MAX_LV) return;
    const purse = META.sh, cost = Math.min(trainCost(id, MAX_LV).cost, Math.floor(purse / TRAIN_MUL) * TRAIN_MUL);
    if (cost <= 0) return;
    const from = h.lv;
    META.sh -= cost;
    const up = addXp(id, cost / TRAIN_MUL);
    save(); SFX.play('buff'); draw(); openModal(sheetHTML(id));
    toast(up && up.to > from ? `${CARDS[id].name} : niveau ${up.to} (+${up.to - from}) · ${cost} Volts` : `${CARDS[id].name} : +${cost / TRAIN_MUL} XP · ${cost} Volts`);
  },
  equip: el => {
    const id = el.dataset.id, m = el.dataset.m, h = META.hl[id];
    if (!h) return;
    let eq = equipped(id).slice();
    if (eq.includes(m)) { if (eq.length <= 1) { toast('Un héros garde au moins une attaque.'); return; } eq = eq.filter(x => x !== m); }
    else { if (eq.length >= 4) { toast('4 attaques au maximum : retires-en une d’abord.'); return; } eq.push(m); }
    h.mv = eq; delete h.nw; save(); SFX.play('click'); openModal(sheetHTML(id));
  },
  loginclaim: el => {
    if (!loginDue()) { closeModal(); return; }
    const n = +el.dataset.n, r = LOGIN_RW[n];
    META.login = { d: today(), n }; META.sh += r.sh || 0; META.bo += r.b || 0; save(); SFX.play('coin');
    toast(`+${rwText(r)} !`); closeModal(); if (CUR === 'hub') draw();
  },
  title: el => { META.title = el.dataset.id; save(); SFX.play('click'); toast(`Titre : « ${myTitle()} »`); draw(); },
  df: el => { DF[el.dataset.k] = el.dataset.v; SFX.play('click'); draw(); },
  deckfill: el => { const f = el.dataset.f, n = deckOf(f).length, d = autoFill(f); META.decks[f] = d; save(); SFX.play('buff'); toast(d.length > n ? `${d.length - n} carte${d.length - n > 1 ? 's' : ''} ajoutée${d.length - n > 1 ? 's' : ''}.` : 'Plus aucune carte à ajouter.'); draw(); },
  deckadd: el => {
    const f = el.dataset.f, id = el.dataset.id, d = deckOf(f);
    if (d.length >= DECK_SIZE) { toast('Le deck est complet : retire d’abord une carte.'); return; }
    if (d.filter(x => x === id).length >= (owned(id) ? maxCopies(CARDS[id]) : 0)) return;
    d.push(id); META.decks[f] = d; save(); SFX.play('card'); draw();
  },
  deckdel: el => { const f = el.dataset.f, d = deckOf(f), i = d.indexOf(el.dataset.id); if (i >= 0) { d.splice(i, 1); save(); SFX.play('click'); draw(); } },
  deckauto: el => { const f = el.dataset.f, d = autoFill(f, true); if (d.length < DECK_SIZE) { toast('Pas assez de cartes jouables pour un deck complet.'); return; } META.decks[f] = d; save(); SFX.play('buff'); const A = typeof DK_ARCH !== 'undefined' && DK_ARCH[autoFill.arch]; toast(`Deck auto${A ? ' · archétype ' + A.n : ''} : ${d.filter(id => CARDS[id].type === 'hero').length} héros, coût moyen ${(d.reduce((s, id) => s + (typeof chCard === 'function' ? chCard(id).cost : CARDS[id].cost), 0) / d.length).toFixed(1)}.`); draw(); },
  deckreset: el => { const f = el.dataset.f; META.decks[f] = STARTER[f].slice(); save(); toast('Deck de base rétabli.'); draw(); },
  claim: el => {
    const id = el.dataset.id, k = id.startsWith('dq_') ? 'd' : id.startsWith('wq_') ? 'w' : '';
    let q;
    if (k) { q = QPER[k].find(x => x.id === id); const o = qPer(k); if (!q || o.c[id] || pqv(k, q) < q.g) return; o.c[id] = 1; }
    else { q = QUESTS.find(x => x.id === id); if (!q || META.claimed[id] || qval(q) < q.g) return; META.claimed[id] = 1; }   // v177 : q.plv ne sert plus en mode Charge
    META.sh += q.sh || 0; META.bo += q.b || 0; META.ohm = (META.ohm || 0) + (q.oh || 0);
    toast(`+${rwText(q)} !`);
    save(); SFX.play('coin'); draw();
  },
  seasonclaim: () => {
    const S = SEASONS[seasonIdx()];
    if (META.seas[S.key]) return;
    META.seas[S.key] = 1; S.cards.forEach(grant); save(); SFX.play('ult'); toast('Les cartes de la saison rejoignent ta collection !'); draw();
  },
  openb: el => { const n = Math.max(1, +el.dataset.n || 1); if (META.bo < n) return; PULL = openBoosters(n); SFX.play('ult'); draw(); pxpRun(); { const f = Math.max(0, ...PULL.flat().map(p => p.fin || 0)); if (f) setTimeout(() => splash(['', 'Hors-cadre !', 'Variante !', 'Variante hors-cadre !'][f], ['', '#2bc3ff', '#ff4fd8', '#ffd21f'][f]), 700); } },
  buyb: el => { const n = Math.max(1, +el.dataset.n || 1); if (META.sh < BOOSTER_PRICE * n) return; META.sh -= BOOSTER_PRICE * n; META.bo += n; save(); SFX.play('coin'); draw(); },
  duai: el => { DU.ai = el.dataset.f; draw(); },
  dupal: el => { DU.pal = clamp(+el.dataset.f, 1, typeof duelTop === 'function' ? duelTop() : 1); draw(); },
  dutab: el => { DU.tab = el.dataset.f; SFX.play('click'); draw(); },
  stch: el => { STCH = +el.dataset.f; SFX.play('click'); draw(); SCREEN.scrollTop = 0; },
  duvic: el => { DU.vic = el.dataset.f; draw(); },
  dup2: el => { DU.p2 = el.dataset.f; draw(); },
  dugrid: el => { const c = $('#code'); if (c) DU.code = c.value; DU.grid = +el.dataset.f; draw(); },
  durule: el => { const c = $('#code'); if (c) DU.code = c.value; DU.rule = el.dataset.f; draw(); },
});

/* ---------- Entrées utilisateur ---------- */
let lastPT = 'mouse';
document.addEventListener('pointerdown', e => { lastPT = e.pointerType || 'mouse'; }, true);
document.addEventListener('click', e => {
  SFX.wake();
  const el = e.target.closest ? e.target.closest('[data-act]') : null;
  if (!el) {
    if (e.target.id === 'modal' && !MODAL.dataset.lock) closeModal();
    else if (CUR === 'battle' && typeof battleBlank === 'function') battleBlank(e);
    return;
  }
  if (el.disabled) return;
  const f = ACT[el.dataset.act];
  if (f) f(el, e);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !MODAL.hidden && !MODAL.dataset.lock) closeModal(); });
/* v173 : une explication repliée (deux lignes) se déplie quand on la touche. */
document.addEventListener('click', e => {
  const n = e.target.closest && e.target.closest('#screen .page .narr, #screen .page > .note');
  if (!n || e.target.closest('button, a, input, select, [data-act]')) return;
  if (n.classList.contains('open') || n.scrollHeight > n.clientHeight + 2) n.classList.toggle('open');
});
/* v173 : sections repliables (Atelier, Armurerie, quêtes) : leur état ouvert/fermé survit aux redessins de la page. */
const OPENK = {};
document.addEventListener('toggle', e => { const d = e.target; if (d && d.matches && d.matches('details.fold[data-k]')) OPENK[d.dataset.k] = d.open ? 1 : 0; }, true);
