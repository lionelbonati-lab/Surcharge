'use strict';
/* Surcharge — la mise « Surcharge » (demande de l'utilisateur), en duel en ligne seulement.
   Une fois par partie, pendant sa préparation, chaque camp peut « surcharger » : l'enjeu de la partie double (×2, puis ×4 quand les deux
   camps l'ont fait). L'autre camp répond pendant SA préparation de la même manche : « Tenir » (il accepte le nouvel enjeu) ou « Lâcher »
   (il perd tout de suite, à l'enjeu d'avant la Surcharge). Finir sa préparation sans répondre (bouton ou chrono écoulé), c'est tenir.
   Il n'y a aucun autre délai : celui qui a surchargé attend la réponse, qui part au plus tard avec la fin de préparation de l'autre.
   Deux Surcharges lancées en même temps : personne ne répond, l'enjeu passe à ×4.
   Une Surcharge qui arrive chez un adversaire qui a déjà fini sa préparation est refusée (« trop tard ») et rendue à celui qui l'a
   lancée : sinon l'autre serait forcé de tenir sans avoir pu lâcher. On ne peut d'ailleurs pas surcharger quand on le sait déjà.
   Où l'enjeu compte :
   - partie classée : les points de rang gagnés ou perdus sont multipliés par l'enjeu (rangs.js, rkApply) ; une partie classée jamais
     finie compte à l'enjeu en cours (rangs.js, R.pend.m) ;
   - partie avec un code (amicale) : l'enjeu s'affiche, rien d'autre ne change.
   Aucun autre mode n'a de mise. Les Volts ne changent jamais.
   L'état de la mise est rangé dans CHM.ms (jamais dans la partie elle-même : les deux navigateurs comparent leurs parties).
   Camp 0 : toi ; camp 1 : l'adversaire, comme sur l'écran.
   Ce que les autres fichiers appellent : msChipHTML (charge.js, SCR.charge), msDone (charge.js, chDone), msHold (charge.js, chReveal),
   msEnd (charge.js, chEndGame), msNet (chnet.js, cnMsg), msResHTML (ui.js, SCR.result) ; rangs.js lit r.ms dans rkSettle. */

const msX = m => '×' + m;
const msName = () => (CH && CH.p[1] && CH.p[1].name) || 'Ton adversaire';

/* ---------- La mise d'une partie ---------- */
/* kind : 'rk' (points de rang) ou 'ami' (rien) ; mult : enjeu en cours ; used : chaque camp a-t-il déjà surchargé ;
   pend : Surcharge en attente de réponse { by, r, m0 : enjeu d'avant } ; inq : Surcharge adverse reçue avant ta préparation de cette manche,
   montrée dès qu'elle commence ; fold : camp qui a lâché (-1 : personne) ; hist : le fil de la partie. */
function msOf(M) {
  if (!M) return null;
  if (M.ms !== undefined) return M.ms;
  M.ms = null;
  const info = M.cfg && M.cfg.info;
  if (M.mode !== 'net' || M.co || !info || info.kind !== 'net') return null;
  const c = typeof RK !== 'undefined' && RK.cur;
  M.ms = { kind: c && !c.why ? 'rk' : 'ami', why: c ? c.why : 'code', mult: 1, used: [0, 0], pend: null, inq: null, fold: -1, hist: [] };
  return M.ms;
}
function msSet(ms, m) {
  ms.mult = m;
  if (ms.kind === 'rk' && typeof rkMeta === 'function') { const R = rkMeta(); if (R.pend) { R.pend.m = m; save(); } }   // partie classée jamais finie : elle compte à cet enjeu
}
const msSend = m => { if (CN.on && CN.started) cnSend(Object.assign({ t: 'ms' }, m)); };
const msFoeDone = M => !!M.dn[1 - M.v];
function msCan() {
  const M = CHM, S = CH, ms = msOf(M);
  return !!(ms && S && !S.over && M.stage === 'plan' && chMy(S) && !(CHU.cd > Date.now()) && !msFoeDone(M) && !ms.used[0] && !ms.pend && !ms.inq && ms.mult < 4);
}

/* ---------- Affichage en partie ---------- */
/* La pastille d'enjeu, sous le numéro de la manche : jaune tant que ta Surcharge est disponible. La toucher ouvre la fenêtre de la mise.
   Quand l'adversaire surcharge, un bandeau à deux boutons reste dessous jusqu'à ta réponse : il ne bloque ni ta préparation ni le chrono. */
function msChipHTML() {
  const M = CHM, ms = msOf(M); if (!ms || !CH) return '';
  const p = ms.pend, can = msCan(), m = p ? p.m0 * 2 : ms.mult;
  const ask = p && p.by === 1 && !CH.over ? `<div class="ms-ask" role="group" aria-label="${esc(msName())} surcharge"><b>${icon('bolt')} ${esc(msName())} surcharge !</b>
    <span><button class="btn primary small" data-act="mshold">Tenir ${msX(p.m0 * 2)}</button><button class="btn small" data-act="msfold">Lâcher ${msX(p.m0)}</button></span></div>` : '';
  return `<button class="ms-chip m${ms.mult}${can ? ' can' : ''}${p ? ' pend' : ''}" data-act="msopen" aria-label="Enjeu ${msX(ms.mult)}${can ? '. Toucher pour surcharger' : p ? '. Surcharge en attente de réponse' : ''}">${icon('bolt')}<b>${msX(m)}${p ? ' ?' : ''}</b></button>${ask}`;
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
const msRows = (ms, m) => [ms.kind === 'rk' ? ['Points de rang gagnés ou perdus', msX(m)] : [ms.why === 'code' ? 'Partie amicale' : 'Partie non classée', 'rang inchangé']];
ACT.msopen = () => {
  const M = CHM, S = CH, ms = msOf(M); if (!ms || !S) return;
  SFX.play('click');
  const m = ms.mult, n = esc(msName()), p = ms.pend, go = msCan();
  const st = u => (u ? 'utilisée' : 'disponible');
  const why = go || p && p.by === 1 || ms.used[0] || m >= 4 ? '' : p ? `${n} n’a pas encore répondu.` : M.stage === 'plan' && chMy(S) && msFoeDone(M) ? `${n} a fini sa préparation.` : 'Disponible pendant ta préparation.';
  const rows = go ? msRows(ms, m * 2).concat([[`${n} lâche`, `victoire à ${msX(m)}`]])
    : msRows(ms, m).concat([['Toi', `Surcharge ${st(ms.used[0])}`], [n, `Surcharge ${st(ms.used[1])}`]]);
  openModal(`<h2 class="caption">${icon('bolt')} ${go ? 'Surcharger ?' : 'Surcharge'}</h2>${msBig(m, go ? m * 2 : 0)}${msTab(rows)}
    ${why ? `<p class="ms-why">${why}</p>` : ''}
    <div class="row center">${go ? `<button class="btn primary" data-act="msgo">Surcharger ${msX(m * 2)}</button><button class="btn" data-act="close">Annuler</button>` : '<button class="btn primary" data-act="close">OK</button>'}</div>`, true);
};

/* ---------- Déroulé ---------- */
/* Tu surcharges. */
ACT.msgo = () => {
  closeModal();
  const M = CHM, ms = msOf(M); if (!msCan()) return;
  const r = M.S.r;
  ms.used[0] = 1; ms.pend = { by: 0, r, m0: ms.mult };
  SFX.play('ult'); msBanner('Tu surcharges !', `Enjeu ${msX(ms.mult)} → ${msX(ms.mult * 2)}`);
  msSend({ k: 'dec', r });
  chRedraw();
};
/* L'adversaire répond à ta Surcharge : 1 il tient, 0 il lâche, 2 trop tard (il avait fini sa préparation : ta Surcharge te revient). */
function msAnswered(a) {
  const M = CHM, ms = M && M.ms, p = ms && ms.pend; if (!p || p.by !== 0) return;
  if (!a) { msFold(1); return; }
  ms.pend = null;
  if (a === 2) { ms.used[0] = 0; msBanner('Trop tard !', `${msName()} avait fini sa préparation`); }
  else { msSet(ms, p.m0 * 2); ms.hist.push({ r: p.r, by: 0, a: 1 }); SFX.play('buff'); msBanner(`${msName()} tient !`, `Enjeu ${msX(ms.mult)}`); }
  msRelease();
}
/* L'adversaire surcharge pendant la manche r. */
function msIncoming(r) {
  const M = CHM, S = CH, ms = M && M.ms; if (!ms || !S || S.over || ms.used[1]) return;
  ms.used[1] = 1;
  const p = ms.pend;
  if (p && p.by === 0) {   // les deux camps en même temps : personne ne répond, l'enjeu double deux fois
    ms.pend = null; msSet(ms, p.m0 * 4); ms.hist.push({ r, by: 2, a: 1 });
    SFX.play('ult'); msBanner('Surcharge des deux camps !', `Enjeu ${msX(ms.mult)}`);
    msRelease(); return;
  }
  ms.pend = { by: 1, r, m0: ms.mult };
  SFX.play('ult'); msBanner(`${msName()} surcharge !`, `Enjeu ${msX(ms.mult)} → ${msX(ms.mult * 2)}`);
  chRedraw();
}
/* Ta réponse à sa Surcharge : 1 tenir, 0 lâcher. */
function msAnswer(a) {
  const M = CHM, ms = M && M.ms, p = ms && ms.pend; if (!p || p.by !== 1) return;
  msSend({ k: 'ans', r: p.r, a: a ? 1 : 0 });
  if (!a) { msFold(0); return; }
  ms.pend = null; msSet(ms, p.m0 * 2); ms.hist.push({ r: p.r, by: 1, a: 1 });
  SFX.play('buff'); msBanner('Tu tiens !', `Enjeu ${msX(ms.mult)}`);
}
ACT.mshold = () => { msAnswer(1); chRedraw(); };
ACT.msfold = () => msAnswer(0);
/* charge.js (chDone) : ta préparation se termine (bouton, chrono écoulé ou mode auto). Sans réponse de ta part, tu tiens ;
   la réponse part avant ton plan. Une Surcharge que tu n'as pas encore pu voir est refusée. */
function msDone(M) {
  const ms = M && M.ms; if (!ms) return;
  if (ms.inq) { msSend({ k: 'ans', r: ms.inq.r, a: 2 }); ms.inq = null; }
  msAnswer(1);
}
/* Un camp lâche (0 : toi, 1 : l'adversaire) : la partie s'arrête là, à l'enjeu d'avant la Surcharge. */
function msFold(who) {
  const M = CHM, S = CH, ms = M && M.ms; if (!ms || !S || S.over) return;
  const p = ms.pend;
  if (p) { msSet(ms, p.m0); ms.hist.push({ r: p.r, by: p.by, a: 0 }); }
  ms.pend = null; ms.inq = null; ms.fold = who;
  M.q = null; M.stage = 'end'; CHU.busy = 0; chDragKill();
  if (!MODAL.hidden) closeModal();
  S.over = 1; S.win = who ? 0 : 1; S.fold = who;
  if (who) { SFX.play('buff'); msBanner(`${msName()} lâche !`, `Victoire à ${msX(ms.mult)}`); }
  setTimeout(() => { if (CHM === M && CH === S && CUR === 'charge') chEndGame(); }, who ? 2000 : 400);   // le temps de lire l'annonce, ou que ta réponse parte
  chRedraw();
}
/* charge.js (chReveal) : tu as surchargé et les deux plans sont là, mais sa réponse n'est pas encore arrivée : la révélation l'attend. */
function msHold(M) {
  const ms = M && M.ms; if (!ms || !ms.pend || ms.pend.by !== 0) return false;
  if (CUR === 'charge') chRedraw();
  return true;
}
function msRelease() {
  const M = CHM; if (!M || CUR !== 'charge') return;
  if (M.stage === 'plan' && M.dn[0] && M.dn[1]) chReveal(); else chRedraw();
}

/* ---------- Réseau (chnet.js, cnMsg) : { t: 'ms', k: 'dec', r } il surcharge ; { t: 'ms', k: 'ans', r, a } il répond (1 tenir, 0 lâcher, 2 trop tard) ---------- */
function msNet(d) {
  const M = CHM, ms = M && M.mode === 'net' ? msOf(M) : null;
  if (!ms || !CH || CH.over || !Number.isInteger(d.r) || d.r < 1 || d.r > CH_ROUNDS) return;
  if (d.k === 'dec') {
    if (ms.used[1] || ms.inq) return;   // une seule Surcharge par camp
    const R = M.S.r, cd = CHU.cd > Date.now();
    if (ms.pend && ms.pend.by === 0) msIncoming(d.r);   // les deux en même temps
    else if (R < d.r || (R === d.r && (M.stage === 'gap' || (M.stage === 'plan' && cd)))) ms.inq = { r: d.r };   // ta préparation de cette manche n'a pas commencé
    else if (R === d.r && M.stage === 'plan' && !M.dn[M.v]) msIncoming(d.r);
    else msSend({ k: 'ans', r: d.r, a: 2 });   // tu avais déjà fini ta préparation : refusée
  } else if (d.k === 'ans') {
    const p = ms.pend;
    if (p && p.by === 0 && d.r === p.r) msAnswered(d.a === 2 ? 2 : d.a ? 1 : 0);
  }
}
/* Une Surcharge reçue avant ta préparation s'affiche dès qu'elle commence. */
setInterval(() => {
  const M = CHM, S = CH, ms = M && M.ms;
  if (!ms || !ms.inq || ms.pend || !S || CUR !== 'charge' || S.over) return;
  if (M.stage === 'plan' && !(CHU.cd > Date.now()) && M.S.r === ms.inq.r && !M.dn[M.v]) { const q = ms.inq; ms.inq = null; msIncoming(q.r); }
}, 250);

/* ---------- Fin de partie (charge.js, chEndGame, juste après chSettle) : r.ms sert à rangs.js et à l'écran de fin ---------- */
function msEnd(S, M, r) {
  const ms = M && M.ms; if (!ms || !r || !S) return;
  ms.pend = null; ms.inq = null;   // une Surcharge restée sans réponse ne compte pas
  const n = esc(S.p[1].name);
  r.ms = { kind: ms.kind, mul: ms.mult, fold: ms.fold, hist: ms.hist, n };
  if (ms.fold < 0) return;
  r.title = ms.fold ? 'Victoire !' : 'Défaite';
  r.sub = (ms.fold ? `${n} a lâché face à ta Surcharge. ` : `${n} a surchargé, tu as lâché. `) + (r.sub || '').replace(/^Décompte final[^.]*\. /, '');
  if (!ms.fold) r.tip = '';
}
/* Écran de fin : le fil des Surcharges. */
function msResHTML(r) {
  const x = r && r.ms; if (!x || !x.hist.length) return '';
  const rows = x.hist.map(h => [`Manche ${h.r}`, h.by === 2 ? 'Surcharge des deux camps' : h.by === 0 ? `Tu surcharges, ${x.n} ${h.a ? 'tient' : 'lâche'}` : `${x.n} surcharge, tu ${h.a ? 'tiens' : 'lâches'}`]);
  return `<div class="panel ms-res"><h3>${icon('bolt')} Enjeu ${msX(x.mul)}</h3>${msTab(rows)}</div>`;
}

/* ---------- Branchements ---------- */
/* La fenêtre « Conseils et règles » gagne un paragraphe. */
const msRules = ACT.chrules;
ACT.chrules = () => {
  msRules();
  const h = MODAL.querySelector('.mbox h3.sub');
  if (h) h.insertAdjacentHTML('beforebegin', `<p><b>Surcharge :</b> en duel en ligne, une fois par partie, pendant ta préparation, la pastille ${msX(1)} sous le numéro de la manche double l’enjeu : ${msX(2)}, puis ${msX(4)} si l’autre camp surcharge aussi. L’adversaire répond pendant sa préparation : il tient, ou il lâche et perd tout de suite, à l’enjeu d’avant. Finir sa préparation sans répondre, c’est tenir. Partie classée : les points de rang gagnés ou perdus sont multipliés par l’enjeu.</p>`);
};
