'use strict';
/* ============ v227 (demande de l'utilisateur) : le défi du jour ============
   Chaque jour (date UTC), la même partie pour tout le monde : ta faction et ton deck imposés, un adversaire fixe (IA normale),
   le terrain, l'événement et une règle farfelue (CH_DM, charge.js), tous tirés à partir de la date. On peut le rejouer autant
   qu'on veut. La première victoire du jour rapporte DLY_RW Volts ; chaque série de DLY_ST jours gagnés d'affilée, un booster.
   META.dly : won (dernier jour gagné), st (série), n (défis gagnés), bd / bs (meilleur écart du jour). */
const DLY_RW = 40, DLY_ST = 5, DLY_PAL = 6;
const dlyKey = () => todayKey();
const dlyPrev = day => new Date(Date.parse(day + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const dlyLeft = () => { const d = new Date(); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - d.getTime(); };
function dlyM() {
  let M = META.dly;
  if (!M || typeof M !== 'object' || Array.isArray(M)) M = META.dly = {};
  const day = x => (typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) ? x : ''), int = x => (Number.isFinite(+x) ? Math.max(0, Math.round(+x)) : 0);
  M.won = day(M.won); M.bd = day(M.bd); M.st = int(M.st); M.n = int(M.n); M.bs = int(M.bs);
  return M;
}
const dlyStreak = () => { const M = dlyM(), d = dlyKey(); return M.won === d || M.won === dlyPrev(d) ? M.st : 0; };
const dlyWon = () => dlyM().won === dlyKey();
function dlyOf(day) {
  const h = hashStr('defi-' + day), F = PLAYABLE, me = F[h % F.length], others = F.filter(f => f !== me), foe = others[(h >>> 4) % others.length];
  const tk = Object.keys(CH_TERR), terr = tk[(h >>> 8) % tk.length], dk = Object.keys(CH_DM).filter(k => !(CH_DM[k].no || []).includes(terr));   // pas de règle qui double celle du terrain
  return { day, me, foe, terr, dm: dk[(h >>> 12) % dk.length], seed: (h >>> 1) || 1,
    mine: duelFoe(me, DLY_PAL, 'defi-moi-' + day).deck, his: duelFoe(foe, DLY_PAL, 'defi-lui-' + day).deck };
}
function dlyStart() {
  const D = dlyOf(dlyKey()), sd = (f, deck, i) => ({ name: i ? CHEFS[FACTIONS[f].chef].n : 'Toi', fac: f, deck: deck.slice(), chef: i ? FACTIONS[f].chef : '', ai: i ? 2 : 0 });
  const S = chNew([sd(D.me, D.mine, 0), sd(D.foe, D.his, 1)], D.terr, undefined, { seed: D.seed, dm: D.dm });
  chStart({ mode: 'ai', me: 0, S, dly: { day: D.day }, info: { kind: 'dly', fac: D.me, deck: D.mine.slice(), title: 'Défi du jour', color: FACTIONS[D.me].c } });
}
const dlySub = () => (dlyWon() ? `Réussi · série ${dlyStreak()}` : CH_DM[dlyOf(dlyKey()).dm].n);
SCR.defi = el => {
  const D = dlyOf(dlyKey()), M = dlyM(), won = M.won === D.day, T = CH_TERR[D.terr], R = CH_DM[D.dm], F1 = FACTIONS[D.me], F2 = FACTIONS[D.foe], st = dlyStreak();
  const nextB = (st + 1) % DLY_ST === 0;
  el.innerHTML = `<div class="page">
    <h2 class="caption">Défi du jour</h2>
    <p class="dly-when">Nouveau défi dans ${untilTxt(dlyLeft())}</p>
    <div class="panel dly-rule"><i>${icon(R.i)}</i><div><b>${esc(R.n)}</b><p>${esc(R.d)}</p></div></div>
    <div class="dly-vs">
      <div class="panel dly-side" style="--hc:${F1.c}"><span class="lbl">Toi</span><b>${F1.n}</b><div class="row wrap">${soloTop(D.mine)}</div></div>
      <div class="panel dly-side" style="--hc:${F2.c}"><span class="lbl">Adversaire</span><b>${esc(CHEFS[F2.chef].n)} · ${F2.n}</b><div class="row wrap">${soloTop(D.his)}</div></div>
    </div>
    <div class="panel dly-terr"><i>${icon(T.i)}</i><div><b>${esc(T.n)}</b><p>${esc(T.d)}</p></div></div>
    <div class="dly-go">
      ${won ? `<p class="dly-ok">${icon('star')} Défi réussi aujourd’hui${M.bd === D.day && M.bs ? ` · meilleur écart +${M.bs}` : ''}</p>`
        : `<p class="dly-rw">Première victoire du jour : ${DLY_RW} Volts${nextB ? ' et 1 booster' : ''}</p>`}
      <p class="muted">Série : ${st} jour${st > 1 ? 's' : ''} · 1 booster tous les ${DLY_ST} jours d’affilée</p>
      <button class="btn primary big" data-act="dlygo">${won ? 'Rejouer' : 'Jouer'}</button>
    </div></div>`;
};
ACT.dlygo = () => { SFX.play('click'); closeModal(); dlyStart(); };
/* Fin d'un défi (appelée par chEndGame) : la fenêtre de résultat, sur l'écran du défi. */
function dlyEnd(o, a, b, ff) {
  const M = dlyM(), day = o && o.day, win = !ff && a > b, today = dlyKey(); let rw = null;
  if (win && day) {
    if (M.bd !== day || a - b > M.bs) { M.bd = day; M.bs = a - b; }
    if ((!M.won || M.won < day) && (day === today || day === dlyPrev(today))) {
      M.st = M.won === dlyPrev(day) ? M.st + 1 : 1; M.won = day; M.n++;
      rw = { sh: DLY_RW, b: M.st % DLY_ST === 0 ? 1 : 0 };
      META.sh += rw.sh; META.bo = (META.bo || 0) + rw.b;
    }
    save();
  }
  go('defi');
  openModal(win
    ? `<h2 class="caption">Défi réussi !</h2><p class="pz-res">${chNum(a)} à ${chNum(b)}</p>${rw ? `<p class="pz-res">+${rw.sh} Volts${rw.b ? ' · +1 booster' : ''} · série ${M.st}</p>` : ''}
      <div class="row center"><button class="btn primary" data-act="close">OK</button></div>`
    : `<h2 class="caption">${ff ? 'Abandon' : 'Raté'}</h2><p class="pz-res">${chNum(a)} à ${chNum(b)}</p>
      <div class="row center"><button class="btn primary" data-act="dlygo">Réessayer</button><button class="btn" data-act="close">Retour</button></div>`, true);
  if (typeof drawHud === 'function') drawHud();
}
