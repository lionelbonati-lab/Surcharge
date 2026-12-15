'use strict';
/* ============ Épreuves de faction : un chapitre par faction, rejouable à l'infini, plus dur à chaque cycle ============ */

const TRIAL_N = 5;   // combats par cycle, le dernier est un boss
const TRIAL_SAY = ['« Montre-moi ce que vaut ta faction. »', '« On ne passe pas sans m’avoir battu. »', '« Tu reviens ? Tu n’as donc rien appris. »', '« Cette fois, je ne retiendrai pas mes coups. »',
  '« L’épreuve commence. Elle ne finit jamais. »', '« Chaque cycle, je deviens plus fort. Et toi ? »', '« Tu es dans mon quartier, sur mon terrain. »', '« Prouve-le. »'];
const trialOf = f => { const t = META.trial[f]; return t && typeof t === 'object' ? { c: Math.max(0, t.c | 0), i: Math.min(TRIAL_N - 1, Math.max(0, t.i | 0)) } : { c: 0, i: 0 }; };
const trialOpen = () => !!META.done.s4;

/* Champion de la faction pour un combat : un de ses héros devient chef, et change à chaque cycle. */
function trialChampion(f, c, i) {
  const pool = Object.values(CARDS).filter(x => x.type === 'hero' && x.f === f && x.rar !== 'T' && !x.season);
  const boss = i === TRIAL_N - 1;
  const list = boss ? pool.filter(x => x.rar === 'E' || TOP(x.rar)) : pool.filter(x => !TOP(x.rar));
  const src = (list.length ? list : pool).slice().sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id));
  const h = src[(c * (boss ? 1 : 4) + i) % src.length], id = 't_' + h.id;
  if (!CHEFS[id]) CHEFS[id] = { n: h.name, pw: CHEFS[FACTIONS[f].chef].pw, art: Object.assign({ id: h.id, role: h.role, ty: h.ty, fc: (FACTIONS[h.f] || FACTIONS.neutre).c, rar: h.rar, evo: boss ? 1 : 0 }, h.art) };
  return id;
}
/* Difficulté : decks plus rares à chaque cycle et à chaque combat, artéfacts dès le cycle 2 (le boss du cycle 1 en a un).
   v177 : en mode Charge, le niveau (lv) et les PV (hp) ne comptent plus ; on les garde pour les sauvegardes. */
function trialFight(f, c, i) {
  const boss = i === TRIAL_N - 1, lv = Math.min(MAX_LV, 8 + c * 5 + i * 2), over = Math.max(0, 8 + c * 5 + i * 2 - MAX_LV) / 5;
  const hp = Math.round((70 + i * 14 + (boss ? 25 : 0)) * (1 + 0.1 * c + 0.25 * over));
  const seed = hashStr(f) % 997 + c * 13 + i;
  const deck = storyDeck([f], seed, Math.min(1, 0.15 + c * 0.1 + i * 0.03));
  const arts = Object.keys(ARTS).filter(a => a !== 'sablier');
  const art = c >= 2 || (boss && c >= 1) ? artAt(arts[(c + i) % arts.length], RAR_ORD[Math.min(5, 1 + Math.floor((c - 1) / 2))]) : '';   // Rare, puis une rareté de plus tous les 2 cycles
  return { f, c, i, boss, lv, hp, deck, art, chef: trialChampion(f, c, i), plv: c === 0 ? 1 : c < 3 ? 2 : 3, say: TRIAL_SAY[(c * 3 + i) % TRIAL_SAY.length],
    sh: 50 + 20 * c + 10 * i + (boss ? 100 + 40 * c : 0), b: boss ? 1 + Math.floor(c / 3) : 0 };
}
const trialAct = f => (PLAYABLE.indexOf(f) % 15) + 1;

SCR.trials = el => {
  if (!trialOpen()) { el.innerHTML = `<div class="page"><h2 class="caption">Épreuves de faction</h2><p class="narr">Bats le Baron Rouille (fin du chapitre 1 de l’histoire) pour ouvrir les épreuves.</p></div>`; return; }
  el.innerHTML = `<div class="page">
    <h2 class="caption">Épreuves de faction</h2>
    <p class="narr">Chaque faction a son épreuve : ${TRIAL_N} parties contre ses champions, la dernière contre un boss. Termine-la et elle recommence, plus dure : des decks plus rares, puis des artéfacts. Elle ne s’arrête jamais.</p>
    <p class="ohm-line">${ohmI()} Une partie d’épreuve coûte <b>${OHM.trial} Ohms</b>, gagnée ou perdue. Tu en as <b>${META.ohm || 0}</b> (${ohmNextTxt()}) · <button class="linkb" data-act="money">en avoir plus</button></p>
    <div class="trials">${PLAYABLE.map(f => {
      const t = trialOf(f), F = trialFight(f, t.c, t.i), ch = CHEFS[F.chef];
      return `<div class="panel trial" style="--hc:${FACTIONS[f].c}">
        <div class="tr-head"><b>${FACTIONS[f].n}</b><span class="tr-cyc">Cycle ${t.c + 1}</span></div>
        <div class="tr-body"><span class="nface">${figure(ch.art)}</span>
          <div><div class="tr-dots">${Array.from({ length: TRIAL_N }, (_, j) => `<i class="${j < t.i ? 'done' : j === t.i ? 'now' : ''}${j === TRIAL_N - 1 ? ' boss' : ''}"></i>`).join('')}</div>
          <p>${F.boss ? 'Boss' : 'Partie ' + (t.i + 1)} : <b>${ch.n}</b>${F.art ? ' · avec un artéfact' : ''}</p>
          <p class="muted">Record : ${(META.cnt['trial_' + f] || 0)} cycle${(META.cnt['trial_' + f] || 0) > 1 ? 's' : ''} terminé${(META.cnt['trial_' + f] || 0) > 1 ? 's' : ''}</p></div></div>
        <button class="btn primary" data-act="trialfight" data-id="${f}">Jouer</button></div>`;
    }).join('')}</div></div>`;
};
ACT.trialfight = el => {
  const f = el.dataset.id;
  if (!PLAYABLE.includes(f) || !trialOpen()) return;
  const t = trialOf(f), F = trialFight(f, t.c, t.i), ch = CHEFS[F.chef];
  openModal(`${mhead('Épreuve · ' + FACTIONS[f].n)}
    ${talkHTML(ch.art, ch.n, '')}
    <div class="sh-info">
      <p>Cycle <b>${t.c + 1}</b> · ${F.boss ? '<b>Boss</b>' : 'partie ' + (t.i + 1) + ' / ' + TRIAL_N} · IA : <b>Vétéran</b>${F.art ? ` · artéfact : ${artName(F.art)}` : ''}.</p>
      <div class="row"><span class="lbl">Ses cartes fortes</span>${typeof soloTop === 'function' ? soloTop(F.deck) : ''}</div>
      <div class="row"><span class="lbl">Ta faction</span>${facs().map(x => `<button class="pill${META.fac === x ? ' on' : ''}" data-act="trialfac" data-f="${x}" data-id="${f}" style="--tc:${FACTIONS[x].c}">${FACTIONS[x].n}</button>`).join('')}</div>
      <p class="muted">Récompense : ${F.sh} Volts${F.b ? ` et ${F.b} booster${F.b > 1 ? 's' : ''}` : ''}.</p>
      <button class="btn primary big" data-act="trialgo" data-id="${f}">Jouer ! · ${ohmI()} ${OHM.trial}</button>
      <p class="muted center">Tu as ${META.ohm || 0} Ohms (${ohmNextTxt()}).</p></div>`, true);
};
ACT.trialfac = el => { META.fac = el.dataset.f; save(); drawHud(); ACT.trialfight(el); };
ACT.trialgo = el => {
  const f = el.dataset.id, me = META.fac;
  if (!PLAYABLE.includes(f) || !needDeck(me)) return;
  if (!ohmPay(OHM.trial, 'cette partie d’épreuve')) return;   // v191 : une partie d'épreuve coûte des Ohms
  save();
  const t = trialOf(f), F = trialFight(f, t.c, t.i), ch = CHEFS[F.chef];
  const ok = startBattle({
    mode: 'story', me: 0,
    info: { kind: 'trial', tf: f, tc: t.c, ti: t.i, fac: me, deck: deckOf(me).slice(), oppLv: F.lv, act: trialAct(f), title: ch.n + ' !', color: FACTIONS[f].c },
    sides: [mySide(me, false), { name: ch.n, chefId: F.chef, plv: F.plv, hp: F.hp, ai: 2, deck: F.deck.slice(), lo: mkLoadout(F.deck, () => F.lv, null, false, aiItOf(F.lv, 2)), art: F.art }],
  });
  if (ok === false) { META.ohm = (META.ohm || 0) + OHM.trial; save(); drawHud(); }   // v216 : partie pas démarrée, Ohms rendus
};
function trialSettle(r, win, info) {
  const f = info.tf, t = trialOf(f), F = trialFight(f, info.tc, info.ti), ch = CHEFS[F.chef];
  if (!win) { r.retry = f; r.ract = 'trialfight'; r.sh = 10; r.sub = `${ch.n} garde l’épreuve. Revois ton deck, change de faction ou équipe un artéfact, puis reviens.`; return; }
  r.sh = F.sh; r.bo = F.b;
  if (t.c !== info.tc || t.i !== info.ti) { r.sub = `${ch.n} est battu.`; return; }   // combat déjà compté (autre appareil)
  if (F.boss) {
    META.trial[f] = { c: t.c + 1, i: 0 };
    META.cnt.trials = (META.cnt.trials || 0) + 1;
    META.cnt['trial_' + f] = Math.max(META.cnt['trial_' + f] || 0, t.c + 1);
    const N = trialFight(f, t.c + 1, 0);
    r.title = 'Épreuve terminée !';
    r.sub = `${ch.n} s’incline. Le cycle ${t.c + 1} des ${FACTIONS[f].n} est terminé.`;
    r.unlock = `Le cycle ${t.c + 2} commence : des decks plus rares${N.art ? ', avec des artéfacts' : ''}.`;
  } else {
    META.trial[f] = { c: t.c, i: t.i + 1 };
    r.sub = `${ch.n} est battu. Prochain adversaire : ${CHEFS[trialFight(f, t.c, t.i + 1).chef].n}${t.i + 1 === TRIAL_N - 1 ? ', le boss de l’épreuve' : ''}.`;
  }
}
QUESTS.push(
  { id: 'tr1', n: 'Épreuve réussie', d: 'Termine un cycle d’une épreuve de faction.', k: 'trials', g: 1, sh: 150, b: 1 },
  { id: 'tr5', n: 'Habitué des épreuves', d: 'Termine 5 cycles d’épreuves de faction.', k: 'trials', g: 5, sh: 300, b: 2 },
  { id: 'tr20', n: 'Sans fin', d: 'Termine 20 cycles d’épreuves de faction.', k: 'trials', g: 20, sh: 800, b: 4 },
);
