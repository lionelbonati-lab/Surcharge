'use strict';
/* ============ Combat : affichage, saisie, IA pas à pas et duel en ligne ============ */

let SEL = null;        // sélection en cours : { kind: 'card', hi } | { kind: 'unit', uid } | { kind: 'move', uid, mid } | { kind: 'power' }
let BUSY = false;      // une animation ou le tour adverse est en cours
let VIEW = 0;          // camp affiché en bas de l'écran
let PASSING = false;   // écran « passe l'appareil » du duel à deux
const RECT = {};       // dernière position connue de chaque héros et chef, pour les effets

/* ---------- Lancement d'un combat ---------- */
function mySide(f, arena) {
  const deck = deckOf(f).slice(), ch = FACTIONS[f].chef;
  return { name: myName(), chefId: ch, plv: plvOf(ch), deck, lo: myLo(deck, arena), art: artOf(f) };
}
function needDeck(f) { if (deckOk(f)) return true; toast(`Le deck ${FACTIONS[f].n} doit compter ${DECK_SIZE} cartes.`); return false; }
function startBattle(cfg) {
  if (cfg.mode !== 'net') cfg.sim = true;   // un seul mode de combat : le Simultané (le duel en ligne reste au tour par tour en attendant)
  newBattle(cfg);
  VIEW = cfg.mode === 'net' ? cfg.me : cfg.mode === 'local' ? B.turn : 0;
  SEL = null; BUSY = true; PASSING = false;
  for (const k in RECT) delete RECT[k];
  go('battle');
  return kickoff();
}
async function kickoff() {
  BUSY = true;
  SFX.play('ult');
  await splash(B.info.title, B.info.color);
  LOG = [];
  BUSY = false;
  if (B.vic) { const e = vicIntro(); SFX.play('draw'); banner(e[1], '#63d8c1', e[2]); await sleep(1500 / SPD()); if (B.vic === 'mis') toast('Ta mission : ' + misTxt(B.ms[VIEW])); vicTip(); }   // Otage, aux points, mission : annonce
  if (B.sim) return simRound();   // Simultané : la première manche commence
  if (B.mode === 'local') { PASSING = true; draw(); return; }
  await after();
}
/* Grand portrait d'un chef avec sa bulle, façon case de BD. */
function talkHTML(art, name, say, right) {
  return `<div class="talk${right ? ' r' : ''}"><div class="talkfig">${figure(art)}</div><div class="sbub"><b>${esc(name)}</b>${say}</div></div>`;
}
ACT.fight = el => {
  const s = STORY.find(x => x.id === el.dataset.id);
  if (!s) return;
  if (!META.done[s.id] && !(META.comic || {})[s.ch] && STORY.find(x => x.ch === s.ch) === s) { ACT.comic({ dataset: { ch: s.ch, id: s.id } }); return; }
  const ch = CHEFS[s.chef], p = POWERS[ch.pw], tc = {};
  s.deck.forEach(id => { const c = CARDS[id]; if (c.type === 'hero') tc[c.ty] = (tc[c.ty] || 0) + 1; });
  const types = Object.keys(tc).sort((a, b) => tc[b] - tc[a]).slice(0, 3);
  openModal(`${mhead(esc(ch.n))}
    ${talkHTML(ch.art, ch.n, s.say)}
    <div class="sheet">
    <div class="sh-info">
      <p>Héros de niveau <b>${s.lv}</b> · chef à <b>${kOf(s.lv)(s.hp)} PV</b> · pouvoir : ${p.n}.</p>
      <div class="row"><span class="lbl">Ses héros</span>${types.map(tyChip).join('')}</div>
      <div class="row"><span class="lbl">Ta faction</span>${facs().map(f => `<button class="pill${META.fac === f ? ' on' : ''}" data-act="prefac" data-f="${f}" data-id="${s.id}" style="--tc:${FACTIONS[f].c}">${FACTIONS[f].n} · niv. ${deckLv(f)}</button>`).join('')}</div>
      <p class="muted">Récompense : ${META.done[s.id] ? Math.round(s.rw.sh / 4) + ' Éclats (déjà battu)' : `${s.rw.sh} Éclats et ${s.rw.b} booster${s.rw.b > 1 ? 's' : ''}`}.</p>
      <button class="btn primary big" data-act="gostory" data-id="${s.id}">Combattre !</button></div></div>`, true);
};
ACT.prefac = el => { META.fac = el.dataset.f; save(); drawHud(); ACT.fight(el); };
ACT.gostory = el => {
  const s = STORY.find(x => x.id === el.dataset.id), f = META.fac;
  if (!s || !needDeck(f)) return;
  const ch = CHEFS[s.chef];
  startBattle({
    mode: 'story', me: 0, first: s.id === 's1' ? 0 : undefined,
    info: { kind: 'story', sid: s.id, fac: f, deck: deckOf(f).slice(), oppLv: s.lv, act: s.ch, title: ch.n + ' !', color: '#e8392f' },
    sides: [mySide(f, false), { name: ch.n, chefId: s.chef, plv: s.plv, hp: s.hp, ai: s.ch === 1 ? 1 : 2, deck: s.deck.slice(), lo: mkLoadout(s.deck, () => s.lv, null, false, aiItOf(s.lv, s.ch === 1 ? 1 : 2)), art: s.art || '', fb: '' }],
  });
};
ACT.playai = () => {
  const f = META.fac;
  if (!needDeck(f)) return;
  const of = DU.ai === 'rnd' ? pick(PLAYABLE) : DU.ai, lv = deckLv(f), och = FACTIONS[of].chef, deck = (DU.lvl === 1 ? STARTER : PRESET)[of].slice();
  startBattle({
    mode: 'ai', me: 0, grid: DU.grid, sim: !!DU.sim, vic: DU.vic || '', info: { kind: 'ai', fac: f, deck: deckOf(f).slice(), oppLv: lv, act: 2, title: DU.vic ? VIC[DU.vic].n + ' !' : 'Duel !', color: FACTIONS[of].c },
    sides: [mySide(f, false), { name: CHEFS[och].n, chefId: och, plv: DU.lvl === 1 ? 1 : Math.min(3, 1 + Math.floor(lv / 12)), ai: DU.lvl, deck, lo: mkLoadout(deck, () => lv, null, false, aiItOf(lv, DU.lvl)) }],
  });
};

/* ---------- Affichage ---------- */
const canPlay = () => !!B && !B.over && !BUSY && !PASSING && B.turn === VIEW && !B.p[VIEW].ai && (B.mode !== 'net' || B.turn === B.me);
function targetSet() {
  const m = new Map();
  if (!SEL || !canPlay()) return m;
  if (selThrown()) { const c = CARDS[B.p[VIEW].hand[SEL.hi]], r = throwR(c); G.foes(VIEW).forEach(t => { const n = G.foes(VIEW).filter(x => inImpact(x, t, r)).length; m.set(t.uid, `<i>${n} touché${n > 1 ? 's' : ''}</i>`); }); }
  else if (SEL.kind === 'card') { const id = B.p[VIEW].hand[SEL.hi]; if (id && !gNeedCell(id)) cardTargets(VIEW, id).forEach(t => m.set(t.uid, '')); }
  else if (SEL.kind === 'power') { const p = powerOf(VIEW); if (p.target) targetsOf(p.target, VIEW).forEach(t => m.set(t.uid, '')); }
  else if (SEL.kind === 'tk') G.foes(VIEW).forEach(t => m.set(t.uid, ''));
  else if (SEL.kind === 'move') {
    const u = find(SEL.uid), mv = MOVES[SEL.mid];
    if (u && needsTarget(mv)) moveTargets(VIEW, u, mv).forEach(t => {
      if (mv.k === 's') { m.set(t.uid, ''); return; }
      const tm = t.isChef ? 1 : typeMult(mv.t, utype(t));
      const nz = B.grid && mv.aoe && !t.isChef ? zoneOf(VIEW, mv, t).length : 0;
      m.set(t.uid, `<b>−${moveDmg(u, mv, t) * mhits(u, mv)}</b>${nz ? `<i>${nz} touché${nz > 1 ? 's' : ''}</i>` : ''}${tm > 1 ? '<i class="sup">super efficace</i>' : tm < 1 ? '<i class="res">peu efficace</i>' : ''}${mv.spl && !t.isChef && G.near(t).length ? '<i>+ éclats</i>' : ''}`);
    });
  }
  return m;
}
const chip = (k, n) => `<span class="chip" style="--c:${STATUS[k][3]}">${icon(STATUS[k][2])}${n || ''}</span>`;
function chipsHTML(u) {
  let h = '';
  for (const k of 'gcds') if (u[k]) h += `<span class="chip kw">${icon(KW[k][2])}</span>`;
  if (u.stun) h += chip('stun');
  if (u.tor) h += chip('tor', u.tor);
  if (u.weak) h += chip('weak');
  // (Fissuré a rejoint Brisé)
  if (u.up) h += chip('up');
  if (u.brn) h += chip('brn', u.brn);
  if (u.frz) h += chip('frz');
  if (aurasOf(u).length) h += `<span class="chip aura" title="Passif actif">${icon('star')}</span>`;
  if (u.mute) h += '<span class="chip mutec" title="Talent et passif annulés">∅</span>';
  if (u.sick && !u.stun) h += '<span class="chip zz">zz</span>';
  return h;
}
/* Effets sur un héros : des animations dessinées sur son portrait, sans icône ni changement de taille de la carte. */
function fxHTML(u) {
  const L = (cls, n) => `<span class="fx ${cls}">${'<i></i>'.repeat(n || 0)}</span>`;
  let h = '';
  if (aurasOf(u).length) h += L('fx-aura');
  if (u.s) h += L('fx-field');
  if (u.g) h += L('fx-guard');
  if (u.up) h += L('fx-up', 5);
  // Brisé : la silhouette se fissure
  if (u.weak) h += `<span class="fx fx-vuln"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M52 8L46 30 58 38 40 56 54 64 44 92M46 30L26 26M58 38L80 30M40 56L18 62M54 64L78 74" fill="none" stroke="#ff8a3d" stroke-width="3" stroke-linejoin="round"/><path d="M52 8L46 30 58 38 40 56 54 64 44 92" fill="none" stroke="#fff" stroke-width="1"/></svg></span>`;
  if (u.tor) h += L('fx-tor', 5);
  if (u.c) h += L('fx-haste', 4);
  if (u.d) h += L('fx-double', 2);
  if (u.mute) h += L('fx-mute');
  if (u.stun) h += L('fx-stun', 3);
  else if (u.sick) h += L('fx-zz', 3);
  return h;
}
/* Gel et Brûlure prennent tout le médaillon : croûte de givre et stalactites, ou flammes qui lèchent les bords. */
function stFx(u) {
  let h = '';
  if (u.frz) h += `<span class="stfx st-ice"><svg viewBox="0 0 100 125" preserveAspectRatio="none"><g fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"><path d="M4 40l14 8m-14 8l12-4M96 36l-14 10m14 10l-12-5M8 112l12-10m-4 14l8-9M92 114l-12-10m4 12l-8-8"/><path d="M50 4v10m-5-5h10M20 20l6 6m-6 0l6-6M80 20l-6 6m6 0l-6-6" stroke-width="1.2"/></g></svg>${'<i></i>'.repeat(5)}<b></b><b></b><b></b></span>`;
  if (u.brn) h += `<span class="stfx st-fire">${'<i></i>'.repeat(7)}${'<em></em>'.repeat(5)}</span>`;
  if (u.stun) h += `<span class="stfx st-sleep"><b>Z</b><b>z</b><b>z</b></span>`;   // Sonné : le héros s’endort
  return h;
}
/* Arcs électriques en zigzag le long de la bulle de paralysie (calculés une fois). */
const ZAP_ARCS = (() => {
  const arc = (a0, a1, r, n) => {
    let d = '';
    for (let j = 0; j <= n; j++) { const a = (a0 + (a1 - a0) * j / n) * Math.PI / 180, rr = r + (j % 2 ? 4 : -3); d += (j ? 'L' : 'M') + (50 + Math.cos(a) * rr).toFixed(1) + ' ' + (50 + Math.sin(a) * rr).toFixed(1); }
    return `<path d="${d}" fill="none" stroke="#fff6a8" stroke-width="2.2" stroke-linejoin="bevel"/><path d="${d}" fill="none" stroke="#fff" stroke-width=".8"/>`;
  };
  return `<g>${arc(-80, -20, 46, 7)}${arc(60, 120, 46, 7)}${arc(170, 215, 46, 6)}</g><g>${arc(10, 55, 44, 6)}${arc(230, 290, 44, 7)}</g>`;
})();
/* Les mêmes effets, écrits, dans le panneau d'un héros touché. */
function statusText(u) {
  const out = [];
  for (const k of 'gcds') if (u[k]) out.push(KW[k][0]);
  for (const k of ['stun', 'tor', 'weak', 'up', 'brn', 'frz']) if (u[k]) out.push(STATUS[k][0] + (k === 'tor' || k === 'brn' ? ' ' + u[k] : ''));
  if (u.ar) out.push('Armure ' + u.ar);
  { const pl = CARDS[u.id].pcl; if (u.pc && pl) out.push(typeof pl === 'function' ? pl(u) : pl + ' ' + u.pc); }   // compteur du pouvoir (Charges, tours d'Orage)
  if (u.cd > 0 && !u.mute) out.push('Pouvoir en recharge (' + u.cd + ')');
  if (u.mute) out.push(CARDS[u.id].pwn ? 'Pouvoir annulé' : 'Talent annulé');
  if (u.sick && !u.stun && !u.c && u.mv.length) out.push('Arrive tout juste : attaque au prochain tour');
  return out.join(' · ');
}
/* Pastille du pouvoir sur le portrait, du côté opposé à l'ATQ : étoile pour un pouvoir actif (allumée quand il est prêt,
   sinon les manches de recharge), onde pour un pouvoir passif ou continu. Grisée sous Amnésie. */
const PAS_ICO = 'echo';
function pwBadge(u, c) {
  if (!c.pwn || u.hos) return '';
  const m = c.pmv && MOVES[c.pmv], side = atkK(c) === 'd' && u.mv.length ? 'l' : 'r';
  if (!m) return `<i class="u-pw pas ${side}${u.mute ? ' off' : ''}" title="Pouvoir passif : ${esc(c.pwn)}${u.mute ? ' (effacé)' : ''}">${icon(PAS_ICO)}</i>`;
  const cd = u.cd > 0 && !u.mute ? u.cd : 0;
  return `<i class="u-pw act ${side}${u.mute ? ' off' : cd ? ' cd' : ' rdy'}" title="Pouvoir actif : ${esc(c.pwn)}${u.mute ? ' (effacé)' : cd ? ` (recharge : ${cd})` : ' (prêt)'}">${icon('star')}${cd ? `<b>${cd}</b>` : ''}</i>`;
}
/* Auras visibles sur le plateau, recalculées à chaque affichage : halo sur la case du héros qui la porte (vert : bonus pour son camp,
   rouge : malus pour l'adversaire, or : les deux, pâle : personne n'en profite encore), teinte sous les héros qui la reçoivent
   (verte ou rouge) et cases voisines marquées pour une aura de voisinage. */
let AUR = { src: {}, got: {}, nb: new Set() };
function auraView() {
  const v = { src: {}, got: {}, nb: new Set() };
  if (!B || !B.grid) return v;
  const units = B.p[0].board.concat(B.p[1].board).filter(x => alive(x) && !x.isChef);
  for (const u of units) for (const l of auraLinks(u)) {
    v.got[u.uid] = (v.got[u.uid] || 0) | (l.v > 0 ? 1 : 2);   // 1 : bonus reçu, 2 : malus reçu
    v.src[l.src.uid] = (v.src[l.src.uid] || 0) | (l.src.own === u.own ? 1 : 2);   // 1 : aide son camp, 2 : gêne l'adversaire
  }
  for (const m of units) {
    if (!aurasOf(m).length) continue;
    if (!(m.uid in v.src)) v.src[m.uid] = 0;
    if (aurasOf(m).some(auraNb)) for (let y = 0; y < GH; y++) for (let x = 0; x < rowW(y); x++) if (adj({ x, y }, m)) v.nb.add(m.own + ':' + x + ':' + y);
  }
  return v;
}
const auCls = s => ` au-src au-${['0', 'b', 'm', 'x'][s]}`;
function unitHTML(u, tg, mine, ok) {
  const c = CARDS[u.id], T = TYPES[c.ty], prev = tg.get(u.uid);
  const cls = ['unit', mine ? 'mine' : 'foe', u.hos ? 'hos' : '', u.pl ? 'pl' : '', mine && ok && !B.plan && canAct(u) ? 'can' : '', tg.has(u.uid) ? 'tgt' : '', SEL && SEL.uid === u.uid ? 'sel' : '', !u.hos && (u.sick || u.stun) ? 'idle' : '', u.brn ? 'burn' : '', u.frz ? 'frozen' : '', u.mute ? 'muted' : '', u.weak ? 'weakd' : '', u.stun ? 'stund' : '', u.tor ? 'tord' : '', u.up ? 'upd' : '', u.vuln ? 'vulnd' : ''].filter(Boolean).join(' ');
  const bc = (v, b) => (v > b ? ' bup' : v < b ? ' bdn' : '');
  return `<button class="${cls} f-${c.f} rar-${c.rar} ro-${c.role}${evoOf(u.lv) ? " evo" + evoOf(u.lv) : ""}" data-act="unit" data-uid="${u.uid}" data-cid="${u.id}" style="--tc:${T.c}">
    <span class="u-port"><span class="u-frame"></span>
      <span class="u-fig idle-${heroSig(c).idle}">${figure(heroArt(c, u.lv, u.own === VIEW || B.mode === 'local' ? undefined : 0))}${fxHTML(u)}</span>${stFx(u)}
      <span class="u-lv">${u.lv}</span><span class="u-ty">${icon(T.i)}</span>${B.sim && !u.hos ? simMark(u) : ''}${u.hos ? '<i class="u-sos">SOS</i>' : ''}
      ${u.mv.length || u.hos ? `<b class="${atkK(c) === 'd' ? 'u-t' : 'u-a'}${bc(effA(u), u.atq)}" title="ATQ${effA(u) !== u.atq ? ' (base ' + u.atq + ', aura ' + (effA(u) > u.atq ? '+' + (effA(u) - u.atq) : '−' + (u.atq - effA(u))) + ')' : ''}">${icon(atkIco(c))}${effA(u)}</b>` : ''}${pwBadge(u, c)}
    </span>
    <span class="hpbar${u.hp / u.maxHp <= .3 ? " low" : ""}"><i style="width:${clamp(u.hp / u.maxHp * 100, 0, 100)}%"></i><span>${Math.max(0, u.hp)}${u.ar ? ' +' + u.ar : ''}</span></span>${B.plan ? simPlanMark(u) : ''}
    <span class="u-name">${esc(c.name)}</span>
    ${prev ? `<span class="u-prev">${prev}</span>` : ''}
  </button>`;
}
/* Grille : un héros joué attend sa case tant qu'elle n'est pas choisie. */
const gNeedCell = id => !!B.grid && CARDS[id] && CARDS[id].type === 'hero' && !(SEL && SEL.cell);
/* Cases à choisir sur le terrain du camp i : pose d'un héros, déplacement, ou destination d'une Télékinésie (terrain adverse). */
function pickCells(i) {
  if (!B.grid || !SEL || !canPlay()) return [];
  if (i === VIEW && SEL.kind === 'card' && gNeedCell(B.p[VIEW].hand[SEL.hi])) return freeCells(VIEW);
  if (i === VIEW && SEL.kind === 'walk') { const u = find(SEL.uid); return u ? walkCells(u) : []; }
  if (i !== VIEW && SEL.kind === 'tk2') return freeCells(i);
  if (i !== VIEW && selThrown()) return freeCells(i);   // un objet lancé vise aussi une case vide
  return [];
}
const selThrown = () => !!(B && B.grid && SEL && SEL.kind === 'card' && thrown(CARDS[B.p[VIEW].hand[SEL.hi]]));
const posOf = uid => { const u = find(uid); return u && !u.isChef ? { x: u.x, y: u.y } : null; };
function gridHTML(i, tg) {
  const mine = i === VIEW, ok = canPlay(), b = B.p[i].board.filter(u => !u.gone), pc = pickCells(i), ys = mine ? [0, 1, 2] : [2, 1, 0];
  let h = '';
  for (const y of ys) for (let x = 0; x < rowW(y); x++) {   // chaque case couvre 2 demi-colonnes : la rangée décalée des hexagones tombe entre deux cases
    const u = b.find(o => o.x === x && o.y === y) || hosAt(i, x, y), sel = SEL && SEL.cell && mine && SEL.cell.x === x && SEL.cell.y === y;
    const ga = `grid-area:${ys.indexOf(y) + 1}/${dc({ x, y }) + 1}/span 1/span 2`;
    // Auras : halo sur la case de celui qui la porte, teinte sous ceux qui la reçoivent, cases voisines d'une aura de voisinage
    const nb = AUR.nb.has(i + ':' + x + ':' + y) ? ' au-nb' : '', got = u && AUR.got[u.uid];
    const au = u && u.uid in AUR.src ? auCls(AUR.src[u.uid]) : got ? ` au-got${got & 1 ? ' au-up' : ''}${got & 2 ? ' au-dn' : ''}` : nb;
    if (u && hexG()) h += `<span class="hexc${au}" style="${ga}"></span>`;   // plateau : la tuile reste visible sous le héros
    h += u ? unitHTML(u, tg, mine, ok).replace('style="--tc:', `style="${ga};--tc:`)
      : `<span class="slot${pc.some(c => c.x === x && c.y === y) ? ' pick' : ''}${sel ? ' picked' : ''}${nb}" style="${ga}" data-act="cell" data-i="${i}" data-x="${x}" data-y="${y}"></span>`;
  }
  return h;
}
function rowHTML(i, tg) {
  if (B.grid) return gridHTML(i, tg);
  const mine = i === VIEW, ok = canPlay(), b = B.p[i].board;
  return b.map(u => unitHTML(u, tg, mine, ok)).join('') + '<span class="slot"></span>'.repeat(Math.max(0, BOARD_MAX - b.length));
}
/* Ce que le chef porte (artéfact, implants de patrouille) : un badge dessiné sur son portrait, qu'on touche pour lire les effets. */
const gearOf = i => { const s = B.p[i], l = []; if (s.art && artObj(s.art)) l.push(['art', s.art]); (s.imp || []).forEach(id => { if (typeof IMPLANTS !== 'undefined' && IMPLANTS[id]) l.push(['imp', id]); }); return l; };
function gearBadge(i) {
  const l = gearOf(i);
  if (!l.length || typeof lootOf !== 'function') return '';
  const o = lootOf(l[0][0], l[0][1]);
  return `<button class="cgear" data-act="cgear" data-i="${i}" aria-label="Artéfact et implants de ${esc(B.p[i].name)}">${o ? o.svg : ''}${l.length > 1 ? `<i>${l.length}</i>` : ''}</button>`;
}
ACT.cgear = el => { const i = +el.dataset.i; if (B && B.p[i]) openModal(lootHTML(gearOf(i), i === VIEW ? 'Ton équipement de chef' : 'Équipement de ' + esc(B.p[i].name), null, 1), true); };
function stripHTML(i, mine, tg) {
  const s = B.p[i], ch = CHEFS[s.chefId], p = powerOf(i), c = s.chef, hp = Math.max(0, c.hp);
  const S = surgeOf(i), full = s.sg >= SURGE_MAX, go = mine && full && canPlay() && !B.sim && !surgeWhyNot(i);   // Simultané : la Surcharge part toute seule, la jauge ne sert qu'à l'information
  const gauge = `<button class="sgb${full ? ' full' : ''}${go ? ' go' : ''}${mine && SEL && SEL.kind === 'surge' ? ' sel' : ''}" data-act="surge" data-i="${i}" style="--sc:${FACTIONS[s.sf] ? FACTIONS[s.sf].c : '#63d8c1'}" aria-label="Surcharge : ${S.n}, ${s.sg} %"><i style="width:${s.sg}%"></i><span>${icon(S.icon)}${full ? (mine && !B.sim ? 'SURCHARGE !' : 'Surcharge prête') : 'Surcharge ' + s.sg + ' %'}</span></button>`;
  // Toucher le chef montre ce qui reste dans le deck ; en grille, le compte du deck est une pastille sur son portrait.
  const left = `<span class="pfw" data-act="deck" data-i="${i}"><span class="pface" data-uid="c${i}" style="--hc:${ch.f ? FACTIONS[ch.f].c : '#b9b2a3'}">${figure(ch.art)}</span>${gearBadge(i)}${B.grid ? `<i class="dkn" title="Cartes dans le deck">${s.deck.length}</i>` : ''}</span>
    <div class="pbars"><div class="bname">${esc(s.name)}${s.name !== ch.n ? ` <small>${ch.n}</small>` : ''}</div>
    <div class="hprow"><span class="hpbar"><i style="width:${hp / c.maxHp * 100}%"></i><span>${hp} / ${c.maxHp}</span></span>${c.ar ? `<span class="blk">${icon('wall')}${c.ar}</span>` : ''}</div>${gauge}</div>`;
  // En grille, le cadre du camp qui joue s'allume à la couleur de sa faction.
  const tgt = (tg.has('c' + i) ? ' tgt' : '') + (B.grid && B.turn === i && !B.over ? ' act' : ''), fc = FACTIONS[s.sf] ? FACTIONS[s.sf].c : '#ffd21f';
  // Grille : la barre adverse tient sur une ligne fine (portrait, PV avec un filet de Surcharge, main, énergie, menu).
  if (!mine && B.grid) return `<div class="bstrip foe slim${tgt}" data-act="chef" data-i="${i}" style="--fc:${fc}">
    <span class="pfw" data-act="deck" data-i="${i}"><span class="pface" data-uid="c${i}" style="--hc:${ch.f ? FACTIONS[ch.f].c : '#b9b2a3'}">${figure(ch.art)}</span>${gearBadge(i)}</span>
    <span class="slimhp" title="${esc(s.name)} · Surcharge ${s.sg} %"><span class="hpbar"><i style="width:${hp / c.maxHp * 100}%"></i><span>${hp} / ${c.maxHp}</span></span><i class="sgline${full ? ' full' : ''}" style="--sc:${FACTIONS[s.sf] ? FACTIONS[s.sf].c : '#63d8c1'};width:${s.sg}%"></i></span>${c.ar ? `<span class="blk">${icon('wall')}${c.ar}</span>` : ''}
    ${vicChip()}<span class="slimn">${icon('cards')}${s.hand.length}</span><span class="energy mini">${s.energy}</span>
    <button class="hud-btn" data-act="bmenu" aria-label="Menu">☰</button></div>`;
  if (!mine) return `<div class="bstrip foe${tgt}" data-act="chef" data-i="${i}" style="--fc:${fc}">${left}
    <span class="pile">Main<b>${s.hand.length}</b></span>${B.grid ? '' : `<span class="pile">Deck<b>${s.deck.length}</b></span>`}<span class="energy mini">${s.energy}</span>
    <button class="hud-btn" data-act="bmenu" aria-label="Menu">☰</button></div>`;
  const ok = canPlay(), why = powerWhyNot(i);
  return `<div class="bstrip me${tgt}" data-act="chef" data-i="${i}" style="--fc:${fc}">${left}
    ${B.grid ? '' : `<span class="pile dk">Deck<b>${s.deck.length}</b></span>`}
    <button class="btn small pw${B.sim ? ' auto' : ''}${SEL && SEL.kind === 'power' ? ' sel' : ''}${!ok || why ? ' off' : ''}" data-act="power" aria-label="${B.sim ? 'Pouvoir automatique' : 'Pouvoir'} : ${p.n}"${B.sim ? ' title="Automatique : ton chef le lance quand il vaut le coup"' : ''}>${icon(p.icon)}<span>${p.n}</span><i>${pwCost(i)}</i></button>
    ${B.grid && ok ? `<button class="energy endb${s.energy ? '' : ' zero'}${hasAction(i) ? '' : ' done'}" data-act="endturn" aria-label="${B.plan ? 'Prêt : lancer la manche' : 'Fin du tour'}" title="${B.plan ? 'Appuie quand ta manche est prête' : 'Appuie pour finir ton tour'}">${s.energy}<small>/${s.emax}</small><i>${B.plan ? 'PRÊT' : 'FIN'}</i></button>` : `<span class="energy${s.energy ? '' : ' zero'}">${s.energy}<small>/${s.emax}</small></span>`}</div>`;   // grille : la pastille d'énergie sert aussi à finir le tour
}
function midHTML() {
  const mineTurn = B.turn === VIEW;
  let hint;
  if (NET.on && NET.note) hint = NET.note;
  else if (NET.on && NET.away) hint = 'Ton adversaire ne répond plus. Tu peux réclamer la victoire depuis le menu ☰.';
  else if (!canPlay()) hint = B.over || mineTurn ? '' : `${esc(B.p[B.turn].name)} joue…`;
  else if (!SEL) hint = B.sim ? 'Place tes cartes : tes héros attaquent tout seuls.' : 'Joue une carte, ou touche un héros pour attaquer.';
  else if (SEL.kind === 'card' && gNeedCell(B.p[VIEW].hand[SEL.hi])) hint = `<b>${esc(CARDS[B.p[VIEW].hand[SEL.hi]].name)}</b> : choisis sa case sur ton terrain.`;
  else if (SEL.kind === 'walk') hint = hasBond(find(SEL.uid) || { id: 'drone' }) ? 'Bond : choisis n’importe quelle case libre.' : 'Déplacement : choisis une case libre à côté.';
  else if (selThrown()) { const c = CARDS[B.p[VIEW].hand[SEL.hi]], r = throwR(c); hint = `<b>${esc(c.name)}</b> : lance-le sur une case en face. Il touche les héros à ${r} case${r > 1 ? 's' : ''} ou moins de l’impact${FALL[B.p[VIEW].hand[SEL.hi]] ? ', moins fort en s’éloignant du centre' : ''}.`; }
  else if (SEL.kind === 'tk') hint = '<b>Télékinésie</b> : choisis le héros adverse à déplacer.';
  else if (SEL.kind === 'tk2') hint = '<b>Télékinésie</b> : choisis sa nouvelle case, en face.';
  else if (SEL.kind === 'card') { const id = B.p[VIEW].hand[SEL.hi], c = CARDS[id]; hint = `<b>${esc(c.name)}</b> : ${c.target && cardTargets(VIEW, id).length ? 'choisis une cible.' : 'touche-la encore pour la jouer.'}`; }
  else if (SEL.kind === 'power') hint = `<b>${powerOf(VIEW).n}</b> : choisis une cible.`;
  else if (SEL.kind === 'surge') { const S = surgeOf(VIEW); hint = `<b>${S.n}</b> : ${S.text(kOf(B.p[VIEW].lv))} Touche encore la jauge pour la déclencher.`; }
  else if (SEL.kind === 'move') hint = `<b>${MOVES[SEL.mid].n}</b> : choisis une cible.`;
  else { const u = find(SEL.uid); hint = u && !u.mv.length ? 'Soutien : son pouvoir agit tout seul.' : u && u.own === VIEW ? (B.sim ? 'Attaque automatique : il choisit seul sa cible, à sa Vitesse.' : 'Choisis une attaque.') : B.sim ? 'Héros adverse : voici sa fiche.' : 'Voici ses attaques.'; }
  const ok = canPlay();
  // Grille : plus de bande au centre. Seule une consigne flotte sur la ligne centrale quand il y a quelque chose à choisir.
  // Grille : pendant ton tour, le bouton Fin du tour trône au centre du plateau ; sinon une consigne y flotte.
  if (B.grid && SEL && canPlay()) return `<span class="bhint gfloat">${hint}<button class="gcancel" data-act="handtog" aria-label="Annuler">✕</button></span>`;
  if (B.grid) return mineTurn && !SEL && !B.over ? '' : `<span class="bhint gfloat">${hint}</span>`;   // Fin du tour : au-dessus de la main (gridHandHTML)
  return `<span class="caption turncap${mineTurn ? '' : ' foe'}">Tour ${B.round} · ${mineTurn ? (B.mode === 'local' ? esc(B.p[VIEW].name) : 'à toi') : 'adversaire'}</span><span class="bhint">${hint}</span>
    <span class="bacts"><button class="btn small autob${META.auto ? ' on' : ''}" data-act="auto" aria-pressed="${META.auto ? 'true' : 'false'}" title="Mode auto : l’IA joue pour toi">Auto</button><button class="btn small endturn${ok ? ' primary' : ''}" data-act="endturn"${ok ? '' : ' disabled'}>Fin du tour</button></span>`;
}
function handHTML(i) {
  const s = B.p[i], ok = canPlay();
  return `<div class="hand">${s.hand.map((id, hi) => cardHTML(id, { act: 'hand', lv: CARDS[id].type === 'hero' ? loOf(i, id).lv : s.lv, cls: (ok && !whyNot(i, hi) ? '' : 'off') + (SEL && SEL.kind === 'card' && SEL.hi === hi ? ' sel' : ''), attr: ` data-hi="${hi}"` })).join('')}</div>`;
}
function moveBtn(u, id, mine) {
  const m = MOVES[id], T = TYPES[m.t], why = mine ? moveWhyNot(u.own, u, m) : '';
  const dmg = m.k === 's' ? '' : moveDmg(u, m, null), nh = mhits(u, m), all = allOf(u, m), zone = all ? (all === 2 ? 'Tous + chef' : 'Tous') : B.grid && m.aoe ? zoneLbl(m) + (m.aoe === 2 ? ' + chef' : '') : m.aoe === 2 ? 'Zone totale' : m.aoe ? 'Zone' : m.spl ? 'Éclats' : '';
  let mtx = moveText(m, u.lv);
  if (B.grid && m.aoe) { const s = zshape(m); mtx = mtx.replace(/tous les (héros adverses|ennemis)/, s === 'L' ? 'les héros adverses de la colonne visée' : s === 'C' ? 'la cible, puis saute d’un héros adverse collé à l’autre (une case vide l’arrête)' : `les héros adverses à ${s} case${s > 1 ? 's' : ''} ou moins du point visé${FALL[m.id] ? ' (moins fort en s’éloignant du centre)' : ''}`); }
  return `<button class="mvb k-${m.k}${SEL.mid === id ? ' sel' : ''}${!mine || why ? ' off' : ''}" data-act="move" data-id="${id}" style="--tc:${T.c}" title="${esc(m.n + (m.k !== 's' ? ' (attaque ' + CAT[mcat(m)][0].toLowerCase() + ', contre la ' + CAT[mcat(m)][2] + ')' : '') + ' : ' + (why || mtx || ''))}">
    <span class="mv-c">${mcost(u, m)}</span>
    <span class="mv-n">${catChip(m, true)}${esc(m.n)}</span>
    <span class="mv-i"><em>${icon(m.pw && m.k === 's' ? 'star' : KIND[m.k][1])}${m.pw ? (m.k === 's' ? 'Pouvoir' : 'Pouvoir · ' + KIND[m.k][0]) : KIND[m.k][0]}</em><em class="mv-t">${icon(T.i)}${T.n}</em>${zone ? `<em class="mv-z">${zone}</em>` : ''}${m.cd ? `<em class="mv-z">Recharge ${m.cd}</em>` : ''}</span>
    <small>${esc(why || mtx ||(m.k === 'm' ? 'Au contact : la Garde l’arrête.' : 'À distance : ignore la Garde.'))}</small>
    ${dmg !== '' ? `<span class="mv-d"><b>${dmg}</b>${nh > 1 ? `<i>×${nh}</i>` : ''}</span>` : `<span class="mv-d st">${icon('star')}</span>`}
  </button>`;
}
function movePanelHTML() {
  const u = find(SEL.uid), c = CARDS[u.id], mine = u.own === VIEW && canPlay();
  const kws = c.kw && !u.mute ? c.kw.split('').filter(k => u[k]).map(k => KW[k][0]).join(', ') : '';
  const tal = u.mute ? (c.pwn ? 'Pouvoir effacé.' : 'Talent effacé.') : (c.pwn && !c.pmv ? c.pwn + ' : ' : '') + ([kws, cardText(c, u.lv)].filter(Boolean).join('. ') || 'Pas de talent particulier.');
  return `<div class="mpanel">
    <div class="mp-head"><b>${esc(c.name)}</b>${tyChip(c.ty)}<span>niv. ${u.lv}</span><span class="mp-def" title="DÉF : défense physique · DSP : défense spéciale">${icon('shield')}DÉF ${effDef(u)}${icon('hex')}DSP ${effDsp(u)}</span><span class="hud-fill"></span><button class="hud-btn" data-act="unsel">Retour</button></div>
    <div class="mp-tal">${esc(tal)}${statusText(u) ? `<br><b class="mp-st">${esc(statusText(u))}</b>` : ''}</div>
    <div class="mp-grid">${u.mv.length ? u.mv.map(id => moveBtn(u, id, mine)).join('') : '<p class="mp-sup">Soutien : il n’attaque pas. Son pouvoir agit tout seul tant qu’il est en jeu.</p>'}</div>
    <div class="mp-walk">
    ${B.grid && u.own === VIEW && canWalk(u) ? `<button class="btn small walkb${walkWhyNot(VIEW, u) || !mine ? ' off' : ''}" data-act="walk">${icon(hasBond(u) ? 'bolt' : 'fist')}<span class="wl">${hasBond(u) ? 'Bond : sauter sur une case libre' : 'Se déplacer d’une case'}</span><span class="ws">${hasBond(u) ? 'Bond' : 'Bouger'}</span> <small>gratuit, 1 fois par tour</small></button>` : ''}
    ${B.grid && u.own === VIEW && hasTk(u) && !u.tk ? `<button class="btn small walkb${tkWhyNot(VIEW, u) || !mine ? ' off' : ''}" data-act="tk">${icon('eye')}<span class="wl">Télékinésie : déplacer un héros adverse</span><span class="ws">Télékinésie</span> <small>${TK_COST} Énergie, 1 fois par tour</small></button>` : ''}
    </div>
  </div>`;
}
/* Grille : la main reste affichée en bas ; le panneau d'attaques monte par-dessus
   mon terrain jusqu'à la ligne centrale. Pendant qu'on choisit une case ou une cible, tout se replie. */
let HANDOPEN = false;   // (ancien repli de la main, plus utilisé)
/* Fiche express d'un héros : la carte de héros choisie dans la main (pour la poser), ou un héros touché sur le plateau (Simultané).
   Stats, pouvoir au niveau du héros avec ses paliers, actif ou passif, recharge, auras reçues ou données.
   Elle flotte au-dessus du terrain adverse (sur le côté d'un écran large) : les cases où poser restent libres et cliquables. */
function hinfoHTML() {
  if (!B || !SEL || PASSING || B.over) return '';
  let u, c;
  if (SEL.kind === 'card') {
    const id = B.p[VIEW].hand[SEL.hi]; c = CARDS[id];
    if (!c || c.type !== 'hero') return '';
    const lo = loOf(VIEW, id), st = heroStats(c, lo.lv);
    u = { id, lv: lo.lv, own: VIEW, hp: st.pv, maxHp: st.pv, atq: st.atq, def: st.def, dsp: st.dsp, mv: lo.mv.slice(0, 4), ar: 0, up: 0, cd: 0 };   // le héros tel qu'il arrivera (équipement compris), sans le poser
    for (const k of c.kw) u[k] = 1;
    if (lo.it && lo.it.length && typeof applyItems === 'function') applyItems(u, lo.it, lo.lv);
  } else if (SEL.kind === 'unit' && B.sim) {
    u = find(SEL.uid); if (!u || u.isChef || u.hos) return ''; c = CARDS[u.id];
  } else return '';
  const on = !!u.uid, mine = u.own === VIEW, lv = u.lv, T = ptier(lv), m = c.pmv && MOVES[c.pmv], rd = B.sim ? 'manche' : 'tour';
  const sv = (ico, lbl, v, b, ttl) => `<span class="hi-s${v > b ? ' up' : v < b ? ' dn' : ''}" title="${ttl}">${icon(ico)}<em>${lbl}</em><b>${v}</b></span>`;
  const stats = `<span class="hi-s" title="Points de vie">${icon('heart')}<em>PV</em><b>${on ? `${Math.max(0, u.hp)}<small>/${u.maxHp}</small>` : u.maxHp}${u.ar ? `<small> +${u.ar}</small>` : ''}</b></span>`
    + (c.role !== 'S' ? sv(atkIco(c), 'ATQ', on ? effA(u) : u.atq, u.atq, 'Attaque') : '')
    + sv('shield', 'DÉF', on ? effDef(u) : u.def, u.def, 'Défense physique') + sv('hex', 'DSP', on ? effDsp(u) : u.dsp, u.dsp, 'Défense spéciale')
    + (B.sim ? sv('speed', 'VIT', spdOf(u), clamp(baseSpd(u.id) + (u.spd || 0), 1, 12), 'Vitesse : les plus rapides frappent d’abord') : '');
  const kw = c.kw ? c.kw.split('').map(k => KW[k][0]).join(', ') + '. ' : '';
  const kind = m ? `<span class="hi-k act">${icon('star')}Actif · recharge ${m.cd} ${rd}${m.cd > 1 ? 's' : ''}</span>` : `<span class="hi-k pas">${icon(PAS_ICO)}Passif${c.aura ? ' · aura' : ''}</span>`;
  const state = !on || !c.pwn ? '' : u.mute ? '<b class="hi-st off">Effacé</b>' : m ? (u.cd > 0 ? `<b class="hi-st cd">${icon('hourglass')}${u.cd}</b>` : '<b class="hi-st rdy">Prêt</b>') : '';
  const pw = c.pwn ? `<div class="hi-pw"><div class="hi-pwh">${icon('star')}<b>${esc(c.pwn)}</b>${kind}${state}</div><p>${esc(kw + cardText(c, lv))}</p>
    <ul class="hi-tiers">${PW_LV.map((L, j) => `<li class="${T > j ? 'got' : ''}">${icon(T > j ? 'star' : 'lock')}<b>Niv. ${L}</b> ${esc(c.pwu[j])}</li>`).join('')}</ul></div>`
    : `<div class="hi-pw"><p>${esc(kw + (cardText(c, lv) || 'Pas de pouvoir.'))}</p></div>`;
  const bm = u.mv.length && MOVES[basicMove(c)];
  const atk = c.role === 'S' ? '<p class="hi-l">Soutien : n’attaque pas et ne riposte pas.</p>'
    : bm ? `<p class="hi-l">${icon(KIND[bm.k][1])}Attaque : <b>${esc(bm.n)}</b> · ${KIND[bm.k][0]} · ${CAT[mcat(bm)][0].toLowerCase()}${B.sim && mine ? ' · <b>automatique</b>, à sa Vitesse' : ''}</p>` : '';
  // Auras : celles qu'il reçoit (et de qui), et celle qu'il porte
  const KL = { atq: 'ATQ', def: 'DÉF', dsp: 'DSP' }, links = on ? auraLinks(u) : [];
  let au = links.length ? `<p class="hi-l hi-au">${icon(PAS_ICO)}Reçoit : ${links.map(l => `<span class="${l.v > 0 ? 'up' : 'dn'}">${l.v > 0 ? '+' + l.v : '−' + -l.v} ${KL[l.k]}</span> ${l.src === u ? '(son aura)' : 'de ' + esc(CARDS[l.src.id].name) + (l.src.own !== u.own ? ' (adverse)' : '')}`).join(' · ')}</p>` : '';
  if (c.aura && (!on || aurasOf(u).length)) {
    const n = on ? B.p[0].board.concat(B.p[1].board).filter(x => alive(x) && x !== u && auraLinks(x).some(l => l.src === u)).length : 0;
    au += `<p class="hi-l hi-au">${icon(PAS_ICO)}${auraNb(u.id) ? (n ? `Son aura de voisinage agit sur ${n} héros collé${n > 1 ? 's' : ''} à lui.` : 'Aura de voisinage : pose des alliés sur les cases à côté de lui.') : on ? `Son aura agit sur ${n} autre${n > 1 ? 's' : ''} héros.` : 'Son aura agit tant qu’il est en jeu.'}</p>`;
  }
  const st = on ? statusText(u) : '';
  return `<div class="hinfo${mine ? '' : ' foe'}" role="dialog" aria-label="Fiche : ${esc(c.name)}" style="--tc:${TYPES[c.ty].c}">
    <div class="hi-head">${tyChip(c.ty)}<b>${esc(c.name)}</b><span class="hi-lv">niv. ${lv} · ${ROLES[c.role].n}</span><button class="hi-x" data-act="${SEL.kind === 'card' ? 'handtog' : 'unsel'}" aria-label="Fermer la fiche">✕</button></div>
    <div class="hi-stats">${stats}</div>${pw}${atk}${au}${st ? `<p class="hi-l hi-sts">${esc(st)}</p>` : ''}
  </div>`;
}
function gridHandHTML(m) {
  const s = B.p[m], card = SEL && SEL.kind === 'card' ? CARDS[s.hand[SEL.hi]] : null;
  const panel = SEL && SEL.kind === 'unit' && !B.sim && find(SEL.uid), open = HANDOPEN && !SEL;
  // La main reste toujours visible, cartes entières ; seul le panneau d'attaques d'un héros prend sa place (duel en ligne :
  // en Simultané, le héros touché se lit dans la fiche express, hinfoHTML, et la main reste là pour continuer à poser).
  return `<div class="handwrap gh${panel ? ' mp' : ' peek shown'}">
    ${panel ? movePanelHTML() : handHTML(m)}
    
  </div>`;
}
function layoutHand() {
  const h = $('.hand', SCREEN);
  if (!h) return;
  const cards = $$('.card', h), n = cards.length;
  if (!n) return;
  const w = cards[0].offsetWidth, ov = n > 1 ? Math.max(-10, Math.ceil((n * w - (h.clientWidth - 14)) / (n - 1))) : 0;
  cards.forEach((c, i) => {
    const t = n > 1 ? i / (n - 1) - 0.5 : 0;
    c.style.setProperty('--ov', ov + 'px'); c.style.setProperty('--r', (t * Math.min(12, n * 2)).toFixed(1) + 'deg'); c.style.setProperty('--y', Math.round(t * t * 26) + 'px');
    c.style.transformOrigin = Math.round((t + 0.5) * 100) + '% 100%';   // une carte agrandie reste dans l'écran
  });
  /* La carte choisie s'agrandit, mais jamais par-dessus une case ou une cible qu'il faut toucher : l'agrandissement s'arrête à leur bord. */
  const sel = $('.card.sel', h);
  if (sel && B && B.grid) {
    const r = sel.getBoundingClientRect(), ch = sel.offsetHeight, cx = (r.left + r.right) / 2, half = sel.offsetWidth;
    let lim = -1;
    $$('.slot.pick, .unit.tgt', SCREEN).forEach(t => { const b = t.getBoundingClientRect(); if (b.bottom < r.bottom && b.right > cx - half && b.left < cx + half) lim = Math.max(lim, b.bottom - 8); });
    sel.style.setProperty('--zs', lim < 0 ? 1.8 : clamp((r.bottom - lim) / ch, 1.06, 1.8).toFixed(2));
  }
}
SCR.battle = el => {
  if (!B) { go('hub'); return; }
  if (PASSING) {
    el.innerHTML = `<div class="page end"><h1>${esc(B.p[B.turn].name)}</h1><p class="narr">À toi de jouer. Prends l’appareil, puis touche « Prêt » : ta main reste cachée jusque-là.</p><button class="btn primary big" data-act="ready">Prêt</button></div>`;
    return;
  }
  if (SEL && SEL.uid && !find(SEL.uid)) SEL = null;
  if (SEL && SEL.kind === 'card' && !B.p[VIEW].hand[SEL.hi]) SEL = null;
  const m = VIEW, o = 1 - m, tg = targetSet();
  AUR = auraView();
  const moving = B.grid && SEL && (SEL.kind === 'walk' || SEL.kind === 'tk2');   // le plateau hexagonal ne se montre qu'en déplacement
  el.innerHTML = `<div class="battle${B.grid ? ' grid' : ''}${moving ? ' moving' : ''}" style="background-image:url('${skyline(B.info.act || 2)}')">
    ${stripHTML(o, false, tg)}
    <div class="brow foe${B.grid ? ' gr' + (hexG() ? ' hx' : '') : ''}">${rowHTML(o, tg)}</div>
    <div class="bmid${B.plan ? ' sim' + (simLeft() <= 5 ? ' hurry' : '') : ''}"${B.plan ? ` style="--p:${simPct()}%"` : ''}>${midHTML()}${B.plan ? simBarHTML() : ''}</div>
    <div class="brow me${B.grid ? ' gr' + (hexG() ? ' hx' : '') : ''}">${rowHTML(m, tg)}</div>
    ${B.grid ? gridHandHTML(m) : `<div class="handwrap${SEL && SEL.uid && !B.sim ? ' mp' : ''}">${SEL && SEL.uid && !B.sim ? movePanelHTML() : handHTML(m)}</div>`}
    ${stripHTML(m, true, tg)}${hinfoHTML()}
  </div>`;
  layoutHand();
};

/* ---------- Effets ---------- */
function snap() { $$('[data-uid]', SCREEN).forEach(el => { const r = el.getBoundingClientRect(); if (r.width) RECT[el.dataset.uid] = { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; }); }
const at = uid => RECT[uid] || { x: innerWidth / 2, y: innerHeight / 2, h: 60 };
/* Textes flottants : chacun cherche une place libre (aucun chevauchement entre héros voisins) ; au-delà de 7 textes à l'écran, les effets secondaires sont regroupés. */
const FLOATS = {}, FLIVE = [];
function floatAt(uid, text, cls) {
  const p = at(uid), now = performance.now(), life = 1300 / SPD(), txt = cls.startsWith('txt');
  for (let k = FLIVE.length - 1; k >= 0; k--) if (FLIVE[k].end < now) FLIVE.splice(k, 1);
  const dmg = /dmg|heal/.test(cls);
  if (!dmg && FLIVE.some(f => f.t === text && f.end > now + life * .2 && Math.abs(f.y - p.y) < p.h * 1.6)) {   // même effet sur toute l'équipe : un seul texte, avec le nombre de héros touchés
    const f = FLIVE.find(f => f.t === text && f.end > now + life * .2); if (f && f.el) { f.el.dataset.n = (+f.el.dataset.n || 1) + 1; f.el.textContent = text + ' ×' + f.el.dataset.n; } return;
  }
  if (!dmg && FLIVE.length >= 7) return;
  const d = document.createElement('div');
  d.className = 'float ' + cls; d.textContent = text; d.style.visibility = 'hidden';
  FXL.appendChild(d);
  const w = d.offsetWidth, h = d.offsetHeight * .8;
  let x = clamp(p.x, w / 2 + 6, innerWidth - w / 2 - 6), y = txt ? p.y - p.h * 0.6 : p.y + p.h * 0.05;
  const hit = (x, y) => FLIVE.some(f => Math.abs(f.x - x) < (f.w + w) / 2 && Math.abs(f.y - y) < (f.h + h) / 2);
  for (let k = 0; k < 6 && hit(x, y); k++) y += (txt ? -1 : 1) * h;
  d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.visibility = '';
  FLIVE.push({ x, y, w, h, t: text, el: d, end: now + life * .6 });
  setTimeout(() => d.remove(), life);
}
/* Bulle d'onomatopée : au-dessus de la tête ; si une autre bulle est encore là, la suivante se décale sur le côté. */
const BURSTS = {};
function burstAt(uid, text, cls) {
  const p = at(uid), w = document.createElement('div'), now = performance.now(), life = 640 / SPD();
  const used = (BURSTS[uid] || []).filter(x => x.end > now), taken = new Set(used.map(x => x.slot));
  let slot = 0; while (taken.has(slot)) slot++;
  used.push({ slot, end: now + life * .7 }); BURSTS[uid] = used;
  const dx = slot ? (slot % 2 ? 1 : -1) * p.h * .55 * Math.ceil(slot / 2) : 0;
  w.className = 'burstw ' + (cls || '') + (slot ? ' more' : ''); w.innerHTML = `<div class="burst">${esc(text)}</div>`;
  w.style.left = clamp(p.x + dx, 60, innerWidth - 60) + 'px'; w.style.top = (p.y - (cls ? 0 : p.h * .5) - slot * 12) + 'px';
  FXL.appendChild(w); setTimeout(() => w.remove(), life);
}
function bump(uid, cls) { const el = SCREEN.querySelector(`[data-uid="${uid}"]`); if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function shake() { const a = $('#app'); a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake'); }
/* Coup porté : étoile d'impact, traits de choc, éclair blanc sur la cible, secousse selon la force du coup. */
function hitFx(uid, n, col) {
  bump(uid, 'hitflash');
  if (CALM) return;
  const p = at(uid), big = n >= 20, s = Math.min(1.7, .75 + n / 40);
  const st = fxDiv('hitstar' + (big ? ' big' : ''), p.x, p.y);
  if (col) st.style.setProperty('--c', col);
  anim(st, [{ transform: 'translate(-50%, -50%) scale(.2) rotate(-25deg)', opacity: 1 }, { transform: `translate(-50%, -50%) scale(${s}) rotate(6deg)`, opacity: 1, offset: .3 }, { transform: `translate(-50%, -50%) scale(${s * 1.2}) rotate(14deg)`, opacity: 0 }], 360);
  for (let j = 0, k = big ? 10 : 6; j < k; j++) {
    const a = j / k * 360 + Math.random() * 25, d = fxDiv('streak', p.x, p.y), r = (45 + Math.random() * 35) * s;
    if (col) d.style.setProperty('--c', col);
    anim(d, [{ transform: `rotate(${a}deg) translateX(14px) scaleX(.2)`, opacity: 1 }, { transform: `rotate(${a}deg) translateX(${r}px) scaleX(1)`, opacity: 0 }], 300 + Math.random() * 120);
  }
  if (n >= 35) { const ap = $('#app'); ap.classList.remove('bigshake'); void ap.offsetWidth; ap.classList.add('bigshake'); flashScreen('#ffffff', 160); }
  else if (n >= 12) shake();
}
function reveal(id, i) {
  const d = document.createElement('div');
  d.className = 'reveal'; d.innerHTML = cardHTML(id, { lv: CARDS[id].type === 'hero' ? loOf(i, id).lv : B.p[i].lv });
  FXL.appendChild(d); setTimeout(() => d.remove(), 950);
}
/* Petits effets dessinés dans la couche #fx (Web Animations, sans bibliothèque). */
const CALM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
function fxDiv(cls, x, y) { const d = document.createElement('div'); d.className = cls; d.style.left = x + 'px'; d.style.top = y + 'px'; FXL.appendChild(d); return d; }
function anim(el, frames, ms, ease) {
  try { const a = el.animate(frames, { duration: ms, easing: ease || 'ease-out', fill: 'forwards' }); a.onfinish = () => el.remove(); }
  catch (e) { setTimeout(() => el.remove(), ms); }
}
const later = (ms, f) => setTimeout(() => { if (CUR === 'battle') f(); }, ms / SPD());
function sparks(uid, color, n, spread) {
  if (CALM) return;
  const p = at(uid);
  for (let j = 0; j < n; j++) {
    const d = fxDiv('spark', p.x, p.y), a = Math.random() * Math.PI * 2, r = (spread || 50) * (0.5 + Math.random() * 0.7);
    d.style.background = color;
    anim(d, [{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r}px)) scale(.2)`, opacity: 0 }], 380 + Math.random() * 220);
  }
}
function ring(uid, color, big) {
  const p = at(uid), d = fxDiv('ring', p.x, p.y);
  d.style.borderColor = color; d.style.color = color;
  anim(d, [{ transform: 'translate(-50%, -50%) scale(.2)', opacity: 1 }, { transform: `translate(-50%, -50%) scale(${big ? 2.4 : 1.5})`, opacity: 0 }], big ? 520 : 420);
}
function proj(from, to, color, ms, big) {
  const a = at(from), b = at(to), d = fxDiv('proj' + (big ? ' big' : ''), a.x, a.y), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
  d.style.setProperty('--c', color);
  anim(d, [{ transform: `translate(-50%, -50%) rotate(${ang}deg) scale(.5)` }, { transform: `translate(calc(-50% + ${b.x - a.x}px), calc(-50% + ${b.y - a.y}px)) rotate(${ang}deg) scale(1.15)` }], ms, 'cubic-bezier(.45, 0, .9, .55)');
}
function slash(uid, color, flip) {
  const p = at(uid), d = fxDiv('slash', p.x, p.y), r = flip ? 35 : -35;
  d.style.setProperty('--c', color);
  anim(d, [{ transform: `translate(-50%, -50%) rotate(${r}deg) scaleX(0)`, opacity: 1 }, { transform: `translate(-50%, -50%) rotate(${r}deg) scaleX(1)`, opacity: 1, offset: .45 }, { transform: `translate(-50%, -50%) rotate(${r}deg) scaleX(1.15)`, opacity: 0 }], 330);
}
function sweepRow(side, color) {
  if (CALM) return;
  const row = SCREEN.querySelector(side === VIEW ? '.brow.me' : '.brow.foe');
  if (!row) return;
  const r = row.getBoundingClientRect(), d = fxDiv('wave', r.left, r.top + r.height / 2);
  d.style.setProperty('--c', color); d.style.height = r.height * 1.1 + 'px';
  anim(d, [{ transform: 'translate(-50%, -50%) scaleX(.4)', opacity: 0 }, { opacity: .95, offset: .2 }, { transform: `translate(calc(-50% + ${r.width}px), -50%) scaleX(1.2)`, opacity: 0 }], 560, 'ease-in-out');
}
function flashScreen(color, ms) { if (CALM) return; const d = fxDiv('flash', 0, 0); d.style.background = color; anim(d, [{ opacity: .32 }, { opacity: 0 }], ms || 300); }
/* Surcharge : rayons de BD plein écran, titre, puis une onde qui balaie le terrain adverse. */
function ultFx(i, name, col) {
  SFX.play('ult');
  if (CALM) { banner(name + ' !', col); return; }
  const d = fxDiv('ultfx', 0, 0);
  d.style.setProperty('--c', col);
  d.innerHTML = `<i></i><b>Surcharge</b><span>${esc(name)}</span>`;
  anim(d, [{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .75 }, { opacity: 0 }], 1050, 'linear');
  const rays = d.querySelector('i');
  try { rays.animate([{ transform: 'translate(-50%, -50%) rotate(0deg) scale(.6)' }, { transform: 'translate(-50%, -50%) rotate(28deg) scale(1.15)' }], { duration: 1050, easing: 'ease-out', fill: 'forwards' }); } catch (e) {}
  ring('c' + i, col, true);
  later(520, () => { flashScreen(col, 420); const ap = $('#app'); ap.classList.remove('bigshake'); void ap.offsetWidth; ap.classList.add('bigshake'); sweepRow(1 - i, col); });
}
function banner(text, color, sub) {
  const d = fxDiv('banner' + (sub ? ' big' : ''), innerWidth / 2, innerHeight / 2);
  d.style.setProperty('--c', color); d.innerHTML = `<span>${esc(text)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>`;
  anim(d, [{ transform: 'translate(-50%, -50%) skewX(-12deg) scaleX(0)', opacity: 0 }, { transform: 'translate(-50%, -50%) skewX(-12deg) scaleX(1)', opacity: 1, offset: .16 },
    { transform: 'translate(-50%, -50%) skewX(-12deg) scaleX(1)', opacity: 1, offset: .78 }, { transform: 'translate(-50%, -50%) skewX(-12deg) scaleX(1.06)', opacity: 0 }], 950);
}
function lungeTo(uid, tuid) {
  const el = SCREEN.querySelector(`[data-uid="${uid}"]`);
  if (!el || !tuid) return;
  const a = at(uid), b = at(tuid), dx = b.x - a.x, dy = b.y - a.y, r = dx > 0 ? 6 : -6;
  if (CALM) { try { el.animate([{ transform: 'none' }, { transform: `translate(${dx * .2}px, ${dy * .2}px)`, offset: .5 }, { transform: 'none' }], { duration: 330 }); } catch (e) {} return; }
  // Le héros prend son élan, bondit jusqu'à sa cible en laissant des traits de vitesse, puis revient.
  try { el.style.zIndex = 20; el.animate([{ transform: 'none' }, { transform: `translate(${-dx * .06}px, ${-dy * .06}px) scale(.94) rotate(${-r}deg)`, offset: .18 },
    { transform: `translate(${dx * .62}px, ${dy * .62}px) scale(1.16) rotate(${r}deg)`, offset: .5 }, { transform: `translate(${dx * .55}px, ${dy * .55}px) scale(1.1)`, offset: .62 }, { transform: 'none' }],
    { duration: 430, easing: 'ease-out' }).onfinish = () => { el.style.zIndex = ''; }; } catch (e) {}
  later(70, () => speedTrail(a, b));
  later(210, () => knock(tuid, dx, dy));
}
/* Traits de vitesse derrière un héros qui bondit. */
function speedTrail(a, b) {
  const d = fxDiv('speedl', a.x, a.y), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
  anim(d, [{ transform: `translate(-50%, -50%) rotate(${ang}deg) scaleX(.2)`, opacity: .9 }, { transform: `translate(calc(-50% + ${(b.x - a.x) * .45}px), calc(-50% + ${(b.y - a.y) * .45}px)) rotate(${ang}deg) scaleX(1.2)`, opacity: 0 }], 300);
}
/* La cible encaisse : elle recule sous le choc. */
function knock(uid, dx, dy) {
  const el = uid && SCREEN.querySelector(`[data-uid="${uid}"]`);
  if (!el || CALM) return;
  const n = Math.hypot(dx, dy) || 1;
  // Recul amorti comme un ressort : le héros encaisse, revient trop loin, puis se stabilise.
  const ux = dx / n, uy = dy / n, r = (dx > 0 ? 1 : -1) * (4 + Math.random() * 3), k = 16 + Math.random() * 6;
  try { el.animate([{ transform: 'none' }, { transform: `translate(${ux * k}px, ${uy * k}px) rotate(${r}deg) scale(.96, 1.03)`, offset: .18 },
    { transform: `translate(${-ux * k * .35}px, ${-uy * k * .35}px) rotate(${-r * .45}deg) scale(1.02, .98)`, offset: .45 },
    { transform: `translate(${ux * k * .12}px, ${uy * k * .12}px) rotate(${r * .15}deg)`, offset: .7 }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2, .7, .3, 1)' }); } catch (e) {}
}
/* Recul du tireur et éclair au départ du tir. */
function recoil(uid, tuid, col) {
  const el = SCREEN.querySelector(`[data-uid="${uid}"]`);
  if (!el || !tuid) return;
  const a = at(uid), b = at(tuid), dx = b.x - a.x, dy = b.y - a.y, n = Math.hypot(dx, dy) || 1;
  if (!CALM) try { el.animate([{ transform: 'none' }, { transform: `translate(${-dx / n * 10}px, ${-dy / n * 10}px) scale(1.06)`, offset: .25 }, { transform: 'none' }], { duration: 280, easing: 'ease-out' }); } catch (e) {}
  const f = fxDiv('muzzle', a.x + dx / n * a.h * .4, a.y + dy / n * a.h * .4); f.style.setProperty('--c', col);
  anim(f, [{ transform: 'translate(-50%, -50%) scale(.3)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(1.4)', opacity: 0 }], 260);
}
/* Coup super efficace : arrêt sur image, éclair blanc, écran qui tremble. */
function impact(uid) {
  const p = at(uid), d = fxDiv('impact', p.x, p.y);
  anim(d, [{ transform: 'translate(-50%, -50%) scale(.2) rotate(0deg)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(1.5) rotate(20deg)', opacity: 0 }], 420);
  flashScreen('#ffffff', 140); shake();
}
/* Côté d'un héros (0 ou 1), lu sur l'ancien terrain : le moteur a peut-être déjà retiré ce héros. */
function sideOf(uid) {
  if (uid[0] === 'c') return +uid[1];
  const el = SCREEN.querySelector(`[data-uid="${uid}"]`);
  return el && el.classList.contains('foe') ? 1 - VIEW : VIEW;
}
/* Éclair en zigzag d'un héros à un autre (chaîne d'éclairs). */
let CHAIN = null, WAVE = null;
const WAVE_STEP = 230;   // temps que met l'onde d'explosion pour avancer d'une case
function zapArc(from, to, col, big) {
  const a = at(from), b = at(to), n = 7, pts = [];
  for (let j = 0; j <= n; j++) { const f = j / n, jit = j && j < n ? (Math.random() - .5) * 40 : 0; pts.push(`${a.x + (b.x - a.x) * f + jit},${a.y + (b.y - a.y) * f + jit * .4}`); }
  const d = fxDiv('zapb', 0, 0);
  d.innerHTML = `<svg width="100%" height="100%"><polyline points="${pts.join(' ')}" fill="none" stroke="${col}" stroke-width="${big ? 10 : 7}" stroke-linejoin="bevel"/><polyline points="${pts.join(' ')}" fill="none" stroke="#fff" stroke-width="3"/></svg>`;
  anim(d, [{ opacity: 1 }, { opacity: .25, offset: .3 }, { opacity: 1, offset: .5 }, { opacity: 0 }], 340);
  later(90, () => { sparks(to, col, 9, 55); ring(to, col); });
  SFX.play('zap');
}
function moveFx(e) {
  const m = MOVES[e[2]], col = TYPES[m.t].c, src = e[1], own = sideOf(src), t = e[3], big = m.c >= 3;
  floatAt(src, m.n + ' !', 'txt mvn' + (big ? ' ult' : ''));
  SFX.play(m.k === 'm' ? 'hit' : m.k === 'd' ? 'zap' : 'buff');
  if (big) flashScreen(col, 320);
  if (m.k === 's') {
    const to = t || src;
    bump(src, 'lunge');
    if (t && t !== src) proj(src, t, col, 230);
    later(t && t !== src ? 230 : 0, () => { ring(to, col); sparks(to, col, 8, 40); });
    return 380;
  }
  CHAIN = null; WAVE = null;
  if (m.aoe && B.grid && Array.isArray(e[5]) && Array.isArray(e[4]) && t) {
    // Zone ronde : le tir part vers l'épicentre, puis l'onde s'étend case par case ; les dégâts suivent l'onde.
    bump(src, 'lunge');
    if (m.k === 'd') proj(src, t, col, 230);
    WAVE = { d: {}, col, at: 230 };
    e[4].forEach((x, j) => { WAVE.d[x] = e[5][j]; later(230 + e[5][j] * WAVE_STEP, () => { ring(x, col, !e[5][j]); sparks(x, col, e[5][j] ? 6 : 10, e[5][j] ? 45 : 65); }); });
    later(230, () => { if (!e[5].some(Boolean)) return; shake(); });
    return 230;
  }
  if (m.aoe && B.grid && zshape(m) === 'C' && Array.isArray(e[4]) && e[4].length) {
    // Chaîne : l'éclair frappe la première cible ; showEv le fait sauter vers la suivante à chaque dégât.
    bump(src, 'lunge'); recoil(src, e[4][0], col);
    // L'éclair part du héros voisin déjà touché (parcours en largeur de chainFrom), pas forcément du précédent de la liste.
    const L = e[4], pos = uid => find(uid);
    CHAIN = { list: L, i: 0, col, from: L.map((x, j) => j && (L.slice(0, j).find(p => pos(p) && pos(x) && gdist(pos(p), pos(x)) === 1) || L[j - 1])) };
    zapArc(src, e[4][0], col, true);
    return 200;
  }
  if (m.aoe) {
    bump(src, 'lunge');
    const tg = Array.isArray(e[4]) ? e[4].slice() : $$(own === VIEW ? '.brow.foe .unit' : '.brow.me .unit', SCREEN).map(x => x.dataset.uid);
    if (m.aoe === 2 && !Array.isArray(e[4])) tg.push('c' + (1 - own));
    sweepRow(1 - own, col);
    tg.forEach((x, j) => { if (m.k === 'd') proj(src, x, col, 230 + j * 45); later(230 + j * 45, () => sparks(x, col, 7, 50)); });
    if (m.aoe === 2) later(300, shake);
    return 470;
  }
  const sg = sigOf(src);
  const pr = t && !CALM ? propOf(m) : null;   // accessoire réel (matraque, boulons…) quand l'attaque en a un
  const hit = pr ? propFx(pr, src, t, col) : m.k === 'm' ? meleeFx(sg ? sg.m : 'xslash', src, t, col) : distFx(sg ? sg.d : 'shards', src, t, col, big);
  if (m.k === 'm' && mhits(find(src) || { lv: 1 }, m) > 1) later(hit + 120, () => slash(t, '#ffffff', true));   // hits peut dépendre du palier
  if (!pr && sg && (big || (m.k === 'm' && sg.m === 'pow'))) later(hit, () => burstAt(t, sg.word));   // l'accessoire a déjà son mot
  if (m.spl) later(hit + 20, () => { ring(t, col, true); shake(); });
  return Math.max(big ? 430 : 350, hit + 140);
}
/* ---------- Signatures : chaque héros a son effet de tir, son coup, son entrée et sa façon de bouger ---------- */
function sigOf(uid) {
  const el = uid && SCREEN.querySelector(`[data-uid="${uid}"]`), id = el && el.dataset.cid;
  return id && CARDS[id] ? heroSig(CARDS[id]) : null;
}
function projXY(ax, ay, bx, by, cls, color, ms, delay) {
  const d = fxDiv(cls, ax, ay), ang = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
  d.style.setProperty('--c', color);
  try {
    const a = d.animate([{ transform: `translate(-50%, -50%) rotate(${ang}deg) scale(.5)` }, { transform: `translate(calc(-50% + ${bx - ax}px), calc(-50% + ${by - ay}px)) rotate(${ang}deg) scale(1.15)` }],
      { duration: ms, delay: delay || 0, easing: 'cubic-bezier(.45, 0, .9, .55)', fill: 'both' });
    a.onfinish = () => d.remove();
  } catch (e) { setTimeout(() => d.remove(), ms + (delay || 0)); }
  return d;
}
function meleeFx(style, src, t, col) {
  const el = SCREEN.querySelector(`[data-uid="${src}"]`);
  if (style === 'spin') {
    try { if (el && !CALM) el.animate([{ transform: 'none' }, { transform: 'rotate(360deg) scale(1.12)' }], { duration: 260, easing: 'ease-in' }); } catch (e) {}
    later(200, () => lungeTo(src, t));
    later(330, () => { ring(t, col); sparks(t, col, 12, 70); slash(t, col); });
    return 330;
  }
  if (style === 'quake') {
    bump(src, 'lunge');
    later(170, () => { shake(); const p = at(t), d = fxDiv('crack', p.x, p.y + p.h * .45); d.style.setProperty('--c', col); anim(d, [{ transform: 'translate(-50%, -50%) scaleX(0)', opacity: 1 }, { transform: 'translate(-50%, -50%) scaleX(1)', opacity: 1, offset: .4 }, { transform: 'translate(-50%, -50%) scaleX(1.1)', opacity: 0 }], 520); sparks(t, '#8a6a4a', 10, 60); });
    return 170;
  }
  lungeTo(src, t);
  later(150, () => { slash(t, col); sparks(t, col, 9, 55); if (style === 'xslash') later(80, () => slash(t, '#ffffff', true)); if (style === 'pow') ring(t, '#ffffff'); });
  return 150;
}
function distFx(style, src, t, col, big) {
  const a = at(src), b = at(t);
  recoil(src, t, col);
  if (style === 'zap') {
    const n = 7, pts = [];
    for (let j = 0; j <= n; j++) { const f = j / n, jit = j && j < n ? (Math.random() - .5) * 46 : 0; pts.push(`${a.x + (b.x - a.x) * f + jit},${a.y + (b.y - a.y) * f + jit * .4}`); }
    const d = fxDiv('zapb', 0, 0);
    d.innerHTML = `<svg width="100%" height="100%"><polyline points="${pts.join(' ')}" fill="none" stroke="${col}" stroke-width="${big ? 11 : 8}" stroke-linejoin="bevel"/><polyline points="${pts.join(' ')}" fill="none" stroke="#fff" stroke-width="3"/></svg>`;
    anim(d, [{ opacity: 1 }, { opacity: .2, offset: .3 }, { opacity: 1, offset: .5 }, { opacity: 0 }], 300);
    later(90, () => { sparks(t, col, 10, 60); flashScreen('#ffffff', 120); });
    return 140;
  }
  if (style === 'laser') {
    const len = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI, d = fxDiv('beam' + (big ? ' big' : ''), a.x, a.y);
    d.style.setProperty('--c', col); d.style.width = len + 'px';
    anim(d, [{ transform: `translateY(-50%) rotate(${ang}deg) scaleX(0)`, opacity: 1 }, { transform: `translateY(-50%) rotate(${ang}deg) scaleX(1)`, opacity: 1, offset: .35 }, { transform: `translateY(-50%) rotate(${ang}deg) scaleX(1) scaleY(.2)`, opacity: 0 }], 360);
    later(130, () => { ring(t, col); sparks(t, col, 8, 50); });
    return 160;
  }
  if (style === 'orbs') {
    [0, 70, 140].forEach((dl, j) => projXY(a.x + (j - 1) * 16, a.y - 14, b.x + (j - 1) * 10, b.y, 'proj orb', col, 230, dl));
    later(320, () => sparks(t, col, 10, 60));
    return 330;
  }
  if (style === 'meteor') {
    projXY(b.x + 90, b.y - Math.min(320, b.y + 40), b.x, b.y, 'proj fire big', col, 300);
    later(300, () => { ring(t, col, true); sparks(t, col, 12, 75); shake(); });
    return 300;
  }
  if (style === 'fireball') {
    projXY(a.x, a.y, b.x, b.y, 'proj fire' + (big ? ' big' : ''), col, 300);
    for (let j = 1; j < 5; j++) later(j * 60, () => { const f = j / 5, d = fxDiv('spark', a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f); d.style.background = '#ffb300'; anim(d, [{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(.1)', opacity: 0 }], 360); });
    later(300, () => { ring(t, '#ff5a36'); sparks(t, '#ffb300', 12, 70); });
    return 300;
  }
  if (style === 'lance') {
    projXY(a.x, a.y, b.x, b.y, 'proj lance' + (big ? ' big' : ''), col, 220);
    later(220, () => { sparks(t, '#bfefff', 10, 55); ring(t, '#ffffff'); });
    return 220;
  }
  if (style === 'rings') {
    [0, 80, 160].forEach(dl => { const d = fxDiv('ring', a.x, a.y); d.style.borderColor = col; d.style.color = col; try { const an = d.animate([{ transform: 'translate(-50%, -50%) scale(.3)', opacity: 1 }, { transform: `translate(calc(-50% + ${b.x - a.x}px), calc(-50% + ${b.y - a.y}px)) scale(1)`, opacity: .2 }], { duration: 300, delay: dl, fill: 'both' }); an.onfinish = () => d.remove(); } catch (e) { d.remove(); } });
    later(360, () => sparks(t, col, 9, 50));
    return 360;
  }
  [-14, -7, 0, 7, 14].forEach((o, j) => projXY(a.x, a.y, b.x + o * 2, b.y + o, 'proj shard', col, 230, j * 30));
  later(300, () => sparks(t, col, 9, 60));
  return 300;
}
/* Un pouvoir se déclenche : le héros s'éclaire un instant et l'icône de son pouvoir (étoile : actif, onde : passif) surgit au-dessus de lui.
   Rien de posé sur l'illustration : l'icône monte dans la couche d'effets puis s'efface. */
function pwFx(uid, active) {
  const el = SCREEN.querySelector(`.unit[data-uid="${uid}"]`);
  if (!el || el.classList.contains('ko')) return 0;
  bump(uid, 'pwflash');
  if (CALM) return active ? 0 : 120;
  const p = at(uid), d = fxDiv('pwpop' + (active ? '' : ' pas'), p.x, p.y - p.h * .42);
  d.innerHTML = icon(active ? 'star' : PAS_ICO);
  anim(d, [{ transform: 'translate(-50%, -50%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%, -80%) scale(1.15)', opacity: 1, offset: .25 }, { transform: 'translate(-50%, -95%) scale(1)', opacity: 1, offset: .7 }, { transform: 'translate(-50%, -125%) scale(.9)', opacity: 0 }], 820 / SPD());
  return active ? 0 : 260;
}
function enterFx(uid) {
  const sg = sigOf(uid), el = SCREEN.querySelector(`[data-uid="${uid}"]`);
  if (!el) return 130;
  /* Entrées organiques : élan, écrasement à l'atterrissage, petit rebond, puis le héros se pose. Légère variation à chaque fois. */
  const go = (frames, ms, ease) => { if (CALM) return; try { el.style.zIndex = 15; el.animate(frames, { duration: ms * (0.92 + Math.random() * .16), easing: ease || 'cubic-bezier(.22, .9, .3, 1)' }).onfinish = () => { el.style.zIndex = ''; }; } catch (e) {} };
  const col = el.style.getPropertyValue('--tc') || '#ffffff', tilt = (Math.random() * 6 - 3).toFixed(1), en = sg ? sg.enter : '';
  const settle = [{ transform: 'translateY(3%) scale(1.09, .9)', offset: .55 }, { transform: `translateY(-3%) scale(.96, 1.05) rotate(${-tilt / 2}deg)`, offset: .72 }, { transform: 'translateY(1%) scale(1.02, .98)', offset: .86 }, { transform: 'none' }];
  if (en === 'legend') {
    const c = CARDS[el.dataset.cid];
    flashScreen('#ffd21f', 520); banner(c.name + ' !', '#ffb300');
    go([{ transform: 'translateY(-120%) scale(1.25)', opacity: 0, filter: 'brightness(3)' }, { transform: 'translateY(-10%) scale(1.12)', opacity: 1, filter: 'brightness(1.8)', offset: .4 }, ...settle], 980);
    later(520, () => { ring(uid, '#ffd21f', true); dust(uid, '#ffd21f', 14); sparks(uid, '#ffd21f', 16, 90); shake(); SFX.play('ult'); });
    return 900;
  }
  if (en === 'drop') {
    go([{ transform: `translateY(-110%) scale(.92, 1.12) rotate(${tilt}deg)`, opacity: 0 }, { transform: 'translateY(-4%) scale(.94, 1.08)', opacity: 1, offset: .42 }, ...settle], 760, 'cubic-bezier(.5, 0, .3, 1)');
    later(330, () => { dust(uid, '#d9cfb8', 10); shake(); });
    return 600;
  }
  if (en === 'rise') {
    go([{ transform: 'translateY(30%) scale(.55, .3)', opacity: 0 }, { transform: 'translateY(-8%) scale(.92, 1.14)', opacity: 1, offset: .45 }, { transform: 'translateY(2%) scale(1.06, .95)', offset: .68 }, { transform: 'translateY(-1%) scale(.99, 1.02)', offset: .85 }, { transform: 'none' }], 760);
    later(260, () => { ring(uid, col); dust(uid, col, 7); });
    return 560;
  }
  if (en === 'spin') {
    go([{ transform: `perspective(600px) rotateY(80deg) translateX(-20%) scale(.7)`, opacity: 0 }, { transform: 'perspective(600px) rotateY(-12deg) scale(1.05)', opacity: 1, offset: .55 }, { transform: 'perspective(600px) rotateY(5deg)', offset: .78 }, { transform: 'none' }], 780);
    later(300, () => sparks(uid, col, 8, 55));
    return 560;
  }
  if (en === 'glitch') {
    go([{ transform: 'translateX(-10px) skewX(12deg)', opacity: 0, filter: 'hue-rotate(90deg)' }, { transform: 'translateX(7px)', opacity: 1, offset: .2 }, { transform: 'translateX(-5px) skewX(-6deg)', opacity: .4, offset: .38 },
      { transform: 'translateX(3px)', opacity: 1, offset: .58 }, { transform: 'translateX(-1px) skewX(2deg)', offset: .78 }, { transform: 'none', opacity: 1, filter: 'none' }], 640, 'ease-in-out');
    return 480;
  }
  go([{ transform: `translateY(-45%) scale(.85, 1.12) rotate(${tilt}deg)`, opacity: 0 }, { transform: 'translateY(-6%) scale(.97, 1.04)', opacity: 1, offset: .38 }, ...settle], 720);
  later(300, () => { ring(uid, col); dust(uid, '#e8dfc8', 7); });
  return 520;
}
/* Petit nuage de poussière au sol : particules qui s'écartent en glissant puis retombent. */
function dust(uid, col, n) {
  if (CALM) return;
  const p = at(uid);
  for (let j = 0; j < n; j++) {
    const s = j % 2 ? 1 : -1, dx = s * (18 + Math.random() * 46), dy = -6 - Math.random() * 18, d = fxDiv('dust', p.x + s * 8, p.y + p.h * .42);
    d.style.background = col; const sz = 7 + Math.random() * 9; d.style.width = d.style.height = sz + 'px';
    anim(d, [{ transform: 'translate(-50%, -50%) scale(.5)', opacity: .9 }, { transform: `translate(calc(-50% + ${dx * .7}px), calc(-50% + ${dy}px)) scale(1.1)`, opacity: .7, offset: .5 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy * .4}px)) scale(1.5)`, opacity: 0 }], 560 + Math.random() * 300, 'cubic-bezier(.2, .7, .4, 1)');
  }
}
/* K.O. : le héros vacille, s'affaisse et se disloque en éclats qui retombent. */
function koFx(uid) {
  const el = SCREEN.querySelector(`[data-uid="${uid}"]`), p = at(uid), side = Math.random() < .5 ? -1 : 1;
  if (el) {
    el.classList.add('ko');
    if (!CALM) try { el.animate([{ transform: 'none', filter: 'none' }, { transform: `translateX(${side * 4}px) rotate(${side * 3}deg)`, filter: 'brightness(2)', offset: .12 }, { transform: `translateX(${-side * 3}px) rotate(${-side * 2}deg)`, offset: .24 },
      { transform: `translateY(4%) rotate(${side * 6}deg) scale(.97)`, filter: 'grayscale(.6) brightness(1.2)', offset: .45 }, { transform: `translateY(28%) rotate(${side * 14}deg) scale(.82)`, opacity: 0, filter: 'grayscale(1) brightness(1.6)' }], { duration: 900, easing: 'cubic-bezier(.45, 0, .7, 1)', fill: 'forwards' }); } catch (e) {}
  }
  if (CALM) return;
  later(380, () => {
    for (let j = 0; j < 12; j++) {
      const d = fxDiv('shard', p.x + (Math.random() - .5) * 40, p.y + (Math.random() - .5) * p.h * .5), dx = (Math.random() - .5) * 140, up = -30 - Math.random() * 50, fall = 70 + Math.random() * 90, r = (Math.random() - .5) * 540;
      d.style.background = j % 3 ? '#16131f' : (el && el.style.getPropertyValue('--tc')) || '#e8392f';
      anim(d, [{ transform: 'translate(-50%, -50%) rotate(0)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx * .5}px), calc(-50% + ${up}px)) rotate(${r / 2}deg)`, opacity: 1, offset: .35 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${fall}px)) rotate(${r}deg)`, opacity: 0 }], 800 + Math.random() * 300, 'cubic-bezier(.3, .1, .6, 1)');
    }
    dust(uid, '#9c95a8', 10);
  });
}
function playFx(e) {
  SFX.play('card');
  if (e[1] !== VIEW) { reveal(e[2], e[1]); return 900; }
  const el = SCREEN.querySelector(`.hand .card.sel[data-id="${e[2]}"]`) || SCREEN.querySelector(`.hand .card[data-id="${e[2]}"]`);
  if (!el) return 120;
  const row = SCREEN.querySelector(CARDS[e[2]].type === 'hero' ? '.brow.me' : '.bmid'), a = el.getBoundingClientRect(), b = row ? row.getBoundingClientRect() : a;
  try {
    el.style.zIndex = 30;
    el.animate([{ transform: getComputedStyle(el).transform === 'none' ? 'none' : getComputedStyle(el).transform, opacity: 1 },
      { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.45) rotate(8deg)`, opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' });
  } catch (x) { el.style.visibility = 'hidden'; }
  return 260;
}
/* Auteur des effets en cours : le héros qui vient d'entrer (son effet d'entrée), ou le chef qui joue un objet.
   Ses dégâts, soins et altérations sont alors portés en personne, cible après cible. */
let ACTOR = null;
function actorCol() { const el = ACTOR && SCREEN.querySelector(`[data-uid="${ACTOR.uid}"]`); return (el && el.style.getPropertyValue('--tc')) || '#ffd21f'; }
/* Renvoie le délai avant le contact : le héros bondit sur la cible, ou un tir part du chef. */
function deliver(t, kind) {
  if (!ACTOR || t === ACTOR.uid || CALM) return 0;
  const col = kind === 'heal' ? '#6df09a' : actorCol();
  if (ACTOR.hero && kind === 'dmg') { lungeTo(ACTOR.uid, t); return 240; }
  const a = at(ACTOR.uid), b = at(t);
  if (!a || !b) return 0;
  if (ACTOR.hero) bump(ACTOR.uid, 'cast');
  projXY(a.x, a.y, b.x, b.y, 'proj orb' + (kind === 'dmg' ? ' big' : ''), col, 300);
  return 300;
}
function showDmg(e) {
  floatAt(e[1], '−' + e[2], 'dmg' + (e[2] >= 35 ? ' huge' : e[2] >= 20 ? ' big' : '')); bump(e[1], 'hit'); sparks(e[1], '#ffffff', e[2] >= 20 ? 10 : 5, e[2] >= 20 ? 70 : 40); hitFx(e[1], e[2]);
  SFX.play(e[1][0] === 'c' ? 'hurt' : 'hit'); if (e[1][0] === 'c' && e[2] >= 8) shake();
}
/* Montre un événement du moteur et renvoie le temps à attendre avant le suivant. */
function showEv(e) {
  const k = e[0];
  if (k === 'dmg') {
    // Pas de dégâts affichés sur un héros déjà détruit : il a quitté le terrain.
    if (e[1][0] !== 'c' && SCREEN.querySelector(`.unit.ko[data-uid="${e[1]}"]`)) return 0;
    if (WAVE && e[1] in WAVE.d) {   // onde : plus le héros est loin de l'épicentre, plus ses dégâts tombent tard
      const w = WAVE.d[e[1]] * WAVE_STEP;
      if (w) { later(w, () => showDmg(e)); return w + 200; }
      showDmg(e); return 200;
    }
    if (CHAIN && CHAIN.list[CHAIN.i] === e[1]) {   // chaîne : l'éclair saute du héros précédent à celui-ci, puis les dégâts tombent
      const prev = CHAIN.i ? CHAIN.from[CHAIN.i] : null, ccol = CHAIN.col;
      if (++CHAIN.i >= CHAIN.list.length) CHAIN = null;
      if (prev) { zapArc(prev, e[1], ccol); later(150, () => showDmg(e)); return 380; }
      showDmg(e); return 320;
    }
    const w = deliver(e[1], 'dmg');
    if (w) { later(w, () => showDmg(e)); return w + 380; }
    showDmg(e);
    return e[2] >= 35 ? 270 : e[2] >= 20 ? 210 : 160;
  }
  if (k === 'heal') {
    const w = deliver(e[1], 'heal'), f = () => { floatAt(e[1], '+' + e[2], 'heal'); ring(e[1], '#6df09a'); SFX.play('buff'); };
    if (w) { later(w, f); return w + 260; }
    f(); return 120;
  }
  if (k === 'txt' && ACTOR && e[1] !== ACTOR.uid && (e[3] === 'deb' || e[3] === 'buff' || e[3] === 'blk')) {
    const w = deliver(e[1], e[3]);
    if (w) { later(w, () => { floatAt(e[1], e[2], 'txt ' + e[3]); ring(e[1], e[3] === 'deb' ? '#c86bff' : '#6df09a'); }); return w + 240; }
  }
  if (k === 'txt') {
    floatAt(e[1], e[2], 'txt ' + (e[3] || ''));
    if (e[3] === 'sup') { burstAt(e[1], pick(ONO)); impact(e[1]); }
    return e[3] === 'sup' ? 200 : 100;
  }
  if (k === 'mv') { if (MOVES[e[2]] && MOVES[e[2]].pw) pwFx(e[1], 1); return moveFx(e); }   // pouvoir actif : le héros s'éclaire, son étoile surgit
  if (k === 'pw') return pwFx(e[1], 0);   // pouvoir passif qui se déclenche (pwFire)
  if (k === 'zc') {   // objet lancé : l'onde part de la case d'impact
    WAVE = { d: {} }; const col = '#ffb300';
    (e[2] || []).forEach(([x, d]) => { WAVE.d[x] = d; later(d * WAVE_STEP, () => { ring(x, col, !d); sparks(x, col, d ? 6 : 10, d ? 45 : 65); }); });
    if ((e[2] || []).length) later(0, shake);
    return 120;
  }
  if (k === 'play' || k === 'turn') { WAVE = null; CHAIN = null; }
  if (k === 'play') return playFx(e);
  if (k === 'pow') {
    const ch = CHEFS[B.p[e[1]].chefId], col = ch.f ? FACTIONS[ch.f].c : '#e8392f';
    banner(e[2] + ' !', col); flashScreen(col, 380); ring('c' + e[1], col, true); SFX.play('ult');
    return 560;
  }
  if (k === 'ult') {
    const s = B.p[e[1]], col = FACTIONS[s.sf] ? FACTIONS[s.sf].c : '#63d8c1';
    ultFx(e[1], e[2], col);
    return 1250;
  }
  if (k === 'die') {
    burstAt(e[1], 'K.O. !', 'ko'); ring(e[1], '#e8392f', true); hitFx(e[1], 40, '#e8392f'); koFx(e[1]);
    SFX.play('hurt');
    return 600;
  }
  if (k === 'sum') return enterFx(e[1]);
  if (k === 'gone') {   // renvoyé en main : il s'efface du terrain
    const el = SCREEN.querySelector(`.unit[data-uid="${e[1]}"]`);
    if (el) { try { el.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.6) translateY(30px)' }], { duration: 380, fill: 'forwards' }); } catch (x) { el.style.visibility = 'hidden'; } }
    return 400;
  }
  if (k === 'simr') { SFX.play('draw'); banner(`Manche ${e[1]}`, '#ffd21f', `${simTime(e[1])} s pour placer tes cartes`); return 700; }
  if (k === 'simgo') { SFX.play('ult'); banner('Action !', '#e8392f', e[2] ? 'Les plus rapides frappent d’abord' : 'L’adversaire n’a rien prévu'); return 800; }
  if (k === 'turn') {
    SFX.play('draw');
    if (B.grid) { const me = e[1] === VIEW || B.mode === 'local'; banner(`Tour ${B.round}`, me ? '#ffd21f' : '#8a3ffc', B.mode === 'local' ? B.p[e[1]].name : me ? 'À toi !' : 'Adversaire'); return 520; }
    if (B.mode !== 'local') { if (e[1] === VIEW) banner('À toi !', '#ffd21f'); else if (B.round > 1 || e[1] !== B.first) banner('Tour adverse', '#8a3ffc'); }
    return 320;
  }
  return 0;
}
/* Redessine le terrain en faisant glisser les héros vers leur nouvelle place (après un K.O. ou une arrivée) au lieu de les téléporter. */
function drawFlip() {
  const old = {};
  $$('.unit[data-uid]', SCREEN).forEach(el => { if (!el.classList.contains('ko')) old[el.dataset.uid] = el.getBoundingClientRect(); });
  draw();
  if (CALM) return;
  $$('.unit[data-uid]', SCREEN).forEach(el => {
    const o = old[el.dataset.uid]; if (!o) return;
    const n = el.getBoundingClientRect(), dx = o.left - n.left, dy = o.top - n.top;
    if (Math.abs(dx) + Math.abs(dy) < 2) return;
    try { el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: `translate(${-dx * .05}px, 0) rotate(${dx > 0 ? -2 : 2}deg)`, offset: .7 }, { transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.3, .8, .3, 1)' }); } catch (e) {}
  });
}
async function flush(evs) {
  evs = evs || LOG; LOG = [];
  for (const k in LIMBO) if (!evs.some(x => x[1] === k)) delete LIMBO[k];   // ne garde que les héros de cette action
  if (CUR !== 'battle') return;
  /* Les effets se jouent sur l'ancien terrain (chaque héros est encore à sa place), puis l'écran se met à jour.
     Une arrivée ou un changement de tour force la mise à jour avant la suite. */
  snap();
  $$('.tgt, .unit.sel, .pw.sel', SCREEN).forEach(el => el.classList.remove('tgt', 'sel'));
  $$('.u-prev', SCREEN).forEach(el => el.remove());
  let t = 0, fresh = false, zone = false;
  /* Effets de zone (attaque de zone, Surcharge, pouvoir ou objet) : les coups partent ensemble sur tous les ennemis.
     Les événements qui suivent sont rangés par vagues : le 1er effet de chaque cible ensemble, puis le 2e, etc. */
  const ZK = { dmg: 1, heal: 1, txt: 1 };
  for (let j = 0; j < evs.length; j++) {
    const e = evs[j];
    if (CUR !== 'battle' || t > 9000) break;
    if (!fresh && (e[0] === 'sum' || e[0] === 'turn')) {
      fresh = true;
      // Les héros qui partiront plus loin dans cette action restent affichés jusqu'à leur départ (ex. renvoyés par Hypnotiseur).
      const later = evs.slice(j).filter(x => (x[0] === 'gone' || x[0] === 'die') && LIMBO[x[1]]).map(x => LIMBO[x[1]]).filter(u => !B.p[u.own].board.includes(u));
      const keep = later.map(u => [u.gone, u.hp]);
      later.forEach(u => { B.p[u.own].board.push(u); u.gone = 0; if (u.hp <= 0) u.hp = 1; });
      try { drawFlip(); } finally { later.forEach((u, n) => { B.p[u.own].board = B.p[u.own].board.filter(x => x !== u); u.gone = keep[n][0]; u.hp = keep[n][1]; }); }
      snap();
    }
    if (e[0] === 'play') ACTOR = CARDS[e[2]] && CARDS[e[2]].type !== 'hero' ? { uid: 'c' + e[1], hero: false } : null;
    else if (e[0] === 'sum') ACTOR = { uid: e[1], hero: true };
    else if (e[0] === 'mv' || e[0] === 'turn' || e[0] === 'pow' || e[0] === 'ult') ACTOR = null;
    if (e[0] === 'mv') zone = !!(MOVES[e[2]] && (MOVES[e[2]].aoe || MOVES[e[2]].all)) && !(B.grid && zshape(MOVES[e[2]]) === 'C');   // la chaîne d'éclairs se joue cible après cible, pas d'un coup
    else if (e[0] === 'ult' || e[0] === 'pow') zone = true;
    else if (e[0] === 'play') zone = !!(CARDS[e[2]] && CARDS[e[2]].type !== 'hero' && !CARDS[e[2]].target);
    else if (!ZK[e[0]] && e[0] !== 'zc' && e[0] !== 'pw') zone = false;   // un pouvoir qui se déclenche au milieu d'une zone ne la coupe pas
    if (zone && ZK[e[0]]) {
      let k = j;
      while (k < evs.length && ZK[evs[k][0]]) k++;
      const run = evs.slice(j, k), cnt = {}, waves = [];
      if (new Set(run.map(x => x[1])).size > 1) {
        for (const x of run) {
          const lab = x[0] === 'txt' && (x[3] === 'sup' || x[3] === 'res'), w = cnt[x[1]] || 0;
          (waves[w] = waves[w] || []).push(x);
          if (!lab) cnt[x[1]] = w + 1;
        }
        for (const wv of waves) {
          if (CUR !== 'battle') break;
          let d = 0;
          wv.forEach(x => { d = Math.max(d, showEv(x) || 0); });
          if (d) { fastAnims(); await sleep(d / SPD()); t += d; }
        }
        j = k - 1;
        continue;
      }
    }
    const d = showEv(e);
    if (d) { fastAnims(); await sleep(d / SPD()); t += d; }
  }
  ACTOR = null;
  if (CUR === 'battle') { drawFlip(); snap(); }
}

/* ---------- Déroulement ---------- */
async function doAct(fn) {
  if (!canPlay()) return;
  LOG = [];
  if (!fn()) { SFX.play('nope'); return; }
  const evs = LOG.slice();
  SEL = null; BUSY = true;
  if (B.mode === 'net') netSend(evs);
  await flush(evs);
  BUSY = false;
  await after();
}
async function after() {
  if (!B || CUR !== 'battle') return;
  if (B.plan && B.plan.done) return simCommit();   // Simultané : plan validé
  if (B.over) return endBattle();
  if (B.mode === 'local' && VIEW !== B.turn) { PASSING = true; SEL = null; draw(); return; }
  if (B.p[B.turn].ai) return aiLoop();
  draw();
  autoNext();
}
/* Conseils des premiers combats (toujours en Simultané) : un seul à la fois, chacun montré une fois.
   Le joueur pose ses cartes ; ses héros attaquent seuls, son chef lance son pouvoir et la Surcharge part quand ils valent le coup. */
const TIPS = [
  { id: 'hand', t: 'Placer une carte', d: 'Touche une carte de ta main, puis sa case (un héros) ou sa cible (un objet). Elle coûte de l’Énergie : le chiffre en haut à gauche de la carte.', ok: () => B.p[VIEW].hand.some((id, hi) => !whyNot(VIEW, hi)) },
  { id: 'autoatk', t: 'Attaques automatiques', d: 'Tes héros attaquent tout seuls, du plus rapide au plus lent : ils achèvent les blessés, visent les faiblesses de type et de défense, soignent les alliés touchés. À toi de bien les placer. Touche un héros pour lire sa fiche.', ok: () => B.p[VIEW].board.some(u => u.mv.length) },
  { id: 'face', t: 'Au contact', d: 'En mêlée, un héros ne touche qu’un héros exposé de sa colonne ou d’une colonne voisine (ou une Garde à portée), et le défenseur riposte. Place tes cogneurs devant, tes tireurs et tes soutiens derrière.', ok: () => B.p[VIEW].board.length > 0 && B.p[1 - VIEW].board.length > 1 },
  { id: 'powauto', t: 'Pouvoir du chef', d: 'Ton chef lance son pouvoir tout seul quand il vaut le coup, avec l’Énergie qui reste après tes cartes (2 Énergie, une fois par manche). Touche son bouton pour le lire.', ok: () => B.round >= 2 },
  { id: 'surgeauto', t: 'Surcharge d’équipe', d: 'La jauge sous ton chef se remplit quand tes héros attaquent, mettent un adversaire K.O. ou tombent, et avec l’Énergie que tu ne dépenses pas. Pleine, elle part toute seule quand elle vaut le coup.', ok: () => B.p[VIEW].sg >= 30 },
  { id: 'type', t: 'Les types', d: 'Une attaque d’un type fort contre la cible fait plus de dégâts. Le menu du combat, puis Règles, montre les forces et faiblesses de chaque type.', ok: () => B.round >= 2 },
  { id: 'defauto', t: 'Physique ou spéciale', d: 'Chaque attaque est physique ou spéciale. La DÉF d’un héros freine les attaques physiques, sa DSP les spéciales : tes héros en tiennent compte pour choisir leur cible. Touche un héros pour voir ses deux défenses.', ok: () => B.round >= 2 && B.p[VIEW].board.some(u => u.mv.length) && B.p[1 - VIEW].board.length > 0 },
  { id: 'auto', t: 'Gagner du temps', d: 'Quand tu n’as plus de carte à poser, la manche part toute seule. « Auto » place aussi tes cartes à ta place.', ok: () => B.round >= 3 },
];
function tipNext() {
  const old = document.querySelector('.tipbox');
  if (old) return;
  if (!B || B.mode === 'net' || META.auto || Object.keys(META.done).length >= 3) return;
  META.tips = META.tips || {};
  const tp = TIPS.find(x => !META.tips[x.id] && x.ok());
  if (!tp) return;
  const el = document.createElement('div');
  el.className = 'tipbox'; el.setAttribute('role', 'status');
  el.innerHTML = `<b>Astuce · ${tp.t}</b>${tp.d}<br><button class="btn small" type="button">Compris</button>`;
  el.querySelector('button').onclick = () => { META.tips[tp.id] = 1; save(); el.remove(); };
  document.body.appendChild(el);
}
const tipClear = () => { const el = document.querySelector('.tipbox'); if (el) el.remove(); };
/* Mode auto (l'IA joue pour toi) et fin de tour automatique quand plus rien n'est jouable. */
let AUTO_T = 0;
/* Rythme des effets : un peu plus lent que les durées de base, pour bien voir chaque attaque. */
/* Vitesse des combats (menu ☰) : Normale garde le rythme posé d'origine. */
const SPEEDS = [['Normale', 0.36, 'Chaque attaque bien visible.'], ['Rapide', 0.6, 'Les effets s’enchaînent plus vite.'], ['Éclair', 1, 'Le plus vif : pour les joueurs pressés.']];
const SPD = () => (SPEEDS[META.spd | 0] || SPEEDS[0])[1];
/* Accélère les animations du combat (pas les mouvements de repos des héros). */
function fastAnims() { const s = SPD(); if (s === 1 || !document.getAnimations) return; document.getAnimations().forEach(a => { const el = a.effect && a.effect.target; if (el && el.closest && !el.closest('.u-fig, .card, .stfx')) a.playbackRate = s; }); }
function autoNext() {
  clearTimeout(AUTO_T);
  if (!canPlay() || CUR !== 'battle') { if (CUR !== 'battle') tipClear(); return; }
  tipNext();
  const ok = () => canPlay() && CUR === 'battle' && !SEL && MODAL.hidden;
  if (META.auto) {
    AUTO_T = setTimeout(() => { if (ok() && META.auto) doAct(() => { if (!aiAct(VIEW, B.plan ? 'cards' : undefined)) endTurn(VIEW); return true; }); else autoNext(); }, 450 / SPD());   // Simultané : l'IA pose les cartes, les héros se battront seuls à la validation
    return;
  }
  if (META.aet !== false && !hasAction(VIEW)) {
    AUTO_T = setTimeout(() => { if (ok() && !META.auto && !hasAction(VIEW)) { toast(B.plan ? 'Plus de carte à poser : tes héros passent à l’action !' : 'Plus rien à jouer : fin du tour.'); doAct(() => endTurn(VIEW)); } }, 1100);
  }
}
async function aiLoop() {
  BUSY = true; draw();
  await sleep(550 / SPD());
  while (B && !B.over && B.p[B.turn].ai && CUR === 'battle') {
    const i = B.turn;
    LOG = [];
    const acted = aiAct(i);
    if (!acted) endTurn(i);
    await flush();
    if (!acted) break;
    await sleep(380 / SPD());
  }
  BUSY = false;
  await after();
}
function settle() {
  const me = B.mode === 'net' ? B.me : 0, win = B.winner === me, info = B.info, st = B.st[me], f = info.fac, c = META.cnt;
  const add = (k, n) => { c[k] = (c[k] || 0) + n; };
  const r = { win, sh: 0, bo: 0, ups: [], unlock: '', back: info.kind === 'story' ? 'story' : info.kind === 'trial' ? 'trials' : 'duel', retry: '', title: win ? 'Victoire !' : 'Défaite', sub: '' };
  add('play_hero', st.hero); add('play_obj', st.obj); add('moves', st.moves); add('super', st.sup); add('power', st.power); add('kills', st.kills);
  if (info.kind !== 'story' && info.kind !== 'trial' && info.kind !== 'patrol') { add('duels', 1); if (win) add('duelwins', 1); }
  if (win) { add('wins', 1); add('wins_' + f, 1); const d = daily(); if (d.w < DAILY.g) d.w++; }
  if (info.kind === 'story') {
    const s = STORY.find(x => x.id === info.sid), ch = CHEFS[s.chef];
    if (!win) { r.retry = s.id; r.sub = `${ch.n} tient encore le quartier. Tes héros gagnent tout de même de l’expérience : entraîne-les, change de faction ou revois ton deck.`; }
    else if (META.done[s.id]) { r.sh = Math.round(s.rw.sh / 4); r.sub = `${ch.n} mord la poussière, une fois de plus.`; }
    else {
      META.done[s.id] = 1; r.sh = s.rw.sh; r.bo = s.rw.b;
      r.sub = s.id === 's12' ? 'Entropie se dissipe. L’Onde retombe sur la ville comme une pluie tiède : Néo-Lutèce respire.'
        : s.id === 's16' ? 'La faille se referme dans un long craquement. Le port fume, puis se tait : le feu et le givre retournent dormir.' : `${ch.n} est hors d’état de nuire.`;
      const nf = syncUnlocks(), msg = [];
      if (nf.length) msg.push(nf.map(f => FACTIONS[f].n).join(' et ') + (nf.length > 1 ? ' rejoignent' : ' rejoint') + ' ta collection !');
      if (s.rw.c) { s.rw.c.forEach(id => grant(id)); msg.push('Cartes légendaires obtenues : ' + s.rw.c.map(id => CARDS[id].name).join(' et ') + ' !'); }
      if (s.rw.art && typeof artGive === 'function') { const a = artGive(s.rw.art, 'R'); if (a) (r.loot = r.loot || []).push(['art', a]); }   // un exemplaire Rare
      r.unlock = msg.join(' ');
    }
  } else if (info.kind === 'trial') trialSettle(r, win, info);
  else if (info.kind === 'patrol') patrolSettle(r, win, info);
  else if (info.kind === 'local') { r.title = `Victoire de ${B.p[B.winner].name}`; r.sub = 'Beau duel. La revanche se lance depuis l’écran Duel.'; r.sh = win ? 5 : 0; }
  else { r.sh = win ? 15 : 5; r.sub = win ? 'Duel remporté.' : 'Duel perdu, mais tes héros progressent.'; }
  if (B.vic) { const v = vicSub(me, win); if (v) r.sub = B.why ? v : r.sub + ' ' + v; }   // chef K.O. : la phrase habituelle, puis les missions
  if (B.sim && B.sim.idle && B.sim.idle[me] >= 2) r.sub = 'Aucune action pendant les deux premières manches : le combat est perdu. Prépare au moins une action avant la fin du chrono.';
  META.sh += r.sh; META.bo += r.bo;
  if (win && info.kind !== 'local' && typeof itemDrop === 'function' && Math.random() < (info.kind === 'story' ? 0.35 : 0.2)) { const x = itemDrop(); if (x) (r.loot = r.loot || []).push(['it', x]); }
  r.xp = Math.round((20 + 5 * info.oppLv) * (win ? 1 : 0.5) * (info.kind === 'local' ? 0.5 : 1));
  const mi = B.me || 0, inDeck = new Set(Object.keys((B.seen && B.seen[mi]) || {}).concat(B.p[mi].board.map(u => u.id)));   // seuls les héros entrés en jeu progressent
  for (const id of inDeck) { const up = META.hl[id] && addXp(id, r.xp); if (up) r.ups.push(up); }
  r.ups.sort((a, b) => b.learned.length - a.learned.length);
  if (!win && info.kind !== 'local') r.tip = defeatTip(me);
  save();
  return r;
}
/* Après une défaite, un conseil tiré du combat : écart de niveau, type adverse qui domine le tien, sinon une astuce de jeu. */
function defeatTip(me) {
  const o = 1 - me, cnt = i => { const n = {}; Object.keys(B.p[i].lo || {}).forEach(id => { const t = CARDS[id] && CARDS[id].ty; if (t && TYPES[t]) n[t] = (n[t] || 0) + 1; }); return n; };
  const mn = cnt(me), on = cnt(o), tot = Object.values(mn).reduce((a, b) => a + b, 0) || 1, gap = (B.p[o].lv || 0) - (B.p[me].lv || 0);
  const hit = t => Object.keys(mn).filter(m => TYPES[t].beats.includes(m)), share = t => hit(t).reduce((a, m) => a + mn[m], 0) / tot;
  if (gap >= 3) return `Les héros adverses avaient ${gap} niveaux de plus que les tiens. Fais-les progresser depuis la Collection, ou gagne de l’expérience dans des combats plus faciles.`;
  const t = Object.keys(on).filter(x => x !== 'neutre' && on[x] >= 2 && share(x) >= 0.4).sort((a, b) => share(b) * on[b] - share(a) * on[a])[0];   // un type adverse bien présent qui bat une bonne part de ton deck
  if (t) return `Ses héros ${TYPES[t].n} sont forts contre tes héros ${typeNames(hit(t))}. Les types ${typeNames(weakTo(t))} battent les ${TYPES[t].n} : glisse-en dans ton deck.`;
  if (B.sim) return pick(['Tes héros attaquent tout seuls : c’est leur place qui fait la différence. Les cogneurs devant, au contact ; les tireurs et les soutiens derrière eux.',   // Simultané : le joueur ne fait que placer ses cartes
    'Un héros rapide frappe avant les autres : il peut mettre K.O. une cible avant qu’elle n’agisse. Regarde la Vitesse sur chaque héros.',
    'Les coups au corps à corps ne touchent que les cases voisines : garde tes héros fragiles en retrait, derrière un héros solide.',
    'Regarde les types : un héros attaqué par un type qui le bat prend 50 % de dégâts en plus.']);
  return pick(['Quand ta jauge de Surcharge est pleine, garde-la pour le tour qui peut tout renverser.',
    `Le pouvoir de ton chef coûte ${POWER_COST} Énergie : c’est le bon usage de l’Énergie qui te reste en fin de tour.`,
    'Les coups au corps à corps ne touchent que les cases voisines : garde tes héros fragiles en retrait, derrière un héros solide.',
    'Regarde les types : un héros attaqué par un type qui le bat prend 50 % de dégâts en plus.']);
}
async function endBattle() {
  tipClear();
  if (B.done) return;
  B.done = 1; BUSY = true; SEL = null; PASSING = false;
  draw();
  const me = B.mode === 'net' ? B.me : 0, win = B.winner === me;
  SFX.play(win || B.mode === 'local' ? 'win' : 'lose');
  await splash(B.mode === 'local' ? `${B.p[B.winner].name} gagne !` : win ? 'Victoire !' : 'K.O.…', win ? '#ffd21f' : '#8a3ffc');
  const r = settle();
  BUSY = false;
  go('result', r);
}

/* ---------- Saisie en combat ---------- */
function applyTarget(uid) {
  const s = SEL;
  if (s.kind === 'card' && selThrown()) { const p = posOf(uid); return doAct(() => playCard(VIEW, s.hi, null, p)); }
  if (s.kind === 'card') return doAct(() => playCard(VIEW, s.hi, uid, s.cell));
  if (s.kind === 'move') return doAct(() => useMove(VIEW, s.uid, s.mid, uid));
  if (s.kind === 'power') return doAct(() => usePower(VIEW, uid));
  if (s.kind === 'tk') { SEL = { kind: 'tk2', uid: s.uid, tuid: uid }; SFX.play('click'); draw(); }
}
function nope(el) { SFX.play('nope'); if (!el) return; el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); }
function battleBlank() { if (SEL && !BUSY) { SEL = null; draw(); autoNext(); } }
Object.assign(ACT, {
  ready: () => { PASSING = false; VIEW = B.turn; SFX.play('click'); draw(); autoNext(); },
  unsel: () => { SEL = null; draw(); autoNext(); },
  handtog: () => { if (SEL) SEL = null; else HANDOPEN = !HANDOPEN; SFX.play('click'); draw(); },
  auto: () => { META.auto = !META.auto; save(); SFX.play('click'); toast(META.auto ? (B && B.sim ? 'Mode auto : l’IA place aussi tes cartes.' : 'Mode auto : l’IA joue pour toi.') : (B && B.sim ? 'Mode auto coupé : à toi de placer tes cartes.' : 'Mode auto coupé : à toi de jouer.')); SEL = null; draw(); autoNext(); },
  baet: () => { META.aet = META.aet === false; save(); ACT.bmenu(); autoNext(); },
  hand: el => {
    if (!canPlay()) return;
    const hi = +el.dataset.hi, id = B.p[VIEW].hand[hi], why = whyNot(VIEW, hi);
    if (why) { toast(why); nope(el); return; }
    const needT = CARDS[id].target && cardTargets(VIEW, id).length > 0;
    if (B.grid && (CARDS[id].type === 'hero' || thrown(CARDS[id]))) {   // grille : on choisit d'abord la case (héros chez soi, objet lancé en face)
      SEL = SEL && SEL.kind === 'card' && SEL.hi === hi ? null : { kind: 'card', hi }; SFX.play('card'); draw(); return;
    }
    if (SEL && SEL.kind === 'card' && SEL.hi === hi) { if (!needT) return doAct(() => playCard(VIEW, hi, null)); SEL = null; return draw(); }
    if (!needT && lastPT === 'mouse') return doAct(() => playCard(VIEW, hi, null));
    SEL = { kind: 'card', hi }; SFX.play('card'); draw();
  },
  unit: el => {
    if (BUSY || PASSING || !B) return;
    const uid = el.dataset.uid, u = find(uid);
    if (!u) return;
    if (targetSet().has(uid)) return applyTarget(uid);
    if (u.hos) { toast(u.own === VIEW ? 'Ton otage : s’il tombe, tu perds. Garde un héros devant lui pour le couvrir.' : 'L’otage adverse : mets-le K.O. pour gagner. Écarte d’abord les héros qui le couvrent.'); nope(el); return; }
    if (SEL && SEL.kind !== 'unit' && canPlay() && !(SEL.kind === 'move' && u.own === VIEW)) { toast('Cible non valable.'); nope(el); return; }
    SEL = SEL && SEL.uid === uid && SEL.kind === 'unit' ? null : { kind: 'unit', uid };
    SFX.play('click'); draw();
  },
  /* Toucher un chef : s'il est ciblé, on le vise ; sinon on montre ce qui reste dans le deck (le sien en clair, l'adverse en nombre). */
  deck: el => {
    const i = +el.dataset.i;
    if (targetSet().has('c' + i)) return applyTarget('c' + i);
    const s = B.p[i];
    if (i !== VIEW) { toast(`Deck adverse : ${s.deck.length} carte${s.deck.length > 1 ? 's' : ''}, main : ${s.hand.length}.`); return; }
    const cnt = {}; s.deck.forEach(id => { cnt[id] = (cnt[id] || 0) + 1; });
    const ids = Object.keys(cnt).sort((a, b) => CARDS[a].cost - CARDS[b].cost || CARDS[a].name.localeCompare(CARDS[b].name));
    openModal(`${mhead(`Deck · ${s.deck.length} carte${s.deck.length > 1 ? 's' : ''}`)}<p class="narr">Ce qu'il te reste à piocher, rangé par coût (l'ordre de pioche reste secret).</p>
      <div class="cards small">${ids.map(id => cardHTML(id, { lv: CARDS[id].type === 'hero' ? loOf(i, id).lv : s.lv, badge: '×' + cnt[id] })).join('') || '<p class="narr">Ton deck est vide.</p>'}</div>`);
  },
  bauto: () => { closeModal(); ACT.auto(); },
  chef: el => { if (targetSet().has('c' + el.dataset.i)) applyTarget('c' + el.dataset.i); },
  /* Grille : case choisie pour poser un héros ou pour se déplacer. */
  cell: el => {
    if (!B || !B.grid || !canPlay()) return;
    const x = +el.dataset.x, y = +el.dataset.y, side = +el.dataset.i;
    if (!pickCells(side).some(c => c.x === x && c.y === y)) { if (SEL) { SEL = null; draw(); autoNext(); } return; }
    if (SEL.kind === 'walk') { const uid = SEL.uid; return doAct(() => walk(VIEW, uid, x, y)); }
    if (SEL.kind === 'tk2') { const s = SEL; return doAct(() => telekinesis(VIEW, s.uid, s.tuid, x, y)); }
    if (selThrown()) { const hi = SEL.hi; return doAct(() => playCard(VIEW, hi, null, { x, y })); }
    const hi = SEL.hi, id = B.p[VIEW].hand[hi];
    if (CARDS[id].target && cardTargets(VIEW, id).length) { SEL = { kind: 'card', hi, cell: { x, y } }; SFX.play('click'); draw(); return; }
    return doAct(() => playCard(VIEW, hi, null, { x, y }));
  },
  tk: () => {
    const u = SEL && find(SEL.uid);
    if (!u || !canPlay() || B.sim) return;   // Simultané : les héros se déplacent tout seuls
    const why = tkWhyNot(VIEW, u);
    if (why) { toast(why); return; }
    SEL = { kind: 'tk', uid: u.uid }; SFX.play('click'); draw();
  },
  walk: () => {
    const u = SEL && find(SEL.uid);
    if (!u || !canPlay() || B.sim) return;
    const why = walkWhyNot(VIEW, u);
    if (why) { toast(why); return; }
    SEL = { kind: 'walk', uid: u.uid }; SFX.play('click'); draw();
  },
  move: el => {
    if (!SEL || !SEL.uid) return;
    const u = find(SEL.uid), m = MOVES[el.dataset.id];
    if (!u || !m) return;
    if (u.own !== VIEW || !canPlay()) { toast(u.own !== VIEW ? 'C’est un héros adverse.' : 'Ce n’est pas ton tour.'); return; }
    if (B.sim) { const w = moveWhyNot(VIEW, u, m); toast(`${m.n} : ${w || 'disponible'}. Ton héros choisit seul son attaque et sa cible, et agit à sa Vitesse.`); return; }   // Simultané : attaques automatiques
    const why = moveWhyNot(VIEW, u, m);
    if (why) { toast(why); nope(el); return; }
    if (!needsTarget(m)) return doAct(() => useMove(VIEW, u.uid, m.id, null));
    SEL = SEL.mid === m.id ? { kind: 'unit', uid: u.uid } : { kind: 'move', uid: u.uid, mid: m.id };
    SFX.play('click'); draw();
  },
  power: el => {
    if (B && B.sim) { const p = powerOf(VIEW), s = B.p[VIEW]; toast(`${p.n} (${pwCost(VIEW)} Énergie) : ${p.text(s.plv, kOf(s.lv))} Ton chef le lance tout seul quand il vaut le coup, avec l’Énergie qui reste après tes cartes.`); return; }   // Simultané : pouvoir automatique
    if (!canPlay()) return;
    const why = powerWhyNot(VIEW), p = powerOf(VIEW);
    if (why) { toast(why); nope(el); return; }
    if (!p.target) return doAct(() => usePower(VIEW, null));
    SEL = SEL && SEL.kind === 'power' ? null : { kind: 'power' };
    if (SEL) toast(p.text(B.p[VIEW].plv, kOf(B.p[VIEW].lv)));
    draw();
  },
  surge: el => {
    if (!B) return;
    const i = +el.dataset.i, S = surgeOf(i), s = B.p[i], txt = S.text(kOf(s.lv));
    if (i !== VIEW || !canPlay() || B.sim) { toast(`${i === VIEW ? 'Ta' : 'Sa'} Surcharge, ${S.n} (${s.sg} %) : ${txt}${B.sim ? ' Elle part toute seule, pleine, quand elle vaut le coup.' : ''}`); return; }   // Simultané : Surcharge automatique
    const why = surgeWhyNot(i);
    if (why) { toast(s.sg < SURGE_MAX ? `${S.n} : ${txt} ${why}` : why); nope(el); return; }
    if (SEL && SEL.kind === 'surge') return doAct(() => useSurge(VIEW));
    SEL = { kind: 'surge' }; SFX.play('click'); draw();
  },
  endturn: () => doAct(() => endTurn(VIEW)),
  bmenu: () => openModal(`${mhead('Pause')}<div class="choices"><button class="choice" data-act="help"><b>Règles</b>Types, attaques, mots-clés</button><button class="choice" data-act="bsound"><b>Son : ${SFX.on ? 'activé' : 'coupé'}</b></button><button class="choice" data-act="bspeed"><b>Vitesse des combats : ${(SPEEDS[META.spd | 0] || SPEEDS[0])[0]}</b>${(SPEEDS[META.spd | 0] || SPEEDS[0])[2]} Touche pour changer.</button><button class="choice" data-act="bauto"><b>Mode auto : ${META.auto ? 'activé' : 'coupé'}</b>${B && B.sim ? 'L’IA place aussi tes cartes (tes héros attaquent toujours seuls).' : 'L’IA joue pour toi.'}</button><button class="choice" data-act="baet"><b>Fin de tour automatique : ${META.aet === false ? 'coupée' : 'activée'}</b>${B && B.sim ? 'La manche part seule quand tu n’as plus de carte à poser.' : 'Le tour se termine seul quand plus rien n’est jouable.'}</button>${B && B.mode === 'net' && netAway() ? '<button class="choice" data-act="claimwin"><b>Réclamer la victoire</b>Ton adversaire ne répond plus depuis un moment.</button>' : ''}<button class="choice" data-act="forfeit"><b>Abandonner</b>Le combat compte comme une défaite.</button></div>`, true),
  claimwin: () => {
    closeModal();
    if (!B || B.over || CUR !== 'battle' || B.mode !== 'net' || !netAway()) return;
    B.over = 1; B.winner = B.me;
    endBattle();
  },
  bsound: () => { SFX.on = !SFX.on; META.sfx = SFX.on; save(); ACT.bmenu(); },
  bspeed: () => { META.spd = ((META.spd | 0) + 1) % SPEEDS.length; save(); ACT.bmenu(); },
  forfeit: () => {
    closeModal(); simLeave();
    if (!B || B.over || CUR !== 'battle') return;
    B.over = 1; B.winner = 1 - (B.mode === 'net' ? B.me : B.mode === 'local' ? VIEW : 0);
    if (B.mode === 'net') netSend([]);
    endBattle();
  },
});

/* ---------- Duel en ligne (salon temps réel de la page publiée) ----------
   Tout passe par le sujet « duel ». Rien n'est conservé côté serveur et un message peut se perdre :
   le joueur actif envoie donc l'état complet après chaque action, numéroté, et le renvoie tant qu'il n'est pas accusé.
   Les données reçues viennent d'un autre navigateur : elles sont vérifiées avant usage et jamais insérées comme balisage. */
const NET = { on: false };
function netReset() {
  if (NET.timer) clearInterval(NET.timer);
  (NET.off || []).forEach(f => { try { if (typeof f === 'function') f(); } catch (e) {} });
  if (NET.room) { try { if (NET.started) netEmit({ t: 'bye', id: NET.id }); NET.room.leave(); } catch (e) {} }
  for (const k in NET) delete NET[k];
  NET.on = false;
}
function netEmit(m) { try { const p = NET.room.emit('duel', m); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
function netModal() {
  const st = NET.status, code = (NET.code || '').toUpperCase();
  const body = st === 'wait' ? `<p>Donne ce code à ton adversaire :</p><div class="bigcode">${code}</div><p class="muted">En attente de son arrivée… Reste sur cet écran.</p>`
    : st === 'join' ? `<p>Recherche de la partie <b>${code}</b>…</p><p class="muted">L’hôte doit avoir créé la partie et attendre sur son écran.</p>`
      : st === 'err' ? `<p>${NET.err}</p>` : '<p>Connexion au salon…</p>';
  openModal(`<div class="mhead"><h2>Duel en ligne</h2><button class="btn small alt" data-act="netcancel">${st === 'err' ? 'Fermer' : 'Annuler'}</button></div>${body}`, true);
  MODAL.dataset.lock = '1';
}
/* Salon temps réel : celui de Claude dans la page publiée, sinon le relais Firebase du site autonome (net-firebase.js). */
const ONLINE = { get web() { return !(window.claude && typeof window.claude.use === 'function'); } };
async function roomLib() {
  if (window.claude && typeof window.claude.use === 'function') { const lib = await window.claude.use('room'); if (lib) return lib; }
  if (window.SC_ROOM && typeof window.SC_ROOM.join === 'function') return window.SC_ROOM;
  throw new Error('nolib');
}
function netFail(e) {
  const code = e && (e.code || e.message) || '';
  const room = NET.room;
  if (NET.timer) clearInterval(NET.timer);
  if (room) { try { room.leave(); } catch (x) {} }
  NET.room = null; NET.status = 'err';
  NET.err = code === 'nolib' ? (ONLINE.web ? 'Le duel en ligne n’est pas encore configuré sur ce site (fichier firebase-config.js). Les duels contre l’IA restent disponibles.'
      : 'Le duel en ligne fonctionne dans la page publiée sur Claude, ouverte par une personne connectée et invitée avec le droit d’interagir, ou sur le site du jeu une fois configuré. Les duels contre l’IA restent disponibles partout.')
    : /not_permitted|not_granted|revoked/.test(code) ? 'Ton accès à cette page ne permet pas de jouer en ligne. Demande à son propriétaire de t’inviter avec le droit d’interagir.'
      : /offline|network/i.test(code) || (navigator.onLine === false) ? 'Pas de connexion Internet : le duel en ligne attendra ton retour en ligne.'
        : 'Connexion au salon impossible pour le moment. Réessaie dans un instant.';
  if (CUR === 'battle') { toast('Connexion perdue.'); return; }
  netModal();
}
async function netOpen(code, host) {
  netReset();
  Object.assign(NET, { on: true, host, code, id: Math.random().toString(36).slice(2, 10), seq: 0, opp: '', last: null, acked: true, ack1: false, started: false, off: [], status: 'conn', note: '' });
  const mine = NET.id;
  netModal();
  try {
    const lib = await roomLib();
    if (NET.id !== mine) return;
    if (!lib) throw new Error('nolib');
    const room = await lib.join('sc-' + code);
    if (NET.id !== mine) { try { room.leave(); } catch (e) {} return; }
    NET.room = room;
    NET.off.push(room.on('duel', netMsg, netFail));
    if (typeof room.onConnection === 'function') NET.off.push(room.onConnection(ok => { if (NET.id !== mine) return; NET.note = ok ? '' : 'Connexion perdue, nouvelle tentative…'; if (CUR === 'battle' && !BUSY) draw(); }, () => {}));
    NET.timer = setInterval(netTick, 2200);
    NET.status = host ? 'wait' : 'join';
    netModal(); netTick();
  } catch (e) { if (NET.id === mine) netFail(e); }
}
/* Version des règles du duel en ligne : à monter avec ?v= quand les stats, les objets ou les dégâts changent.
   Deux joueurs de versions différentes ne calculeraient pas les mêmes coups : le duel s'arrête avec un message. */
const NET_V = 125;
function netVer() {
  const room = NET.room;
  if (NET.timer) clearInterval(NET.timer);
  if (room) { try { room.leave(); } catch (x) {} }
  NET.room = null; NET.status = 'err';
  NET.err = 'Ton adversaire n’a pas la même version du jeu. Rechargez la page tous les deux, puis relancez le duel.';
  netModal();
}
function helloData() {
  const f = META.fac, deck = deckOf(f), lo = {};
  deck.forEach(id => { if (CARDS[id].type === 'hero') lo[id] = [hlv(id), equipped(id).join(''), eqLo(id).join(',')]; });   // les objets du joueur partent aussi en ligne
  return { t: 'hello', v: NET_V, id: NET.id, n: myName(), c: FACTIONS[f].chef, pl: plvOf(FACTIONS[f].chef), d: deck.join(' '), lo, a: artOf(f) };
}
const cleanName = n => (typeof n === 'string' && n.trim() ? n.trim().slice(0, 14) : 'Adversaire');
const mvList = s => (typeof s === 'string' && s.length <= 8 ? (s.match(/../g) || []).filter(m => m in MOVES) : null);
function sideFromHello(d, arena) {
  if (typeof d.c !== 'string' || !(d.c in CHEFS) || !CHEFS[d.c].f) throw new Error('chef');
  if (typeof d.d !== 'string' || d.d.length > 400) throw new Error('deck');
  const deck = d.d.split(' '), n = {};
  if (deck.length !== DECK_SIZE) throw new Error('deck');
  deck.forEach(id => { if (!(id in CARDS) || CARDS[id].rar === 'T' || (CARDS[id].ex && CARDS[id].f !== CHEFS[d.c].f)) throw new Error('carte'); n[id] = (n[id] || 0) + 1; if (n[id] > maxCopies(CARDS[id])) throw new Error('copies'); });
  const src = d.lo && typeof d.lo === 'object' ? d.lo : {};
  const get = id => (Object.prototype.hasOwnProperty.call(src, id) && Array.isArray(src[id]) ? src[id] : null);
  const lo = mkLoadout(deck, id => { const e = get(id); return arena ? ARENA_LV : e ? clamp(Math.round(+e[0]) || 1, 1, MAX_LV) : 1; }, id => { const e = get(id); return e ? mvList(e[1]) : null; }, arena, id => { const e = get(id); return e ? String(e[2] || '').split(',') : []; });
  return { name: cleanName(d.n), chefId: d.c, plv: clamp(Math.round(+d.pl) || 1, 1, 3), deck, lo, art: artCode(d.a) };
}
const packLo = lo => { const o = {}; for (const id in lo) o[id] = [lo[id].lv, lo[id].mv.join(''), (lo[id].it || []).join(',')]; return o; };
function parseLo(o) {
  if (!o || typeof o !== 'object') throw new Error('lo');
  const lo = {};
  for (const id of Object.keys(o).slice(0, 40)) {
    const e = o[id];
    if (!(id in CARDS) || CARDS[id].type !== 'hero' || !Array.isArray(e)) throw new Error('lo');
    const mv = mvList(e[1]);
    lo[id] = { lv: clamp(Math.round(+e[0]) || 1, 1, MAX_LV), mv: mv && mv.length && !CARDS[id].pwn ? mv.slice(0, 4) : autoMoves(CARDS[id], 1), it: itList(String(e[2] || '').split(',')) };
  }
  return lo;
}
function keepFromH(h) {
  if (!h || typeof h !== 'object' || !Array.isArray(h.n) || !Array.isArray(h.c) || !Array.isArray(h.lo) || !Array.isArray(h.pl)) throw new Error('h');
  const p = [0, 1].map(i => {
    if (typeof h.c[i] !== 'string' || !(h.c[i] in CHEFS) || !CHEFS[h.c[i]].f) throw new Error('chef');
    const lo = parseLo(h.lo[i]);
    const ar = Array.isArray(h.a) ? artCode(h.a[i]) : '', fb = Array.isArray(h.fb) && typeof h.fb[i] === 'string' && FBONUS[h.fb[i]] ? h.fb[i] : '';
    return { name: cleanName(h.n[i]), chefId: h.c[i], plv: clamp(Math.round(+h.pl[i]) || 1, 1, 3), lv: loLevel(lo), lo, art: ar, fb };
  });
  const f = META.fac;
  return { mode: 'net', me: 1, info: { kind: 'net', fac: f, deck: deckOf(f).slice(), oppLv: deckLv(f), act: 2, title: 'Duel en ligne !', color: '#2196e8' }, st: [mkStat(), mkStat()], p };
}
const UID_RE = /^(c[01]|u\d{1,7})$/, TXT_CLS = ['blk', 'buff', 'deb', 'sup', 'res'];
function netEvs(a) {
  const out = [];
  if (!Array.isArray(a)) return out;
  for (const e of a.slice(0, 45)) {
    if (!Array.isArray(e)) continue;
    const k = e[0], uid = typeof e[1] === 'string' && UID_RE.test(e[1]), side = e[1] === 0 || e[1] === 1, num = typeof e[2] === 'number' && isFinite(e[2]);
    if ((k === 'dmg' || k === 'heal') && uid && num) out.push([k, e[1], Math.round(e[2])]);
    else if (k === 'txt' && uid && typeof e[2] === 'string') out.push([k, e[1], e[2].slice(0, 28), TXT_CLS.includes(e[3]) ? e[3] : '']);
    else if (k === 'mv' && uid && typeof e[2] === 'string' && e[2] in MOVES) out.push([k, e[1], e[2]]);
    else if (k === 'play' && side && typeof e[2] === 'string' && e[2] in CARDS) out.push([k, e[1], e[2]]);
    else if ((k === 'pow' || k === 'ult') && side && typeof e[2] === 'string') out.push([k, e[1], e[2].slice(0, 24)]);
    else if ((k === 'die' || k === 'sum' || k === 'gone') && uid) out.push([k, e[1]]);
    else if (k === 'turn' && side) out.push([k, e[1]]);
  }
  return out;
}
function netSend(evs) {
  if (!NET.on || !NET.room) return;
  NET.seq++;
  const m = { t: 's', id: NET.id, q: NET.seq, st: pack(), ev: (evs || []).slice(0, 45) };
  if (NET.host && !NET.ack1) m.h = { v: NET_V, n: [B.p[0].name, B.p[1].name], c: [B.p[0].chefId, B.p[1].chefId], pl: [B.p[0].plv, B.p[1].plv], lo: [packLo(B.p[0].lo), packLo(B.p[1].lo)], a: [B.p[0].art || '', B.p[1].art || ''], fb: [B.p[0].fb || '', B.p[1].fb || ''] };
  NET.last = m; NET.acked = false;
  netEmit(m);
}
const netAway = () => NET.on && NET.started && !!NET.rx && Date.now() - NET.rx > 25000;
function netTick() {
  if (!NET.on || !NET.room) return;
  if (!NET.started) { if (!NET.host) netEmit(helloData()); return; }
  if (NET.last && !NET.acked) netEmit(NET.last);
  else if ((NET.tick = (NET.tick || 0) + 1) % 2 === 0) netEmit({ t: 'p', id: NET.id });   // signe de vie
  const away = netAway() && !!B && !B.over;
  if (away !== !!NET.away) { NET.away = away; if (CUR === 'battle' && !BUSY) draw(); }
}
function netMsg(msg) {
  if (!NET.on || !msg || msg.sameTab) return;
  const d = msg.data;
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || d.id.length > 16 || d.id === NET.id) return;
  if (NET.opp && d.id !== NET.opp) return;                       // partie à deux : les tiers sont ignorés
  if (NET.opp) NET.rx = Date.now();
  if (d.t === 'p') return;
  NET.chain = (NET.chain || Promise.resolve()).then(() => netHandle(d)).catch(() => {});
}
async function netHandle(d) {
  if (!NET.on) return;
  if (d.t === 'ver') { if (!NET.started && d.v !== NET_V) netVer(); return; }   // l'hôte a une autre version
  if (d.t === 'hello') {
    if (!NET.host) return;
    if (NET.started) { if (NET.last && !NET.ack1) netEmit(NET.last); return; }
    if (d.v !== NET_V) { netEmit({ t: 'ver', id: NET.id, v: NET_V }); netVer(); return; }   // l'invité a une autre version
    const arena = DU.rule === 'arena', f = META.fac, g = sideFromHello(d, arena);   // un bonjour invalide lève une exception et est ignoré
    NET.opp = d.id; NET.started = true; NET.rx = Date.now();
    const p = startBattle({ mode: 'net', me: 0, info: { kind: 'net', fac: f, deck: deckOf(f).slice(), oppLv: deckLv(f), act: 2, title: 'Duel en ligne !', color: '#2196e8' }, sides: [mySide(f, arena), g] });
    netSend([]);
    await p;
    return;
  }
  if (d.t === 'a') { if (NET.last && d.q >= NET.last.q) { NET.acked = true; NET.ack1 = true; } return; }
  if (d.t === 'bye') {
    if (NET.started && B && B.mode === 'net' && !B.over && CUR === 'battle') { toast('Ton adversaire a quitté le duel.'); B.over = 1; B.winner = B.me; await endBattle(); }
    return;
  }
  if (d.t !== 's' || typeof d.q !== 'number') return;
  if (d.q <= NET.seq) { if (d.q === NET.seq) netEmit({ t: 'a', id: NET.id, q: d.q }); return; }
  const first = !NET.started;
  if (first && (NET.host || !d.h)) return;
  if (first && d.h.v !== NET_V) { netVer(); return; }
  if (!first && (!B || B.mode !== 'net')) return;
  const nb = unpack(d.st, first ? keepFromH(d.h) : B), evs = netEvs(d.ev);
  NET.seq = d.q; NET.opp = d.id; NET.acked = true; NET.ack1 = true; NET.last = null; NET.started = true; NET.rx = Date.now();
  netEmit({ t: 'a', id: NET.id, q: d.q });
  B = nb;
  if (first) { VIEW = 1; SEL = null; PASSING = false; for (const k in RECT) delete RECT[k]; go('battle'); await kickoff(); return; }
  if (CUR !== 'battle') return;
  SEL = null; BUSY = true;
  await flush(evs);
  BUSY = false;
  await after();
}
Object.assign(ACT, {
  nethost: () => {
    if (!needDeck(META.fac)) return;
    const A = 'abcdefghjkmnpqrstuvwxyz23456789';
    let c = '';
    for (let i = 0; i < 4; i++) c += A[R(A.length)];
    netOpen(c, true);
  },
  netjoin: () => {
    if (!needDeck(META.fac)) return;
    const c = (($('#code') || {}).value || '').trim().toLowerCase();
    if (!/^[a-z0-9]{4}$/.test(c)) { toast('Entre le code à 4 caractères de la partie.'); return; }
    DU.code = c.toUpperCase();
    netOpen(c, false);
  },
  netcancel: () => { netReset(); closeModal(); },
});

/* ---------- Démarrage (et reprise après une mise à jour de la page) ---------- */
window.addEventListener('resize', () => { if (CUR === 'battle') layoutHand(); });
(function boot() {
  load(); setTimeout(cloudBoot, 400);
  const hot = window.claude && window.claude.hot;
  const start = data => {
    if (data && typeof data.scr === 'string' && SCR[data.scr] && META.fac && data.scr !== 'battle' && data.scr !== 'result') { CUR = data.scr; ARG = data.arg || null; TAB = data.tab || null; }
    draw();
  };
  try { if (hot && hot.snapshot) hot.snapshot(() => ({ scr: CUR, arg: typeof ARG === 'string' ? ARG : null, tab: TAB })); } catch (e) {}
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();

/* ---------- Plateau : jouer une carte en la glissant ----------
   On attrape une carte de la main, on la fait glisser sur une case, un héros ou le chef visé, et on la lâche.
   Une carte sans cible se joue en la lâchant sur le plateau. Lâchée sur la main ou loin de tout, elle y revient. */
const DRAG = { on: false, hi: -1, x0: 0, y0: 0, ghost: null, end: 0 };
const dropSpots = () => [...SCREEN.querySelectorAll('.slot.pick, .unit.tgt, .unit.pick, .bstrip.tgt')];
function dropTarget(x, y) {
  let best = null, bd = 70;   // tolérance : on accepte un lâcher à moins de 70 px d'une cible valable
  for (const el of dropSpots()) {
    const r = el.getBoundingClientRect(), dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom), d = Math.hypot(dx, dy);
    if (d < bd) { bd = d; best = el; }
  }
  return best;
}
function dragHover(x, y) {
  SCREEN.querySelectorAll('.drophov').forEach(e => e.classList.remove('drophov'));
  const t = dropTarget(x, y); if (t) t.classList.add('drophov');
}
document.addEventListener('pointerdown', e => {
  if (CUR !== 'battle' || !B || !B.grid || e.button > 0) return;
  if (!canPlay() || !e.target.closest) return;
  if (DRAG.on) dragEnd(null);   // un glisser précédent jamais terminé (doigt relâché hors de la fenêtre)
  // Attaque d'un héros : on attrape le bouton d'attaque et on le glisse sur la cible.
  const mb = e.target.closest('.battle.grid .mvb[data-act="move"]:not(.off)');
  if (mb) {
    const u = SEL && SEL.uid && find(SEL.uid), m = MOVES[mb.dataset.id];
    if (!u || u.own !== VIEW || !m || moveWhyNot(VIEW, u, m) || !needsTarget(m)) return;
    Object.assign(DRAG, { on: false, hi: 0, kind: 'move', uid: u.uid, mid: m.id, x0: e.clientX, y0: e.clientY, src: mb });
    return;
  }
  const c = e.target.closest('.battle.grid .hand .card[data-hi]');
  if (!c || whyNot(VIEW, +c.dataset.hi)) return;
  Object.assign(DRAG, { on: false, hi: +c.dataset.hi, kind: 'card', x0: e.clientX, y0: e.clientY, src: c });
});
document.addEventListener('pointermove', e => {
  if (DRAG.hi < 0) return;
  if (!DRAG.on) {
    if (Math.hypot(e.clientX - DRAG.x0, e.clientY - DRAG.y0) < 12) return;
    DRAG.on = true;
    document.querySelectorAll('.dragghost').forEach(x => x.remove());   // jamais deux copies à la fois
    const r0 = DRAG.src.getBoundingClientRect(), ow = DRAG.src.offsetWidth, oh = DRAG.src.offsetHeight, g = DRAG.src.cloneNode(true);
    const r = { width: ow, height: oh, left: r0.left + r0.width / 2 - ow / 2, top: r0.top + r0.height / 2 - oh / 2 };   // taille réelle, même si la carte est agrandie
    g.classList.add('dragghost'); g.removeAttribute('data-act');
    Object.assign(g.style, { width: r.width + 'px', height: r.height + 'px' });
    document.body.appendChild(g); DRAG.ghost = g; DRAG.w = r.width; DRAG.h = r.height;
    // la copie part de la place exacte de la carte, puis suit le doigt en douceur
    Object.assign(DRAG, { gx: r.left, gy: r.top, gr: 0, gs: 1, px: e.clientX, py: e.clientY });
    ghostPaint();
    if (DRAG.kind === 'move') { SEL = { kind: 'move', uid: DRAG.uid, mid: DRAG.mid }; SFX.play('click'); }
    else { SEL = { kind: 'card', hi: DRAG.hi }; SFX.play('card'); }
    draw();
    SCREEN.querySelector('.battle') && SCREEN.querySelector('.battle').classList.add('dragging');
    cancelAnimationFrame(DRAG.raf); DRAG.raf = requestAnimationFrame(ghostLoop);
  }
  e.preventDefault();
  DRAG.px = e.clientX; DRAG.py = e.clientY;
  if (!DRAG.hov) DRAG.hov = requestAnimationFrame(() => { DRAG.hov = 0; if (DRAG.on) dragHover(DRAG.px, DRAG.py); });
}, { passive: false });
function ghostPaint() {
  const g = DRAG.ghost; if (!g) return;
  g.style.transform = `translate3d(${DRAG.gx}px, ${DRAG.gy}px, 0) rotate(${DRAG.gr}deg) scale(${DRAG.gs})`;
}
// La copie glisse vers le doigt (amorti), et penche selon la vitesse : un mouvement fluide plutôt que saccadé.
function ghostLoop() {
  if (!DRAG.on || !DRAG.ghost) return;
  const mv = DRAG.kind === 'move', s = mv ? .85 : .95;
  const tx = DRAG.px - DRAG.w / 2, ty = mv ? DRAG.py - DRAG.h - 18 : DRAG.py - DRAG.h * .75;
  const dx = tx - DRAG.gx;
  DRAG.gx += dx * .38; DRAG.gy += (ty - DRAG.gy) * .38;
  DRAG.gr += (Math.max(-14, Math.min(14, dx * .25)) - DRAG.gr) * .25;
  DRAG.gs += (s - DRAG.gs) * .3;
  ghostPaint();
  DRAG.raf = requestAnimationFrame(ghostLoop);
}
// Fin du glisser : la copie file vers sa destination (ou revient à sa place) au lieu de disparaître d'un coup.
function ghostAway(g, to) {
  if (!g) return;
  const from = g.style.transform;
  let end = 'scale(.4)', op = 0;
  if (to) { const r = to.getBoundingClientRect(); end = `translate3d(${r.left + r.width / 2 - DRAG.w / 2}px, ${r.top + r.height / 2 - DRAG.h / 2}px, 0) rotate(0deg) scale(${to.dataset.back ? 1 : .5})`; op = to.dataset.back ? 1 : 0; }
  try {
    const a = g.animate([{ transform: from, opacity: .95 }, { transform: end, opacity: op }], { duration: to && to.dataset.back ? 200 : 170, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
    setTimeout(() => g.remove(), 400);   // filet de sécurité : la copie disparaît toujours
    a.onfinish = () => { g.remove(); if (to && to.dataset.back) { to.style.visibility = ''; delete to.dataset.back; } };
  } catch (x) { g.remove(); if (to) to.style.visibility = ''; }
}
function dragEnd(e) {
  if (DRAG.hi < 0) return;
  const hi = DRAG.hi, was = DRAG.on;
  DRAG.hi = -1; DRAG.on = false;
  if (!was) return;
  DRAG.end = Date.now();
  cancelAnimationFrame(DRAG.raf); cancelAnimationFrame(DRAG.hov); DRAG.hov = 0;
  const g = DRAG.ghost; DRAG.ghost = null;
  SCREEN.querySelectorAll('.drophov').forEach(x => x.classList.remove('drophov'));
  const bt = SCREEN.querySelector('.battle'); if (bt) bt.classList.remove('dragging');
  // la carte revient se ranger dans la main
  const back = () => {
    SEL = null; draw();
    const c = DRAG.kind === 'card' && SCREEN.querySelector(`.hand .card[data-hi="${hi}"]`);
    if (c) { c.style.visibility = 'hidden'; c.dataset.back = 1; }
    ghostAway(g, c || null);
  };
  if (!e || e.type === 'pointercancel' || !canPlay()) return back();
  const t = dropTarget(e.clientX, e.clientY);
  if (t) { ghostAway(g, t); DRAG.prog = true; try { t.click(); } finally { DRAG.prog = false; } return; }
  if (DRAG.kind === 'move') { ghostAway(g, null); SEL = find(DRAG.uid) ? { kind: 'unit', uid: DRAG.uid } : null; draw(); return; }   // attaque lâchée dans le vide : on revient au héros
  const id = B.p[VIEW].hand[hi], hw = SCREEN.querySelector('.handwrap'), onBoard = hw && e.clientY < hw.getBoundingClientRect().top;
  const free = !(CARDS[id].target && cardTargets(VIEW, id).length) && !(CARDS[id].type === 'hero' || thrown(CARDS[id]));
  if (onBoard && free) { ghostAway(g, null); SEL = null; return doAct(() => playCard(VIEW, hi, null)); }
  back();   // lâchée ailleurs : la carte revient dans la main
}
document.addEventListener('pointerup', dragEnd);
document.addEventListener('pointercancel', dragEnd);
window.addEventListener('blur', () => { if (DRAG.on) dragEnd(null); });
// Après un glisser, le clic qui suit n'est pas un vrai clic.
document.addEventListener('click', e => { if (!DRAG.prog && Date.now() - DRAG.end < 350) { e.stopPropagation(); e.preventDefault(); } }, true);

/* ---------- Accessoires d'attaque façon dessin animé ----------
   Certaines attaques montrent l'objet réel : la matraque s'abat sur le héros, les boulons volent jusqu'à lui, etc.
   Chaque dessin a sa poignée en bas (pivot du coup) et sa tête en haut. */
const PK = '#16131f';
const PROP_SVG = {
  matraque: `<rect x="41" y="6" width="18" height="78" rx="8" fill="#2b2b3a" stroke="${PK}" stroke-width="5"/><rect x="45" y="10" width="5" height="60" rx="2" fill="#6b6b85"/><rect x="24" y="58" width="22" height="11" rx="5" fill="#2b2b3a" stroke="${PK}" stroke-width="5"/><rect x="39" y="80" width="22" height="14" rx="5" fill="#ffd21f" stroke="${PK}" stroke-width="5"/>`,
  massue: `<path d="M44 94 L40 52 C26 46 22 20 36 9 C50 0 70 4 74 22 C78 40 66 50 58 53 L56 94 Z" fill="#a8683a" stroke="${PK}" stroke-width="5" stroke-linejoin="round"/><circle cx="48" cy="22" r="4" fill="#6e3f1d"/><circle cx="62" cy="34" r="3" fill="#6e3f1d"/><path d="M44 18 C46 12 52 10 56 11" stroke="#e3a571" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  marteau: `<rect x="45" y="30" width="10" height="66" rx="4" fill="#a8683a" stroke="${PK}" stroke-width="5"/><rect x="16" y="6" width="68" height="30" rx="6" fill="#8d96a8" stroke="${PK}" stroke-width="5"/><rect x="20" y="10" width="40" height="7" rx="3" fill="#d6dbe5"/>`,
  tison: `<path d="M40 96 L42 40 L58 40 L60 96 Z" fill="#6e3f1d" stroke="${PK}" stroke-width="5" stroke-linejoin="round"/><path d="M50 4 C64 18 70 26 64 38 C60 46 40 46 36 38 C30 26 40 20 42 12 C46 20 48 22 50 4 Z" fill="#ff7a1a" stroke="${PK}" stroke-width="4" stroke-linejoin="round"/><path d="M50 22 C56 28 58 34 54 38 C50 41 46 39 45 35 C44 30 48 28 50 22 Z" fill="#ffd21f"/>`,
  lame: `<path d="M46 70 L44 10 L50 2 L56 10 L54 70 Z" fill="#7df9ff" stroke="${PK}" stroke-width="4" stroke-linejoin="round"/><path d="M50 8 L50 66" stroke="#fff" stroke-width="3"/><rect x="30" y="68" width="40" height="9" rx="4" fill="#ff2fd6" stroke="${PK}" stroke-width="4"/><rect x="45" y="76" width="10" height="20" rx="4" fill="#2b2b3a" stroke="${PK}" stroke-width="4"/>`,
  gant: `<path d="M24 50 C20 26 40 14 58 16 C78 18 84 36 80 52 C78 66 68 74 54 74 L50 74 L50 92 L28 92 L28 72 C24 66 24 58 24 50 Z" fill="#e8392f" stroke="${PK}" stroke-width="5" stroke-linejoin="round"/><path d="M36 30 C44 24 56 24 62 28" stroke="#ff9a8f" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="24" y="80" width="30" height="14" rx="4" fill="#fff" stroke="${PK}" stroke-width="4"/>`,
  main: `<path d="M30 92 L30 58 L22 40 C20 34 28 32 31 38 L36 48 L36 16 C36 10 44 10 44 16 L44 42 L46 10 C46 4 54 4 54 10 L54 42 L57 14 C57 8 65 8 65 14 L63 44 L67 24 C68 18 75 19 74 26 L70 62 L66 92 Z" fill="#d7b4ff" stroke="${PK}" stroke-width="4.5" stroke-linejoin="round"/>`,
  boulon: `<polygon points="32,10 68,10 84,30 68,50 32,50 16,30" fill="#9aa3b5" stroke="${PK}" stroke-width="5" stroke-linejoin="round"/><polygon points="38,18 62,18 70,30 50,30 30,30" fill="#d6dbe5"/><rect x="40" y="48" width="20" height="46" rx="3" fill="#8d96a8" stroke="${PK}" stroke-width="5"/><path d="M40 60 L60 56 M40 70 L60 66 M40 80 L60 76" stroke="${PK}" stroke-width="3"/>`,
  rivet: `<path d="M18 40 C18 16 82 16 82 40 Z" fill="#c9893a" stroke="${PK}" stroke-width="5" stroke-linejoin="round"/><rect x="40" y="38" width="20" height="50" rx="4" fill="#b07428" stroke="${PK}" stroke-width="5"/><path d="M30 28 C38 22 50 22 56 24" stroke="#f2c27a" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  pave: `<path d="M14 34 L30 14 L76 16 L88 40 L78 82 L28 86 L12 62 Z" fill="#8a8f99" stroke="${PK}" stroke-width="5" stroke-linejoin="round"/><path d="M30 26 L70 26" stroke="#c4c8d0" stroke-width="6" stroke-linecap="round"/><path d="M40 56 L52 62 M60 48 L66 58" stroke="#5c616b" stroke-width="4" stroke-linecap="round"/>`,
  glace: `<path d="M50 4 L78 30 L70 76 L50 96 L28 74 L22 30 Z" fill="#c9f1ff" stroke="${PK}" stroke-width="5" stroke-linejoin="round"/><path d="M50 10 L40 40 L50 88 M50 10 L64 34" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`,
};
/* Quel accessoire pour quelle attaque : swing = coup porté avec l'objet, jab = le poing part vers la cible, throw = objets lancés. */
function propOf(m) {
  const n = m.n.toLowerCase();
  if (/matraque/.test(n)) return { s: 'matraque', k: 'swing', w: 'BONK !' };
  if (/massue/.test(n)) return { s: 'massue', k: 'swing', w: 'BAM !' };
  if (/marteau/.test(n)) return { s: 'marteau', k: 'swing', w: 'CLANG !', big: 1 };
  if (/tison/.test(n)) return { s: 'tison', k: 'swing', w: 'FSSHH !' };
  if (/lame/.test(n)) return { s: 'lame', k: 'swing', w: 'SHING !' };
  if (/gifle/.test(n)) return { s: 'main', k: 'jab', w: 'CLAC !' };
  if (/uppercut/.test(n)) return { s: 'gant', k: 'jab', up: 1, w: 'POW !' };
  if (/poing/.test(n)) return { s: 'gant', k: 'jab', w: 'PAF !' };
  if (/boulon/.test(n)) return { s: 'boulon', k: 'throw', c: 3, w: 'CLONK !' };
  if (/rivet/.test(n)) return { s: 'rivet', k: 'throw', c: 2, w: 'TONK !' };
  if (/mitraille/.test(n)) return { s: 'boulon', k: 'throw', c: 6, w: 'CLING CLANG !', small: 1 };
  if (/pavé/.test(n)) return { s: 'pave', k: 'throw', c: 1, w: 'BONG !', big: 1 };
  if (/grêlon|éclat de glace/.test(n)) return { s: 'glace', k: 'throw', c: /grêlon/.test(n) ? 3 : 2, w: 'CRAC !' };
  return null;
}
function propEl(s, x, y, size) {
  const d = fxDiv('prop', x, y);
  d.style.width = d.style.height = size + 'px';
  d.innerHTML = `<svg viewBox="0 0 100 100" width="100%" height="100%">${PROP_SVG[s]}</svg>`;
  return d;
}
/* Le héros touché s'écrase sous le coup, façon cartoon, puis reprend sa forme. */
function squash(uid, up) {
  const el = SCREEN.querySelector(`.unit[data-uid="${uid}"] .u-port, [data-uid="${uid}"].pface`);
  if (!el || CALM) return;
  try { el.animate(up ? [{ transform: 'none' }, { transform: 'translateY(-14%) scale(.86, 1.18)', offset: .3 }, { transform: 'translateY(2%) scale(1.08, .92)', offset: .65 }, { transform: 'none' }]
    : [{ transform: 'none' }, { transform: 'scale(1.22, .7)', offset: .25 }, { transform: 'scale(.9, 1.12)', offset: .6 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); } catch (e) {}
}
/* Petites étoiles qui tournent au-dessus de la tête après un gros coup. */
function dizzy(uid) {
  if (CALM) return;
  const p = at(uid);
  for (let i = 0; i < 3; i++) {
    const d = fxDiv('dizzy', p.x, p.y - p.h * .5); d.textContent = '★';
    const a0 = i * 120;
    anim(d, Array.from({ length: 7 }, (_, j) => { const a = (a0 + j * 60) * Math.PI / 180; return { transform: `translate(calc(-50% + ${Math.cos(a) * p.h * .32}px), calc(-50% + ${Math.sin(a) * p.h * .1}px)) scale(${1 - j * .08})`, opacity: j < 5 ? 1 : 0 }; }), 760, 'linear');
  }
}
function propFx(pr, src, t, col) {
  const a = at(src), b = at(t), side = a.x <= b.x ? -1 : 1, size = Math.max(62, b.h * (pr.big ? 1.25 : 1.05));
  if (pr.k === 'swing') {
    lungeTo(src, t);
    // L'objet arrive levé au-dessus de la cible, côté attaquant, puis s'abat d'un coup sec.
    const d = propEl(pr.s, b.x + side * b.h * .32, b.y - b.h * .1, size);
    d.style.transformOrigin = '50% 92%';
    const mir = side > 0 ? ' scaleX(-1)' : '', r = side > 0 ? -1 : 1;
    anim(d, [
      { transform: `translate(-50%, -90%) rotate(${-r * 120}deg)${mir}`, opacity: 0 },
      { transform: `translate(-50%, -90%) rotate(${-r * 145}deg)${mir}`, opacity: 1, offset: .3 },
      { transform: `translate(-50%, -90%) rotate(${r * 28}deg)${mir}`, opacity: 1, offset: .5, easing: 'ease-out' },
      { transform: `translate(-50%, -90%) rotate(${r * 18}deg)${mir}`, opacity: 1, offset: .78 },
      { transform: `translate(-50%, -80%) rotate(${r * 22}deg)${mir}`, opacity: 0 }], 520, 'cubic-bezier(.5, 0, .9, .4)');
    later(260, () => { squash(t); burstAt(t, pr.w); sparks(t, '#ffd21f', 8, 50); if (pr.big) shake(); later(140, () => dizzy(t)); });
    return 300;
  }
  if (pr.k === 'jab') {
    lungeTo(src, t);
    // Le poing (ou la main) jaillit de l'attaquant, frappe et repart.
    const d = propEl(pr.s, a.x, a.y, size * .9), dx = b.x - a.x, dy = b.y - a.y, ang = Math.atan2(dy, dx) * 180 / Math.PI + 90;
    const rot = pr.up ? 'rotate(0deg)' : `rotate(${ang}deg)`;
    anim(d, [
      { transform: `translate(-50%, -50%) ${rot} scale(.5)`, opacity: 0 },
      { transform: `translate(calc(-50% + ${dx * .15}px), calc(-50% + ${dy * .15}px)) ${rot} scale(.9)`, opacity: 1, offset: .2 },
      { transform: `translate(calc(-50% + ${dx * .92}px), calc(-50% + ${dy * .92 + (pr.up ? b.h * .25 : 0)}px)) ${rot} scale(1.15)`, opacity: 1, offset: .5, easing: 'ease-out' },
      { transform: `translate(calc(-50% + ${dx * .85}px), calc(-50% + ${dy * .85}px)) ${rot} scale(1)`, opacity: 1, offset: .7 },
      { transform: `translate(calc(-50% + ${dx * .5}px), calc(-50% + ${dy * .5}px)) ${rot} scale(.6)`, opacity: 0 }], 480, 'cubic-bezier(.4, 0, .8, .5)');
    later(240, () => { squash(t, pr.up); burstAt(t, pr.w); sparks(t, col, 8, 50); });
    return 280;
  }
  // Lancer : les objets partent en cloche en tournoyant, l'un après l'autre.
  recoil(src, t, col);
  const n = pr.c || 1, fly = 340, gap = pr.small ? 55 : 95, s = size * (pr.small ? .45 : n > 1 ? .66 : .85);
  for (let i = 0; i < n; i++) {
    const jx = (Math.random() - .5) * b.h * .35, jy = (Math.random() - .5) * b.h * .25, top = Math.min(a.y, b.y) - 50 - Math.random() * 30;
    later(i * gap, () => {
      const d = propEl(pr.s, a.x, a.y, s), spin = (Math.random() < .5 ? -1 : 1) * (540 + Math.random() * 360);
      const mx = (a.x + b.x) / 2 - a.x, ex = b.x + jx - a.x, ey = b.y + jy - a.y;
      anim(d, [
        { transform: 'translate(-50%, -50%) rotate(0deg) scale(.6)' },
        { transform: `translate(calc(-50% + ${mx}px), calc(-50% + ${top - a.y}px)) rotate(${spin / 2}deg) scale(1)`, offset: .5, easing: 'ease-in' },
        { transform: `translate(calc(-50% + ${ex}px), calc(-50% + ${ey}px)) rotate(${spin}deg) scale(1)`, offset: .88 },
        { transform: `translate(calc(-50% + ${ex + side * -14}px), calc(-50% + ${ey + 26}px)) rotate(${spin + 90}deg) scale(.8)`, opacity: 0 }], fly / .88, 'ease-out');
      later(fly, () => { sparks(t, '#ffd21f', 4, 30); bump(t, 'hitflash'); if (i === 0) squash(t); });
    });
  }
  later(fly + (n - 1) * gap, () => burstAt(t, pr.w));
  return fly + (n - 1) * gap + 40;
}
