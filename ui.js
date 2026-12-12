'use strict';
/* ============ Hors combat : sauvegarde, collection, progression, quêtes, saisons, menus ============ */

const KEY = 'surcharge3', BOOSTER_PRICE = 300, ARENA_LV = 25;
const KIND = { m: ['Mêlée', 'fist'], d: ['Distance', 'target'], s: ['Statut', 'star'] };
const DEF = () => ({ v: 3, name: '', fac: null, col: {}, hl: {}, sh: 0, bo: 0, decks: {}, done: {}, cnt: {}, claimed: {}, plv: {}, seas: {}, daily: { d: '', w: 0, c: 0 }, sfx: true, fu: {}, auto: false, aet: true, arts: {}, artq: {}, comic: {}, skin: {}, trial: {}, pat: {}, fin: {}, it: {}, eq: {}, inv: {}, ark: {} });
let META = DEF(), REPAIRED = 0;
/* Répare une sauvegarde : cartes disparues retirées, niveau créé pour chaque héros possédé, decks nettoyés. */
function repair() {
  const d = DEF();
  for (const k of Object.keys(d)) if (d[k] && typeof d[k] === 'object' && (!META[k] || typeof META[k] !== 'object')) META[k] = d[k];
  // v154 : l'Ouvre-Faille (elle fait entrer les héros à 7 et 8) est offerte une fois à chaque joueur.
  if (META.fac && !(META.gift && META.gift.faille)) { META.gift = Object.assign({}, META.gift, { faille: 1 }); if (CARDS.ouvrefaille && !META.col.ouvrefaille) META.col.ouvrefaille = 1; REPAIRED = 1; }
  for (const id of Object.keys(META.col)) {
    if (!CARDS[id]) { delete META.col[id]; continue; }
    const h = META.hl[id];
    if (CARDS[id].type === 'hero' && !(h && h.lv)) META.hl[id] = Object.assign({}, h || {}, { lv: 1, xp: (h && h.xp) || 0 });
    // Ancienne sauvegarde : un 2ᵉ exemplaire devient des éclats (ceux du héros, ou des Volts pour un objet).
    if (META.col[id] > 1) { const x = META.col[id] - 1; META.col[id] = 1; for (let i = 0; i < x; i++) dupGain(id); REPAIRED = 1; }
  }
  // Les decks de base ont changé (une seule carte de chaque) : chaque faction recrutée reçoit les cartes de son deck de base.
  for (const f of Object.keys(META.fu || {})) if (STARTER[f]) grantDeck(STARTER[f]);
  // Une seule carte de chaque par deck : un deck avec des doubles les perd et se complète avec d'autres cartes de la collection.
  for (const f of Object.keys(META.decks)) if (Array.isArray(META.decks[f])) {
    const all = META.decks[f].filter(id => CARDS[id]), one = [...new Set(all)];
    META.decks[f] = one;
    if (one.length < all.length) { META.decks[f] = autoFill(f); REPAIRED = 1; }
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
  SFX.on = META.sfx !== false;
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
const altOf = id => (finOf(id) >= 2 ? altIdx(id) : -1);
const FIN_CAP = { 1: '✦ HORS-CADRE ! ✦', 2: '✦✦ VARIANTE ! ✦✦', 3: '✦✦✦ VARIANTE HORS-CADRE !!! ✦✦✦' };
const hlv = id => (META.hl[id] ? META.hl[id].lv : 1);
/* Factions : une au départ, les autres se recrutent en battant un adversaire de l'histoire, ou avec des Volts. */
const BASE_FAC = ['foudre', 'acier', 'psy'], RECRUIT = 1000;
const FUNLOCK = { foudre: 's2', acier: 's3', psy: 's6', neon: 's8', brasier: 's13', givre: 's14', meute: 's17', celeste: 's19' };
/* Artéfact équipé sur le chef d'une faction (un seul par chef), code « type:rareté ». */
const artOf = f => { const a = META.artq && artCode(META.artq[f]); return a && META.ark && META.ark[a] > 0 ? a : ''; };
/* Costume choisi pour un héros (s’il est toujours débloqué à son niveau). */
const skinOf = id => { const k = (META.skin && META.skin[id]) || 0; return SKINS_ALT[k] && hlv(id) >= SKINS_ALT[k].lv ? k : 0; };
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
/* Carte déjà obtenue : un héros donne des éclats à son nom, qui ne servent qu'à l'entraîner (trois fois plus que des Volts) ;
   un objet, ou un héros déjà au niveau maximum, donne des Volts. */
const HS_MUL = 3;
const heroSh = id => (META.hl[id] && META.hl[id].hs) || 0;
function dupGain(id) {
  const c = CARDS[id], h = META.hl[id];
  if (c.type === 'hero' && h && h.lv < MAX_LV) { const n = RAR[c.rar].dup * HS_MUL; h.hs = (h.hs || 0) + n; return { hs: n }; }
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
function soloDeck(deck, top) {
  const out = [...new Set(deck)].filter(id => CARDS[id]);
  if (out.length >= DECK_SIZE) return out.slice(0, DECK_SIZE);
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
function addXp(id, xp) {
  const h = META.hl[id];
  if (!h || h.lv >= MAX_LV || xp <= 0) return null;
  const from = h.lv, c = CARDS[id];
  h.xp += xp;
  while (h.lv < MAX_LV && h.xp >= xpNeed(h.lv)) { h.xp -= xpNeed(h.lv); h.lv++; }
  if (h.lv >= MAX_LV) { h.xp = 0; if (h.hs) { META.sh += Math.round(h.hs / HS_MUL); delete h.hs; } }   // niveau max : ses éclats restants redeviennent des Volts
  if (h.lv === from) return null;
  const learned = c.pwn ? [] : knownMoves(c, h.lv).slice(movesKnown(from));
  if (learned.length && h.mv) h.nw = 1;
  return { id, from, to: h.lv, learned, pw: c.pwn && ptier(h.lv) > ptier(from) ? ptier(h.lv) : 0 };   // pw : nouveau palier du pouvoir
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
const boosterPool = () => Object.values(CARDS).filter(c => c.rar !== 'T' && released(c) && unlocked(c.f));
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
    const got = grant(c.id);
    out.push({ id: c.id, isNew, fin, got, tot: got && got.hs ? heroSh(c.id) : 0 });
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
const qready = () => QUESTS.filter(q => qshown(q) && !META.claimed[q.id] && qval(q) >= q.g).length + (daily().w >= DAILY.g && !daily().c ? 1 : 0);

/* ---------- Petits morceaux d'affichage ---------- */
const FXL = $('#fx'), SCREEN = $('#screen'), HUD = $('#hud'), MODAL = $('#modal');
const tyChip = ty => `<span class="tchip" style="--tc:${TYPES[ty].c}">${icon(TYPES[ty].i)}${TYPES[ty].n}</span>`;
const rarChip = r => `<span class="tchip" style="--tc:${RAR[r].c}">${RAR[r].n}</span>`;
const RSTARS = { C: '★', R: '★★', E: '★★★', L: '★★★★', M: '★★★★★', X: '✦✦✦✦✦✦' };
/* Type d'un objet, pour sa couleur : celui de sa faction (Survoltés → Foudre…), neutre pour les factions sans type (Meute, Aube, Mercenaires). */
const objTy = c => (TYPES[c.f] ? c.f : 'neutre');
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
  const col = TYPES[hero ? c.ty : objTy(c)].c;   // la couleur de la carte donne son type (objet : celui de sa faction, neutre sinon)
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
    ${(hero || c.ex) && typeof facLogo === 'function' ? facLogo(c.f, 'c-fac') : ''}
    <span class="c-name${c.name.length > 17 ? ' long xlong' : c.name.length > 13 ? ' long' : ''}">${esc(c.name)}</span>${fin === 1 || fin === 3 ? `<span class="c-name c-nameup${c.name.length > 17 ? ' long xlong' : c.name.length > 13 ? ' long' : ''}" aria-hidden="true">${esc(c.name)}</span>` : ''}
    <span class="c-artw"><span class="c-art"${hero && typeof ILLUS_FOND !== 'undefined' && ILLUS_FOND[c.rar] ? ` style="background:url('illus/${ILLUS_FOND[c.rar]}') 50% calc(var(--py, .5) * 100%) / cover"` : sart ? ` style="background:url('illus/sort-${id}.jpg') 50% 50% / cover"` : ''}>${hero ? figure(typeof ILLUS_FOND !== 'undefined' && ILLUS_FOND[c.rar] ? Object.assign({}, art, { nob: 1 }) : art) : sart ? '' : icon(c.icon)}${hero && evoOf(lv) ? `<i class="evofx" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b><b></b></i>` : ""}${c.rar === 'L' || c.rar === 'E' || fin >= 2 ? '<i class="holo"></i>' : ''}${fin >= 2 ? '<i class="finfx" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></i>' : ''}</span>${fin === 1 || fin === 3 ? `<span class="c-pop ${(() => { const pk = illusPick(art); return pk && !pk.cut ? 'img' : 'vec'; })()}" aria-hidden="true"><span class="c-popin"><span class="c-art c-ghost">${figure(Object.assign({}, art, { nob: 1 }))}</span></span></span>` : ''}</span>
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
function go(name, arg) { if (name !== 'battle' && typeof tipClear === 'function') tipClear(); CUR = name; ARG = arg === undefined ? null : arg; closeModal(); SCREEN.scrollTop = 0; draw(); }
function draw() {
  const top = SCREEN.scrollTop;
  drawHud();
  SCREEN.className = 's-' + CUR;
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
  if (CUR === 'title' || CUR === 'battle' || CUR === 'charge' || CUR === 'result' || (CUR === 'pick' && !META.fac)) { HUD.hidden = true; return; }
  HUD.hidden = false;
  const F = FACTIONS[META.fac] || FACTIONS.foudre;
  HUD.innerHTML = `<button class="hud-btn" data-act="go" data-to="${BACK[CUR] || 'hub'}">◀ Retour</button>
    <span class="hud-hero" style="--hc:${F.c}">${F.n}</span>
    <span class="hud-fill"></span>
    <span class="hud-stat gold" title="Volts : ils servent à entraîner tes héros">${icon('volt')}${META.sh}</span>
    <button class="hud-btn" data-act="go" data-to="boosters">${icon('cards')}${META.bo}</button>
    <button class="hud-btn" data-act="help">?</button>
    <button class="hud-btn" data-act="sound" aria-label="Son">${SFX.on ? '♪' : '✕♪'}</button>`;
}

/* ---------- Écrans ---------- */
SCR.title = el => {
  el.innerHTML = `<div class="cover">
    <div class="cover-strip"><span>Néo-Lutèce Comics</span><span>Jeu de cartes à factions</span></div>
    <h1 class="logo">Surcharge</h1>
    <p class="tagline">Monte ton équipe. Dompte les types. Tiens la ville.</p>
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
    <dt>Pouvoir du chef · ${p.n}${lock ? '' : ' · niveau ' + l}</dt><dd>${lock ? why : p.text(l, kOf(deckOk(f) ? deckLv(f) : 1)) + ' <span class="muted">(2 Énergie, une fois par tour)</span>'}</dd>
    ${SURGES[f] ? `<dt>Surcharge d’équipe · ${SURGES[f].n}</dt><dd>${SURGES[f].text(kOf(!lock && deckOk(f) ? deckLv(f) : 1))} <span class="muted">(quand la jauge est pleine)</span></dd>` : ''}</dl>
    ${btn}
  </div>`;
}
SCR.pick = el => {
  const fresh = !META.fac;
  el.innerHTML = `<div class="page">
    <h2 class="caption">${fresh ? 'Choisis ta première faction' : 'Tes factions'}</h2>
    <p class="narr">${fresh ? 'L’Onde a frappé Néo-Lutèce : des pouvoirs pour les uns, le chaos pour tous. Choisis la faction avec laquelle tu commences. Les autres te rejoindront au fil de l’histoire, quand tu auras battu leurs rivaux, ou plus tôt contre des Volts.'
      : `Tu as recruté ${facs().length} faction${facs().length > 1 ? 's' : ''} sur ${PLAYABLE.length}. Change de faction avant chaque combat ; les autres se recrutent dans l’histoire ou contre ${RECRUIT} Volts.`}</p>
    <label class="namebox">Ton nom de code <input id="pname" maxlength="14" value="${esc(META.name)}" placeholder="Recrue" autocomplete="off" spellcheck="false"></label>
    <div class="fiches">${PLAYABLE.map(ficheHTML).join('')}</div>
  </div>`;
};
/* ---------- Succès et titres ---------- */
const cardTotal = () => Object.values(CARDS).filter(c => c.rar !== 'T' && released(c)).length;
const ACH = [
  { id: 'w1', t: 'Débutant prometteur', d: 'Remporte ton premier combat.', v: () => META.cnt.wins || 0, g: 1 },
  { id: 'w25', t: 'Vétéran', d: 'Remporte 25 combats.', v: () => META.cnt.wins || 0, g: 25 },
  { id: 'w100', t: 'Légende de Néo-Lutèce', d: 'Remporte 100 combats.', v: () => META.cnt.wins || 0, g: 100 },
  { id: 'k50', t: 'Briseur de héros', d: 'Mets 50 héros adverses K.O.', v: () => META.cnt.kills || 0, g: 50 },
  { id: 'k500', t: 'Fléau des capes', d: 'Mets 500 héros adverses K.O.', v: () => META.cnt.kills || 0, g: 500 },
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
const rwText = r => [r.sh ? `${r.sh} Volts` : '', r.b ? `${r.b} booster${r.b > 1 ? 's' : ''}` : ''].filter(Boolean).join(' + ');
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return monthKey(d) + '-' + String(d.getDate()).padStart(2, '0'); };
let LOGIN_SHOWN = false;
function loginDue() { const L = META.login || {}; return L.d !== today(); }
function loginPop() {
  if (LOGIN_SHOWN || !loginDue() || !MODAL.hidden || CUR !== 'hub') return;   // jamais par-dessus un combat lancé entre-temps
  LOGIN_SHOWN = true;
  const L = META.login || {}, n = L.d === yesterday() ? ((L.n || 0) + 1) % 7 : 0;
  openModal(`${mhead('Récompense du jour')}<p>Reviens chaque jour : la récompense grossit jusqu’au 7ᵉ jour d’affilée.</p>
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
      ${hubTile('story', 'flame', 'Histoire', done >= STORY.length ? 'Néo-Lutèce est libérée' : `Chapitre ${STORY[done].ch} · ${done}/${STORY.length} combats`)}
      ${hubTile('patrol', 'eye', 'Patrouille de nuit', runOf() ? `En cours · ${PAT_ACTS[runOf().act].n} · ${runOf().hp} PV` : `Roguelite · Réputation ${patMeta().rep}`, patBadge())}
      ${hubTile('trials', 'hourglass', 'Épreuves', trialOpen() ? `Une par faction · sans fin · ${META.cnt.trials || 0} cycle${(META.cnt.trials || 0) > 1 ? 's' : ''}` : 'Après le chapitre 1')}
      ${hubTile('duel', 'blade', 'Duel', 'Contre l’IA ou en ligne')}
    </div>
  </div>`;
};
/* Accueil simplifié : trois entrées (Jouer, Mon équipe, Récompenses), chacune ouvre son écran de tuiles. */
const rewBadge = () => { const S = SEASONS[seasonIdx()]; return (+qready() || 0) + (META.seas[S.key] ? 0 : S.cards.length) + (META.bo || 0); };
SCR.team = el => {
  el.innerHTML = `<div class="page"><h2 class="caption">Mon équipe</h2><div class="tiles modes">
    ${hubTile('decks', 'spiral', 'Decks', `${facs().length} faction${facs().length > 1 ? 's' : ''} · ${FACTIONS[META.fac] ? 'active : ' + FACTIONS[META.fac].n : ''}`)}
    ${hubTile('collection', 'cards', 'Collection', `${colSize()} cartes · niveaux, attaques, équipement`)}
    ${hubTile('armory', 'shield', 'Armurerie', `${arkKinds()} / ${Object.keys(ARTS).length * RAR_ORD.length} artéfacts · bonus de faction`)}
    ${hubTile('gear', 'fist', 'Atelier', `${invKinds()} / ${Object.keys(ITEMS).length} objets · équipement des héros`)}
  </div></div>`;
};
SCR.rewards = el => {
  const S = SEASONS[seasonIdx()], qr = qready();
  el.innerHTML = `<div class="page"><h2 class="caption">Récompenses</h2><div class="tiles modes">
    ${hubTile('quests', 'target', 'Quêtes', 'Volts, boosters, pouvoirs de chef', qr || '')}
    ${hubTile('season', 'hourglass', 'Saison', `${S.n} · ${monthName(S.key)}`, META.seas[S.key] ? '' : S.cards.length)}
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
      ${tile('modes', 'blade', 'Jouer', runOf() ? 'Patrouille en cours · Histoire, Duel, Épreuves' : 'Histoire · Patrouille · Épreuves · Duel', patBadge(), 'big')}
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
function comicHTML(ch) {
  const a = ACTS[ch - 1], list = STORY.filter(s => s.ch === ch), first = list[0], boss = list.find(s => s.boss) || list[list.length - 1];
  const me = CHEFS[FACTIONS[META.fac].chef], v = CHEFS[first.chef], b = CHEFS[boss.chef];
  return `<div class="comic">
    <div class="cpanel wide" style="background-image:url('${skyline(ch)}')"><span class="ccap">Chapitre ${ch} · ${a.n}</span><span class="ccap low">${a.intro}</span></div>
    <div class="cpanel"><div class="cfig">${figure(v.art)}</div><div class="cbub">${first.say}</div></div>
    <div class="cpanel me"><div class="cfig flip">${figure(me.art)}</div><div class="cbub">${RETORTS[(ch * 7 + list.length) % RETORTS.length]}</div><span class="ccap low">${me.n}</span></div>
    <div class="cpanel dark"><div class="cfig shadow">${figure(b.art)}</div><span class="ccap low">Et dans l’ombre, ${b.n} attend son heure…</span></div>
  </div>`;
}
ACT.comic = el => {
  const ch = +el.dataset.ch, s = el.dataset.id;
  META.comic = META.comic || {}; if (!META.comic[ch]) { META.comic[ch] = 1; save(); }
  openModal(`${mhead('Chapitre ' + ch)}${comicHTML(ch)}<div class="row center"><button class="btn primary big" data-act="${s ? 'fight' : 'close'}"${s ? ` data-id="${s}"` : ''}>${s ? 'Au combat !' : 'Fermer'}</button></div>`);
};
SCR.story = el => {
  const next = STORY.find(s => !META.done[s.id]);
  el.innerHTML = `<div class="page">${ACTS.map((a, ai) => {
    const list = STORY.filter(s => s.ch === ai + 1);
    const open = list.some(s => META.done[s.id] || (next && next.id === s.id));
    return `<div class="row"><h2 class="caption">Chapitre ${ai + 1} · ${a.n}</h2><span class="hud-fill"></span>${open ? `<button class="btn small" data-act="comic" data-ch="${ai + 1}">${icon('cards')} Lire la BD</button>` : ''}</div><p class="narr">${a.intro}</p>
      <div class="strip">${list.map(s => {
        const ch = CHEFS[s.chef], st = META.done[s.id] ? 'past' : next && next.id === s.id ? 'now' : 'next';
        return `<div class="case ${st}"><span class="case-n">${s.boss ? 'Boss' : 'Combat'} · niv. ${s.lv}</span>
          <button class="node${s.boss ? ' node-boss' : ''}" data-act="fight" data-id="${s.id}"${st === 'next' ? ' disabled' : ''}><span class="nface">${figure(ch.art)}</span><span>${ch.n}${META.done[s.id] ? ' ✓' : ''}</span></button></div>`;
      }).join('')}</div>`;
  }).join('')}</div>`;
};
const DU = { ai: 'rnd', lvl: 2, p2: 'acier', rule: 'arena', code: '', grid: 2, sim: true, vic: '', terr: '' };   // un seul mode de combat : le Simultané
SCR.duel = el => {
  if (!unlocked(DU.p2)) DU.p2 = META.fac;
  const fb = (cur, act, withRnd) => (withRnd ? ['rnd'] : []).concat(withRnd ? PLAYABLE : facs()).map(f => `<button class="pill${cur === f ? ' on' : ''}" data-act="${act}" data-f="${f}"${f !== 'rnd' ? ` style="--tc:${FACTIONS[f].c}"` : ''}>${f === 'rnd' ? 'Au hasard' : FACTIONS[f].n}</button>`).join('');
  el.innerHTML = `<div class="page">
    <h2 class="caption">Duel</h2>
    <p class="narr">Tu joues ${FACTIONS[META.fac].n}. Change de faction depuis le quartier général.</p>
    <div class="panel duelbox"><h3>Contre l’IA</h3>
      <p>Un entraînement à ton niveau, en mode Charge : il rapporte de l’expérience et des Volts.</p>
      <div class="row"><span class="lbl">Adversaire</span>${fb(DU.ai, 'duai', true)}</div>
      <div class="row"><span class="lbl">Difficulté</span><button class="pill${DU.lvl === 1 ? ' on' : ''}" data-act="dulvl" data-f="1">Recrue</button><button class="pill${DU.lvl === 2 ? ' on' : ''}" data-act="dulvl" data-f="2">Vétéran</button></div>
      <p class="muted simnote">${icon('bolt')} Pas d’attaque : chaque manche, pose tes cartes sur tes cases. À la fin de la manche, tes deux accumulateurs se chargent de la force des héros qui les atteignent. ${CH_ROUNDS} manches, et la plus grosse charge gagne.</p>
      <button class="btn primary" data-act="playai">Jouer</button></div>
    <div class="panel duelbox"><h3>En ligne</h3>
      <p>Affronte un autre joueur : vous préparez vos manches en même temps, puis vos cartes se révèlent.</p>
      <div class="row"><button class="btn primary" data-act="netrnd">Adversaire au hasard</button></div>
      <p class="muted">${ONLINE.web ? 'Ou joue contre un ami : crée une partie et donne-lui le code ; il ouvre le jeu sur son appareil, n’importe où, et saisit le code.' : 'Au hasard : un joueur qui a ouvert cette page et cherche aussi un adversaire. Ou joue contre un ami : crée une partie et donne-lui le code. Il doit avoir ouvert cette page avec un compte invité par toi, via le bouton Partager, avec le droit d’interagir.'}</p>
      <div class="row"><button class="btn" data-act="nethost">Créer une partie</button>
      <span class="lbl">ou</span><input id="code" class="code" maxlength="4" placeholder="CODE" aria-label="Code de la partie à rejoindre" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(DU.code)}"><button class="btn" data-act="netjoin">Rejoindre</button></div></div>
    <div class="panel duelbox"><h3>À deux sur cet appareil</h3>
      <p>Chacun prépare sa manche à son tour, sans regarder celle de l’autre : l’appareil passe de main en main, puis les cartes se révèlent. Le joueur 1 joue ${FACTIONS[META.fac].n}.</p>
      <div class="row"><span class="lbl">Joueur 2</span>${fb(DU.p2, 'dup2', false)}</div>
      <button class="btn primary" data-act="playlocal">Jouer à deux</button></div>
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
  return cardHTML(c.id, { act: 'czoom', cls: n ? '' : 'lockd', badge: n ? (c.type === 'hero' && h ? `Niv. ${h.lv}${h.nw ? ' ★' : ''}${h.hs ? ` · ${h.hs} éclats` : ''}` : '') : 'Non obtenue' });
};
/* Collection : toucher une carte l'agrandit. Un héros a aussi sa fiche (toucher la grande carte, ou le bouton) ; un objet n'en a pas. */
function zoomHTML(id) {
  const c = CARDS[id], hero = c.type === 'hero', n = owned(id);
  return `<div class="czoom">${cardHTML(id, { act: hero ? 'sheet' : 'close', cls: n ? '' : 'lockd' })}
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
let DF = { k: '', r: '', ty: '' };
const dfOk = id => { const c = CARDS[id]; return (!DF.k || c.type === DF.k) && (!DF.r || c.rar === DF.r) && (!DF.ty || (c.type === 'hero' ? c.ty : c.f) === DF.ty); };
/* Valeur d'une carte pour le remplissage automatique : héros selon leurs stats au niveau actuel, objets selon leur rareté. */
const cardVal = id => { const c = CARDS[id], rk = { C: 1, R: 2, E: 3, L: 4, M: 5, X: 6 }[c.rar] || 1; if (c.type !== 'hero') return 18 + rk * 9; const s = heroStats(c, hlv(id)); return s.atq * 2.8 + s.pv / 3 + rk * 4 - c.cost * 2; };
function autoFill(f, fresh) {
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
    <div class="fbline${a ? ' on' : ''}" data-act="go" data-to="armory" style="margin-top:6px;cursor:pointer">${icon(a ? artObj(a).icon : 'crown')} Artéfact du chef : ${a ? `<b>${artObj(a).n}</b> ${rarStars(artObj(a).r)} · ${artObj(a).d}` : 'aucun. Équipe-en un dans l’Armurerie.'}</div>`;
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
    <div class="panel deckbar${deck.length === DECK_SIZE ? ' ok' : ''}"><b>${deck.length} / ${DECK_SIZE} cartes</b><span>${heroes} héros · ${deck.length - heroes} objets · niveau moyen ${deck.length ? deckLv(f) : 1}</span><span class="muted">${deck.length === DECK_SIZE ? 'Deck prêt.' : 'Il faut exactement ' + DECK_SIZE + ' cartes, toutes différentes, pour combattre.'}</span></div>
    ${curveHTML(deck)}${fbHTML(f, deck)}
    <h3 class="sub">Dans le deck <small>touche une carte pour la retirer</small></h3>
    <div class="cards small">${inDeck.map(id => cardHTML(id, { act: 'deckdel', attr: ` data-f="${f}"` })).join('') || '<p class="narr">Le deck est vide.</p>'}</div>
    <h3 class="sub">Réserve <small>touche une carte pour l’ajouter · tous les héros et objets se jouent dans n’importe quelle faction, sauf les objets « Réservé »</small></h3>
    <div class="filters">${[['', 'Tout'], ['hero', 'Héros'], ['obj', 'Objets']].map(([v, n]) => `<button class="pill${DF.k === v ? ' on' : ''}" data-act="df" data-k="k" data-v="${v}">${n}</button>`).join('')}${[['', 'Toutes raretés'], ['C', '★'], ['R', '★★'], ['E', '★★★'], ['L', '★★★★']].map(([v, n]) => `<button class="pill${DF.r === v ? ' on' : ''}" data-act="df" data-k="r" data-v="${v}">${n}</button>`).join('')}</div>
    <div class="filters"><button class="pill${DF.ty ? '' : ' on'}" data-act="df" data-k="ty" data-v="">Tous types</button>${Object.keys(TYPES).map(t => `<button class="pill${DF.ty === t ? ' on' : ''}" style="--tc:${TYPES[t].c}" data-act="df" data-k="ty" data-v="${t}">${TYPES[t].n}</button>`).join('')}</div>
    <div class="cards small">${shown.map(id => cardHTML(id, { act: 'deckadd', attr: ` data-f="${f}"` })).join('') || '<p class="narr">Toutes tes cartes jouables sont déjà dans le deck.</p>'}</div>
  </div>`;
};
SCR.quests = el => {
  const d = daily(), reward = q => [q.sh ? `${q.sh} Volts` : '', q.b ? `${q.b} booster${q.b > 1 ? 's' : ''}` : '', q.plv ? `${POWERS[CHEFS[q.plv].pw].n} +1 niveau` : ''].filter(Boolean).join(' · ');
  const row = (id, n, desc, v, g, rw, claimed) => `<div class="panel quest${claimed ? ' done' : v >= g ? ' ready' : ''}"><div class="q-main"><b>${n}</b><span>${desc}</span><div class="track"><i style="width:${Math.min(100, v / g * 100)}%"></i></div></div>
    <div class="q-side"><span class="q-rw">${rw}</span>${claimed ? '<span class="muted">Récupérée ✓</span>' : `<button class="btn small${v >= g ? ' primary' : ''}" data-act="claim" data-id="${id}"${v >= g ? '' : ' disabled'}>${v >= g ? 'Récupérer' : Math.min(v, g) + ' / ' + g}</button>`}</div></div>`;
  const qs = QUESTS.filter(qshown).sort((a, b) => (META.claimed[a.id] ? 2 : qval(a) >= a.g ? 0 : 1) - (META.claimed[b.id] ? 2 : qval(b) >= b.g ? 0 : 1));
  el.innerHTML = `<div class="page">
    <h2 class="caption">Quêtes</h2>
    <p class="narr">Les Volts entraînent tes héros, les boosters agrandissent ta collection, et certaines quêtes renforcent le pouvoir de ton chef.</p>
    ${row('daily', 'Quête du jour', DAILY.d, d.w, DAILY.g, DAILY.sh + ' Volts', d.c)}
    ${qs.map(q => row(q.id, q.n, q.d, qval(q), q.g, reward(q), META.claimed[q.id])).join('')}
  </div>`;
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
/* Éclat de cristal dessiné, aux couleurs d'un héros (jusqu'à 3) : corps, traits, facette de droite.
   Coursière Éclair : bleu avec des traits jaunes. La monnaie, elle, s'appelle les Volts (icône éclair). */
function shardCols(id) {
  const a = (CARDS[id] && CARDS[id].art) || {}, out = [];
  [a.c, a.ec, a.cape || a.c2].forEach(x => { if (x && !out.includes(x)) out.push(x); });
  return out.length ? out : ['#7fe9ff'];
}
const shardSVG = (cols, cls) => {
  cols = [].concat(cols);
  return `<svg class="${cls || 'dm-shard'}" viewBox="0 0 24 32" aria-hidden="true"><path d="M12 1 21 11 16 31 7 28 3 12z" fill="${cols[0]}"/><path d="M12 1 21 11 12 20z" fill="${cols[2] || 'rgba(255,255,255,.28)'}"/><path d="M3 12 12 20 7 28z" fill="rgba(0,0,0,.18)"/><path d="M12 1v19l4 11M12 20 3 12m9 8 9-9" fill="none" stroke="${cols[1] || 'rgba(255,255,255,.65)'}" stroke-width="1.6" stroke-linecap="round"/><path d="M12 1 21 11 16 31 7 28 3 12z" fill="none" stroke="#16131f" stroke-width="2" stroke-linejoin="round"/></svg>`;
};
const voltSVG = cls => `<svg class="${cls || 'dm-shard'}" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICONS.volt}" fill="#ffd21f" stroke="#16131f" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
/* Carte tirée d'un booster ; si elle était déjà dans la collection, elle est grisée et barrée en oblique de ce qu'elle a rapporté. */
function pullCard(p) {
  const c = CARDS[p.id], card = cardHTML(p.id, { act: 'sheet' });
  if (p.isNew || !p.got) return card;
  const hs = !!p.got.hs, cols = hs ? shardCols(p.id) : ['#ffd21f'];
  const what = hs ? `<b>+${p.got.hs}</b> éclats <em>${esc(c.name)}</em> obtenus` : `<b>+${p.got.sh}</b> Volts obtenus`;
  return `<div class="pcard dup">${card}<span class="dupmark" style="--sc:${cols[0]}"><span class="dm-band">${hs ? shardSVG(cols) : voltSVG()}<span class="dm-t">${what}</span></span></span></div>`;
}
SCR.boosters = el => {
  el.innerHTML = `<div class="page">
    <h2 class="caption">Boosters</h2>
    <p class="narr">Trois cartes par booster, dont au moins une Rare. Tu gardes une seule carte de chaque héros ou objet : un héros déjà obtenu se change en <b>éclats du héros</b>, qui servent à l’entraîner, et un objet déjà obtenu en Volts.</p>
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
    ${r.unlock ? `<div class="caption">${r.unlock}</div>` : ''}
    ${r.tip ? `<div class="panel endtip"><b>${icon('eye')} Conseil</b><p>${r.tip}</p></div>` : ''}
    ${r.loot && r.loot.length && typeof lootRowHTML === 'function' ? `<h3 class="sub center">Butin</h3>${lootRowHTML(r.loot)}` : ''}
    ${r.ups.length ? `<div class="panel ups"><h3>Montées de niveau</h3>${r.ups.slice(0, 14).map(u => `<p><b>${esc(CARDS[u.id].name)}</b> niv. ${u.from} → ${u.to}${u.learned.length ? ` · apprend <b>${u.learned.map(m => MOVES[m].n).join(', ')}</b>` : ''}${u.pw ? ` · <b>${esc(CARDS[u.id].pwn)}</b> s’améliore : ${esc(CARDS[u.id].pwu[u.pw - 1])}` : ''}${evoOf(u.to) > evoOf(u.from) ? ` · <b class="evotag">évolue : ${EVO_N[evoOf(u.to)]} !</b>` : ''}</p>`).join('')}${r.ups.length > 14 ? `<p class="muted">… et ${r.ups.length - 14} autres héros.</p>` : ''}</div>` : ''}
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
  if (c.type !== 'hero') return `${mhead(esc(c.name))}<div class="sheet"><div class="cards">${cardHTML(id)}</div><div class="sh-info"><div class="row">${rarChip(c.rar)}<span class="tchip" style="--tc:${FACTIONS[c.f].c}">${FACTIONS[c.f].n}</span></div><p>${CHG() ? 'Objet : pose-le sur une case vide de ton terrain. Son effet agit aussitôt, puis il s’efface à la fin de la manche.' : 'Objet : il agit une fois puis part à la défausse. Ses effets chiffrés suivent le niveau moyen des héros de ton deck.'}</p><p class="muted">${n ? `Elle est dans ta collection. La tirer à nouveau dans un booster te donne ${RAR[c.rar].dup} Volts.` : 'Tu ne possèdes pas encore cette carte.'}</p></div></div>`;
  const h = META.hl[id], lv = h ? h.lv : 1, eq = h ? equipped(id) : autoMoves(c, 1), ls = learnset(c), st = heroStats(c, lv);
  const T = TYPES[c.ty], hs = heroSh(id), purse = META.sh + hs, tmax = h && lv < MAX_LV ? trainCost(id, MAX_LV) : null;
  // Attaques et pouvoir : sous le héros, dans la colonne de gauche.
  const moves = CHG() ? chSheetHTML(id) : c.pwn ? pwSheetHTML(c, lv) : `<h3 class="sub">Attaques <small>${h ? `${eq.length} équipée${eq.length > 1 ? 's' : ''} sur 4` : '2 au départ, puis une tous les 5 niveaux'}</small></h3>
    <div class="mlist">${ls.map((m, i) => {
      const need = i < 2 ? 1 : (i - 1) * 5, known = h && lv >= need, on = known && eq.includes(m);
      return moveRow(m, lv, { cls: known ? (on ? 'on' : '') : 'lockd', right: known ? `<button class="btn small${on ? ' primary' : ' alt'}" data-act="equip" data-id="${id}" data-m="${m}">${on ? 'Équipée' : 'Équiper'}</button>` : `<span class="mr-lock">${icon('lock')}Niv. ${need}</span>` });
    }).join('')}</div>`;
  // Bouton Volts : un appui dépense tout ce qui est possible (éclats du héros d'abord), plusieurs niveaux d'un coup si besoin.
  const shBtn = tmax ? `<button class="shbtn" data-act="train" data-id="${id}"${purse >= TRAIN_MUL ? '' : ' disabled'} title="Entraîner : ${hs} éclats du héros (dépensés en premier) et ${META.sh} Volts" aria-label="Entraîner : ${hs} éclats du héros et ${META.sh} Volts">${shardSVG(shardCols(id), 'shb-ico')}<b class="shb-hs">${hs}</b><b class="shb-v">${icon('volt')}${META.sh > 9999 ? Math.floor(META.sh / 1000) + 'k' : META.sh}</b></button>` : '';
  return `${mhead(esc(c.name))}
    <div class="sheet"><div class="sh-left"><div class="sh-hero rar-${c.rar}" style="--sc:${T.c}"><span class="sh-cost" title="Coût en Énergie">${cCost(c)}</span>${typeof facLogo === 'function' ? `<span class="sh-fac" title="${esc(FACTIONS[c.f].n)}" aria-label="Faction : ${esc(FACTIONS[c.f].n)}">${facLogo(c.f)}</span>` : ''}${figure(Object.assign(heroArt(c, lv), { cut: 1 }))}</div>
    <div class="sh-moves">${moves}</div></div>
    <div class="sh-info">
      <div class="row">${CHG() ? `${rarChip(c.rar)}<span class="tchip" style="--tc:${FACTIONS[c.f].c}">${FACTIONS[c.f].n}</span>` : `${tyChip(c.ty)}${rarChip(c.rar)}<span class="tchip">${ROLES[c.role].n}</span>`}</div>
      ${CHG() ? '' : heroStatGrid(c, lv, h)}
      ${h ? `<div class="row skins"><span class="lbl">Costume</span>${SKINS_ALT.map((S, k) => lv >= S.lv ? `<button class="pill${skinOf(id) === k ? ' on' : ''}" data-act="skin" data-id="${id}" data-k="${k}">${S.n}</button>` : `<span class="pill lock" title="Débloqué au niveau ${S.lv}">${icon('lock')} ${S.n} · niv. ${S.lv}</span>`).join('')}</div>` : ''}
      ${CHG() ? '' : `<p>${T.beats.length ? `Fort contre ${typeNames(T.beats)}, fragile face à ${typeNames(weakTo(c.ty))}.` : 'Type Neutre : ni force ni faiblesse.'}</p>`}
      ${h ? `<div class="lvrow"><p class="lvline"><b>Niveau ${lv}</b> / ${MAX_LV}${lv < MAX_LV ? ` · ${h.xp} / ${xpNeed(lv)} XP` : ' · maximum'}</p>${shBtn}</div>
      <div class="track"><i style="width:${lv < MAX_LV ? h.xp / xpNeed(lv) * 100 : 100}%"></i></div>
      <p class="muted">${CHG() ? 'Le niveau débloque ses costumes et fait évoluer son allure.' : c.pwn ? (PW_LV.find(l => l > lv) ? `Prochain palier du pouvoir au niveau ${PW_LV.find(l => l > lv)}.` : 'Pouvoir au maximum.') : `Prochaine attaque au niveau ${lv >= MAX_LV ? '—' : (Math.floor(lv / 5) + 1) * 5}.`}</p>` : '<p class="muted">Tu ne possèdes pas encore ce héros.</p>'}
    </div></div>
    ${h && !CHG() && typeof gearHTML === 'function' ? gearHTML(id) : ''}
    ${CHG() ? '' : `<h3 class="sub">Aperçu des niveaux <small>${c.pwn ? 'stats et paliers du pouvoir' : 'stats et attaques gagnées'}</small></h3>
    <div class="lvtab"><table><tr><th>Niv.</th><th>PV</th>${c.role !== 'S' ? '<th>ATQ</th>' : ''}<th title="Défense physique">DÉF</th><th title="Défense spéciale">DSP</th><th>${c.pwn ? 'Pouvoir' : 'Nouvelle attaque'}</th></tr>${[1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50].map(L => {
      const s = heroStats(c, L), nm = c.pwn ? [] : L === 1 ? ls.slice(0, 2) : ls[L / 5 + 1] ? [ls[L / 5 + 1]] : [];
      if (c.pwn) { const j = PW_LV.indexOf(L); return `<tr class="${L <= lv && h ? 'got' : ''}${h && L === Math.floor(lv / 5) * 5 ? ' cur' : ''}"><td>${L}</td><td>${s.pv}</td>${c.role !== 'S' ? `<td>${s.atq}</td>` : ''}<td>${s.def}</td><td>${s.dsp}</td><td>${L === 1 ? esc(c.pwn) : j >= 0 ? `<b>Palier ${j + 1}</b> : ${esc(c.pwu[j])}` : '—'}${evoOf(L) && !evoOf(L - 1) ? ` <b class="evotag">Évolution : ${EVO_N[evoOf(L)]}</b>` : ''}</td></tr>`; }
      return `<tr class="${L <= lv && h ? 'got' : ''}${h && L === Math.floor(lv / 5) * 5 ? ' cur' : ''}"><td>${L}</td><td>${s.pv}</td>${c.role !== 'S' ? `<td>${s.atq}</td>` : ''}<td>${s.def}</td><td>${s.dsp}</td><td>${nm.map(m => MOVES[m] ? `<span class="tchip" style="--tc:${TYPES[MOVES[m].t].c}">${MOVES[m].n}</span>` : '').join(' ') || (evoOf(L) && !evoOf(L - 1) ? '' : '—')}${evoOf(L) && !evoOf(L - 1) ? ` <b class="evotag">Évolution : ${EVO_N[evoOf(L)]}</b>` : ''}</td></tr>`;
    }).join('')}</table></div>`}`;
}
function helpHTML() {
  const ty = Object.keys(TYPES).filter(t => TYPES[t].beats.length);
  const k = typeof B !== 'undefined' && B && CUR === 'battle' ? kOf(B.p[VIEW].lv) : kOf(1);
  const sec = (t, ps) => `<div class="rsec"><h4>${t}</h4>${ps.map(p => `<p>${p}</p>`).join('')}</div>`;
  return `${mhead('Règles')}
    <div class="help">
    ${sec('1. Le but', [`Un combat dure <b>${RMAX} manches</b> (5 à 7 selon le terrain). Les chefs n’ont pas de PV : chacun a une <b>jauge de dégâts</b> qui se remplit avec les coups reçus, et peut déborder. À la fin de la dernière manche, le camp qui a <b>le plus rempli la jauge du chef adverse</b> gagne. En cas d’égalité, on compare les PV des héros restés debout, puis les K.O. Soigner ton chef efface des dégâts de sa jauge.`, `Chaque combat a son <b>terrain</b>, tiré au hasard parmi ${Object.keys(TERR).length} (tu peux le choisir dans le Duel contre l’IA) : il fixe la durée et ajoute une règle pour les deux camps. Touche la pastille en haut de l’écran pour la relire.`, 'Tant qu’il a des héros sur le terrain, tes attaques ne peuvent pas le viser : il faut d’abord percer ses défenses. Les dégâts en trop d’un K.O. le traversent quand même (« Percée »). Objets, talents, pouvoirs et Surcharge peuvent le toucher directement.'])}
    ${sec('2. Ta manche', [`Tu pioches 1 carte (main de ${HAND_MAX} cartes au plus) et ton Énergie se recharge : 1 à la première manche, +1 par manche, jusqu’à ${E_CAP}. Les héros à 7 ou 8 demandent un coup de pouce : l’Ouvre-Faille les fait entrer depuis ta main, Survoltage donne +2 au tour suivant, Génératrice et L’Origine montent ton Énergie max de 1 tant qu’elles sont en jeu, et certains terrains aident (Centrale électrique, Laboratoire secret). Le Brouilleur et Magnétar baissent l’Énergie max adverse de 1.`, 'Tu ne fais qu’une chose : <b>placer tes cartes</b>. Un héros se pose sur une case de ton terrain, un objet sur sa cible. L’Énergie sert à jouer des cartes.', 'Le reste est automatique : tes héros attaquent tout seuls, ton chef lance son pouvoir et ta Surcharge part quand ils valent le coup. Tes héros choisissent l’attaque et la cible les plus logiques : ils achèvent un héros presque K.O. plutôt que de taper un costaud, visent les faiblesses de type et la défense la plus basse (DÉF contre un coup physique, DSP contre un coup spécial), frappent le chef quand ça gagne le combat, soignent les alliés blessés et ne lancent un pouvoir actif que s’il sert. Personne ne s’acharne sur un héros déjà condamné.', 'En fin de manche, Tourment et Brûlure font leurs dégâts et les effets temporaires baissent d’un tour. En duel en ligne, au tour par tour, tu choisis toi-même tes attaques, ton pouvoir et ta Surcharge.'])}
    ${sec('3. Les héros', [`Jusqu’à ${GRID_MAX} sur le terrain, sans compter les Drones : ils s’ajoutent (${DRONE_MAX} au plus) mais frappent moins fort. Un héros attaque une fois par tour, à partir du tour qui suit son arrivée (sauf Célérité).`, 'Touche un héros pour lire sa fiche : pouvoir, recharge, DÉF et DSP. Chaque héros a une attaque simple gratuite et un pouvoir unique, qui grandit aux niveaux 10, 25 et 50 : un pouvoir actif est gratuit et remplace l’attaque, puis se recharge 1 à 3 tours. Les Soutiens n’attaquent pas : leur pouvoir agit tout seul tant qu’ils sont en jeu.', '<b>Mêlée</b> : utilise l’ATQ et ne touche qu’un héros <b>exposé au contact</b> (sa colonne ou une colonne voisine), ou un héros avec Garde à portée. Le défenseur, s’il tient debout, <b>riposte</b> : il renvoie 40 % de son ATQ (80 % avec Garde ; pas de riposte s’il est Sonné ou Gelé), un coup physique, mesuré à la DÉF de l’attaquant. <b>Distance</b> : utilise aussi l’ATQ (un héros n’a qu’une stat d’attaque), vise qui elle veut, ignore la Garde et ne subit jamais de riposte. <b>Statut</b> : aucun dégât, mais sonne, gèle, brûle, protège ou soigne.', '<b>Zone</b> : touche les héros adverses autour du point d’impact (la zone totale touche aussi le chef). <b>Éclats</b> : la cible, puis ses voisins à moitié de la force. Place bien tes héros.'])}
    ${sec('Attaque et défenses', [`Chaque héros a cinq stats : ${icon('heart')}<b>PV</b>, ${icon('fist')}<b>ATQ</b> (attaque), ${icon('shield')}<b>DÉF</b> (défense physique), ${icon('hex')}<b>DSP</b> (défense spéciale) et ${icon('speed')}<b>Vitesse</b>. Un Soutien n’attaque pas : sa carte montre PV, DÉF, DSP et Vitesse. Touche un héros en combat pour voir sa DÉF et sa DSP.`, 'Chaque attaque qui fait des dégâts est <b>physique</b> ou <b>spéciale</b> : une pastille te le dit. <b>Physique</b> : le coup vient de la matière, le corps (poing, charge, morsure), une arme ou un objet (massue, marteau), un projectile (boulon, pavé, grêlon, balle). <b>Spéciale</b> : il est immatériel (électricité, feu, laser, lumière, psy, son, froid, énergie). La riposte est physique.', 'Les dégâts comparent l’ATQ de l’attaquant à la défense de la cible : sa <b>DÉF</b> contre une attaque physique, sa <b>DSP</b> contre une spéciale. Dégâts = puissance ÷ 10 × ATQ × 2 × ATQ ÷ (ATQ + défense). Si la défense vaut ton ATQ, le coup fait ses dégâts normaux ; deux fois plus haute, il en fait les deux tiers ; moitié moins haute, un tiers de plus. Viennent ensuite les autres bonus (types, Survolté, Brisé, Flanc…), puis l’Armure absorbe.', 'Vise une cible à faible DÉF avec une attaque physique, et une cible à faible DSP avec une spéciale. Gardiens et héros Acier encaissent bien les coups physiques ; Soutiens et héros Psy résistent mieux aux attaques spéciales. Les dégâts fixes (ceux qu’un talent ou un pouvoir annonce en nombre, Brûlure, Tourment, pouvoir du chef) ignorent les défenses.'])}
    ${sec('Le plateau en hexagones', ['Tous les combats se jouent sur un plateau en hexagones. Chaque camp a jusqu’à <b>4 héros</b>, plus 3 Drones au plus ; en jouant un héros, tu choisis sa case. <b>Hexagones 4-3-4</b> : 11 cases par camp, la rangée du milieu est décalée d’une demi-case ; chaque case touche jusqu’à 6 voisines, et un héros est protégé par un allié placé devant lui en diagonale. Le plateau étant plus petit, les zones y portent une case de moins. Sur la grille, la main se replie dans l’onglet du bas : touche-le pour la montrer ou la cacher.', '<b>Mêlée</b> : seuls les héros <b>exposés</b> (personne devant eux dans leur colonne) peuvent frapper ou être frappés au contact. La mêlée ne touche qu’au contact : le héros exposé de sa colonne ou d’une colonne voisine. Les <b>jets</b> (boulon, rivet, pavé, grêlon, éclat de glace) portent à <b>2 cases</b> (on compte les héros entre les deux, pas les cases vides). Les tirs, rayons et sorts portent partout. Les <b>charges</b> foncent en première ligne sur n’importe quel héros exposé. La Garde protège ceux qui sont à portée. <b>Distance</b> : vise n’importe qui.', '<b>Se déplacer</b> : seuls les héros avec Célérité avancent d’une case (haut, bas, gauche, droite) une fois par tour, gratuitement. <b>Être déplacé</b> : un gardien qui frappe en mêlée <b>repousse</b> sa cible d’une rangée ; une attaque Psy à distance l’<b>attire</b> d’une rangée. <b>Éclats</b> : touchent les cases voisines.', '<b>Attaques de zone</b> : tu choisis le point d’impact. Selon l’attaque, la zone touche les héros à <b>1, 2 ou 3 cases</b> de ce point (en comptant les pas en haut, en bas, à gauche, à droite), ou toute la <b>ligne droite</b> de la colonne visée, de l’avant à l’arrière, ou en <b>chaîne</b> : comme un courant, elle part de la cible et saute à chaque héros adverse collé à elle (haut, bas, gauche, droite), puis aux suivants ; une case vide l’arrête. Les attaques des héros visent toujours un héros.', '<b>Bond</b> (héros Néon) : saute sur n’importe quelle case libre de ton terrain, une fois par tour, gratuitement.', '<b>Objets lancés</b> : un objet qui frappe tous les héros adverses se lance sur une case en face, vide ou occupée. Il touche les héros à 1 case de l’impact (coût 3 ou moins), 2 cases (coût 4-5) ou 3 cases (coût 6 et plus) : lancé au milieu, un gros objet couvre tout le terrain. Les objets qui explosent (Bidon d’Essence, Onde de Choc, Bobine Tesla, Napalm, Frappe Orbitale) frappent moins fort en s’éloignant de l’impact : 70 % à 1 case, 45 % à 2. Pluies, tempêtes et vagues frappent pareil partout.', '<b>Combats éclair</b> : sur le plateau, les chefs ont moins de PV, les coups font +40 % et on démarre avec 3 Énergie. À partir du tour 6, la <b>Surtension</b> ronge les chefs à chaque fin de tour, de plus en plus fort : une partie dure environ 3 minutes.', '<b>Tactiques de placement</b> : <b>Flanc</b>, frapper en mêlée un héros d’une autre colonne fait +20 % et ne subit que la moitié de la riposte. <b>Élan</b>, un cogneur qui s’est déplacé ce tour frappe +15 %. <b>Perchoir</b>, un tireur au dernier rang tire +15 %. <b>Formation serrée</b>, un héros collé à 2 alliés ou plus encaisse −15 % (mais les zones et les chaînes l’adorent). <b>Interposition</b>, un gardien collé à un allié visé à distance prend 30 % des dégâts à sa place. <b>Brèche</b>, un héros au premier rang dont la colonne d’en face est vide peut frapper le chef adverse en mêlée (dégâts −40 %).', '<b>Identités de faction sur le plateau</b> : <b>Survitesse</b> (Foudre) se déplace de 2 cases, mais encaisse +15 %. <b>Rempart</b> (Acier) encaisse −20 % au premier rang. <b>Halo</b> (Ordre de l’Aube) soigne en fin de tour les alliés collés. <b>Mur de glace</b> (Front Polaire) donne de l’Armure à l’allié juste derrière, mais la glace est cassante : +20 % de dégâts subis. <b>Instinct de meute</b> : chaque allié de la Meute collé rend un loup +1,5 % plus féroce. <b>Éclat</b> (Néon) frappe +50 % après un Bond. <b>Reflets</b> (Néon) : −30 % de dégâts subis à distance. <b>Ligne de mire</b> (Néon, Psy) : +20 % à distance sur la colonne d’en face. <b>Propagation</b> : un héros qui brûle fort (4+) transmet la moitié de sa Brûlure à ses alliés collés.'])}
    ${sec('4. Ton chef et son pouvoir', [`Le pouvoir de ton chef coûte ${POWER_COST} Énergie (moins avec certains artéfacts) et s’utilise une fois par manche. En combat simultané, ton chef le lance tout seul quand il vaut le coup, avec l’Énergie qui reste après tes cartes : touche son bouton pour le lire. Il progresse jusqu’au niveau 3 grâce aux quêtes de faction.`])}
    ${sec('5. La Surcharge d’équipe', [`Une jauge, sous ton chef, se remplit pendant le combat : <b>+${SG.mv}</b> par attaque de tes héros, <b>+${SG.ko}</b> par héros adverse mis K.O., <b>+${SG.lost}</b> quand tu perds un héros, et <b>+${SG.e}</b> par point d’Énergie non dépensé à la fin de ton tour.`, 'À 100 %, le super-pouvoir de ton équipe se libère : gratuit, sans cible, puis la jauge repart de zéro. En combat simultané, il part tout seul quand il vaut le coup ; en duel en ligne, touche la jauge deux fois. Celle de l’adversaire est visible sous son chef.', 'Le super-pouvoir dépend de la faction de ton chef (ou de la faction la plus présente dans le deck) :'])}
    <div class="surges">${PLAYABLE.concat(['neutre']).filter(f => SURGES[f] && FACTIONS[f]).map(f => `<div style="--sc:${FACTIONS[f].c}"><b>${SURGES[f].n}</b><small>${FACTIONS[f].n}</small><br>${SURGES[f].text(k)}</div>`).join('')}</div>
    ${sec('6. Types', ['Chaque type est fort contre deux autres : +50 % de dégâts, et −25 % dans l’autre sens. Une attaque du même type que son héros gagne +20 % (affinité).'])}
    ${sec('7. Fin du combat', [`Le combat s’arrête à la fin de sa dernière manche (${RMAX} en général, 5 à 7 selon le terrain) : la jauge de dégâts du chef adverse la plus remplie gagne. En Otage ou en Mission, ces règles-là peuvent finir le combat avant.`, 'Deck vide : chaque pioche manquée remplit un peu la jauge de ton chef, de plus en plus fort.', 'En duel en ligne, le joueur qui commence en second reçoit une carte de plus et +1 Énergie à ses deux premiers tours.'])}
    ${sec('8. Progression', ['Tes héros gagnent de l’expérience à chaque combat, jusqu’au niveau 50. Chaque héros a une attaque simple gratuite et un pouvoir, qui gagne un palier aux niveaux 10, 25 et 50 (les Soutiens n’ont que leur pouvoir).', 'Ta collection garde <b>une seule carte</b> de chaque héros ou objet, et un deck ne contient qu’une fois chaque carte.', `Un héros déjà obtenu, tiré à nouveau dans un booster, donne des <b>éclats du héros</b> (${HS_MUL} fois sa valeur en Volts) : ils ne servent qu’à l’entraîner, lui, et partent avant tes Volts. Un objet déjà obtenu donne des Volts.`])}
    ${sec('9. Patrouille de nuit', ['Un mode à part : trois quartiers, une carte à embranchements, un boss au bout de chacun. Tu pars avec un petit deck de 10 cartes et tu choisis une carte après chaque victoire. Ta collection ne compte pas : tout le monde part à égalité.', 'Les PV de ton chef se gardent d’un combat à l’autre, et une défaite termine la patrouille. Planques, marchands et événements t’aident à tenir. Les élites et les boss donnent des <b>implants</b>, des bonus qui se cumulent jusqu’à la fin de la run.', 'Chaque patrouille, même perdue, rapporte de la <b>Réputation</b> (nouveaux implants) et des Volts. Réussir une patrouille débloque le niveau d’<b>Alerte</b> suivant, jusqu’à 10. La <b>Patrouille du jour</b> est la même pour tout le monde, un essai par jour, avec un classement.'])}
    ${typeof SIM_T !== 'undefined' ? sec('10. Combat simultané', ['Tous les combats contre l’IA se jouent en simultané : chaque manche, les deux camps reçoivent leur Énergie et piochent, puis placent leurs cartes en secret avant la fin du chrono (40 s, puis 60, 80 et 90 s). Touche « Prêt » quand tes cartes sont posées ; la flèche ↶ reprend la dernière carte posée.', 'Tes héros (attaques, et déplacements pour ceux qui ont Célérité ou le Bond des Néon), ton pouvoir de chef et ta Surcharge agissent ensuite tout seuls. Pendant la pose, chaque héros porte son numéro de passage ; sa cible porte le même numéro et les dégâts prévus (en pointillé : à la manche suivante, pour un héros qui vient d’arriver). Survole une case, ou glisse la carte dessus, pour voir qui le héros visera depuis là. Tout se joue dans cet ordre : les héros posés arrivent, puis Surcharge, pouvoirs et objets agissent, puis <b>tous les déplacements</b> (Célérité, Bond, Télékinésie), puis les héros attaquent <b>par ordre de Vitesse</b>, du plus rapide au plus lent. Un héros qui change de case esquive le coup prévu sur lui. La Vitesse (de 1 à 12) est sur chaque héros ; Survolté donne +2, Gelé −2. Un héros avec Célérité attaque dès sa manche d’arrivée.', 'Si un héros adverse s’est interposé, il intercepte le coup. Si la cible est déjà K.O. ou si le héros tombe avant d’agir, l’action est perdue. Aucune carte posée pendant les deux premières manches : défaite.']) : ''}
    ${typeof VIC !== 'undefined' ? sec('11. Conditions de victoire', ['Dans Duel contre l’IA, la ligne « Victoire » change la façon de gagner. Le chef K.O. fait toujours gagner, et à la fin des manches, les dégâts au chef décident.', `<b>Otage</b> : ${VIC.hos.d} Un héros placé devant lui, dans sa colonne, le couvre.`, `<b>Mission</b> : ${VIC.mis.d} Exemples : mettre K.O. 3 héros, déclencher ta Surcharge, finir une manche avec 4 héros sur le terrain. La pastille en haut de l’écran montre ton avancement.`]) : ''}
    <h3 class="sub">Forces et faiblesses</h3>
    <div class="tytable">${ty.map(t => `<div class="tyrow">${tyChip(t)}<span class="arrow">bat</span>${TYPES[t].beats.map(tyChip).join('')}<span class="arrow">craint</span>${weakTo(t).map(tyChip).join('')}</div>`).join('')}</div>
    <p class="muted">Le type Neutre n’a ni force ni faiblesse.</p>
    <h3 class="sub">Lexique</h3>
    <dl class="gloss">${GLOSS.map(g => `<dt>${g[0]}</dt><dd>${g[1]}</dd>`).join('')}${Object.values(KW).map(k => `<dt>${icon(k[2])}${k[0]}</dt><dd>${k[1]}</dd>`).join('')}${Object.values(STATUS).map(s => `<dt>${icon(s[2])}${s[0]}</dt><dd>${s[1]}</dd>`).join('')}<dt>Un seul statut</dt><dd>Un héros ne porte qu’un statut négatif à la fois parmi Tourment, Brûlure, Gelé, Brisé : un nouveau remplace l’ancien, le même s’additionne. Seul le Sonné se cumule avec les autres.</dd></dl></div>`;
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
    openModal(`${mhead('Reprendre cette partie ?')}<p><b>${esc(o.name || 'Recrue')}</b> · ${FACTIONS[o.fac].n} · ${Object.keys(o.done || {}).length} combats d’histoire gagnés.</p>
      <p>La partie de cet appareil sera remplacée.</p><div class="row"><button class="btn primary" data-act="cloudapply">Reprendre</button><button class="btn alt" data-act="cloud">Annuler</button></div>`, true);
  },
  cloudapply: () => {
    if (!PENDING) return;
    const p = PENDING; PENDING = null;
    applySave(p.o, p.g ? { g: 1 } : { c: p.c });
    SFX.on = META.sfx !== false; toast('Partie récupérée !'); go('hub');
    if (p.g) cloudPush();
  },
  gkeep: async () => { PENDING = null; META.g = 1; save(); clearTimeout(CLOUD_T); const ok = await cloudPush(); openModal(cloudHTML(ok ? 'La partie de cet appareil est maintenant sur ton compte.' : 'Échec : pas de réseau ?'), true); },
  glogin: async () => {
    openModal(cloudHTML('Connexion…'), true);
    let u = null, r = null;
    try { u = await window.SC_CLOUD.gSignIn(); } catch (e) {
      const c = (e && e.code) || '';
      openModal(cloudHTML(/popup-closed|cancelled/.test(c) ? 'Connexion annulée.' : /unauthorized-domain|operation-not-allowed|configuration/.test(c) ? 'La connexion Google n’est pas encore activée pour ce site.' : 'Connexion impossible. Vérifie ta connexion et réessaie.'), true); return;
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
    openModal(`${mhead('Deux parties trouvées')}<p>Ton compte contient déjà une partie : <b>${esc(o.name || 'Recrue')}</b> · ${FACTIONS[o.fac].n} · ${Object.keys(o.done || {}).length} combats d’histoire gagnés.</p>
      <p>Cet appareil a la sienne : <b>${esc(META.name || 'Recrue')}</b> · ${FACTIONS[META.fac].n} · ${Object.keys(META.done || {}).length} combats gagnés. Laquelle gardes-tu ? L’autre sera remplacée.</p>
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
  skin: el => { const id = el.dataset.id, k = +el.dataset.k; if (!CARDS[id] || !SKINS_ALT[k] || hlv(id) < SKINS_ALT[k].lv) return; META.skin[id] = k; save(); SFX.play('buff'); draw(); openModal(sheetHTML(id)); },
  train: el => {
    // Un appui dépense le plus de Volts possible : jusqu'au niveau max, en multiples de TRAIN_MUL (1 point d'XP).
    const id = el.dataset.id, h = META.hl[id];
    if (!h || h.lv >= MAX_LV) return;
    const purse = META.sh + heroSh(id), cost = Math.min(trainCost(id, MAX_LV).cost, Math.floor(purse / TRAIN_MUL) * TRAIN_MUL);
    if (cost <= 0) return;
    const own = Math.min(heroSh(id), cost), from = h.lv;
    // Les éclats du héros partent en premier, les Volts complètent.
    h.hs = heroSh(id) - own; if (!h.hs) delete h.hs;
    META.sh -= cost - own;
    const up = addXp(id, cost / TRAIN_MUL);
    save(); SFX.play('buff'); draw(); openModal(sheetHTML(id));
    toast(up && up.to > from ? `${CARDS[id].name} : niveau ${up.to} (+${up.to - from}) · ${cost} Volts` : `${CARDS[id].name} : +${cost / TRAIN_MUL} XP · ${cost} Volts`);
    if (up && up.learned.length) toast(`${CARDS[id].name} apprend ${up.learned.map(m => MOVES[m].n).join(', ')} !`);
    if (up && up.pw) toast(`${CARDS[id].pwn} s’améliore : ${CARDS[id].pwu[up.pw - 1]} !`);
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
  deckauto: el => { const f = el.dataset.f, d = autoFill(f, true); if (d.length < DECK_SIZE) { toast('Pas assez de cartes jouables pour un deck complet.'); return; } META.decks[f] = d; save(); SFX.play('buff'); toast(`Deck auto construit : ${d.filter(id => CARDS[id].type === 'hero').length} héros, coût moyen ${(d.reduce((s, id) => s + CARDS[id].cost, 0) / d.length).toFixed(1)}.`); draw(); },
  deckreset: el => { const f = el.dataset.f; META.decks[f] = STARTER[f].slice(); save(); toast('Deck de base rétabli.'); draw(); },
  claim: el => {
    const id = el.dataset.id;
    if (id === 'daily') { const d = daily(); if (d.c || d.w < DAILY.g) return; d.c = 1; META.sh += DAILY.sh; toast(`+${DAILY.sh} Volts`); }
    else {
      const q = QUESTS.find(x => x.id === id);
      if (!q || META.claimed[id] || qval(q) < q.g) return;
      META.claimed[id] = 1; META.sh += q.sh || 0; META.bo += q.b || 0;
      if (q.plv) { META.plv[q.plv] = Math.min(3, plvOf(q.plv) + 1); toast(`${POWERS[CHEFS[q.plv].pw].n} passe au niveau ${META.plv[q.plv]} !`); }
      else toast('Récompense récupérée !');
    }
    save(); SFX.play('coin'); draw();
  },
  seasonclaim: () => {
    const S = SEASONS[seasonIdx()];
    if (META.seas[S.key]) return;
    META.seas[S.key] = 1; S.cards.forEach(grant); save(); SFX.play('ult'); toast('Les cartes de la saison rejoignent ta collection !'); draw();
  },
  openb: el => { const n = Math.max(1, +el.dataset.n || 1); if (META.bo < n) return; PULL = openBoosters(n); SFX.play('ult'); draw(); { const f = Math.max(0, ...PULL.flat().map(p => p.fin || 0)); if (f) setTimeout(() => splash(['', 'Hors-cadre !', 'Variante !', 'Variante hors-cadre !'][f], ['', '#2bc3ff', '#ff4fd8', '#ffd21f'][f]), 700); } },
  buyb: el => { const n = Math.max(1, +el.dataset.n || 1); if (META.sh < BOOSTER_PRICE * n) return; META.sh -= BOOSTER_PRICE * n; META.bo += n; save(); SFX.play('coin'); draw(); },
  duai: el => { DU.ai = el.dataset.f; draw(); },
  dulvl: el => { DU.lvl = +el.dataset.f; draw(); },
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
