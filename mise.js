'use strict';
/* Surcharge — la mise « Surcharge » (demande de l'utilisateur).
   Une fois par partie, pendant sa préparation, chaque camp peut « surcharger » : l'enjeu de la partie double (×2, puis ×4 quand les deux
   camps l'ont fait). L'autre camp répond avant la révélation : « Tenir » (il accepte le nouvel enjeu) ou « Lâcher » (il perd tout de suite,
   à l'enjeu d'avant la Surcharge). Deux Surcharges lancées en même temps, sans réponse possible : l'enjeu passe à ×4.
   Où l'enjeu compte :
   - duel contre l'IA par paliers (kind 'ai') : les Volts de la victoire sont multipliés par l'enjeu ; une défaite à ×2 ou ×4 coûte
     la mise, soit (enjeu − 1) fois la récompense du palier, sans jamais passer sous 0 Volt, et sans les Volts de consolation ;
   - partie classée en ligne : les points de rang gagnés ou perdus sont multipliés par l'enjeu (rangs.js, rkApply) ;
   - partie en ligne avec un code (amicale) : l'enjeu s'affiche, rien d'autre ne change.
   Ailleurs (histoire et récits, épreuves, patrouille, défi du jour, énigmes, coopération, duel à deux), pas de mise : leurs récompenses
   ne se gagnent qu'une fois, ou leur risque est déjà ailleurs.
   L'état de la mise est rangé dans CHM.ms (jamais dans la partie elle-même : en ligne, les deux navigateurs comparent leurs parties).
   Sauvegarde : META.msp { v : Volts misés, k : visite du jeu } tant qu'un duel contre l'IA est en cours à ×2 ou ×4. Si la partie ne finit
   pas (application fermée, page rechargée), la mise est perdue à la visite suivante, comme une partie classée jamais finie compte comme
   une défaite (rangs.js, R.pend ; l'enjeu d'une partie classée en cours y est noté dans R.pend.m).
   Camp 0 : toi ; camp 1 : l'adversaire, comme sur l'écran.
   Ce que les autres fichiers appellent : msChipHTML (charge.js, SCR.charge), msHold (charge.js, chReveal), msEnd (charge.js, chEndGame),
   msNet (chnet.js, cnMsg), msResHTML (ui.js, SCR.result) ; rangs.js lit r.ms dans rkSettle. */

const MS = {
  ans: 20,     // en ligne : secondes pour répondre à une Surcharge ; sans réponse : « Tenir »
  wait: 45,    // en ligne : sans réponse reçue après ce délai, celui qui a surchargé considère que l'autre tient
  conso: 4,    // Volts d'une défaite au duel par paliers (battle.js, settle)
  n: 8,        // parties simulées par l'IA pour estimer ses chances
  r0: 3,       // l'IA ne surcharge et ne lâche qu'à partir de cette manche : avant, rien n'est joué
  up: 0.85,    // elle surcharge si elle mène au score et gagne au moins cette part des simulations (7 sur 8 : mesuré sur 56 parties contre elle-même, elle gagne alors 5 fois sur 6)
  dn: 0.2,     // elle lâche si elle en gagne au plus cette part (1 sur 8 : mesuré de même, elle perdait alors 9 fois sur 10)
  bold: [0, 0.3, 0.55],   // part des parties où elle s'autorise à surcharger, selon son niveau (1 : prudente, 2 : normale)
  sess: Math.random().toString(36).slice(2, 10),   // cette visite du jeu (voir META.msp)
  msg: '',     // message à montrer à l'accueil
};
const msX = m => '×' + m;
const msV = v => (v > 0 ? '+' + v : v < 0 ? '−' + -v : '0') + ' Volts';
const msName = () => (CH && CH.p[1] && CH.p[1].name) || 'Ton adversaire';

/* ---------- La mise d'une partie ---------- */
/* kind : 'ai' (Volts), 'rk' (points de rang), 'ami' (rien) ; base : récompense d'une victoire à ×1 ; mult : enjeu en cours ;
   used : chaque camp a-t-il déjà surchargé ; pend : Surcharge en attente de réponse { by, r, m0 : enjeu d'avant, t } ;
   inq : Surcharge adverse reçue hors préparation, montrée dès que possible ; fold : camp qui a lâché (-1 : personne) ; hist : le fil de la partie. */
function msOf(M) {
  if (!M) return null;
  if (M.ms !== undefined) return M.ms;
  M.ms = null;
  const info = M.cfg && M.cfg.info, k = info && info.kind;
  if (!info || M.pz || M.dly || M.co) return null;
  const mk = (kind, base) => ({ kind, base, mult: 1, used: [0, 0], pend: null, inq: null, fold: -1, hist: [], bold: 0, job: null, late: null, rr: 0, t0: 0, aiR: 0, aiGo: 0 });
  if (M.mode === 'net' && k === 'net') { const c = typeof RK !== 'undefined' && RK.cur; M.ms = mk(c && !c.why ? 'rk' : 'ami', 0); M.ms.why = c ? c.why : 'code'; }
  else if (M.mode === 'ai' && k === 'ai' && info.pal && typeof DUEL_T !== 'undefined') {
    M.ms = mk('ai', 8 + 4 * clamp(info.pal, 1, DUEL_T.length));   // la récompense d'une victoire à ce palier (battle.js, settle)
    M.ms.bold = Math.random() < (MS.bold[M.S && M.S.p[1] && M.S.p[1].ai === 1 ? 1 : 2] || 0) ? 1 : 0;
  }
  return M.ms;
}
function msSet(ms, m) {
  ms.mult = m;
  if (ms.kind === 'rk' && typeof rkMeta === 'function') { const R = rkMeta(); if (R.pend) { R.pend.m = m; save(); } }   // partie classée jamais finie : elle compte à cet enjeu
  if (ms.kind === 'ai') { if (m > 1) META.msp = { v: ms.base * (m - 1), k: MS.sess }; else delete META.msp; save(); }   // duel jamais fini : la mise est perdue (msCheck)
}
function msStop(ms) { if (ms && ms.job) ms.job.dead = 1; if (ms) { ms.job = null; ms.aiGo = 0; } }
/* Contre l'IA : ce que la partie rapporte ou coûte à l'enjeu m. */
const msWin = (ms, m) => ms.base * m;
const msLose = (ms, m) => (m > 1 ? -Math.min(Math.max(0, META.sh || 0), ms.base * (m - 1)) : MS.conso);
/* Les Volts qu'il faut avoir pour surcharger : la mise entière du nouvel enjeu. */
const msNeed = ms => (ms.kind === 'ai' ? ms.base * (ms.mult * 2 - 1) : 0);
function msCan() {
  const M = CHM, S = CH, ms = msOf(M);
  return !!(ms && S && !S.over && M.stage === 'plan' && chMy(S) && !(CHU.cd > Date.now()) && !ms.used[0] && !ms.pend && !ms.inq && ms.mult < 4);
}

/* ---------- Affichage en partie ---------- */
/* La pastille d'enjeu, sous le numéro de la manche : jaune tant que ta Surcharge est disponible. La toucher ouvre la fenêtre de la mise. */
function msChipHTML() {
  const M = CHM, ms = msOf(M); if (!ms || !CH) return '';
  const p = ms.pend, can = msCan() && msNeed(ms) <= (META.sh || 0), m = p ? p.m0 * 2 : ms.mult;
  return `<button class="ms-chip m${ms.mult}${can ? ' can' : ''}${p ? ' pend' : ''}" data-act="msopen" aria-label="Enjeu ${msX(ms.mult)}${can ? '. Toucher pour surcharger' : p ? '. Surcharge en attente de réponse' : ''}">${icon('bolt')}<b>${msX(m)}${p ? ' ?' : ''}</b></button>`;
}
function msBanner(t, sub) {
  document.querySelectorAll('.ch-tban').forEach(x => x.remove());
  const b = document.createElement('div');
  b.className = 'ch-tban ms'; b.setAttribute('role', 'status'); b.style.setProperty('--ac', '#ffd21f');
  b.innerHTML = `<i>${icon('bolt')}</i><span><small>Surcharge</small><b>${esc(t)}</b><em>${esc(sub)}</em></span>`;
  document.body.appendChild(b); setTimeout(() => b.remove(), 3300);
}
const msTab = rows => `<table class="ms-tab">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>`;
const msBig = (a, b) => `<p class="ms-big"><b>${msX(a)}</b>${b ? `<i>→</i><b>${msX(b)}</b>` : ''}</p>`;
/* Les montants d'une partie à l'enjeu m. */
const msFree = ms => [ms.why === 'code' ? 'Partie amicale' : 'Partie non classée', 'rang inchangé'];
function msRows(ms, m) {
  return ms.kind === 'ai' ? [['Victoire', msV(msWin(ms, m))], ['Défaite', msV(msLose(ms, m))]]
    : ms.kind === 'rk' ? [['Points de rang gagnés ou perdus', msX(m)]] : [msFree(ms)];
}
ACT.msopen = () => {
  const M = CHM, S = CH, ms = msOf(M); if (!ms || !S) return;
  SFX.play('click');
  const m = ms.mult, n = esc(msName()), p = ms.pend, need = msNeed(ms), short = need > (META.sh || 0), go = msCan() && !short;
  const st = u => (u ? 'utilisée' : 'disponible');
  const why = go ? '' : p && p.by === 0 ? `${n} n’a pas encore répondu.` : ms.used[0] || m >= 4 ? '' : short ? `Il te faut ${need} Volts.` : 'Disponible pendant ta préparation.';
  const rows = go ? msRows(ms, m * 2).concat([[`${n} lâche`, ms.kind === 'ai' ? msV(msWin(ms, m)) : `victoire à ${msX(m)}`]])
    : msRows(ms, m).concat([['Toi', `Surcharge ${st(ms.used[0])}`], [n, `Surcharge ${st(ms.used[1])}`]]);
  openModal(`<h2 class="caption">${icon('bolt')} ${go ? 'Surcharger ?' : 'Surcharge'}</h2>${msBig(m, go ? m * 2 : 0)}${msTab(rows)}
    ${why ? `<p class="ms-why">${why}</p>` : ''}
    <div class="row center">${go ? `<button class="btn primary" data-act="msgo">Surcharger ${msX(m * 2)}</button><button class="btn" data-act="close">Annuler</button>` : '<button class="btn primary" data-act="close">OK</button>'}</div>`, true);
};
/* La fenêtre de réponse : elle reste ouverte jusqu'à la réponse (en ligne : jusqu'à la fin du délai). */
function msAskModal() {
  const M = CHM, ms = M && M.ms, p = ms && ms.pend; if (!p || p.by !== 1) return;
  const m1 = p.m0 * 2, net = ms.kind !== 'ai', left = Math.max(0, Math.ceil(MS.ans - (Date.now() - p.t) / 1000));
  const rows = ms.kind === 'ai' ? [['Tenir, puis victoire', msV(msWin(ms, m1))], ['Tenir, puis défaite', msV(msLose(ms, m1))], ['Lâcher', msV(msLose(ms, p.m0))]]
    : ms.kind === 'rk' ? [['Tenir', `points de rang ${msX(m1)}`], ['Lâcher', `défaite à ${msX(p.m0)}`]] : [['Tenir', `enjeu ${msX(m1)}`], ['Lâcher', 'défaite'], msFree(ms)];
  openModal(`<div class="ms-ask"><h2 class="caption">${icon('bolt')} ${esc(msName())} surcharge !</h2>${msBig(p.m0, m1)}${msTab(rows)}
    ${net ? `<p class="ms-cd">Sans réponse dans <b>${left}</b> s : tu tiens.</p>` : ''}
    <div class="row center"><button class="btn primary" data-act="mshold">Tenir ${msX(m1)}</button><button class="btn" data-act="msfold">Lâcher ${msX(p.m0)}</button></div></div>`, true);
  MODAL.dataset.lock = '1';
}

/* ---------- Déroulé ---------- */
/* Tu surcharges. */
ACT.msgo = () => {
  closeModal();
  const M = CHM, ms = msOf(M); if (!msCan() || msNeed(ms) > (META.sh || 0)) return;
  const r = M.S.r, t = Date.now();
  ms.used[0] = 1; ms.pend = { by: 0, r, m0: ms.mult, t };
  SFX.play('ult'); msBanner('Tu surcharges !', `Enjeu ${msX(ms.mult)} → ${msX(ms.mult * 2)}`);
  if (ms.kind === 'ai') {   // l'IA répond après 1,5 s au moins (le temps de lire l'annonce) : avant la manche r0 elle tient toujours, ensuite elle estime ses chances
    const ans = a => setTimeout(() => { if (CHM === M && ms.pend && ms.pend.by === 0) msAnswered(a); }, Math.max(0, 1500 - (Date.now() - t)));
    if (r < MS.r0) ans(1); else msEstimate(ms, M.S, 1, q => ans(q != null && q <= MS.dn ? 0 : 1));
  } else if (CN.on && CN.started) cnSend({ t: 'ms', k: 'dec', r });
  chRedraw();
};
/* L'adversaire répond à ta Surcharge : 1 il tient, 0 il lâche. */
function msAnswered(a) {
  const M = CHM, ms = M && M.ms, p = ms && ms.pend; if (!p || p.by !== 0) return;
  if (!a) { msFold(1); return; }
  ms.pend = null; msSet(ms, p.m0 * 2); ms.hist.push({ r: p.r, by: 0, a: 1 });
  SFX.play('buff'); msBanner(`${msName()} tient !`, `Enjeu ${msX(ms.mult)}`);
  msRelease();
}
/* L'adversaire surcharge pendant la manche r. */
function msIncoming(r) {
  const M = CHM, S = CH, ms = M && M.ms; if (!ms || !S || S.over || ms.used[1]) return;
  ms.used[1] = 1;
  const p = ms.pend;
  if (p && p.by === 0) {   // les deux camps en même temps : personne ne répond, l'enjeu double deux fois
    ms.pend = null; msSet(ms, p.m0 * 4); ms.hist.push({ r, by: 2, a: 1 });
    if (ms.kind !== 'ai' && CN.on && CN.started) cnSend({ t: 'ms', k: 'ans', r, a: 1 });   // s'il attendait quand même une réponse
    SFX.play('ult'); msBanner('Surcharge des deux camps !', `Enjeu ${msX(ms.mult)}`);
    msRelease(); return;
  }
  ms.pend = { by: 1, r, m0: ms.mult, t: Date.now() };
  chDragKill(); CHU.sel = -1; CHU.mv = -1; CHU.pv = null;
  SFX.play('ult'); msAskModal(); chRedraw();
}
/* Ta réponse à sa Surcharge : 1 tenir, 0 lâcher. */
function msAnswer(a) {
  const M = CHM, ms = M && M.ms, p = ms && ms.pend; if (!p || p.by !== 1) return;
  if (!MODAL.hidden && MODAL.querySelector('.ms-ask')) closeModal();
  if (ms.kind !== 'ai' && CN.on && CN.started) cnSend({ t: 'ms', k: 'ans', r: p.r, a: a ? 1 : 0 });
  if (!a) { msFold(0); return; }
  ms.pend = null; msSet(ms, p.m0 * 2); ms.hist.push({ r: p.r, by: 1, a: 1 });
  SFX.play('buff'); msBanner('Tu tiens !', `Enjeu ${msX(ms.mult)}`);
  msRelease();
}
ACT.mshold = () => msAnswer(1);
ACT.msfold = () => msAnswer(0);
/* Un camp lâche (0 : toi, 1 : l'adversaire) : la partie s'arrête là, à l'enjeu d'avant la Surcharge. */
function msFold(who) {
  const M = CHM, S = CH, ms = M && M.ms; if (!ms || !S || S.over) return;
  const p = ms.pend;
  if (p) { msSet(ms, p.m0); ms.hist.push({ r: p.r, by: p.by, a: 0 }); }
  ms.pend = null; ms.inq = null; ms.fold = who; msStop(ms);
  M.q = null; M.stage = 'end'; CHU.busy = 0; chDragKill();
  if (!MODAL.hidden) closeModal();
  S.over = 1; S.win = who ? 0 : 1; S.fold = who;
  if (who) { SFX.play('buff'); msBanner(`${msName()} lâche !`, `Victoire à ${msX(ms.mult)}`); }
  setTimeout(() => { if (CHM === M && CH === S && CUR === 'charge') chEndGame(); }, who ? 2000 : 400);   // le temps de lire l'annonce, ou que ta réponse parte
  chRedraw();
}
/* charge.js (chReveal) : la révélation attend la réponse à une Surcharge. */
function msHold(M) {
  const ms = M && M.ms; if (!ms || !(ms.pend || ms.inq)) return false;
  if (CUR === 'charge') chRedraw();
  return true;
}
function msRelease() {
  const M = CHM, ms = M && M.ms; if (!M || CUR !== 'charge') return;
  if (M.stage === 'plan' && M.dn[0] && M.dn[1] && !(ms && (ms.pend || ms.inq))) chReveal(); else chRedraw();
}

/* ---------- En ligne (chnet.js, cnMsg) : { t: 'ms', k: 'dec', r } il surcharge ; { t: 'ms', k: 'ans', r, a } il répond (1 tenir, 0 lâcher) ---------- */
function msNet(d) {
  const M = CHM, ms = M && M.mode === 'net' ? msOf(M) : null;
  if (!ms || !CH || CH.over || !Number.isInteger(d.r) || d.r < 1 || d.r > CH_ROUNDS) return;
  if (d.k === 'dec') {
    if (ms.used[1] || ms.inq) return;   // une seule Surcharge par camp
    if ((M.stage === 'plan' && !(CHU.cd > Date.now())) || (ms.pend && ms.pend.by === 0)) msIncoming(d.r);
    else ms.inq = { r: d.r };   // reçue pendant ta révélation ou le décompte : montrée au début de ta préparation
  } else if (d.k === 'ans') {
    const p = ms.pend;
    if (p && p.by === 0 && d.r === p.r) msAnswered(d.a ? 1 : 0);
    else if (!d.a && ms.late && ms.late.r === d.r) { ms.hist = ms.hist.filter(h => !(h.r === d.r && h.by === 0)); ms.pend = { by: 0, r: d.r, m0: ms.late.m0, t: Date.now() }; ms.late = null; msFold(1); }   // il a lâché après le délai : ça compte quand même
  }
}

/* ---------- L'IA : elle rejoue la fin de la partie plusieurs fois, sans connaître ta main ni l'ordre des decks ---------- */
function msFork(S0, pi) {
  const C = chClone(S0), sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  C.seed = (Math.random() * 2147483647) | 0; C.pl = [[], []]; C.done = [0, 0]; C.ph = 'plan';
  sh(C.p[pi].deck);
  const q = C.p[1 - pi], n = q.hand.length, all = sh(q.hand.concat(q.deck));
  q.hand = all.slice(0, n); q.deck = all.slice(n);
  return C;
}
/* Part des parties simulées que le camp pi ne perd pas, calculée par petites tranches pour ne pas figer l'écran. done(null) en cas d'erreur. */
function msEstimate(ms, S0, pi, done) {
  msStop(ms);
  const job = ms.job = { dead: 0 }, base = chClone(S0), lv = [2, 2];
  lv[pi] = S0.p[pi].ai === 1 ? 1 : 2;
  let k = 0, w = 0, C = null, g = 0;
  const step = () => {
    if (job.dead) return;
    try {
      const t = performance.now();
      do {
        if (!C) { C = msFork(base, pi); g = 0; }
        C.pl = [chAiPlan(C, 0, lv[0]), chAiPlan(C, 1, lv[1])]; chResolve(C);
        if (C.over || ++g > CH_ROUNDS) { if (chScore(C, pi) >= chScore(C, 1 - pi)) w++; k++; C = null; }
      } while (k < MS.n && performance.now() - t < 10);
    } catch (e) { console.error(e); if (ms.job === job) ms.job = null; done(null); return; }
    if (k >= MS.n) { if (ms.job === job) ms.job = null; done(w / MS.n); return; }
    setTimeout(step, 16);
  };
  setTimeout(step, 16);
}
/* L'IA surcharge quand elle mène nettement : pas avant la manche r0, pas à chaque partie (bold), et jamais pendant que tu as une fenêtre ouverte. */
function msAiTick(M, S, ms, now, plan) {
  if (!plan) { if (ms.job && !ms.pend) msStop(ms); return; }
  if (ms.pend || ms.used[1] || !ms.bold || ms.mult >= 4) return;
  const R = M.S, r = R.r;
  if (S.done[0]) { ms.aiGo = 0; return; }
  if (ms.aiGo === r) {
    if ((!MODAL.hidden && !MODAL.querySelector('.chzoom')) || CHDRAG || CHU.busy) return;   // ni pendant le mode auto
    ms.aiGo = 0; msIncoming(r); return;
  }
  if (ms.aiR === r || r < MS.r0 || now - ms.t0 < 900) return;
  ms.aiR = r;
  if (chScore(R, 1) <= chScore(R, 0)) return;
  msEstimate(ms, R, 1, q => { if (q != null && q >= MS.up && CHM === M && M.S.r === r && M.stage === 'plan') ms.aiGo = r; });
}
/* Quatre fois par seconde : le délai de réponse en ligne, la Surcharge reçue trop tôt, la décision de l'IA. */
setInterval(() => {
  const M = CHM, S = CH, ms = M && M.ms;
  if (!ms || !S || CUR !== 'charge' || S.over || M.stage === 'end' || M.stage === 'done') return;
  const now = Date.now(), p = ms.pend, plan = M.stage === 'plan' && !(CHU.cd > now);
  if (plan && ms.rr !== M.S.r) { ms.rr = M.S.r; ms.t0 = now; ms.aiGo = 0; }
  if (ms.inq && plan && !p) { const q = ms.inq; ms.inq = null; msIncoming(q.r); return; }
  if (p && p.by === 1) {
    if (ms.kind !== 'ai') {
      const left = MS.ans - (now - p.t) / 1000;
      if (left <= 0) { toast('Pas de réponse : tu tiens'); msAnswer(1); return; }
      const el = MODAL.querySelector('.ms-cd b'); if (el) el.textContent = Math.ceil(left);
    }
    if (MODAL.hidden || !MODAL.querySelector('.ms-ask')) msAskModal();
    return;
  }
  if (p && p.by === 0 && now - p.t > (ms.kind === 'ai' ? 8 : MS.wait) * 1000) { if (ms.kind !== 'ai') ms.late = { r: p.r, m0: p.m0 }; msAnswered(1); return; }   // contre l'IA : simple filet de sécurité
  if (ms.kind === 'ai') msAiTick(M, S, ms, now, plan);
}, 250);

/* ---------- Fin de partie (charge.js, chEndGame, juste après chSettle) : l'enjeu s'applique aux Volts ; r.ms sert à rangs.js et à l'écran de fin ---------- */
function msEnd(S, M, r) {
  const ms = M && M.ms; if (!ms || !r || !S) return;
  msStop(ms); ms.pend = null; ms.inq = null;   // une Surcharge restée sans réponse ne compte pas
  const mul = ms.mult, n = esc(S.p[1].name), x = r.ms = { kind: ms.kind, mul, fold: ms.fold, hist: ms.hist, n, base: 0 };
  if (ms.fold >= 0) {
    r.title = ms.fold ? 'Victoire !' : 'Défaite';
    r.sub = (ms.fold ? `${n} a lâché face à ta Surcharge. ` : `${n} a surchargé, tu as lâché. `) + (r.sub || '').replace(/^Décompte final[^.]*\. /, '');
    if (!ms.fold) r.tip = '';
  }
  if (ms.kind !== 'ai') return;
  delete META.msp;   // la partie est finie : la mise se règle ici
  if (mul < 2) return;
  if (r.win) { x.base = r.sh; const g = r.sh * (mul - 1); META.sh += g; r.sh += g; }
  else { META.sh -= r.sh; const l = Math.min(Math.max(0, META.sh), ms.base * (mul - 1)); META.sh -= l; r.sh = -l; }   // la mise est perdue, sans Volts de consolation
  save();
}
/* Écran de fin : le fil des Surcharges et, contre l'IA, le détail des Volts. */
function msResHTML(r) {
  const x = r && r.ms; if (!x || !(x.mul > 1 || x.hist.length)) return '';
  const rows = x.hist.map(h => [`Manche ${h.r}`, h.by === 2 ? 'Surcharge des deux camps' : h.by === 0 ? `Tu surcharges, ${x.n} ${h.a ? 'tient' : 'lâche'}` : `${x.n} surcharge, tu ${h.a ? 'tiens' : 'lâches'}`]);
  if (x.kind === 'ai' && x.mul > 1) {
    if (r.win) rows.push(['Victoire', '+' + x.base], [`Surcharge ${msX(x.mul)}`, '+' + (r.sh - x.base)]);
    else rows.push([`Mise perdue à ${msX(x.mul)}`, r.sh < 0 ? '−' + -r.sh : '0']);
  }
  return `<div class="panel ms-res"><h3>${icon('bolt')} Enjeu ${msX(x.mul)}</h3><table class="ms-tab">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}
    ${x.kind === 'ai' && x.mul > 1 ? `<tr class="tot"><td>Volts</td><td>${r.sh < 0 ? '−' + -r.sh : '+' + r.sh}</td></tr>` : ''}</table></div>`;
}

/* ---------- Duel contre l'IA jamais fini : la mise est perdue, et l'accueil le dit ---------- */
function msCheck() {
  const p = META.msp;
  if (!p || (typeof p === 'object' && p.k === MS.sess)) return;
  delete META.msp;
  const v = p && Number.isFinite(+p.v) ? clamp(Math.round(+p.v), 0, 3 * (8 + 4 * (typeof DUEL_T !== 'undefined' ? DUEL_T.length : 10))) : 0;
  const l = Math.min(Math.max(0, META.sh || 0), v);
  META.sh = (META.sh || 0) - l;
  if (l) MS.msg = `Ta dernière partie surchargée s’est arrêtée avant la fin. Mise perdue : −${l} Volts.`;
  save();
}
function msPop() {
  try { msCheck(); } catch (e) { console.error(e); }
  if (!MS.msg || CUR !== 'hub' || !MODAL.hidden) return;
  const m = MS.msg; MS.msg = '';
  openModal(`${mhead('Surcharge')}<p>${m}</p><div class="row center"><button class="btn primary" data-act="close">OK</button></div>`, true);
}

/* ---------- Branchements ---------- */
const msHub = SCR.hub;
SCR.hub = el => { msHub(el); setTimeout(msPop, 2200); };   // après les messages des rangs (rangs.js, rkPop)
/* La fenêtre « Conseils et règles » gagne un paragraphe. */
const msRules = ACT.chrules;
ACT.chrules = () => {
  msRules();
  const h = MODAL.querySelector('.mbox h3.sub');
  if (h) h.insertAdjacentHTML('beforebegin', `<p><b>Surcharge :</b> une fois par partie, pendant ta préparation, la pastille ${msX(1)} sous le numéro de la manche double l’enjeu : ${msX(2)}, puis ${msX(4)} si l’autre camp surcharge aussi. L’adversaire répond avant la révélation : il tient, ou il lâche et perd tout de suite, à l’enjeu d’avant. Duel contre l’IA par paliers : les Volts de la victoire sont multipliés par l’enjeu, et une défaite à ${msX(2)} ou ${msX(4)} coûte la mise. Partie classée : les points de rang gagnés ou perdus sont multipliés par l’enjeu.</p>`);
};
