'use strict';
/* Surcharge — rangs en ligne et leurs récompenses (demande de l'utilisateur).
   Les duels en ligne contre un adversaire au hasard sont « classés » : une victoire fait gagner des points de rang, une défaite en fait perdre
   (un abandon ou un départ compte comme une défaite). Sept paliers, de Recrue à Légende ; trois sont des paliers sûrs : une fois atteints,
   une défaite n'en fait plus descendre pendant la saison. La saison suit le mois du calendrier, comme les saisons de cartes :
   au changement de mois, une récompense de fin de saison selon le meilleur rang atteint, puis les points sont divisés par deux.
   Tout se calcule sur l'appareil (META.rk). Le classement en ligne (Firebase, ranks/<saison>/<compte Google>) est facultatif :
   sans lui, les rangs marchent pareil. Ce que les autres fichiers appellent : rkWire et rkStart (chnet.js, au début d'un duel en ligne),
   rkSettle (charge.js, chEndGame), rkChip (charge.js, avatars), rkResHTML (écran de fin), rkTile, rkBadge, rkDuelHTML (ui.js), rkBox (layout.js). */

/* Les paliers. p : seuil en points de rang ; loss : points perdus à une défaite ; floor : palier sûr ;
   rw : récompense la première fois que le palier est atteint dans la saison ; end : récompense de fin de saison (meilleur rang atteint). */
const RK_T = [
  { n: 'Recrue', p: 0, ic: 'mask', c: '#d8d2c4', loss: 0, rw: null, end: { sh: 30 } },
  { n: 'Vigile', p: 100, ic: 'eye', c: '#6df09a', loss: 10, rw: { sh: 40 }, end: { sh: 60 } },
  { n: 'Justicier', p: 250, ic: 'fist', c: '#5ab8ff', loss: 10, floor: 1, rw: { sh: 60, oh: 2 }, end: { sh: 100, oh: 3 } },
  { n: 'Protecteur', p: 450, ic: 'shield', c: '#c69cff', loss: 15, rw: { b: 1 }, end: { sh: 150, b: 1 } },
  { n: 'Champion', p: 700, ic: 'star', c: '#ffd21f', loss: 15, floor: 1, rw: { sh: 120, b: 1 }, end: { sh: 250, b: 2 } },
  { n: 'Titan', p: 1000, ic: 'burst', c: '#ff7a5a', loss: 20, rw: { sh: 150, oh: 5, b: 1 }, end: { sh: 350, b: 2, art: 'R' } },
  { n: 'Légende', p: 1400, ic: 'crown', c: '#b8f4ff', loss: 20, floor: 1, rw: { sh: 250, b: 2 }, end: { sh: 500, b: 3, art: 'E' } },
];
/* win : points d'une victoire ; streak : bonus dès la streakN-ième victoire d'affilée ; gap : points par palier d'écart avec l'adversaire
   (gapMax au plus) ; winMin : une victoire rapporte au moins ça ; close : écart au décompte d'une « défaite de justesse » (perte divisée par deux) ;
   cap : parties classées par jour contre un même adversaire ; code : les parties avec un code comptent-elles ? (non : elles sont amicales). */
const RK = { win: 25, streak: 10, streakN: 3, gap: 5, gapMax: 15, winMin: 10, close: 3, cap: 5, code: false, sess: Math.random().toString(36).slice(2, 10), cur: null, popped: 0 };

/* ---------- Saison, paliers ---------- */
const rkKey = () => monthKey(new Date());
const rkName = k => { const S = typeof SEASONS !== 'undefined' && SEASONS.find(s => s.key === k); return S ? S.n : monthName(k); };
const rkMonths = (a, b) => { const [y1, m1] = a.split('-').map(Number), [y2, m2] = b.split('-').map(Number); return Math.max(1, (y2 * 12 + m2) - (y1 * 12 + m1)); };
const rkEnd = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(); };   // minuit, le 1er du mois prochain
function rkTier(p) { let t = 0; RK_T.forEach((T, i) => { if (p >= T.p) t = i; }); return t; }
/* Le plus haut palier sûr atteint avec p points : une défaite ne fait pas redescendre en dessous. */
function rkFloor(p) { let f = 0; RK_T.forEach(T => { if (T.floor && p >= T.p) f = T.p; }); return f; }
const rkN = n => Math.round(n).toLocaleString('fr-FR');
const rkSgn = v => (v > 0 ? '+' + v : v < 0 ? '−' + -v : '0');
const rkPct = p => { const t = rkTier(p), nx = RK_T[t + 1]; return nx ? Math.round((p - RK_T[t].p) / (nx.p - RK_T[t].p) * 100) : 100; };
const rkRwText = rw => [rw.sh ? `${rw.sh} Volts` : '', rw.oh ? `${rw.oh} Ohms` : '', rw.b ? `${rw.b} booster${rw.b > 1 ? 's' : ''}` : '', rw.art ? `un artéfact ${RAR[rw.art].n.toLowerCase()}` : ''].filter(Boolean).join(' + ');
const rkRwHTML = rw => (rw ? [rw.sh ? `${icon('volt')}${rw.sh} Volts` : '', rw.oh ? `${ohmI()}${rw.oh} Ohms` : '', rw.b ? `${icon('cards')}${rw.b} booster${rw.b > 1 ? 's' : ''}` : '', rw.art ? `${icon('crown')}artéfact ${RAR[rw.art].n.toLowerCase()}` : ''].filter(Boolean).join(' ') : '<span class="muted">—</span>');

/* ---------- Sauvegarde : META.rk ----------
   s : saison en cours (« 2026-12 ») ; p : points de rang ; b : meilleur palier de la saison ; top : meilleur palier de toujours (titres) ;
   got : paliers dont la récompense est déjà versée cette saison ; n, w, st : parties classées, victoires, série de victoires en cours ;
   vs : parties classées du jour contre chaque adversaire ; pend : partie classée en cours (si elle ne finit pas, c'est une défaite) ;
   due : récompense de fin de saison à récupérer ; hist : saisons passées ; msg : message à montrer à l'accueil. */
function rkMeta() {
  let R = META.rk;
  if (!R || typeof R !== 'object' || Array.isArray(R)) R = META.rk = {};
  const int = (x, hi) => (Number.isFinite(+x) ? Math.max(0, Math.min(hi, Math.round(+x))) : 0), L = RK_T.length - 1;
  if (typeof R.s !== 'string' || !/^\d{4}-\d\d$/.test(R.s)) R.s = '';
  R.p = int(R.p, 1e6); R.b = int(R.b, L); R.top = Math.max(int(R.top, L), R.b);
  R.n = int(R.n, 1e6); R.w = int(R.w, 1e6); R.st = int(R.st, 1e6);
  if (!R.got || typeof R.got !== 'object') R.got = {};
  if (!R.vs || typeof R.vs !== 'object' || !R.vs.o || typeof R.vs.o !== 'object') R.vs = { d: '', o: {} };
  if (!Array.isArray(R.hist)) R.hist = [];
  if (R.pend && typeof R.pend !== 'object') R.pend = null;
  if (R.due && (typeof R.due !== 'object' || !RK_T[R.due.b])) R.due = null;
  return R;
}
/* Saison à jour : au changement de mois, la récompense de fin de saison attend d'être récupérée, et les points sont divisés par deux
   (une fois par mois écoulé). Une partie classée restée en suspens (application fermée, page rechargée) compte d'abord comme une défaite. */
function rkCheck() {
  const R = rkMeta(), k = rkKey();
  if (R.pend && R.pend.k !== RK.sess) {
    const x = rkApply(R, { res: 'quit', ot: -1, mul: R.pend.m });
    R.pend = null;
    R.msg = `Ta dernière partie classée s’est arrêtée avant la fin : elle compte comme une défaite${x.d ? ` (${rkSgn(x.d)} points de rang)` : ''}.`;
    save(); rkPush();
  }
  if (!R.s) { R.s = k; R.got = { 0: 1 }; return R; }   // première fois : rien à enregistrer tout de suite
  if (R.s >= k) return R;   // même mois (ou horloge de l'appareil reculée : la saison enregistrée reste)
  if (R.due) rkClaim(1);   // une ancienne récompense jamais récupérée : versée avant d'en préparer une autre
  if (R.n > 0) R.due = { s: R.s, b: R.b, n: R.n, w: R.w, p: R.p };
  R.hist.unshift({ s: R.s, b: R.b, p: R.p, n: R.n, w: R.w }); R.hist = R.hist.slice(0, 12);
  let p = R.p; for (let i = rkMonths(R.s, k); i > 0 && p > 0; i--) p = Math.floor(p / 10) * 5;   // moitié, arrondie à 5 près
  Object.assign(R, { s: k, p, b: rkTier(p), n: 0, w: 0, st: 0, got: {}, vs: { d: '', o: {} } });
  for (let i = 0; i <= R.b; i++) R.got[i] = 1;   // les paliers où la saison te place ne redonnent pas leur récompense
  save();
  return R;
}

/* ---------- Identité envoyée à l'adversaire : ton palier, et une empreinte de ta sauvegarde (jamais son code) ---------- */
function rkPid() {
  if (!/^[a-z0-9]{10}$/.test(META.pid || '')) { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; let c = ''; for (let j = 0; j < 10; j++) c += A[Math.floor(Math.random() * A.length)]; META.pid = c; }
  return META.pid;
}
const rkHash = () => hashStr('rk:' + rkPid()).toString(36);
/* Ce que chnet.js joint à son « bonjour » (invité) et au départ de la partie (hôte). */
function rkWire() { try { const R = rkCheck(); return { t: rkTier(R.p), h: rkHash() }; } catch (e) { return 0; } }
/* Début d'un duel en ligne (chnet.js) : o vient de l'autre navigateur, il est vérifié. La partie est classée, ou dit pourquoi elle ne l'est pas. */
function rkStart(o) {
  const R = rkCheck();
  if (R.pend) { rkApply(R, { res: 'quit', ot: -1, mul: R.pend.m }); R.pend = null; }   // une partie précédente jamais finie
  o = o && typeof o === 'object' ? o : {};
  const ot = Number.isInteger(o.t) && o.t >= 0 && o.t < RK_T.length ? o.t : -1, h = typeof o.h === 'string' && /^[a-z0-9]{1,13}$/.test(o.h) ? o.h : '';
  const vs = rkVs(R), why = !(typeof CN !== 'undefined' && CN.rnd) && !RK.code ? 'code' : h && h === rkHash() ? 'self' : h && (vs.o[h] || 0) >= RK.cap ? 'cap' : '';
  RK.cur = { ot, h, why };
  if (!why) R.pend = { s: R.s, ot, h, k: RK.sess, t: Date.now() };
  save();
}
function rkVs(R) { const d = today(); if (R.vs.d !== d) R.vs = { d, o: {} }; return R.vs; }
/* Fin d'un duel en ligne (charge.js, chEndGame) : les points de rang, et leur détail pour l'écran de fin (r.rk). */
function rkSettle(S, r) {
  const cur = RK.cur; RK.cur = null;
  if (!cur || !S || !r) return;
  const R = rkCheck();
  if (cur.why) { r.rk = { why: cur.why }; return; }
  if (!R.pend) return;   // déjà comptée ailleurs
  R.pend = null;
  const a = chScore(S, 0), b = chScore(S, 1), win = S.win != null ? S.win === 0 : a > b;
  const off = !!S.left && navigator.onLine === false;   // « adversaire parti » alors que c'est ta connexion qui est coupée : un départ
  const ms = r.ms || null, fold = !!ms && ms.fold >= 0;   // mise « Surcharge » (mise.js) : l'enjeu de la partie ; fold : un camp a lâché
  const res = S.forfeit || off ? 'quit' : win ? 'win' : a === b && !fold ? 'tie' : 'loss';
  const x = rkApply(R, { res, ot: cur.ot, close: !fold && Math.abs(a - b) <= RK.close, mul: ms ? ms.mul : 1 });
  if (off) x.off = 1;
  if (cur.h) { const vs = rkVs(R); vs.o[cur.h] = (vs.o[cur.h] || 0) + 1; }
  r.rk = x;
  save(); rkPush();
}
/* Applique un résultat à la saison en cours. res : 'win', 'loss', 'tie' ou 'quit' (abandon, départ) ; ot : palier de l'adversaire (-1 : inconnu). */
function rkApply(R, o) {
  const p0 = R.p, t0 = rkTier(p0), ot = o.ot, L = [];
  let d = 0;
  if (o.res === 'win') {
    R.w++; R.st++;
    d = RK.win; L.push(['Victoire', RK.win]);
    if (R.st >= RK.streakN) { d += RK.streak; L.push([`Série de ${R.st} victoires`, RK.streak]); }
    if (ot >= 0 && ot !== t0) {
      const g = ot > t0 ? Math.min(RK.gapMax, RK.gap * (ot - t0)) : Math.max(RK.winMin - d, -RK.gap * (t0 - ot));
      if (g) { d += g; L.push([g > 0 ? 'Adversaire mieux classé' : 'Adversaire moins bien classé', g]); }
    }
  } else if (o.res === 'tie') { R.st = 0; L.push(['Égalité', 0]); }
  else {
    R.st = 0;
    let l = RK_T[t0].loss;
    L.push([o.res === 'quit' ? 'Abandon ou départ' : 'Défaite', -l]);
    if (o.res === 'loss' && l && ot > t0) { const g = Math.min(l, RK.gap * (ot - t0)); l -= g; L.push(['Adversaire mieux classé', g]); }
    if (o.res === 'loss' && l && o.close) { const g = Math.floor(l / 2); l -= g; if (g) L.push(['Défaite de justesse', g]); }
    d = -l;
  }
  if ((o.mul === 2 || o.mul === 4) && d) { L.push([`Surcharge ×${o.mul}`, d * (o.mul - 1)]); d *= o.mul; }   // mise « Surcharge » (mise.js) : l'enjeu multiplie le gain comme la perte
  R.n++;
  let p1 = Math.max(0, p0 + d);
  const fl = rkFloor(p0);
  if (p1 < fl) { L.push([`Palier sûr : ${RK_T[rkTier(fl)].n}`, fl - p1]); p1 = fl; }
  R.p = p1;
  const t1 = rkTier(p1), up = [];
  for (let i = 1; i <= t1; i++) if (!R.got[i]) { R.got[i] = 1; up.push(i); if (RK_T[i].rw) rkGive(RK_T[i].rw); }   // récompense de palier : une fois par saison
  R.b = Math.max(R.b, t1); R.top = Math.max(R.top, t1);
  return { res: o.res, d: p1 - p0, p0, p1, t0, t1, L, up };
}
/* Verse une récompense ; renvoie le butin à montrer (artéfact). */
function rkGive(rw) {
  META.sh += rw.sh || 0; META.bo += rw.b || 0; META.ohm = (META.ohm || 0) + (rw.oh || 0);
  if (!rw.art || typeof artGive !== 'function' || typeof ARTS === 'undefined') return [];
  const ks = Object.keys(ARTS), miss = ks.filter(a => !(META.ark && META.ark[a + ':' + rw.art] > 0)), L = miss.length ? miss : ks;
  const c = artGive(L[Math.floor(Math.random() * L.length)], rw.art);
  return c ? [['art', c]] : [];
}
/* Récompense de fin de saison, une seule fois (quiet : versée sans fenêtre, quand une autre saison se termine avant qu'elle soit récupérée). */
function rkClaim(quiet) {
  const R = rkMeta(), D = R.due; if (!D) return;
  R.due = null;
  const rw = RK_T[D.b].end, loot = rkGive(rw);
  save();
  if (quiet) return;
  SFX.play('coin'); toast(`+${rkRwText(Object.assign({}, rw, { art: '' }))} !`);
  draw();
  if (loot.length && typeof showLoot === 'function') showLoot(loot, 'Récompense de saison !');
}

/* ---------- Classement en ligne (facultatif) : les joueurs connectés avec Google, saison par saison ---------- */
const RK_LB = { s: '', list: null, err: '' };
function rkPush() {
  if (typeof cloudOn !== 'function' || !cloudOn() || !META.g || !gUser() || !window.SC_CLOUD.rkPut) return;
  const R = rkMeta();
  window.SC_CLOUD.rkPut(R.s, { n: myName(), p: R.p, r: rkTier(R.p), f: META.fac }).then(() => { RK_LB.s = ''; }, () => {});
}
function rkLoadLb(s) {
  if (RK_LB.s === s && (RK_LB.list || RK_LB.err)) return;
  RK_LB.s = s; RK_LB.list = null; RK_LB.err = '';
  window.SC_CLOUD.rkTop(s).then(l => { RK_LB.list = l; }, () => { RK_LB.err = 'Classement indisponible pour l’instant.'; }).then(() => { if (CUR === 'rangs') draw(); });
}
function rkLbHTML(R) {
  if (!cloudOn() || !window.SC_CLOUD.rkTop) return '';
  rkLoadLb(R.s);
  const me = META.g && gUser() ? gUser().uid : '';
  const body = RK_LB.err ? `<p class="muted">${RK_LB.err}</p>` : !RK_LB.list ? '<p class="muted">Chargement du classement…</p>'
    : !RK_LB.list.length ? '<p class="muted">Personne n’est encore classé cette saison.</p>'
      : `<ol class="lb rk-lb">${RK_LB.list.map(x => `<li class="${x.id === me ? 'me' : ''}"><span>${esc(x.n)}</span><i style="--tc:${Object.prototype.hasOwnProperty.call(FACTIONS, x.f) ? FACTIONS[x.f].c : '#999'}"></i>${rkEm(clamp(Math.round(x.r) || 0, 0, RK_T.length - 1), 'xs')}<b>${rkN(x.p)}</b></li>`).join('')}</ol>`;
  return `<h3 class="sub">Classement de la saison</h3><div class="panel">${body}${me ? '' : '<p class="muted">Pour y apparaître, connecte-toi avec ton compte Google : touche Sauvegarde, sur l’accueil.</p>'}</div>`;
}

/* ---------- Affichage ---------- */
const rkEm = (t, cls) => { const T = RK_T[t]; return `<span class="rk-em t${t}${cls ? ' ' + cls : ''}" style="--rk:${T.c}" title="${T.n}">${icon(T.ic)}</span>`; };
const rkBadge = () => { try { return rkCheck().due ? 1 : 0; } catch (e) { return 0; } };
/* Tuile de l'écran Récompenses. */
function rkTile() { const R = rkCheck(), t = rkTier(R.p); return hubTile('rangs', 'up', 'Rangs', `${RK_T[t].n} · ${rkN(R.p)} points`, R.due ? 1 : ''); }
/* Encadré de l'accueil sur ordinateur. */
function rkBox() {
  const R = rkCheck(), t = rkTier(R.p), nx = RK_T[t + 1];
  return `<div class="hd-box rk-box"><h3>Rang<small>${esc(rkName(R.s))}</small></h3><p>${rkEm(t, 'sm')}<b>${RK_T[t].n}</b> · ${rkN(R.p)} points${nx ? `, ${rkN(nx.p - R.p)} avant ${nx.n}` : ''}.</p><button class="btn small${R.due ? ' primary' : ''}" data-act="go" data-to="rangs">${R.due ? 'Récompense de saison' : 'Voir les rangs'}</button></div>`;
}
/* Onglet En ligne de l'écran Duel. */
function rkDuelHTML() {
  const R = rkCheck(), t = rkTier(R.p);
  return `<button class="rk-duel" data-act="go" data-to="rangs">${rkEm(t)}<span class="rk-dt"><b>${RK_T[t].n} · ${rkN(R.p)} points</b><small>« Adversaire au hasard » : partie classée.${RK.code ? '' : ' Avec un code : partie amicale.'}</small></span></button>`;
}
/* Pastille de rang sur l'avatar de chaque joueur, en duel en ligne (charge.js, chAvHTML). pi : 0 toi, 1 l'adversaire. */
function rkChip(pi) {
  if (typeof CHM === 'undefined' || !CHM || CHM.mode !== 'net' || !RK.cur) return '';
  const t = pi ? RK.cur.ot : rkTier(rkMeta().p);
  if (!(t >= 0)) return '';
  return `<button class="rk-chip" style="--rk:${RK_T[t].c}" data-act="rkchip" data-s="${pi ? 1 : 0}" aria-label="Rang : ${RK_T[t].n}" title="${RK_T[t].n}">${icon(RK_T[t].ic)}</button>`;
}
ACT.rkchip = el => {
  const c = RK.cur, pi = +el.dataset.s, t = pi ? (c ? c.ot : -1) : rkTier(rkMeta().p); if (!(t >= 0)) return;
  SFX.play('click');
  toast(`${pi ? (CH && CH.p[1] ? CH.p[1].name : 'Ton adversaire') : 'Toi'} : rang ${RK_T[t].n}${pi ? '' : c && c.why ? (c.why === 'code' ? ' · partie amicale' : ' · partie non classée') : ' · partie classée'}`);
};
/* Panneau de l'écran de fin. */
const RK_WHY = {
  code: ['Partie amicale', 'Partie avec un code : ton rang ne bouge pas. Pour une partie classée : « Adversaire au hasard ».'],
  self: ['Partie non classée', 'Ton adversaire joue avec la même sauvegarde que toi : ton rang ne bouge pas.'],
  cap: ['Partie non classée', `Déjà ${RK.cap} parties classées contre ce joueur aujourd’hui : ton rang ne bouge pas.`],
};
function rkResHTML(x) {
  if (!x) return '';
  if (x.why) { const W = RK_WHY[x.why] || RK_WHY.code; return `<div class="panel rk-res"><h3>${icon('up')} ${W[0]}</h3><p>${W[1]}</p></div>`; }
  const T = RK_T[x.t1], nx = RK_T[x.t1 + 1];
  return `<div class="panel rk-res" style="--rk:${T.c}"><h3>${icon('up')} Partie classée</h3>
    ${x.off ? '<p class="muted">Ta connexion était coupée à la fin : pour le rang, la partie compte comme un départ.</p>' : ''}
    <table>${x.L.map(([n, v]) => `<tr><td>${n}</td><td>${rkSgn(v)}</td></tr>`).join('')}<tr class="tot"><td>Points de rang</td><td>${rkSgn(x.d)}</td></tr></table>
    <div class="rk-now">${rkEm(x.t1)}<div class="rk-nt"><b>${T.n} · ${rkN(x.p1)} points</b><span class="track"><i style="width:${rkPct(x.p1)}%"></i></span><small>${nx ? `Encore ${rkN(nx.p - x.p1)} points avant ${nx.n}` : 'Le rang le plus haut'}</small></div></div>
    ${x.up.map(i => `<p class="rk-up">${rkEm(i, 'sm')}<span>Nouveau rang : <b>${RK_T[i].n}</b> !${RK_T[i].rw ? `<br>Récompense : ${rkRwHTML(RK_T[i].rw)}` : ''}</span></p>`).join('')}
    ${x.t1 < x.t0 ? `<p class="muted">Tu redescends au rang ${T.n}.</p>` : ''}
  </div>`;
}

/* ---------- Écran Rangs ---------- */
SCR.rangs = el => {
  const R = rkCheck(), t = rkTier(R.p), T = RK_T[t], nx = RK_T[t + 1];
  const due = R.due ? `<div class="panel rk-due" style="--rk:${RK_T[R.due.b].c}">${rkEm(R.due.b, 'big')}<div><h3>Fin de la saison ${esc(rkName(R.due.s))}</h3>
      <p>Ton meilleur rang : <b>${RK_T[R.due.b].n}</b>. ${R.due.n} partie${R.due.n > 1 ? 's' : ''} classée${R.due.n > 1 ? 's' : ''}, ${R.due.w} victoire${R.due.w > 1 ? 's' : ''}.</p>
      <p class="q-rw">${rkRwHTML(RK_T[R.due.b].end)}</p><button class="btn primary" data-act="rkclaim">Récupérer</button></div></div>` : '';
  const row = (X, i) => {
    const cur = i === t, got = i <= R.b;
    return `<div class="panel quest rk-row${cur ? ' ready' : ''}${got && !cur ? ' got' : ''}" style="--rk:${X.c}">${rkEm(i)}
      <div class="q-main"><b>${X.n}${X.floor ? ` <i class="rk-safe" title="Palier sûr">${icon('lock')}</i>` : ''}${cur ? ' <span class="tchip rk-here">Tu es ici</span>' : ''}</b><span>${X.p ? `${rkN(X.p)} points` : 'Départ'}${X.floor ? ' · palier sûr, on n’en redescend plus' : ''}</span>
        ${X.rw ? `<span class="rk-rw">En l’atteignant : ${rkRwHTML(X.rw)}${R.got[i] ? ' ✓' : ''}</span>` : ''}<span class="rk-rw">Fin de saison : ${rkRwHTML(X.end)}</span></div></div>`;
  };
  const past = R.hist.filter(h => h && RK_T[h.b]);
  el.innerHTML = `<div class="page rk-page">
    <h2 class="caption">Rangs · ${esc(rkName(R.s))}</h2>
    <p class="rk-stats">Fin de la saison dans <b>${untilTxt(rkEnd() - Date.now())}</b></p>
    ${due}
    <div class="panel rk-me" style="--rk:${T.c}">${rkEm(t, 'big')}<div><h3>${T.n}</h3><p><b>${rkN(R.p)}</b> points de rang</p>
      <span class="track"><i style="width:${rkPct(R.p)}%"></i></span><p class="muted">${nx ? `Encore ${rkN(nx.p - R.p)} points avant ${nx.n}.` : 'Le rang le plus haut.'}</p></div></div>
    <p class="rk-stats">Cette saison : ${R.n} partie${R.n > 1 ? 's' : ''} classée${R.n > 1 ? 's' : ''} · ${R.w} victoire${R.w > 1 ? 's' : ''}${R.st >= 2 ? ` · série de ${R.st}` : ''} · meilleur rang : ${RK_T[R.b].n}</p>
    <div class="row center"><button class="btn primary big" data-act="rkplay">Partie classée</button></div>
    <h3 class="sub">Paliers et récompenses</h3>
    ${RK_T.map((X, i) => [X, i]).reverse().map(([X, i]) => row(X, i)).join('')}
    ${rkLbHTML(R)}
    ${past.length ? `<h3 class="sub">Saisons passées</h3><div class="panel rk-past">${past.map(h => `<p>${rkEm(h.b, 'sm')}<span><b>${esc(rkName(h.s))}</b> · ${RK_T[h.b].n} · ${rkN(h.p)} points · ${h.n} partie${h.n > 1 ? 's' : ''}</span></p>`).join('')}</div>` : ''}
  </div>`;
};
ACT.rkplay = () => { if (typeof DU !== 'undefined') DU.tab = 'net'; if (ACT.netrnd) ACT.netrnd(); };
ACT.rkclaim = () => { closeModal(); rkClaim(); };

/* ---------- À l'accueil : partie interrompue, puis récompense de fin de saison (une fois par visite) ---------- */
function rkPop() {
  if (CUR !== 'hub' || !MODAL.hidden || !META.fac) return;
  const R = rkCheck();
  if (R.msg) { const m = R.msg; R.msg = ''; save(); openModal(`${mhead('Partie classée')}<p>${m}</p><div class="row center"><button class="btn primary" data-act="close">OK</button></div>`, true); return; }
  if (!R.due || RK.popped) return;
  RK.popped = 1;
  const D = R.due;
  openModal(`${mhead('Fin de la saison')}<div class="rk-due" style="--rk:${RK_T[D.b].c}">${rkEm(D.b, 'big')}<div>
    <p>Saison ${esc(rkName(D.s))} : ton meilleur rang est <b>${RK_T[D.b].n}</b>.</p><p class="q-rw">${rkRwHTML(RK_T[D.b].end)}</p></div></div>
    <p class="muted">Saison ${esc(rkName(R.s))} : tu repars avec ${rkN(R.p)} points, rang ${RK_T[rkTier(R.p)].n}.</p>
    <div class="row center"><button class="btn primary big" data-act="rkclaim">Récupérer</button></div>`, true);
}

/* ---------- Branchements ---------- */
Object.assign(BACK, { rangs: 'rewards' });
if (typeof NAVB !== 'undefined') { const n = NAVB.find(x => x.k === 'rewards'); if (n && !n.on.includes('rangs')) n.on.push('rangs'); }
/* Titres : trois succès de rang (50 Volts et un titre chacun, comme les autres). */
ACH.push(
  { id: 'rk2', t: 'Justicier de quartier', d: 'Atteins le rang Justicier en duel en ligne.', v: () => RK_T[rkMeta().top].p, g: RK_T[2].p },
  { id: 'rk4', t: 'Champion de l’Onde', d: 'Atteins le rang Champion en duel en ligne.', v: () => RK_T[rkMeta().top].p, g: RK_T[4].p },
  { id: 'rk6', t: 'Légende vivante', d: 'Atteins le rang Légende en duel en ligne.', v: () => RK_T[rkMeta().top].p, g: RK_T[6].p },
);
const rkHub = SCR.hub;
SCR.hub = el => { rkHub(el); setTimeout(rkPop, 1300); };
if (META.fac) { try { rkCheck(); } catch (e) { console.error(e); } }
