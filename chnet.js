'use strict';
/* Surcharge — duels du mode Charge (v165) : à deux sur le même appareil, et en ligne.
   En ligne, deux façons de trouver un adversaire : un code à 4 caractères, ou un joueur au hasard (salon d'attente CN_LOBBY,
   où chacun annonce qu'il cherche ; le plus petit identifiant propose une partie, l'autre accepte, et les deux se retrouvent
   dans le salon « sc-<code> »). L'hôte y prépare la partie (decks mélangés, terrain, graine du hasard) et l'envoie.
   À chaque manche, chacun envoie son plan quand il a fini ; chacun rejoue les deux plans de la même façon (même graine).
   Après chaque manche, l'hôte envoie l'état obtenu : l'invité le reprend s'il diffère.
   Un message peut se perdre : chacun est numéroté et renvoyé tant qu'il n'est pas accusé.
   Les données reçues viennent d'un autre navigateur : elles sont vérifiées avant usage et jamais insérées comme balisage. */
const CN_V = 245, CN_LOBBY = 'sc-lob1', CN_LOBBY2 = 'sc-lob2';   // CN_V : à monter quand les règles du mode Charge changent (deux versions ne calculeraient pas la même partie). CN_LOBBY2 : coopération (v212)
const CN = { on: false };
const cnRid = () => Math.random().toString(36).slice(2, 10);
const cnCode = () => { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)]; return c; };
function cnReset() {
  if (CN.timer) clearInterval(CN.timer);
  (CN.offs || []).forEach(f => { try { if (typeof f === 'function') f(); } catch (e) {} });
  [CN.room, CN.lobby].forEach(r => { if (r) { try { r.leave(); } catch (e) {} } });
  for (const k in CN) delete CN[k];
  CN.on = false;
}
function cnEmit(room, m) { if (!room) return; try { const p = room.emit('duel', m); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
const cnLEmit = m => cnEmit(CN.lobby, Object.assign({ id: CN.id, v: CN_V }, m));
/* Message important : numéroté, renvoyé à chaque battement tant que l'autre ne l'a pas accusé. */
function cnSend(m) { m.q = ++CN.seq; m.id = CN.id; CN.out.push(m); cnEmit(CN.room, m); }

/* ---------- Fenêtre d'attente ---------- */
function cnModal() {
  const st = CN.status, code = (CN.code || '').toUpperCase(), s = Math.floor((Date.now() - (CN.t0 || Date.now())) / 1000), co = CN.co, w = co ? 'coéquipier' : 'adversaire';
  const body = st === 'wait' ? `<p>Donne ce code à ton ${w} :</p><div class="bigcode">${code}</div><p class="muted">En attente de son arrivée… Reste sur cet écran.</p>`
    : st === 'join' ? `<p>Recherche de la partie <b>${code}</b>…</p><p class="muted">L’hôte doit avoir créé la partie et attendre sur son écran.</p>`
      : st === 'seek' ? `<p>Recherche d’un ${w}… <b class="cn-s">${s}</b> s</p><p class="muted cn-hint">${s >= 20 ? (co ? 'Personne pour l’instant. Tu peux attendre encore.' : 'Personne pour l’instant. Tu peux attendre encore, ou jouer contre l’IA.') : `Un joueur qui cherche aussi un ${w} en ce moment.`}</p>
          ${co ? '' : '<div class="row center"><button class="btn small" data-act="netai">Jouer contre l’IA</button></div>'}`
        : st === 'found' ? `<p><b>${co ? 'Coéquipier' : 'Adversaire'} trouvé !</b></p><p class="muted">Préparation de la partie…</p>`
          : st === 'err' ? `<p>${CN.err}</p>` : '<p>Connexion au salon…</p>';
  openModal(`<div class="mhead"><h2>${co ? 'Coopération en ligne' : 'Duel en ligne'}</h2><button class="btn small alt" data-act="netcancel">${st === 'err' ? 'Fermer' : 'Annuler'}</button></div>${body}`, true);
  MODAL.dataset.lock = '1';
}
function cnFail(e) {
  const code = e && (e.code || e.message) || '';
  const playing = CN.started;
  CN.status = 'err';
  CN.err = code === 'nolib' ? (ONLINE.web ? 'Le duel en ligne n’est pas encore configuré sur ce site (fichier firebase-config.js). Les duels contre l’IA restent disponibles.'
      : 'Le duel en ligne fonctionne dans la page publiée sur Claude, ouverte par une personne connectée et invitée avec le droit d’interagir, ou sur le site du jeu. Les duels contre l’IA restent disponibles partout.')
    : /not_permitted|not_granted|revoked/.test(code) ? 'Ton accès à cette page ne permet pas de jouer en ligne. Demande à son propriétaire de t’inviter avec le droit d’interagir.'
      : /offline|network/i.test(code) || navigator.onLine === false ? 'Pas de connexion Internet : le duel en ligne attendra ton retour en ligne.'
        : 'Connexion au salon impossible pour le moment. Réessaie dans un instant.';
  if (playing) { toast('Connexion perdue.'); return; }
  const err = CN.err;
  cnReset(); CN.status = 'err'; CN.err = err;
  cnModal();
}

/* ---------- Adversaire au hasard : le salon d'attente ---------- */
async function cnSeek(again, co) {
  cnReset();
  Object.assign(CN, { on: true, mode: 'seek', co: co ? 1 : 0, id: cnRid(), t0: again || Date.now(), status: 'seek', pend: null, matched: 0, offs: [] });
  const mine = CN.id;
  cnModal();
  try {
    const lib = await roomLib();
    if (CN.id !== mine) return;
    const room = await lib.join(co ? CN_LOBBY2 : CN_LOBBY, { keep: 1 });
    if (CN.id !== mine) { try { room.leave(); } catch (e) {} return; }
    CN.lobby = room;
    CN.offs.push(room.on('duel', cnLobbyMsg, cnFail));
    CN.timer = setInterval(cnTick, 1500); cnTick();
  } catch (e) { if (CN.id === mine) cnFail(e); }
}
function cnLobbyMsg(msg) {
  if (!CN.on || CN.mode !== 'seek' || !msg || msg.sameTab) return;
  const d = msg.data;
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || d.id.length > 16 || d.id === CN.id || d.v !== CN_V || CN.matched) return;
  if (d.t === 'seek') {
    if (CN.id > d.id || (CN.pend && Date.now() - CN.pend.t < 4000)) return;   // le plus petit identifiant propose, à un seul joueur à la fois
    CN.pend = { to: d.id, code: cnCode(), t: Date.now() };
    cnLEmit({ t: 'offer', to: d.id, code: CN.pend.code });
  } else if (d.t === 'offer' && d.to === CN.id && typeof d.code === 'string' && /^[a-z0-9]{4}$/.test(d.code)) {
    CN.matched = 1; CN.status = 'found'; cnModal();
    const code = d.code, to = d.id, t0 = CN.t0;
    cnLEmit({ t: 'acc', to, code }); setTimeout(() => { if (CN.mode === 'seek') cnLEmit({ t: 'acc', to, code }); }, 400);
    setTimeout(() => { if (CN.mode === 'seek' && CN.matched) cnOpen(code, false, t0, CN.co); }, 900);
  } else if (d.t === 'acc' && d.to === CN.id && CN.pend && d.id === CN.pend.to && d.code === CN.pend.code) {
    CN.matched = 1; cnOpen(d.code, true, CN.t0, CN.co);
  }
}

/* ---------- Le salon de la partie ---------- */
async function cnOpen(code, host, rnd, co) {
  cnReset();
  Object.assign(CN, { on: true, mode: 'game', co: co ? 1 : 0, host, code, rnd: rnd || 0, id: cnRid(), t0: Date.now(), seq: 0, out: [], got: {}, early: {}, opp: '', started: false, offs: [], status: rnd ? 'found' : 'conn' });
  const mine = CN.id;
  cnModal();
  try {
    const lib = await roomLib();
    if (CN.id !== mine) return;
    const room = await lib.join('sc-' + code);
    if (CN.id !== mine) { try { room.leave(); } catch (e) {} return; }
    CN.room = room;
    CN.offs.push(room.on('duel', cnMsg, cnFail));
    if (typeof room.onConnection === 'function') CN.offs.push(room.onConnection(ok => { if (CN.id === mine && CN.started && !ok) toast('Connexion perdue, nouvelle tentative…'); }, () => {}));
    CN.timer = setInterval(cnTick, 1500);
    if (!rnd) { CN.status = host ? 'wait' : 'join'; cnModal(); }
    cnTick();
  } catch (e) { if (CN.id === mine) cnFail(e); }
}
function cnHello() {
  const f = META.fac;
  return { t: 'hello', id: CN.id, v: CN_V, co: CN.co ? 1 : 0, n: myName(), f, d: deckOf(f).slice(), a: myAlt(deckOf(f)), rk: !CN.co && typeof rkWire === 'function' ? rkWire() : 0 };   // rk : ton rang (rangs.js)
}
const cnAway = () => CN.started && !!CN.rx && Date.now() - CN.rx > 25000;
function cnTick() {
  if (!CN.on) return;
  if (CN.mode === 'seek') {
    cnLEmit({ t: 'seek' });
    const el = MODAL.querySelector('.cn-s'); if (el) el.textContent = Math.floor((Date.now() - CN.t0) / 1000);
    const h = MODAL.querySelector('.cn-hint'); if (h && Date.now() - CN.t0 > 20000) h.textContent = 'Personne pour l’instant. Tu peux attendre encore, ou jouer contre l’IA.';
    return;
  }
  if (!CN.started) {
    if (CN.rnd && Date.now() - CN.t0 > 15000) { cnSeek(CN.rnd, CN.co); return; }   // l'adversaire trouvé n'est pas venu : on cherche à nouveau
    if (!CN.host) cnEmit(CN.room, cnHello());
    CN.out.forEach(m => cnEmit(CN.room, m));
    return;
  }
  if (CN.out.length) CN.out.forEach(m => cnEmit(CN.room, m));
  else cnEmit(CN.room, { t: 'p', id: CN.id });   // signe de vie
  if (CN.co) {   // coopération : une attente trop longue ne bloque pas la partie ; un coéquipier muet est parti
    const M = CHM;
    if (M && M.co && (M.stage === 'cwait' || M.stage === 'cend') && Date.now() - (M.cwT || 0) > 45000) coWake();
    if (cnAway()) coGone(`${M && M.co ? M.co.n : 'Ton coéquipier'} ne répond plus : son dernier score compte.`);
    return;
  }
  if (cnAway()) cnGone('Ton adversaire ne répond plus.');
}
function cnMsg(msg) {
  if (!CN.on || CN.mode !== 'game' || !msg || msg.sameTab) return;
  const d = msg.data;
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || d.id.length > 16 || d.id === CN.id) return;
  if (CN.opp && d.id !== CN.opp) return;   // partie à deux : les tiers sont ignorés
  if (CN.opp) CN.rx = Date.now();
  if (d.t === 'p') return;
  if (d.t === 'a') { CN.out = CN.out.filter(m => m.q !== d.q); return; }
  if (d.t === 'ver') { if (!CN.started) cnVer(); return; }
  if (d.t === 'bye') { if (CN.co) { const M = CHM; coGone(`${M && M.co ? M.co.n : 'Ton coéquipier'} a quitté la partie : son dernier score compte.`); } else cnGone('Ton adversaire a quitté le duel.'); return; }
  if (d.t === 'mode') { if (!CN.started && !CN.host) cnModeErr(); return; }
  if (d.t === 'hello') {
    if (!CN.host || CN.started) return;
    if (!!d.co !== !!CN.co) { cnEmit(CN.room, { t: 'mode', id: CN.id, co: CN.co ? 1 : 0 }); return; }   // un duel et une coopération ne se mélangent pas
    if (CN.co) coHostStart(d); else cnHostStart(d);
    return;
  }
  if (typeof d.q !== 'number') return;
  if ((d.t === 'start' || d.t === 'cstart') && d.to !== CN.id) return;   // un départ destiné à un autre invité
  cnEmit(CN.room, { t: 'a', id: CN.id, q: d.q });
  if (CN.got[d.q]) return;
  CN.got[d.q] = 1;
  try {
    if (d.t === 'start') cnGuestStart(d);
    else if (d.t === 'plan') cnGotPlan(d);
    else if (d.t === 'sync') cnGotSync(d);
    else if (d.t === 'cstart') coGuestStart(d);
    else if (d.t === 'cprog') coGotProg(d);
    else if (d.t === 'emo') cnGotEmo(d);
    else if (d.t === 'ms' && typeof msNet === 'function') msNet(d);   // mise « Surcharge » (mise.js)
  } catch (e) { delete CN.got[d.q]; }
}
/* ---------- v224 (demande de l'utilisateur) : réactions rapides en ligne ----------
   Des phrases toutes faites : on n'envoie que leur numéro, jamais de texte libre. Une réaction toutes les 3 s au plus ;
   chacun peut masquer celles qu'il reçoit (META.emoOff). Un ancien client ignore le message. */
const CN_EMO = ['Bien joué !', 'Joli coup !', 'Aïe !', 'Oups…', 'Tu ne passeras pas !', 'Ça chauffe !', 'Pas mal !', 'Merci !'];
const cnEmoOn = () => !!(CN.on && CN.started && CHM && (CHM.mode === 'net' || CHM.co) && CH && !CH.over);
function cnEmoShow(mine, k) {
  const M = CHM, S = CH, txt = CN_EMO[k]; if (!M || !S || CUR !== 'charge' || !txt) return;
  if (M.co) { toast(`${mine ? 'Toi' : M.co.n} : « ${txt} »`); return; }   // coopération : l'adversaire, c'est le boss
  const p = S.p[mine ? 0 : 1];
  chSayShow(mine ? 0 : 1, { n: mine ? 'Toi' : p.name, f: p.fac }, txt);
}
function cnGotEmo(d) {
  if (META.emoOff || !Number.isInteger(d.k) || d.k < 0 || d.k >= CN_EMO.length) return;
  const now = Date.now(); if (now - (CN.emoR || 0) < 1500) return;
  CN.emoR = now; cnEmoShow(false, d.k);
}
ACT.chemo = () => {
  if (!cnEmoOn()) return;
  SFX.play('click');
  openModal(`<h2 class="caption">Réactions</h2><div class="cn-emo">${CN_EMO.map((t, k) => `<button class="btn" data-act="chemosend" data-k="${k}">${esc(t)}</button>`).join('')}</div>
    <div class="row"><button class="btn small alt" data-act="chemomute">${META.emoOff ? 'Afficher les réactions reçues' : 'Masquer les réactions reçues'}</button><button class="btn primary" data-act="close">Fermer</button></div>`, true);
};
ACT.chemosend = el => {
  const k = +el.dataset.k; closeModal();
  if (!cnEmoOn() || !(k >= 0 && k < CN_EMO.length)) return;
  const now = Date.now(); if (now - (CN.emoT || 0) < 3000) { toast('Attends un peu avant la prochaine réaction'); return; }
  CN.emoT = now; cnSend({ t: 'emo', k }); cnEmoShow(true, k);
};
ACT.chemomute = () => { META.emoOff = META.emoOff ? 0 : 1; save(); closeModal(); toast(META.emoOff ? 'Réactions reçues masquées' : 'Réactions reçues affichées'); };
function cnVer() {
  const room = CN.room;
  if (CN.timer) clearInterval(CN.timer);
  if (room) { try { room.leave(); } catch (x) {} }
  CN.room = null; CN.on = false; CN.status = 'err';
  CN.err = `Ton ${CN.co ? 'coéquipier' : 'adversaire'} n’a pas la même version du jeu. Rechargez la page tous les deux, puis relancez la partie.`;
  cnModal();
}
/* Le code est celui d'un duel et on cherche une coopération (ou l'inverse). */
function cnModeErr() {
  const co = CN.co;
  cnReset(); CN.status = 'err'; CN.co = co;
  CN.err = co ? 'Ce code est celui d’un duel, pas d’une coopération. Rejoins-le depuis l’onglet En ligne.' : 'Ce code est celui d’une coopération. Rejoins-le depuis l’onglet Coopération.';
  cnModal();
}
/* Le camp d'un joueur, tel qu'annoncé par son navigateur : un deck complet et légal. */
function cnSide(d) {
  if (typeof d.f !== 'string' || !FACTIONS[d.f] || !Array.isArray(d.d) || d.d.length !== DECK_SIZE) throw new Error('deck');
  const n = {};
  d.d.forEach(id => {
    if (typeof id !== 'string' || !(id in CARDS) || CARDS[id].rar === 'T' || (CARDS[id].ex && CARDS[id].f !== d.f)) throw new Error('carte');
    n[id] = (n[id] || 0) + 1; if (n[id] > maxCopies(CARDS[id])) throw new Error('copies');
  });
  return { name: cleanName(d.n), fac: d.f, deck: d.d.slice(), alt: Array.isArray(d.a) ? d.a.filter(x => typeof x === 'string' && d.d.includes(x)) : [] };   // v307 : ses héros au pouvoir alternatif
}
const cnInfo = () => ({ kind: 'net', fac: META.fac, deck: deckOf(META.fac).slice(), oppLv: deckLv(META.fac), act: 2, title: 'Duel en ligne !', color: '#2196e8' });
const cnPack = S => { const T = JSON.parse(JSON.stringify(S)); delete T.cfg; T.fx = []; return T; };
function cnHostStart(d) {
  if (d.v !== CN_V) { cnEmit(CN.room, { t: 'ver', id: CN.id, v: CN_V }); cnVer(); return; }
  let g; try { g = cnSide(d); } catch (e) { return; }   // un bonjour invalide est ignoré
  CN.opp = d.id; CN.started = true; CN.rx = Date.now();
  const f = META.fac, S = chNew([{ name: myName(), fac: f, deck: deckOf(f).slice(), alt: myAlt(deckOf(f)) }, g]);
  cnSend({ t: 'start', to: d.id, v: CN_V, st: cnPack(S), rk: typeof rkWire === 'function' ? rkWire() : 0 });
  if (typeof rkStart === 'function') rkStart(d.rk);   // rangs en ligne (rangs.js) : partie classée ou non, rang de l'adversaire
  closeModal();
  chStart({ mode: 'net', me: 0, S, info: cnInfo() });
}
/* Une partie reçue de l'hôte : sa forme est vérifiée avant de s'en servir. */
function cnState(S) {
  const id = x => typeof x === 'string' && x in CARDS, num = x => typeof x === 'number' && isFinite(x);
  if (!S || typeof S !== 'object' || !Array.isArray(S.p) || S.p.length !== 2 || !num(S.r) || S.r < 1 || S.r > CH_ROUNDS || !num(S.seed) || !(S.terr in CH_TERR) || ![0, 1].includes(S.first)) throw new Error('st');
  ['done', 'pl', 'mn', 'sts'].forEach(k => { if (!Array.isArray(S[k]) || S[k].length !== 2) throw new Error('st'); });
  if (![S.evk, S.ev].every(k => k == null || k === '' || (typeof k === 'string' && Object.prototype.hasOwnProperty.call(CH_EV, k)))) throw new Error('st');   // v223 : l'événement de mi-partie
  S.p.forEach(p => {
    if (!p || typeof p.name !== 'string' || !FACTIONS[p.fac] || ![p.hand, p.deck, p.dead, p.b, p.acc, p.gain].every(Array.isArray) || p.b.length !== 11) throw new Error('st');
    if (![...p.hand, ...p.deck, ...p.dead].every(id) || !p.acc.every(num) || !num(p.nrg)) throw new Error('st');
    if (p.alt != null && !(Array.isArray(p.alt) && p.alt.every(id))) throw new Error('st');
    p.name = p.name.slice(0, 20);
    p.b.forEach(u => { if (u === null) return; if (typeof u !== 'object' || (u.sp ? !id(u.sp) : !(id(u.id) && num(u.f) && num(u.r) && Array.isArray(u.fx) && u.kw && typeof u.kw === 'object'))) throw new Error('st'); });
  });
  S.fx = []; delete S.cfg;
  return S;
}
function cnGuestStart(d) {
  if (CN.started || CN.host) return;
  if (d.v !== CN_V) { cnVer(); return; }
  const S = cnState(d.st);
  CN.opp = d.id; CN.started = true; CN.rx = Date.now();
  if (typeof rkStart === 'function') rkStart(d.rk);   // rangs en ligne (rangs.js)
  closeModal();
  chStart({ mode: 'net', me: 1, S, info: cnInfo() });
}
/* Le plan d'une manche : des coups simples ; la partie vérifie ensuite qu'ils sont permis. */
function cnPlanOk(pl) {
  if (!Array.isArray(pl) || pl.length > 20) throw new Error('plan');
  return pl.map(a => {
    const t = a && a.t;
    if (!a || typeof a !== 'object' || !Number.isInteger(t) || t < 0 || t > 10 || typeof a.id !== 'string' || !(a.id in CARDS)) throw new Error('plan');
    if (a.k === 'play') return { k: 'play', id: a.id, t };
    if (a.k === 'mv' && Number.isInteger(a.u) && Number.isInteger(a.f) && a.f >= 0 && a.f <= 10) return { k: 'mv', id: a.id, u: a.u, f: a.f, t };
    throw new Error('plan');
  });
}
function cnGotPlan(d) {
  const M = CHM; if (!M || M.mode !== 'net' || !Number.isInteger(d.r)) return;
  const pl = cnPlanOk(d.pl), o = 1 - M.v;
  if (d.r === M.S.r && M.stage === 'plan') {
    if (M.dn[o]) return;
    M.pl[o] = pl; M.dn[o] = 1;
    if (M.dn[M.v]) chReveal(); else chRedraw();
  } else if (d.r >= M.S.r) CN.early[d.r] = pl;   // il a fini avant que ta manche commence : gardé pour elle
}
/* Comparaison de deux états, quel que soit l'ordre de leurs champs (sans les effets à afficher). */
const cnCanon = (v, top) => Array.isArray(v) ? '[' + v.map(x => cnCanon(x)).join(',') + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined && !(top && (k === 'fx' || k === 'cfg' || k === 'depth'))).sort().map(k => JSON.stringify(k) + ':' + cnCanon(v[k])).join(',') + '}'
    : JSON.stringify(v === undefined ? null : v);
function cnGotSync(d) {
  const M = CHM; if (!M || M.mode !== 'net' || CN.host || !Number.isInteger(d.r)) return;
  const st = cnState(d.st);
  if (st.over) return;
  CN.sync = { r: d.r, st };
  if (M.S.r !== d.r || M.stage === 'rev') return;   // la révélation de l'invité n'est pas finie : il comparera au début de la manche
  if (cnCanon(M.S, 1) === cnCanon(st, 1)) return;
  M.S = st;
  if (M.stage === 'plan') { CHU.undo = []; CHU.pv = null; chPlanView(); toast('Partie remise d’accord avec ton adversaire.'); }
}
/* ---------- Ce que charge.js appelle pendant une partie en ligne ---------- */
function cnRound(M) {
  if (!CN.on) return;
  const r = M.S.r;
  if (!CN.host && CN.sync && CN.sync.r === r && cnCanon(M.S, 1) !== cnCanon(CN.sync.st, 1)) M.S = CN.sync.st;
  const e = CN.early && CN.early[r];
  if (e) { M.pl[1 - M.v] = e; M.dn[1 - M.v] = 1; delete CN.early[r]; }
}
function cnPlan(r, pl) { if (CN.on && CN.started) cnSend({ t: 'plan', r, pl }); }
function cnSync() { const M = CHM; if (CN.on && CN.started && CN.host && M) cnSend({ t: 'sync', r: M.S.r, st: cnPack(M.S) }); }
function cnBye() { if (CN.on && CN.room) { cnEmit(CN.room, { t: 'bye', id: CN.id }); cnEmit(CN.room, { t: 'bye', id: CN.id }); } setTimeout(cnReset, 300); }
function cnClose() { cnReset(); }
/* L'adversaire est parti (ou ne répond plus) : la partie est gagnée. */
function cnGone(msg) {
  const M = CHM, S = CH;
  if (!CN.started || !M || M.mode !== 'net' || !S || S.over || M.stage === 'done') { cnReset(); return; }
  toast(msg);
  M.q = null; M.stage = 'end'; CHU.busy = 0;
  S.over = 1; S.left = 1; S.win = 0;
  cnReset();
  chEndGame();
}

/* ---------- v212 (demande de l'utilisateur) : coopération en ligne, « deux fronts contre un boss » ----------
   L'hôte tire un boss de l'histoire et un terrain, et les envoie ; chacun lance alors sa partie contre ce boss (mode IA, sur son appareil).
   Après chaque manche, chacun envoie son score et celui du boss sur son terrain (cprog) ; charge.js s'en sert pour avancer ensemble et pour le total final. */
const coBosses = () => STORY.filter(s => s.boss && s.ch >= 2 && CHEFS[s.chef] && Array.isArray(s.deck));
const coMate = d => ({ n: cleanName(d.n) || 'Coéquipier', f: typeof d.f === 'string' && FACTIONS[d.f] ? d.f : 'neutre', rd: 0, a: 0, b: 0, over: 0, gone: 0 });
function coHostStart(d) {
  if (d.v !== CN_V) { cnEmit(CN.room, { t: 'ver', id: CN.id, v: CN_V }); cnVer(); return; }
  if (typeof d.n !== 'string' || typeof d.f !== 'string' || !FACTIONS[d.f]) return;   // un bonjour invalide est ignoré
  const L = coBosses(), s = L[Math.floor(Math.random() * L.length)], terr = pick(Object.keys(CH_TERR)), ev = pick(chEvKeys(terr));   // v223 : le même événement pour les deux
  if (!s) return;
  CN.opp = d.id; CN.started = true; CN.rx = Date.now();
  cnSend({ t: 'cstart', to: d.id, v: CN_V, b: s.id, terr, ev, n: myName(), f: META.fac });
  closeModal();
  coLaunch(s, terr, coMate(d), ev);
}
function coGuestStart(d) {
  if (CN.started || CN.host) return;
  if (d.v !== CN_V) { cnVer(); return; }
  const s = coBosses().find(x => x.id === d.b);
  if (!s || typeof d.terr !== 'string' || !(d.terr in CH_TERR) || typeof d.n !== 'string' || (d.ev != null && !(typeof d.ev === 'string' && Object.prototype.hasOwnProperty.call(CH_EV, d.ev)))) throw new Error('cstart');
  CN.opp = d.id; CN.started = true; CN.rx = Date.now();
  closeModal();
  coLaunch(s, d.terr, coMate(d), d.ev);
}
function coLaunch(s, terr, mate, ev) {
  const f = META.fac, ch = CHEFS[s.chef];
  startBattle({
    mode: 'ai', me: 0, terr, ev, co: mate,
    info: { kind: 'coop', fac: f, deck: deckOf(f).slice(), oppLv: s.lv, act: s.ch, title: ch.n + ' !', color: '#3ad07a' },
    sides: [mySide(f, false), { name: ch.n, chefId: s.chef, ai: 2, deck: s.deck.slice(), art: s.art || '', fb: '' }],
  });
}
/* Ce que charge.js appelle après chaque manche : ton score et celui du boss sur ton terrain. */
function coProg(S) {
  if (!CN.on || !CN.started || !CN.co) return;
  cnSend({ t: 'cprog', rd: S.over ? CH_ROUNDS : S.r - 1, a: chScore(S, 0), b: chScore(S, 1), over: S.over ? 1 : 0 });
}
function coGotProg(d) {
  const M = CHM, C = M && M.co; if (!C) return;
  const num = x => typeof x === 'number' && isFinite(x) && Math.abs(x) < 1e5;
  if (!Number.isInteger(d.rd) || d.rd < 0 || d.rd > CH_ROUNDS || !num(d.a) || !num(d.b) || d.rd < C.rd) return;
  Object.assign(C, { rd: d.rd, a: Math.round(d.a), b: Math.round(d.b), over: d.over ? 1 : 0 });
  coWake();
}
/* Le coéquipier est parti : tu finis seul, son dernier score compte. */
function coGone(msg) {
  const M = CHM;
  if (M && M.co && !M.co.gone) { M.co.gone = 1; toast(msg); }
  cnReset();
  coWake();
}
/* Fin de partie : le salon reste ouvert le temps que ton score final soit bien arrivé (10 s au plus). */
function coClose() {
  if (!CN.on || !CN.co) return;
  const mine = CN.id, t0 = Date.now();
  const k = setInterval(() => { if (CN.id !== mine || !CN.on) { clearInterval(k); return; } if (!(CN.out || []).length || Date.now() - t0 > 10000) { clearInterval(k); cnReset(); } }, 500);
}

/* ---------- Boutons de l'écran Duel ---------- */
Object.assign(ACT, {
  netrnd: () => { if (!needDeck(META.fac)) return; SFX.play('click'); cnSeek(); },
  nethost: () => { if (!needDeck(META.fac)) return; cnOpen(cnCode(), true); },
  netjoin: () => {
    if (!needDeck(META.fac)) return;
    const c = (($('#code') || {}).value || '').trim().toLowerCase();
    if (!/^[a-z0-9]{4}$/.test(c)) { toast('Entre le code à 4 caractères de la partie.'); return; }
    DU.code = c.toUpperCase();
    cnOpen(c, false);
  },
  coprnd: () => { if (!needDeck(META.fac)) return; SFX.play('click'); cnSeek(0, 1); },
  cophost: () => { if (!needDeck(META.fac)) return; cnOpen(cnCode(), true, 0, 1); },
  copjoin: () => {
    if (!needDeck(META.fac)) return;
    const c = (($('#ccode') || {}).value || '').trim().toLowerCase();
    if (!/^[a-z0-9]{4}$/.test(c)) { toast('Entre le code à 4 caractères de la partie.'); return; }
    DU.ccode = c.toUpperCase();
    cnOpen(c, false, 0, 1);
  },
  netcancel: () => { cnReset(); closeModal(); },
  netai: () => { cnReset(); closeModal(); ACT.playai(); },
  /* À deux sur le même appareil : le joueur 1 joue ta faction active, le joueur 2 celle choisie (avec ton deck de cette faction). */
  playlocal: () => {
    const f = META.fac, g = DU.p2;
    if (!needDeck(f) || !needDeck(g)) return;
    chStart({ mode: 'local', info: { kind: 'local', fac: f, deck: deckOf(f).slice(), oppLv: deckLv(g), act: 2, title: 'Duel à deux', color: '#ffd21f' },
      sides: [{ name: 'Joueur 1', fac: f, deck: deckOf(f).slice() }, { name: 'Joueur 2', fac: g, deck: deckOf(g).slice() }] });
  },
});
