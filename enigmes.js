'use strict';
/* ============ v225 (demande de l'utilisateur) : les énigmes ============
   Une dernière manche toute prête : ta main, ton énergie et les deux camps sont fixés, et l'adversaire ne joue plus.
   But : finir avec plus de points que lui au décompte. Chaque énigme a été vérifiée en essayant toutes les façons de la jouer :
   au moins une solution, très peu de bonnes façons de jouer, aucune avec une seule carte, et l'IA ne la trouve pas.
   Une énigme : t terrain · f factions (toi, l'adversaire) · n ton énergie · h ta main · me / foe : [case, carte, force] ·
   a charges de départ des accumulateurs (toi, l'adversaire) · seed graine du hasard · s une solution (pour l'indice). */
const PZ_RW = 20;   // Volts, à la première réussite de chaque énigme
const ENIGMES = [   // de la plus facile à la plus dure (v225 : 15 énigmes trouvées et vérifiées par le solveur ; v229 : énigme 1 recalée après la baisse de la Garde des Glaces ; v232 : énigmes 1, 3, 5, 6, 7, 9, 12 et 14 recalées après les pouvoirs uniques (une carte de la main changée, charges ajustées) ; v233 : énigmes 1 et 4 recalées après la nouvelle Hyène Rieuse. À REVÉRIFIER avec le solveur après chaque changement de carte)
  {t:'tempete',f:['givre','givre'],n:4,h:['cameleon','virus','piratage'],me:[[5,'paladin',5],[0,'chacal',2]],foe:[[3,'lamegivre',4],[9,'ours',7],[2,'apprentie',2],[1,'yeti',7]],a:[[2,0],[4,1]],seed:4431,s:[['virus',3],['piratage',3]]},
  {t:'tempete',f:['psy','acier'],n:2,h:['apprentie','gilet'],me:[[0,'archange',6],[2,'phenix',11],[3,'archange',6]],foe:[[0,'atlas',13],[2,'spectre',2],[1,'apprentie',2]],a:[[0,0],[3,2]],seed:95966,s:[['apprentie',5],['gilet',1]]},
  {t:'tempete',f:['psy','givre'],n:6,h:['tisseuse','magnetar','napalm','pistage'],me:[[0,'cryo',7],[4,'casseur',3]],foe:[[1,'bucheron',4],[2,'zenith',10],[0,'titan',11],[4,'marchand',3]],a:[[0,0],[1,1]],seed:86516,s:[['pistage',10],['magnetar',5]]},
  {t:'pont',f:['brasier','neon'],n:5,h:['cracheur','ombre','firestorm'],me:[[0,'spectre',2],[3,'origine',8],[2,'pretresse',3]],foe:[[4,'baronr',9],[1,'demolisseur',6],[7,'boxeur',4]],a:[[0,0],[11,8]],seed:87296,s:[['ombre',10],['cracheur',5]]},
  {t:'pont',f:['brasier','neon'],n:6,h:['cracheuse','feudejoie','pistage'],me:[[3,'apprentie',2],[9,'brasero',5]],foe:[[7,'mecha',10],[2,'spectre',2],[9,'feudejoie',2]],a:[[0,0],[6,0]],seed:13113,s:[['feudejoie',6],['cracheuse',10]]},
  {t:'toits',f:['brasier','givre'],n:5,h:['grele','banquise','ondechoc'],me:[[2,'brisegivre',6],[1,'flammejumelle',3]],foe:[[2,'brisegivre',6],[1,'templier',5],[3,'supernova',12]],a:[[5,4],[0,0]],seed:70102,s:[['banquise',2],['grele',2]]},
  {t:'ruelle',f:['celeste','neon'],n:6,h:['ombre','flambeur','blindage'],me:[[2,'soudeuse',3],[3,'ameardente',8]],foe:[[0,'baronr',9],[1,'behemoth',12],[4,'permafrost',12]],a:[[1,0],[11,0]],seed:60553,s:[['flambeur',6],['ombre',4]]},
  {t:'metro',f:['meute','psy'],n:6,h:['lycan','adrenaline','gilet'],me:[[1,'blindor',9],[0,'volcanis',11],[5,'flambeur',6]],foe:[[1,'hypno',7],[5,'riveteuse',4],[10,'cendre',5],[9,'sniper',5]],a:[[1,1],[0,0]],seed:42425,s:[['lycan',3],['adrenaline',3]]},
  {t:'toits',f:['celeste','meute'],n:6,h:['jugement','hyene','omega'],me:[[6,'foudroyeur',5],[8,'coeurgivre',5]],foe:[[8,'origine',8],[5,'tigredents',8]],a:[[0,0],[14,9]],seed:47921,s:[['hyene',5],['jugement',9]]},
  {t:'metro',f:['brasier','celeste'],n:6,h:['pyromane','medic','ondechoc','champneutre'],me:[[4,'enclume',5],[1,'blindor',9]],foe:[[5,'gardienlum',4],[6,'valkyrie',9],[3,'iceberg',9],[8,'ameardente',8]],a:[[0,0],[2,2]],seed:36312,s:[['champneutre',0],['ondechoc',2]]},
  {t:'ruelle',f:['foudre','brasier'],n:6,h:['arcvolt','ameardente','congel'],me:[[0,'marchand',3]],foe:[[0,'ameardente',8],[2,'medic',3],[10,'forteresse',13]],a:[[4,4],[0,0]],seed:35903,s:[['arcvolt',5],['congel',0]]},
  {t:'tempete',f:['brasier','foudre'],n:2,h:['robomedic','salamandre','remontant'],me:[[4,'bouclier',6]],foe:[[5,'aurore',4],[0,'coach',4],[8,'casseur',5]],a:[[0,0],[1,0]],seed:55091,s:[['salamandre',6],['remontant',5]]},
  {t:'labo',f:['meute','acier'],n:6,h:['ours','mecha','feubrousse','lunette'],me:[[1,'braise',1],[3,'riveteuse',4]],foe:[[0,'sentinelle',8],[1,'soudeuse',3],[2,'seraphin',8],[5,'fossoyeur',5]],a:[[9,9],[0,0]],seed:33615,s:[['ours',5],['lunette',5]]},
  {t:'metro',f:['meute','celeste'],n:4,h:['arcvolt','cracheuse','adrenaline','remontant'],me:[[2,'cameleon',1],[4,'baronr',9],[1,'tigredents',8]],foe:[[0,'archange',6],[1,'templier',5],[3,'medic',3],[2,'apprentie',2]],a:[[0,0],[6,4]],seed:53705,s:[['cracheuse',5],['remontant',8],['adrenaline',5]]},
  {t:'metro',f:['meute','acier'],n:3,h:['chacal','medic','serum','eaubenite'],me:[[2,'magnetar',5],[8,'zenith',10]],foe:[[6,'sentinelle',8],[5,'amplificateur',1],[2,'spectre',2],[1,'riveteuse',4]],a:[[0,0],[8,7]],seed:62599,s:[['chacal',6],['medic',5]]},
];
const pzDone = () => (META.pz && typeof META.pz === 'object' ? META.pz : (META.pz = {}));
const pzCount = () => ENIGMES.filter((_, k) => pzDone()[k]).length;
const pzOpen = k => k === 0 || !!pzDone()[k - 1] || !!pzDone()[k];
function pzBuild(P) {
  const side = (i, f) => ({ name: i ? CHEFS[FACTIONS[f].chef].n : 'Toi', fac: f, deck: [], nofb: 1, chef: FACTIONS[f].chef, ai: i ? 2 : 0 });
  const S = chNew([side(0, P.f[0]), side(1, P.f[1])], P.t, '');
  S.seed = P.seed || 12345; S.r = CH_ROUNDS; S.first = 0; S.ph = 'plan';
  S.p.forEach((p, i) => { p.hand = i ? [] : P.h.slice(); p.deck = []; p.nrg = i ? 0 : P.n; p.acc = P.a[i].slice(); p.b = Array(11).fill(null); });
  [P.me, P.foe].forEach((L, i) => L.forEach(([t, id, f]) => { S.p[i].b[t] = chUnit(S, id, { f }); }));
  return S;
}
function pzStart(k) {
  const P = ENIGMES[k]; if (!P || !pzOpen(k)) return;
  chStart({ mode: 'ai', me: 0, S: pzBuild(P), pz: { k }, info: { kind: 'pz', fac: P.f[0], deck: P.h.slice(), title: 'Énigme ' + (k + 1), color: '#ffd21f' } });
}
SCR.enigmes = el => {
  const D = pzDone();
  el.innerHTML = `<div class="page">
    <h2 class="caption">Énigmes</h2>
    <p class="pz-count">${icon('star')} ${pzCount()} / ${ENIGMES.length}</p>
    <div class="pz-grid">${ENIGMES.map((P, k) => {
      const ok = !!D[k], open = pzOpen(k);
      return `<button class="pz-t${ok ? ' ok' : ''}${open ? '' : ' lock'}" data-act="pzgo" data-k="${k}" style="--tc:${FACTIONS[P.f[0]].c}"${open ? '' : ' disabled aria-disabled="true"'} aria-label="Énigme ${k + 1}${ok ? ', résolue' : open ? '' : ', verrouillée'}">
        <b>${k + 1}</b><small>${ok ? icon('star') : open ? '' : icon('lock')}</small></button>`;
    }).join('')}</div>
  </div>`;
};
ACT.pzgo = el => { const k = +el.dataset.k; SFX.play('click'); pzStart(k); };
/* Fin d'une énigme (appelée par chEndGame) : la fenêtre de résultat, sur l'écran des énigmes. */
function pzEnd(k, a, b) {
  const win = a > b, first = win && !pzDone()[k], next = k + 1 < ENIGMES.length;
  if (win) { pzDone()[k] = 1; if (first) META.sh += PZ_RW; save(); }
  go('enigmes');
  openModal(win
    ? `<h2 class="caption">Énigme ${k + 1} résolue !</h2><p class="pz-res">${chNum(a)} à ${chNum(b)}${first ? ` · +${PZ_RW} Volts` : ''}</p>
      <div class="row">${next ? `<button class="btn primary" data-act="pzgo" data-k="${k + 1}">Énigme suivante</button>` : ''}<button class="btn" data-act="close">Retour</button></div>`
    : `<h2 class="caption">Raté</h2><p class="pz-res">${chNum(a)} à ${chNum(b)}</p>
      <div class="row"><button class="btn primary" data-act="pzgo" data-k="${k}">Réessayer</button><button class="btn" data-act="pzhint" data-k="${k}">Indice</button><button class="btn" data-act="close">Retour</button></div>`, true);
  SFX.play(win ? 'win' : 'lose');
}
ACT.pzhint = el => {
  const k = +el.dataset.k, P = ENIGMES[k]; if (!P || !P.s || !P.s.length) return;
  SFX.play('click');
  openModal(`<h2 class="caption">Indice</h2><p class="pz-res">Commence par <b>${esc(CARDS[P.s[0][0]].name)}</b>.</p>
    <div class="row"><button class="btn primary" data-act="pzgo" data-k="${k}">Réessayer</button><button class="btn" data-act="close">Retour</button></div>`, true);
};
