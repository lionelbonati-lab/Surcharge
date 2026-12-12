/* Surcharge — mode Charge (v156) : un autre jeu avec les mêmes cartes, en duel contre l'IA.
   Pas d'attaque. Chaque héros a un coût, une force et une portée. Chaque camp a 11 cases (4-3-4)
   et deux accumulateurs, au bout de la ligne de 3 cases. À la fin de chaque manche, chaque accumulateur
   se charge de la force des héros qui l'atteignent (distance en cases ≤ portée). Tes points, c'est la charge
   de tes deux accumulateurs. 6 manches, énergie = numéro de la manche. Les cartes agissent par leurs effets.
   Un sort se pose sur une case vide : il agit depuis cette case, puis s'efface à la fin de la manche. */
const CH_ROUNDS = 6, CH_HAND0 = 3, CH_HANDMAX = 8, CH_NMAX = 6, CH_TURN_S = 30;   // CH_TURN_S : secondes pour jouer ton tour

/* ---------- Le terrain : 11 cases par camp ---------- */
const CHT = [];
[[4, 0], [3, 1], [4, 2]].forEach(([w, y]) => { for (let x = 0; x < w; x++) CHT.push({ x, y }); });
const chI = (x, y) => CHT.findIndex(t => t.x === x && t.y === y);
const CHN = CHT.map(({ x, y }) => (y === 1 ? [[x - 1, 1], [x + 1, 1], [x, 0], [x + 1, 0], [x, 2], [x + 1, 2]] : [[x - 1, y], [x + 1, y], [x - 1, 1], [x, 1]]).map(([a, b]) => chI(a, b)).filter(i => i >= 0));
const CHD = CHT.map(({ x, y }) => [x + 1, y === 1 ? 3 - x : 4 - x]);   // distance de chaque case aux accumulateurs (0 : gauche, 1 : droite)
const CH_MID = chI(1, 1);   // la case centrale : la seule à 2 cases des deux accumulateurs

/* ---------- Les cartes : « coût force portée|effets » (héros) ou « coût|effets » (sorts) ----------
   Effet : « quand action cible [nombre] [xmultiplicateur] [?condition] ». Quand : arr (Arrivée), fin (Fin de manche),
   post (après la charge), perm (Permanent), die (quand il est détruit), ally (quand un allié est détruit),
   anyd (quand un héros est détruit). kw : mots-clés (shd Bouclier, imm Inébranlable, gar Garde, mob Mobile, elus Insaisissable). */
const CHX = {
  // Acier : protéger, tenir, faire bloc
  recrue: '1 3 1|kw shd', forgeron: '2 4 1|arr pow adj 1', medic: '2 2 2|fin pow weakA 1', bonhomme: '2 5 1|kw imm',
  armurier: '2 2 2|arr drawS self 1', riveteuse: '2 3 2|arr prc face 2', ferrailleur: '2 4 1|ally pow self 2', soudeuse: '2 2 2|arr shd adj',
  bouclier: '3 6 1|kw shd;arr shd adj', enclume: '3 5 1|arr pow face -3', coach: '3 3 2|perm pow adj 1', sentinelle: '4 7 1|fin pow face -1',
  commandant: '4 5 1|perm pow self 1 xadj', blindor: '4 7 1|kw shd;fin shd self', vaillant: '5 9 1|die back self', titan: '6 10 1|kw imm;perm pow adj 2',
  forteresse: '6 11 1|kw imm;arr shd allies', bastion: '6 10 1|arr pow face -3;arr push face', atlas: '6 12 1|perm pow allies 1', airain: '6 14 1|kw imm;fin pow self 1',
  // Brasier : brûler, exploser, renaître
  allumette: '1 2 1|arr brn face 1', cracheuse: '2 2 2|arr brn row 1', boxeur: '2 4 1|arr pow face -2', flammejumelle: '2 3 1|arr sum flammejumelle 1 2',
  petard: '2 6 1|post kill self;die pow face -3', salamandre: '2 3 1|fin brn face 1', cracheur: '2 3 1|arr brn face 2', pyromane: '2 4 1|arr pow burning -2',
  brasero: '3 6 1|fin pow adj 1', flambeur: '3 6 1|arr dbl self ?behind', feudejoie: '3 2 2|perm pow adj 2', fondeuse: '3 5 1|arr pow face -2;arr brn face 1',
  artificiere: '4 5 2|arr brn rnd3 1', cendre: '4 5 2|arr brn face 1;die rez self 3', ameardente: '5 8 1|fin pow self 1;fin brn face 1', golem: '6 11 1|perm pow face -2',
  magma: '6 12 1|kw imm;arr brn face 2', solaris: '6 10 2|arr brn foes 1', supernova: '6 12 2|arr pow foes -2;arr pow allies -1', phenix: '6 11 1|die rez self',
  volcanis: '6 11 2|arr pow row -3;arr brn row 1',
  // Céleste : soigner, bénir, ramener
  novice: '1 1 2|arr pow adj 1', gardienlum: '2 5 1|kw shd', ange: '2 1 2|perm prot adj', paladin: '3 5 1|arr pow face -2;arr shd self',
  pretresse: '3 2 2|arr pow allies 1;fin cln allies', templier: '3 5 1|kw shd;perm pow adj 1', archange: '4 5 2|arr pow strong -4', oracleaube: '4 3 2|arr draw self 2',
  seraphin: '5 7 2|perm rng adj 1', jugement: '5 5 2|arr kill strong', lumiere: '6 8 2|perm pow allies 2', valkyrie: '6 9 1|arr rez dead',
  astreaube: '6 10 2|arr chg accs 5;perm pow allies 1',
  // Foudre : vitesse, énergie, accumulateurs
  coursier: '1 2 1|kw mob', fusible: '1 2 1|die drn accE 4', etincelle: '2 2 2|arr drn accE 3', ohm: '2 3 1|kw mob;arr pow face -1',
  farceuse: '2 3 1|arr push face', etincelante: '2 2 2|fin drn accE 1', voltige: '3 6 1|kw mob', dynamo: '3 3 2|fin chg acc 2',
  aurore: '3 4 2|arr pow self 3 ?first', paratonnerre: '3 7 1|kw gar', generatrice: '3 2 2|fin nrg1 self 1', arcvolt: '3 4 2|arr pow face -2;arr drn accE 2',
  foudroyeur: '4 5 2|arr pow row -2', recordwoman: '4 7 1|kw mob;fin pow self 1', tempete: '5 8 1|arr chg accs 3', flash: '5 7 1|kw mob;arr pow foes -1',
  magnetar: '5 5 2|perm pow both 2', zenith: '6 9 2|arr dbl self ?center', tempestaire: '6 9 2|arr pow rnd4 -2', apex: '6 11 1|kw mob;arr pow face -4',
  tonnerre: '6 10 2|arr drn accEs 5;arr pow face -3',
  // Givre : geler, ralentir, durer
  flocon: '1 1 2|arr frz face', lutin: '1 1 2|arr drawS self 1', bucheron: '2 4 1|arr kill face ?frz', patineuse: '2 2 1|kw mob;arr frz face',
  glaconfarceur: '2 2 2|arr frz rnd2', sentinellegel: '2 5 1|fin pow face -1', lamegivre: '2 4 1|arr pow face -2', glacier: '3 7 1|kw imm',
  brisegivre: '3 5 1|arr push face;arr frz face', cryo: '4 4 2|arr frz row', dameblanche: '4 5 2|arr frz strong;arr pow strong -2', coeurgivre: '4 5 2|arr frz face 2',
  yeti: '4 8 1|arr pow row -1', iceberg: '5 7 1|kw imm;fin pow self 2', sorciereneige: '5 4 2|fin frz face', reinehiver: '6 8 2|perm pow allies 1;arr frz face',
  reineglace: '6 8 2|arr frz row;perm pow adj 1', permafrost: '6 12 1|kw imm;perm pow face -3', hiverneur: '6 10 2|arr frz row;arr pow foes -1', zeroabs: '6 8 2|arr frz foes',
  // Meute : le nombre, grandir ensemble
  louveteau: '1 1 1|fin pow self 1 ?adj', hyene: '1 2 1|arr pow face -1', chacal: '1 1 1|anyd pow self 2', loupgris: '2 3 1|perm pow self 1 xadj',
  faucon: '2 2 2|arr kill weak 2', ours: '3 7 1|kw shd', chamane: '3 2 2|arr sum louveteau 2', alpha: '4 6 1|perm pow adj 2',
  tigredents: '5 7 1|arr kill face 5', lycan: '5 6 1|fin dbl self ?last', mammouth: '6 10 1|arr pow allies 2', fenrir: '6 8 1|arr eat face',
  behemoth: '6 12 1|arr kill row 4',
  // Néon : voler, pirater, casser
  voyou: '1 1 1|perm pow self 1 xadj', glitch: '1 1 1|arr swp face', hackeuse: '2 2 2|arr sil face', guirlande: '2 3 2|die pow face -2',
  receleur: '2 3 1|arr vol accE 2', coureuse: '2 4 1|kw mob', casseur: '3 4 1|arr kill face 3', pyro: '3 3 2|arr brn row 1',
  clown: '3 3 1|arr push row', hologramme: '3 2 2|kw gar shd', amplificateur: '3 1 2|arr dbl adjbest', cameleon: '3 1 1|arr cpy face',
  pirate: '3 4 2|arr vol accE 3', hacktiviste: '3 3 2|arr sil strong', sniper: '4 4 2|arr pow strong -5', fossoyeur: '4 5 1|arr pow self 2 xdead',
  mecha: '5 9 1|kw gar shd', essaim: '5 3 2|arr sum drone 3 2', demolisseur: '5 6 1|arr kill face', baronr: '6 9 1|arr sil row',
  matrice: '6 7 2|arr pow allies 2;arr cln allies', binaire: '6 9 2|arr vol accEs 4',
  // Neutres
  medecin: '2 3 2|fin cln adj', robomedic: '2 2 2|perm pow adj 1', brouilleur: '2 2 2|arr sil face', mercenaire: '3 7 1|arr nrg1 self -1',
  kamikaze: '3 2 1|arr kill face;arr kill self', ombre: '3 5 1|kw elus', chasseurprime: '3 4 2|arr pow strong -3', spectre: '4 2 1|arr stl face 4',
  voleuse: '4 4 2|arr thf self 1', tacticien: '4 3 2|arr prc foes 1', ouvrefaille: '4 2 2|arr port self', chimere: '5 8 1|fin pow self 1',
  colosse: '5 9 1|arr duel face', chasseuse: '5 4 2|arr kill strong 8', origine: '6 8 3|perm rng allies 1', firmament: '6 10 3|arr pow foes -2',
  eternite: '6 12 1|perm prot allies',
  // Psy : déplacer, endormir, renvoyer, posséder
  apprentie: '1 1 2|arr push face', oracle: '2 3 2|arr draw self 1', insomnie: '2 3 2|arr pow face -2', somnambule: '2 3 2|kw mob',
  marchand: '3 2 2|arr frz faceN', cauchemar: '3 5 1|arr push face;arr pow face -1', exorciste: '3 3 2|arr sil face;arr cln adj', mentaliste: '3 3 2|arr pow faceN -1',
  miroir: '4 4 2|arr rtn face', cupidon: '4 3 2|arr stl weak', brumeuse: '4 3 2|arr shd allies', hypno: '5 4 2|fin frz strong',
  reveur: '6 8 2|arr pow allies 1;arr pow foes -1', sibylle: '6 8 2|arr pow foes -1;arr draw self 1', morphee: '6 9 2|arr frz row;arr pow row -2', psyche: '6 6 2|arr stl strong',
  tisseuse: '6 8 2|arr push foes', neant: '6 9 2|arr rtn row',
  // Jetons (invoqués)
  drone: '1 1 1|', braise: '1 1 1|', poisson: '1 1 1|', otage: '1 1 1|',
  // Sorts : posés sur une case vide, ils agissent depuis elle
  plastron: '1|arr shd adj', blindage: '2|arr shd adj;arr pow adj 1', aimantation: '2|arr push face', rivets: '3|arr pow row -2',
  cocktail: '2|arr brn face 2', essence: '2|arr pow burning -2', lanceflammes: '3|arr brn face 1;arr pow face -2', napalm: '3|arr brn row 1',
  feubrousse: '4|arr brn foes 1', firestorm: '5|arr pow row -3;arr brn row 1', pluiecendres: '5|arr brn foes 1;arr pow foes -1',
  eaubenite: '1|arr cln adj;arr pow adj 1', aube: '3|arr pow allies 1', gracedivine: '3|arr rez dead', sanctuaire: '4|arr shd allies',
  survolt: '1|arr nrg1 self 2', arc: '2|arr pow face -3', chaineeclair: '3|arr pow row -2', giboulee: '4|arr frz rnd2;arr pow rnd2 -1',
  bobine: '4|arr chg acc 5', orage: '4|arr drn accE 5',
  congel: '2|arr frz face 2', igloo: '2|arr shd adj', grele: '3|arr pow rnd3 -1', banquise: '3|arr frz faceN', verglas: '3|arr frz row',
  morsurefroid: '3|arr frz face;arr pow face -2', eredeglace: '5|arr frz foes', blizzard: '5|arr frz row;arr pow row -1',
  odeursang: '1|arr pow adjbest 2', pistage: '2|arr pow weak -3', hurlelune: '2|arr pow allies 1', appelmeute: '3|arr sum louveteau 2',
  potdevin: '0|arr nrg self 2', surtension: '1|arr pow adjbest 2', contrebande: '2|arr draw self 2', virus: '2|arr sil face', piratage: '3|arr stl face 3',
  serum: '1|arr cln adj', remontant: '1|arr pow adj 1', adrenaline: '1|arr pow adjbest 2;arr cln adjbest', kitsurvie: '1|arr shd adj;arr cln adj',
  grappin: '2|arr draw self 2', gants: '2|arr pow adjbest 3', lunette: '2|arr rng adjbest 1', gilet: '2|arr shd adj;arr pow adj 1', fumigene: '2|arr frz face',
  katana: '2|arr pow adjbest 4', blaster: '2|arr pow face -4', leurre: '2|arr sum drone 1 1 gar', grenade: '3|arr pow faceN -2', reacteur: '3|arr nrgmax self 1',
  ondechoc: '3|arr push faceN', generateur: '3|arr shd allies', bouclierplasma: '3|arr shd adj;arr pow adj 2', champneutre: '3|arr sil row',
  bombefrag: '4|arr pow faceN -3', omega: '5|arr dbl adjbest', frappeorbitale: '6|arr kill face;arr pow faceN -3',
  migraine: '1|arr pow face -2', amnesie: '2|arr sil face', troumemoire: '2|arr rtn face 3', labyrinthe: '3|arr push face;arr frz face',
  cauchemareveille: '3|arr pow faceN -2', emprise: '4|arr stl face 5', poissonavril: '4|arr sil face;arr set face 1',
};

/* Lecture d'une carte (mise en cache). Une carte absente du tableau reçoit une conversion par défaut, selon son rôle. */
const CH_CACHE = {};
function chParse(s) {
  const fx = [], kw = {};
  String(s || '').split(';').map(x => x.trim()).filter(Boolean).forEach(x => {
    const t = x.split(/\s+/);
    if (t[0] === 'kw') { t.slice(1).forEach(k => (kw[k] = 1)); return; }
    const e = { w: t[0], a: t[1], t: t[2] || 'self' };
    t.slice(3).forEach(v => { if (v[0] === 'x') e.m = v.slice(1); else if (v[0] === '?') e.q = v.slice(1); else if (/^-?\d+$/.test(v)) { if (e.n === undefined) e.n = +v; else e.n2 = +v; } else e.k = v; });
    fx.push(e);
  });
  return { fx, kw };
}
function chCard(id) {
  if (CH_CACHE[id]) return CH_CACHE[id];
  const c = CARDS[id], hero = c.type === 'hero';
  let s = CHX[id];
  if (!s) {
    const k = Math.min(6, c.cost);
    if (hero) s = ({ C: `${k} ${2 * k + 1} 1|`, G: `${k} ${2 * k + 2} 1|kw shd`, T: `${k} ${Math.max(1, 2 * k - 1)} 2|`, S: `${k} ${Math.max(1, k)} 2|perm pow adj 1` })[c.role] || `${k} ${2 * k} 1|`;
    else s = `${k}|` + (/foe/.test(c.target || '') ? `arr pow face -${k + 1}` : /ally/.test(c.target || '') ? `arr pow adj ${Math.max(1, k)}` : 'arr draw self 1');
  }
  const [head, body] = s.split('|'), n = head.trim().split(/\s+/).map(Number), p = chParse(body);
  const d = hero ? { id, hero: 1, cost: n[0], f: n[1], r: n[2], fx: p.fx, kw: p.kw } : { id, hero: 0, cost: n[0], f: 0, r: 0, fx: p.fx, kw: {} };
  d.txt = chText(d);
  return (CH_CACHE[id] = d);
}

/* ---------- Texte des cartes, écrit à partir des effets ---------- */
const CH_WHEN = { arr: 'Arrivée', fin: 'Fin de manche', post: 'Après la charge', perm: 'Permanent', die: 'Détruit', ally: 'Allié détruit', anyd: 'Héros détruit' };
const CH_KW = { shd: ['Bouclier', 'annule le prochain effet adverse qui le touche.'], imm: ['Inébranlable', 'l’adversaire ne peut ni le détruire, ni le déplacer, ni le prendre, ni le renvoyer.'], gar: ['Garde', 'les effets adverses qui visent un de ses voisins le visent à sa place.'], mob: ['Mobile', 'tu peux le déplacer sur une case vide une fois par manche.'], elus: ['Insaisissable', 'les effets adverses ne peuvent pas le choisir pour cible (ceux de zone le touchent).'] };
function chTgt(t, sp) {
  const m = /^rnd(\d)$/.exec(t);
  if (m) return { o: `${m[1]} héros adverses au hasard`, d: `à ${m[1]} héros adverses au hasard`, g: `de ${m[1]} héros adverses au hasard`, pl: 1 };
  const T = {
    face: ['le héros en face', 'au héros en face', 'du héros en face'],
    faceN: ['le héros en face et ses voisins', 'au héros en face et à ses voisins', 'du héros en face et de ses voisins', 1],
    row: ['les héros adverses de la ligne en face', 'aux héros adverses de la ligne en face', 'des héros adverses de la ligne en face', 1],
    foes: ['tous les héros adverses', 'à tous les héros adverses', 'de tous les héros adverses', 1],
    strong: ['le héros adverse le plus fort', 'au héros adverse le plus fort', 'du héros adverse le plus fort'],
    weak: ['le héros adverse le plus faible', 'au héros adverse le plus faible', 'du héros adverse le plus faible'],
    rnd: ['un héros adverse au hasard', 'à un héros adverse au hasard', 'd’un héros adverse au hasard'],
    burning: ['les héros adverses brûlés', 'aux héros adverses brûlés', 'des héros adverses brûlés', 1],
    adj: sp ? ['tes héros voisins', 'à tes héros voisins', 'de tes héros voisins', 1] : ['ses voisins', 'à ses voisins', 'de ses voisins', 1],
    adjbest: sp ? ['ton héros voisin le plus fort', 'à ton héros voisin le plus fort', 'de ton héros voisin le plus fort'] : ['son voisin le plus fort', 'à son voisin le plus fort', 'de son voisin le plus fort'],
    allies: sp ? ['tes héros', 'à tes héros', 'de tes héros', 1] : ['tes autres héros', 'à tes autres héros', 'de tes autres héros', 1],
    weakA: ['ton héros le plus faible', 'à ton héros le plus faible', 'de ton héros le plus faible'],
    both: ['tes héros qui atteignent les deux accumulateurs', 'à tes héros qui atteignent les deux accumulateurs', 'de tes héros qui atteignent les deux accumulateurs', 1],
    accE: ['l’accumulateur adverse en face', 'à l’accumulateur adverse en face', 'de l’accumulateur adverse en face'],
    accEs: ['chaque accumulateur adverse', 'à chaque accumulateur adverse', 'de chaque accumulateur adverse'],
    acc: ['ton accumulateur le plus proche', 'à ton accumulateur le plus proche', 'de ton accumulateur le plus proche'],
    accs: ['chacun de tes accumulateurs', 'à chacun de tes accumulateurs', 'de chacun de tes accumulateurs'],
    self: ['lui', 'à lui', 'de lui'],
  }[t] || ['?', '?', '?'];
  return { o: T[0], d: T[1], g: T[2], pl: T[3] || 0 };
}
const chMinus = n => '−' + Math.abs(n);
function chPhrase(e, sp) {
  const T = chTgt(e.t, sp), n = e.n == null ? 1 : e.n, self = e.t === 'self', pl = T.pl;
  const mult = e.m === 'adj' ? ' par voisin' : e.m === 'dead' ? ' par héros détruit depuis le début de la partie' : '';
  const lim = (v, plural) => (v ? (plural ? ` qui ont ${v} force ou moins` : ` s’il a ${v} force ou moins`) : '');
  switch (e.a) {
    case 'pow': return self ? (n > 0 ? `gagne +${n} force${mult}` : `perd ${-n} force`) : `${n > 0 ? '+' + n : chMinus(n)} force ${T.d}${mult}`;
    case 'dbl': return self ? 'double sa force' : `double la force ${T.g}`;
    case 'set': return `${T.o} passe à ${n} force`;
    case 'kill': return self ? 'se détruit' : `détruit ${T.o}${lim(e.n, pl)}`;
    case 'eat': return `détruit ${T.o} et gagne sa force`;
    case 'frz': return `gèle ${T.o}${n > 1 ? ` pendant ${n} manches` : ''}`;
    case 'brn': return `brûle ${T.o}${n > 1 ? ` ${n} fois` : ''}`;
    case 'shd': return self ? 'regagne Bouclier' : `donne Bouclier ${T.d}`;
    case 'cln': return `soigne ${T.o}`;
    case 'push': return `repousse ${T.o} loin des accumulateurs`;
    case 'sil': return `réduit au silence ${T.o}`;
    case 'stl': return `prend ${T.o}${lim(e.n, pl)}`;
    case 'rtn': return `renvoie ${T.o} dans la main de son joueur${lim(e.n, pl)}`;
    case 'back': return 'revient dans ta main';
    case 'swp': return `échange sa force avec celle ${T.g}`;
    case 'cpy': return `copie la force ${T.g}`;
    case 'duel': return `affronte ${T.o} : le moins fort des deux est détruit`;
    case 'prc': return `retire le Bouclier ${T.g}, puis ${chMinus(n)} force`;
    case 'drn': return `vide ${n} charge ${T.g}`;
    case 'vol': return `vole ${n} charge ${T.d}`;
    case 'chg': return `+${n} charge ${T.d}`;
    case 'draw': return `pioche ${n} carte${n > 1 ? 's' : ''}`;
    case 'drawS': return `pioche ${n > 1 ? n + ' sorts' : 'un sort'} de ton deck`;
    case 'nrg': return `+${n} énergie pour cette manche`;
    case 'nrg1': return `${n > 0 ? '+' + n : chMinus(n)} énergie à la prochaine manche`;
    case 'nrgmax': return `+${n} énergie à chaque manche suivante`;
    case 'thf': return `vole ${n > 1 ? n + ' cartes' : 'une carte'} dans la main adverse`;
    case 'sum': { const c = CARDS[e.t], nm = c ? c.name : e.t; return `invoque ${n} ${n > 1 ? nm.replace(/^(\S+?)(eau)?(\b|$)/, (m, a, b) => a + (b ? 'eaux' : 's')) : nm}${e.n2 ? ` de ${e.n2} force` : ''}${e.k && CH_KW[e.k] ? ` avec ${CH_KW[e.k][0]}` : ''}`; }
    case 'rez': return e.t === 'dead' ? 'ramène en jeu ton dernier héros détruit' : `revient sur sa case${e.n ? ` avec ${e.n} force` : ''} (une fois)`;
    case 'port': return 'pose gratuitement le héros le plus cher de ta main';
    case 'rng': return `+${n} portée ${T.d}`;
    case 'prot': return `${pl ? T.o + ' sont protégés' : T.o + ' est protégé'} des effets adverses`;
  }
  return e.a;
}
const CH_COND = { adj: 's’il a un voisin', behind: 'si tu es mené', first: 'si c’est ta première carte de la manche', center: 's’il est posé sur la case centrale', last: 'à la dernière manche', frz: 's’il est gelé' };
function chText(d) {
  const sp = !d.hero, parts = [];
  Object.keys(d.kw || {}).forEach(k => CH_KW[k] && parts.push(`<b>${CH_KW[k][0]}</b>`));
  const groups = [];
  d.fx.forEach(e => { const g = groups.find(x => x.w === e.w); const ph = chPhrase(e, sp) + (e.q ? ' ' + CH_COND[e.q] : ''); if (g) g.l.push(ph); else groups.push({ w: e.w, l: [ph] }); });
  const kwTxt = parts.join(', ');
  const fxTxt = groups.map(g => (sp ? '' : `<b>${CH_WHEN[g.w]}</b> : `) + g.l.join(', puis ')).join('. ');
  const all = [kwTxt, fxTxt].filter(Boolean).join('. ');
  return all ? all.replace(/^[a-zé]/, x => x.toUpperCase()) + '.' : '';
}

/* ---------- Terrains : chaque partie se joue sur un terrain tiré au hasard, avec une règle pour les deux camps ----------
   pow(S, pi, i, u) : force en plus · rng : portée en plus · tile(i) : cases marquées · nrg : énergie en plus par manche ·
   hand : cartes de départ en plus · draw : pioche en plus · mob : héros Mobiles · shd : héros avec Bouclier ·
   last2 : charge doublée à la dernière manche · fin : force gagnée (ou perdue) par chaque héros après chaque charge. */
const CH_TERR = {
  toits: { n: 'Toits de Néo-Lutèce', i: 'target', bg: 1, d: 'Tous les héros ont +1 portée.', rng: 1 },
  ruelle: { n: 'Ruelle des Néons', i: 'fist', bg: 2, d: 'Les héros de la rangée du milieu ont +2 force.', tile: i => CHT[i].y === 1, pow: (S, pi, i) => (CHT[i].y === 1 ? 2 : 0) },
  pont: { n: 'Pont suspendu', i: 'burst', bg: 5, d: 'Les héros collés à un accumulateur ont +2 force.', tile: i => Math.min(CHD[i][0], CHD[i][1]) === 1, pow: (S, pi, i) => (Math.min(CHD[i][0], CHD[i][1]) === 1 ? 2 : 0) },
  labo: { n: 'Laboratoire secret', i: 'crown', bg: 8, d: 'Les héros à 5 énergie ou plus ont +3 force.', pow: (S, pi, i, u) => (chCard(u.id).cost >= 5 ? 3 : 0) },
  metro: { n: 'Métro abandonné', i: 'wall', bg: 3, d: 'Les héros à 1 ou 2 énergie ont +2 force.', pow: (S, pi, i, u) => (chCard(u.id).cost <= 2 ? 2 : 0) },
  centrale: { n: 'Centrale électrique', i: 'bolt', bg: 12, d: '+1 énergie à chaque manche, pour les deux camps.', nrg: 1 },
  marche: { n: 'Marché couvert', i: 'coin', bg: 7, d: 'Chaque camp commence avec 2 cartes de plus en main.', hand: 2 },
  antenne: { n: 'Grande Antenne', i: 'wave', bg: 9, d: 'Chaque camp pioche 2 cartes par manche au lieu d’une.', draw: 1 },
  gare: { n: 'Gare de triage', i: 'speed', bg: 7, d: 'Tous les héros sont Mobiles : chacun peut changer de case une fois par manche.', mob: 1 },
  bunker: { n: 'Bunker', i: 'shield', bg: 11, d: 'Les héros arrivent avec un Bouclier.', shd: 1 },
  tempete: { n: 'Tempête magnétique', i: 'volt', bg: 9, d: `Dernière manche : la charge compte double.`, last2: 1 },
  raffinerie: { n: 'Raffinerie en feu', i: 'flame', bg: 10, d: 'Après chaque charge, chaque héros perd 1 force.', fin: -1 },
  jardin: { n: 'Jardin suspendu', i: 'heart', bg: 6, d: 'Après chaque charge, chaque héros gagne 1 force.', fin: 1 },
};
const chT = S => (S && CH_TERR[S.terr]) || {};

/* ---------- État d'une partie ---------- */
let CH = null, CHU = { sel: -1, mv: -1, info: null, busy: 0 };
const chRnd = S => ((S.seed = (S.seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
const chRi = (S, n) => Math.floor(chRnd(S) * n);
const chClone = S => { const C = JSON.parse(JSON.stringify(S)); C.fx = []; C.sim = 1; return C; };
const chHero = u => !!u && !u.sp;
const chScore = (S, pi) => S.p[pi].acc[0] + S.p[pi].acc[1];
function chNew(sides, terr) {
  const S = { terr: '', r: 1, first: 0, turn: 0, done: [0, 0], seed: (Math.random() * 2147483647) | 0, over: 0, uid: 0, kills: 0, p: [], fx: [] };
  sides.forEach(sd => {
    const deck = sd.deck.filter(id => CARDS[id]);
    for (let i = deck.length - 1; i > 0; i--) { const j = chRi(S, i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    S.p.push({ name: sd.name, fac: sd.fac, ai: sd.ai || 0, deck, hand: [], nrg: 1, nx: 0, nmax: 0, acc: [0, 0], gain: [0, 0], b: Array(11).fill(null), dead: [], played: 0 });
  });
  const tk = Object.keys(CH_TERR); S.terr = CH_TERR[terr] ? terr : tk[chRi(S, tk.length)];
  const T = chT(S);
  S.p.forEach(p => { chDraw(S, p, CH_HAND0 + (T.hand || 0)); p.nrg += T.nrg || 0; });   // main de départ : 3 cartes au hasard
  S.first = S.turn = chRi(S, 2);   // première manche : au hasard (0 à 0)
  return S;
}
function chDraw(S, p, n, kind) {
  for (let k = 0; k < n; k++) {
    if (p.hand.length >= CH_HANDMAX || !p.deck.length) return;
    let j = 0;
    if (kind) { j = p.deck.findIndex(id => (kind === 'S') === !chCard(id).hero); if (j < 0) return; }
    p.hand.push(p.deck.splice(j, 1)[0]);
  }
}
function chUnit(S, id, o) {
  const d = chCard(id), tok = o && o.tok;
  const u = { id, f: o && o.f != null ? o.f : d.f, f0: d.f, r: d.r, rb: 0, fx: tok ? [] : d.fx.map(e => Object.assign({}, e)), kw: Object.assign({}, tok ? {} : d.kw, o && o.kw), frz: 0, brn: 0, mv: 0, uid: ++S.uid };
  if (tok) u.tok = 1;
  const T = chT(S); if (T.mob) u.kw.mob = 1; if (T.shd) u.kw.shd = 1;
  u.shd = u.kw.shd ? 1 : 0;
  return u;
}
const chEmpty = (S, pi) => S.p[pi].b.map((u, i) => (u ? -1 : i)).filter(i => i >= 0);
const chUnits = (S, pi) => S.p[pi].b.map((u, i) => ({ u, i })).filter(o => chHero(o.u));

/* Effets permanents : force, portée et protection ajoutées à chaque case. */
function chPerm(S) {
  const m = [0, 1].map(() => Array.from({ length: 11 }, () => ({ pow: 0, rng: 0, prot: 0 })));
  const each = fn => [0, 1].forEach(pi => chUnits(S, pi).forEach(({ u, i }) => u.fx.forEach(e => e.w === 'perm' && fn(pi, i, u, e))));
  each((pi, i, u, e) => { if (e.a === 'prot') chPermT(S, pi, i, e).forEach(([s, j]) => (m[s][j].prot = 1)); });
  each((pi, i, u, e) => {
    if (e.a === 'pow') { const k = e.m === 'adj' ? CHN[i].filter(j => chHero(S.p[pi].b[j])).length : e.m === 'dead' ? S.kills : 1; chPermT(S, pi, i, e).forEach(([s, j]) => { if (s !== pi && m[s][j].prot) return; m[s][j].pow += e.n * k; }); }
    else if (e.a === 'rng') chPermT(S, pi, i, e).forEach(([s, j]) => (m[s][j].rng += e.n));
  });
  const T = chT(S);
  if (T.pow || T.rng) [0, 1].forEach(pi => chUnits(S, pi).forEach(({ u, i }) => { if (T.pow) m[pi][i].pow += T.pow(S, pi, i, u); if (T.rng) m[pi][i].rng += T.rng; }));
  return m;
}
function chPermT(S, pi, i, e) {
  const q = 1 - pi, mine = S.p[pi].b;
  switch (e.t) {
    case 'self': return [[pi, i]];
    case 'adj': return CHN[i].filter(j => chHero(mine[j])).map(j => [pi, j]);
    case 'allies': return chUnits(S, pi).filter(o => o.i !== i).map(o => [pi, o.i]);
    case 'both': return chUnits(S, pi).filter(o => CHD[o.i][0] <= o.u.r + o.u.rb && CHD[o.i][1] <= o.u.r + o.u.rb).map(o => [pi, o.i]);
    case 'face': { const j = chFace(S, pi, i); return j >= 0 ? [[q, j]] : []; }
    case 'foes': return chUnits(S, q).map(o => [q, o.i]);
  }
  return [];
}
const chF = (S, pi, i, P) => { const u = S.p[pi].b[i]; if (!chHero(u)) return 0; P = P || chPerm(S); return Math.max(0, u.f + P[pi][i].pow); };
const chRange = (S, pi, i, P) => { const u = S.p[pi].b[i]; P = P || chPerm(S); return Math.max(0, u.r + u.rb + P[pi][i].rng); };
const chReach = (S, pi, i, P) => { const r = chRange(S, pi, i, P); return [0, 1].filter(a => CHD[i][a] <= r); };
/* Charge que gagnerait chaque accumulateur si la manche finissait maintenant (now : les héros gelés ne chargent pas). */
function chRate(S, pi, P, now) {
  P = P || chPerm(S);
  const g = [0, 0];
  chUnits(S, pi).forEach(({ u, i }) => { if (now && u.frz > 0) return; const f = chF(S, pi, i, P); chReach(S, pi, i, P).forEach(a => (g[a] += f)); });
  return g;
}
/* Le héros adverse « en face » : celui de la même case, sinon le plus proche sur la même ligne. */
function chFace(S, pi, i) {
  const b = S.p[1 - pi].b, ok = j => chHero(b[j]) && !b[j].kw.elus;
  if (ok(i)) return i;
  let best = -1, bd = 9;
  CHT.forEach((t, j) => { if (t.y !== CHT[i].y || !ok(j)) return; const d = Math.abs(t.x - CHT[i].x); if (d < bd) { bd = d; best = j; } });
  return best;
}
const chNear = i => (CHD[i][0] < CHD[i][1] ? 0 : CHD[i][1] < CHD[i][0] ? 1 : -1);
/* Garde : un effet adverse qui vise un héros voisin d'une Garde touche la Garde à sa place. */
function chGuard(S, q, j) { const b = S.p[q].b; if (b[j] && b[j].kw.gar) return j; const g = CHN[j].find(n => chHero(b[n]) && b[n].kw.gar); return g !== undefined ? g : j; }

/* Cibles d'un effet joué depuis la case i du camp pi. */
function chTargets(S, pi, i, e) {
  const q = 1 - pi, P = chPerm(S), mine = S.p[pi].b, theirs = S.p[q].b, out = [];
  const foes = chUnits(S, q), pickable = foes.filter(o => !o.u.kw.elus);
  const one = j => j >= 0 && out.push([q, chGuard(S, q, j)]);
  const m = /^rnd(\d)$/.exec(e.t);
  if (m || e.t === 'rnd') { const k = m ? +m[1] : 1; for (let n = 0; n < k; n++) { const l = chUnits(S, q).filter(o => !o.u.kw.elus); if (!l.length) break; one(l[chRi(S, l.length)].i); } return out; }
  switch (e.t) {
    case 'self': if (chHero(mine[i])) out.push([pi, i]); break;
    case 'face': one(chFace(S, pi, i)); break;
    case 'faceN': { const j = chFace(S, pi, i); if (j >= 0) { out.push([q, j]); CHN[j].forEach(n => chHero(theirs[n]) && out.push([q, n])); } break; }
    case 'row': foes.filter(o => CHT[o.i].y === CHT[i].y).forEach(o => out.push([q, o.i])); break;
    case 'foes': foes.forEach(o => out.push([q, o.i])); break;
    case 'burning': foes.filter(o => o.u.brn > 0).forEach(o => out.push([q, o.i])); break;
    case 'strong': case 'weak': {
      if (!pickable.length) break;
      const s = pickable.map(o => ({ i: o.i, f: chF(S, q, o.i, P) })).sort((a, b) => (e.t === 'strong' ? b.f - a.f : a.f - b.f) || a.i - b.i);
      one(s[0].i); break;
    }
    case 'adj': CHN[i].forEach(n => chHero(mine[n]) && out.push([pi, n])); break;
    case 'adjbest': { const l = CHN[i].filter(n => chHero(mine[n])).sort((a, b) => chF(S, pi, b, P) - chF(S, pi, a, P) || a - b); if (l.length) out.push([pi, l[0]]); break; }
    case 'allies': chUnits(S, pi).forEach(o => o.i !== i && out.push([pi, o.i])); break;
    case 'weakA': { const l = chUnits(S, pi).sort((a, b) => chF(S, pi, a.i, P) - chF(S, pi, b.i, P) || a.i - b.i); if (l.length) out.push([pi, l[0].i]); break; }
  }
  return out;
}

const CH_HOST = new Set(['pow', 'set', 'kill', 'eat', 'frz', 'brn', 'push', 'sil', 'stl', 'rtn', 'swp', 'duel', 'prc']);
const CH_IMMA = new Set(['kill', 'eat', 'push', 'stl', 'rtn', 'duel']);
function chCond(S, pi, i, q) {
  const p = S.p[pi];
  switch (q) {
    case 'adj': return CHN[i].some(j => chHero(p.b[j]));
    case 'behind': return chScore(S, pi) < chScore(S, 1 - pi);
    case 'first': return p.played === 1;
    case 'center': return i === CH_MID;
    case 'last': return S.r === CH_ROUNDS;
  }
  return true;
}
const chFx = (S, s, j, k, t) => { if (!S.sim) S.fx.push({ s, j, k, t }); };

/* Applique un effet. me : le héros qui le porte (null pour un sort ; il peut déjà avoir quitté le terrain). */
function chDo(S, pi, i, e, me) {
  if ((S.depth = (S.depth || 0) + 1) > 40) { S.depth--; return; }
  try {
    const p = S.p[pi], q = 1 - pi, n = e.n == null ? 1 : e.n;
    if (e.q && e.q !== 'frz' && !chCond(S, pi, i, e.q)) return;
    switch (e.a) {
      case 'draw': chDraw(S, p, n); return;
      case 'drawS': chDraw(S, p, n, 'S'); return;
      case 'nrg': p.nrg += n; return;
      case 'nrg1': p.nx += n; return;
      case 'nrgmax': p.nmax += n; return;
      case 'thf': { const o = S.p[q]; for (let k = 0; k < n && o.hand.length && p.hand.length < CH_HANDMAX; k++) p.hand.push(o.hand.splice(chRi(S, o.hand.length), 1)[0]); return; }
      case 'sum': chSummon(S, pi, i, e.t, n, e.n2, e.k); return;
      case 'back': if (me && !me.tok && p.hand.length < CH_HANDMAX) p.hand.push(me.id); return;
      case 'rez':
        if (e.t === 'dead') { const id = p.dead.pop(); if (!id) return; const t = chBestTile(S, pi, chCard(id), i); if (t < 0) { p.dead.push(id); return; } p.b[t] = chUnit(S, id); chFx(S, pi, t, 'in'); }
        else if (me && !me.rz && !p.b[i]) { const u = chUnit(S, me.id, { f: e.n || undefined }); u.rz = 1; p.b[i] = u; const k = p.dead.lastIndexOf(me.id); if (k >= 0) p.dead.splice(k, 1); chFx(S, pi, i, 'in', '↺'); }
        return;
      case 'port': {
        const hs = p.hand.map((id, k) => ({ id, k, c: chCard(id) })).filter(o => o.c.hero).sort((a, b) => b.c.cost - a.c.cost);
        if (!hs.length) return;
        const t = chBestTile(S, pi, hs[0].c, i); if (t < 0) return;
        p.hand.splice(hs[0].k, 1); chPut(S, pi, hs[0].id, t); return;
      }
      case 'drn': case 'vol': case 'chg': {
        const acc = /^accE/.test(e.t) ? S.p[q].acc : p.acc, all = /s$/.test(e.t);
        let as = all ? [0, 1] : [chNear(i)];
        if (as[0] < 0) as = [acc[0] >= acc[1] ? (e.a === 'chg' ? 1 : 0) : (e.a === 'chg' ? 0 : 1)];
        as.forEach(a => {
          if (e.a === 'chg') { acc[a] += n; chFx(S, pi, -1 - a, 'chg', '+' + n); return; }
          const v = Math.min(n, acc[a]); acc[a] -= v; chFx(S, q, -1 - a, 'drn', chMinus(v));
          if (e.a === 'vol' && v) { p.acc[a] += v; chFx(S, pi, -1 - a, 'chg', '+' + v); }
        });
        return;
      }
    }
    chTargets(S, pi, i, e).forEach(([s, j]) => chHit(S, pi, i, e, me, s, j));
  } finally { S.depth--; }
}
function chHit(S, pi, i, e, me, s, j) {
  const b = S.p[s].b, u = b[j]; if (!chHero(u)) return;
  const n = e.n == null ? 1 : e.n;
  if (s !== pi && CH_HOST.has(e.a) && !(e.a === 'pow' && n > 0)) {
    if (chPerm(S)[s][j].prot) { chFx(S, s, j, 'shd', 'Protégé'); return; }
    if (u.kw.imm && CH_IMMA.has(e.a)) { chFx(S, s, j, 'shd', 'Inébranlable'); return; }
    if (u.shd && e.a !== 'prc') { u.shd = 0; chFx(S, s, j, 'shd', 'Bouclier'); return; }
  }
  if (e.q === 'frz' && !(u.frz > 0)) return;
  const meAt = me ? S.p[pi].b.indexOf(me) : -1;
  switch (e.a) {
    case 'pow': { const k = e.m === 'adj' ? CHN[i].filter(x => chHero(S.p[pi].b[x])).length : e.m === 'dead' ? S.kills : 1; u.f = Math.max(0, u.f + n * k); chFx(S, s, j, n > 0 ? 'up' : 'dn', (n > 0 ? '+' + n * k : chMinus(n * k))); break; }
    case 'dbl': { const f = chF(S, s, j); u.f += f; chFx(S, s, j, 'up', '×2'); break; }
    case 'set': u.f = n; chFx(S, s, j, 'dn', '=' + n); break;
    case 'kill': if (!e.n || chF(S, s, j) <= e.n) chKill(S, s, j); break;
    case 'eat': { const f = chF(S, s, j); chKill(S, s, j); if (me && meAt >= 0) { me.f += f; chFx(S, pi, meAt, 'up', '+' + f); } break; }
    case 'frz': u.frz = Math.max(u.frz, n); chFx(S, s, j, 'frz', 'Gelé'); break;
    case 'brn': u.brn += n; chFx(S, s, j, 'brn', 'Brûlure'); break;
    case 'shd': u.shd = 1; chFx(S, s, j, 'shd', 'Bouclier'); break;
    case 'cln': u.frz = 0; u.brn = 0; u.f = Math.max(u.f, u.f0); chFx(S, s, j, 'up', 'Soin'); break;
    case 'push': chPush(S, s, j); break;
    case 'sil': u.fx = []; u.kw = {}; u.shd = 0; u.sil = 1; chFx(S, s, j, 'dn', 'Silence'); break;
    case 'stl': if (!e.n || chF(S, s, j) <= e.n) chSteal(S, s, j, pi); break;
    case 'rtn': if (!e.n || chF(S, s, j) <= e.n) { b[j] = null; if (!u.tok && S.p[s].hand.length < CH_HANDMAX) S.p[s].hand.push(u.id); chFx(S, s, j, 'dn', 'Renvoyé'); } break;
    case 'swp': if (me && meAt >= 0) { const a = me.f; me.f = u.f; u.f = a; chFx(S, s, j, 'dn', '⇄'); chFx(S, pi, meAt, 'up', '⇄'); } break;
    case 'cpy': if (me && meAt >= 0) { me.f = Math.max(me.f, chF(S, s, j)); chFx(S, pi, meAt, 'up', '=' + me.f); } break;
    case 'duel': if (me && meAt >= 0) { const a = chF(S, pi, meAt), d = chF(S, s, j); if (a > d) chKill(S, s, j); else if (d > a) chKill(S, pi, meAt); } break;
    case 'prc': u.shd = 0; u.f = Math.max(0, u.f - n); chFx(S, s, j, 'dn', chMinus(n)); break;
    case 'rng': u.rb += n; chFx(S, s, j, 'up', '+' + n + ' portée'); break;
  }
}
function chKill(S, s, j) {
  const p = S.p[s], u = p.b[j]; if (!chHero(u)) return;
  p.b[j] = null; S.kills++; chFx(S, s, j, 'kill', 'Détruit');
  if (!u.tok) p.dead.push(u.id);
  u.fx.filter(e => e.w === 'die').forEach(e => chDo(S, s, j, e, u));
  chUnits(S, s).forEach(o => o.u.fx.filter(e => e.w === 'ally').forEach(e => S.p[s].b[o.i] === o.u && chDo(S, s, o.i, e, o.u)));
  [0, 1].forEach(pi => chUnits(S, pi).forEach(o => o.u.fx.filter(e => e.w === 'anyd').forEach(e => S.p[pi].b[o.i] === o.u && chDo(S, pi, o.i, e, o.u))));
}
/* Repousse : vers une case voisine vide d'où il atteint moins d'accumulateurs (rien si aucune). */
function chPush(S, s, j) {
  const b = S.p[s].b, u = b[j], r = chRange(S, s, j);
  const cnt = k => [0, 1].filter(a => CHD[k][a] <= r).length;
  let best = -1, bc = cnt(j);
  CHN[j].forEach(k => { if (!b[k] && cnt(k) < bc) { bc = cnt(k); best = k; } });
  if (best < 0) return;
  b[best] = u; b[j] = null; chFx(S, s, best, 'dn', 'Repoussé');
}
/* La meilleure case vide pour un héros : celle d'où il atteint le plus d'accumulateurs, la plus proche de near. */
function chBestTile(S, pi, d, near) {
  let best = -1, bv = -1;
  chEmpty(S, pi).forEach(t => { const v = [0, 1].filter(a => CHD[t][a] <= d.r).length * 10 - (near >= 0 && near != null ? (CHN[near].includes(t) ? 0 : 3) : 0); if (v > bv) { bv = v; best = t; } });
  return best;
}
function chSteal(S, s, j, pi) {
  const u = S.p[s].b[j], t = chBestTile(S, pi, { r: u.r + u.rb }, j);
  if (t < 0) return;
  S.p[s].b[j] = null; S.p[pi].b[t] = u; u.frz = 0; u.mv = 0;
  chFx(S, s, j, 'kill', 'Pris'); chFx(S, pi, t, 'in', 'Pris');
}
function chSummon(S, pi, i, id, n, f, kw) {
  if (!CARDS[id]) return;
  for (let k = 0; k < n; k++) {
    const b = S.p[pi].b, near = CHN[i].filter(t => !b[t]);
    const d = chCard(id), cands = near.length ? near : chEmpty(S, pi);
    if (!cands.length) return;
    const t = cands.sort((a, c) => [0, 1].filter(x => CHD[c][x] <= d.r).length - [0, 1].filter(x => CHD[a][x] <= d.r).length || a - c)[0];
    b[t] = chUnit(S, id, { tok: 1, f: f || undefined, kw: kw ? { [kw]: 1 } : undefined }); chFx(S, pi, t, 'in');
  }
}
/* Pose un héros (ses effets d'Arrivée s'appliquent). */
function chPut(S, pi, id, t) {
  const u = chUnit(S, id); S.p[pi].b[t] = u; chFx(S, pi, t, 'in');
  u.fx.filter(e => e.w === 'arr').forEach(e => S.p[pi].b.includes(u) && chDo(S, pi, S.p[pi].b.indexOf(u), e, u));
}
/* Joue la carte hi de la main sur la case vide t. */
function chPlay(S, pi, hi, t) {
  const p = S.p[pi], id = p.hand[hi]; if (!id || p.b[t]) return false;
  const d = chCard(id); if (d.cost > p.nrg) return false;
  p.hand.splice(hi, 1); p.nrg -= d.cost; p.played++;
  if (!S.sim) S.last = { pi, id };
  if (!S.sim && pi === 0) { (S.mine = S.mine || {})[id] = 1; S.st = S.st || { hero: 0, obj: 0 }; S.st[d.hero ? 'hero' : 'obj']++; }   // pour les récompenses : cartes jouées, héros qui gagnent de l'expérience
  if (d.hero) chPut(S, pi, id, t);
  else { p.b[t] = { sp: id, uid: ++S.uid }; chFx(S, pi, t, 'sp'); d.fx.forEach(e => chDo(S, pi, t, e, null)); }
  return true;
}
function chMove(S, pi, from, to) {
  const b = S.p[pi].b, u = b[from];
  if (!chHero(u) || !u.kw.mob || u.mv || u.frz > 0 || b[to]) return false;
  b[to] = u; b[from] = null; u.mv = 1; chFx(S, pi, to, 'in'); return true;
}
/* Fin de manche : effets de fin de manche, brûlures, charge, effets d'après la charge, puis manche suivante. */
function chEndRound(S) {
  const order = [S.first, 1 - S.first];
  const run = w => order.forEach(pi => chUnits(S, pi).forEach(({ u }) => u.fx.filter(e => e.w === w).forEach(e => { const i = S.p[pi].b.indexOf(u); if (i >= 0) chDo(S, pi, i, e, u); })));
  run('fin');
  [0, 1].forEach(pi => chUnits(S, pi).forEach(({ u, i }) => { if (u.brn > 0) { u.f = Math.max(0, u.f - u.brn); chFx(S, pi, i, 'brn', chMinus(u.brn)); } }));
  const P = chPerm(S);
  const T = chT(S), k2 = T.last2 && S.r === CH_ROUNDS ? 2 : 1;
  [0, 1].forEach(pi => { const g = chRate(S, pi, P, true).map(v => v * k2); S.p[pi].acc[0] += g[0]; S.p[pi].acc[1] += g[1]; S.p[pi].gain = g; g.forEach((v, a) => chFx(S, pi, -1 - a, 'chg', '+' + v)); });
  run('post');
  if (T.fin) [0, 1].forEach(pi => chUnits(S, pi).forEach(({ u, i }) => { const f = Math.max(0, u.f + T.fin); if (f !== u.f) chFx(S, pi, i, T.fin > 0 ? 'up' : 'dn', T.fin > 0 ? '+' + T.fin : chMinus(T.fin)); u.f = f; }));
  [0, 1].forEach(pi => S.p[pi].b.forEach((u, i) => { if (!u) return; if (u.sp) { S.p[pi].b[i] = null; return; } if (u.frz > 0) u.frz--; u.mv = 0; }));
  S.r++;
  if (S.r > CH_ROUNDS) { S.over = 1; S.r = CH_ROUNDS; return; }
  // Celui qui mène au score commence la manche ; égalité : au hasard.
  const lead = chScore(S, 0) - chScore(S, 1);
  S.first = lead > 0 ? 0 : lead < 0 ? 1 : chRi(S, 2); S.turn = S.first; S.done = [0, 0]; S.tie = lead === 0 ? 1 : 0;
  S.p.forEach(p => { p.nrg = Math.min(CH_NMAX, S.r) + p.nx + p.nmax + (T.nrg || 0); p.nx = 0; p.played = 0; chDraw(S, p, 1 + (T.draw || 0)); });
}
function chPass(S, pi) { S.done[pi] = 1; if (S.done[0] && S.done[1]) { chEndRound(S); return true; } S.turn = 1 - pi; return false; }

/* ---------- IA : elle essaie chaque carte sur chaque case et garde le meilleur coup ---------- */
function chFinVal(S, pi, P, R) {
  let v = 0;
  chUnits(S, pi).forEach(({ u, i }) => u.fx.forEach(e => {
    if (e.w !== 'fin') return;
    const n = e.n == null ? 1 : e.n, k = R + 1;
    if (e.a === 'chg' || e.a === 'drn') v += n * k * (/s$/.test(e.t) ? 2 : 1);
    else if (e.a === 'pow' && e.t === 'self') v += n * chReach(S, pi, i, P).length * k;
    else if (e.a === 'pow') v += Math.abs(n) * k * (e.t === 'adj' ? CHN[i].filter(j => chHero(S.p[pi].b[j])).length : 1);
    else if (e.a === 'frz') v += 2 * k;
    else if (e.a === 'brn') v += k;
    else if (e.a === 'nrg1') v += 1.5 * n * R;
    else v += 1;
  }));
  return v;
}
function chFut(S, pi, P) {
  let t = 0;
  chUnits(S, pi).forEach(({ u, i }) => { if (u.frz > 1) return; t += Math.max(0, chF(S, pi, i, P) - u.brn * 1.5) * chReach(S, pi, i, P).length; });
  return t;
}
function chEval(S, pi) {
  const q = 1 - pi, P = chPerm(S), R = Math.max(0, CH_ROUNDS - S.r), tot = g => g[0] + g[1];
  let v = chScore(S, pi) - chScore(S, q) + tot(chRate(S, pi, P, 1)) - tot(chRate(S, q, P, 1)) + (chFut(S, pi, P) - chFut(S, q, P)) * R;
  v += chFinVal(S, pi, P, R) - chFinVal(S, q, P, R);
  v += 0.6 * (S.p[pi].hand.length - S.p[q].hand.length) + 1.2 * (S.p[pi].nx - S.p[q].nx) + 1.2 * R * (S.p[pi].nmax - S.p[q].nmax);
  return v;
}
function chOpts(S, pi) {
  const p = S.p[pi], base = chEval(S, pi), out = [], seen = {}, empty = chEmpty(S, pi);
  p.hand.forEach((id, hi) => {
    if (seen[id] || chCard(id).cost > p.nrg) return; seen[id] = 1;
    const cost = chCard(id).cost;
    empty.forEach(t => { const C = chClone(S); chPlay(C, pi, hi, t); const dn = C.p[pi].nrg - (p.nrg - cost); out.push({ k: 'play', hi, t, v: chEval(C, pi) - base + (dn > 0 && p.hand.length > 1 ? dn * 1.5 : 0), C }); });
  });
  p.b.forEach((u, f) => { if (chHero(u) && u.kw.mob && !u.mv && !(u.frz > 0)) empty.forEach(t => { const C = chClone(S); chMove(C, pi, f, t); out.push({ k: 'mv', f, t, v: chEval(C, pi) - base - 0.5, C }); }); });
  return out.sort((a, b) => b.v - a.v);
}
function chAiPick(S, pi, lvl) {
  const o = chOpts(S, pi).filter(x => x.v > 0.5);
  if (!o.length) return null;
  if (lvl === 1) { if (Math.random() < 0.12) return null; const top = o.slice(0, 4); return top[Math.floor(Math.random() * top.length)]; }
  let best = null, bv = -1e9;
  o.slice(0, 6).forEach(x => { const nx = chOpts(x.C, pi)[0]; const v = x.v + (nx && nx.v > 0 ? nx.v * 0.8 : 0); if (v > bv) { bv = v; best = x; } });
  return best;
}
const chAiDo = (S, pi, a) => (a.k === 'play' ? chPlay(S, pi, a.hi, a.t) : chMove(S, pi, a.f, a.t));

/* ---------- Écran ---------- */
const chMy = S => !!S && S.turn === 0 && !S.over && !CHU.busy;
const chMovable = (S, i) => { const u = S.p[0].b[i]; return chMy(S) && chHero(u) && !!u.kw.mob && !u.mv && !(u.frz > 0); };
const chIco = u => [u.shd ? ['shd', icon('shield')] : 0, u.frz > 0 ? ['frz', icon('snow')] : 0, u.brn > 0 ? ['brn', icon('flame') + (u.brn > 1 ? '<small>' + u.brn + '</small>' : '')] : 0, u.sil ? ['sil', icon('mask')] : 0, u.kw.gar ? ['kw', icon('wall')] : 0, u.kw.imm ? ['kw', icon('lock')] : 0, u.kw.elus ? ['kw', icon('eye')] : 0].filter(Boolean).map(([k, x]) => `<span class="i-${k}">${x}</span>`).join('');
/* Tout le jeu se joue en mode Charge : hors du combat classique (duel en ligne ou à deux sur le même écran),
   chaque carte montre sa version Charge (coût, force, portée, texte), avec la finition et l'allure choisies par le joueur. */
const cardHTML0 = cardHTML;
cardHTML = function (id, o) {
  o = o || {};
  const c = CARDS[id];
  if (CUR === 'battle' || !c || c.rar === 'T') return cardHTML0(id, o);
  return chCardHTML(id, Object.assign({}, o, { own: 1, lv: o.lv || (c.type === 'hero' ? hlv(id) : 1) }));
};
/* Fiche d'un héros (collection) : ce qu'il fait en partie. */
function chSheetHTML(id) {
  const d = chCard(id), kw = [];
  if (d.kw.mob) kw.push('<b>Mobile</b> : une fois par manche, il peut changer de case (glisse-le sur une case vide).');
  return `<h3 class="sub">En partie</h3>
    <div class="chsh"><span><small>Coût</small><b>${d.cost}</b></span><span><small>Force</small><b>${d.f}</b></span><span><small>Portée</small><b>${d.r}</b></span></div>
    <p class="chsh-t">${d.txt || '<i>Pas d’effet : il compte par sa force.</i>'}</p>${kw.map(k => `<p class="muted">${k}</p>`).join('')}
    <p class="muted">La force charge les accumulateurs à portée ; la portée dit jusqu’où (1 : les deux plus proches).</p>`;
}
/* Carte du mode Charge : le cadre des cartes du jeu, avec le coût, la force, la portée et le texte du mode Charge. */
function chCardHTML(id, o) {
  o = o || {};
  const d = chCard(id), f = o.f != null ? o.f : d.f, r = o.r != null ? o.r : d.r, txt = o.txt != null ? o.txt : d.txt;
  let h = cardHTML0(id, { lv: o.lv || 1, fin: o.own && o.fin === undefined ? undefined : o.fin || 0, act: o.act, cls: 'chcard' + (o.cls ? ' ' + o.cls : ''), attr: o.attr || '', badge: o.badge });
  h = h.replace(/^(<\w+ class="[^"]*?) tl\b/, '$1').replace(/<span class="c-cost[^"]*">[^<]*<\/span>/, `<span class="c-cost">${d.cost}</span>`);
  if (d.hero) h = h.replace(/<span class="c-stats[^"]*">[\s\S]*?<\/span>(?=\s*<span class="c-text)/, `<span class="c-stats n2 chstats"><b class="c-atq${f > d.f ? ' up' : f < d.f ? ' dn' : ''}" title="Force">${icon('fist')}${f}</b><b class="c-spd" title="Portée : nombre de cases jusqu’à un accumulateur">${icon('target')}${r}</b></span>`);
  const n = String(txt).replace(/<[^>]+>/g, '').length;
  h = h.replace(/<span class="c-text[^"]*"><span>[\s\S]*<\/span><\/span>/, `<span class="c-text chtxt${n > 105 ? ' long xl xxl' : n > 78 ? ' long xl' : n > 48 ? ' long' : ''}"><span>${txt || '<i>Pas d’effet.</i>'}</span></span>`);
  if (d.kw.mob) h = h.replace(/(<\/(div|button)>)\s*$/, `<i class="ch-mobb" title="Mobile : se déplace une fois par manche">${icon('speed')}</i>$1`);
  return h;
}
/* pv : aperçu d'un coup (voir chSetPv). S est alors la partie après le coup, pv.S0 celle d'avant. */
function chTileHTML(S, s, i, P, hint, pv) {
  const t = CHT[i], u = S.p[s].b[i], ry = s === 0 ? t.y : 2 - t.y, cx = t.y === 1 ? t.x + 1 : t.x + 0.5;
  let inner = '<span class="ch-in"></span>', cls = Math.min(CHD[i][0], CHD[i][1]) === 1 ? ' near' : '';
  if (pv && s === 0 && i === pv.i) cls += ' pvt';
  const old = pv ? pv.S0.p[s].b[i] : null;
  if (chHero(u)) {
    const c = CARDS[u.id], f = chF(S, s, i, P), r = chRange(S, s, i, P), dl = f - u.f0, mv = s === 0 && chMovable(S, i);
    const pvc = [];
    if (pv) {
      const j0 = pv.S0.p[s].b.findIndex(v => v && v.uid === u.uid);
      if (j0 < 0) cls += ' pvnew';
      else {
        const o = pv.S0.p[s].b[j0], pd = f - chF(pv.S0, s, j0, pv.P0);
        if (pd) pvc.push(`<i class="ch-pv ${pd > 0 ? 'up' : 'dn'}">${chSigned(pd)}</i>`);
        if (u.frz > 0 && !(o.frz > 0)) pvc.push(`<i class="ch-pv fz">${icon('snow')}</i>`);
        if (u.brn > (o.brn || 0)) pvc.push(`<i class="ch-pv br">${icon('flame')}</i>`);
        if (o.shd && !u.shd) pvc.push(`<i class="ch-pv dn">${icon('shield')}✖</i>`);
        else if (u.shd && !o.shd) pvc.push(`<i class="ch-pv up">${icon('shield')}</i>`);
        if (u.sil && !o.sil) pvc.push(`<i class="ch-pv dn">${icon('mask')}</i>`);
        if (j0 !== i) cls += ' pvnew';
      }
    }
    cls += ' hero' + (u.shd ? ' shd' : '') + (u.frz > 0 ? ' frz' : '') + (u.brn > 0 ? ' brn' : '') + (u.sil ? ' sil' : '') + (dl > 0 ? ' buff' : dl < 0 ? ' debuff' : '') + (mv && !pv ? ' mob' : '') + (s === 0 && CHU.mv === i && !pv ? ' on' : '');
    inner += `<span class="ch-fig">${figure(heroArt(c, 1, s === 0 ? undefined : 0))}</span><i class="ch-r">${'◆'.repeat(Math.min(r, 4))}</i>
      <b class="ch-f${dl > 0 ? ' up' : dl < 0 ? ' dn' : ''}">${f}</b>${dl ? `<i class="ch-d ${dl > 0 ? 'up' : 'dn'}">${dl > 0 ? '+' + dl : chMinus(dl)}</i>` : ''}
      <i class="ch-st">${chIco(u)}</i>${mv && !pv ? `<i class="ch-mv" title="Mobile : glisse-le sur une case vide">${icon('speed')}</i>` : ''}${pvc.length ? `<i class="ch-pvs">${pvc.join('')}</i>` : ''}`;
  } else if (u && u.sp) { cls += ' spl' + (pv && !(old && old.uid === u.uid) ? ' pvnew' : ''); inner += `<span class="ch-spl">${icon(CARDS[u.sp].icon || 'star')}</span>`; }
  else if (pv && chHero(old) && !S.p[s].b.some(v => v && v.uid === old.uid)) {   // retiré du terrain par le coup
    cls += ' hero pvgone';
    inner += `<span class="ch-fig">${figure(heroArt(CARDS[old.id], 1, s === 0 ? undefined : 0))}</span><i class="ch-x">✖</i>`;
  }
  else if (hint != null) { cls += hint === '+0' ? ' pick z' : ' pick'; if (hint) inner += `<em class="ch-hint">${hint}</em>`; }
  if (!u) { const T = chT(S); if (T.tile && T.tile(i)) { cls += ' tb'; inner += `<i class="ch-tb">${icon(T.i)}</i>`; } }   // cases favorisées par le terrain
  return `<button class="ch-t${cls}" data-act="chtile" data-s="${s}" data-i="${i}" style="--cx:${cx};--ry:${ry}" aria-label="Case ${i + 1}${chHero(u) ? ' : ' + esc(CARDS[u.id].name) : ''}">${inner}</button>`;
}
/* ---------- Aperçu d'un coup : on le joue sur une copie de la partie, puis on compare ---------- */
function chTry(S, k, a, i) {   // k 'card' : a = place dans la main ; k 'mv' : a = case de départ
  const T = chClone(S);
  return (k === 'card' ? chPlay(T, 0, a, i) : chMove(T, 0, a, i)) ? T : null;
}
/* Ce que le coup change à la prochaine charge, pour chaque camp (charge immédiate comprise). */
function chSwing(S, T) {
  const P0 = chPerm(S), P1 = chPerm(T), sum = g => g[0] + g[1];
  const side = pi => sum(chRate(T, pi, P1, true)) - sum(chRate(S, pi, P0, true)) + chScore(T, pi) - chScore(S, pi);
  const me = side(0), foe = side(1);
  return { me, foe, net: me - foe };
}
const chSigned = n => n > 0 ? '+' + n : n < 0 ? chMinus(n) : '+0';
const chPick = () => CHU.sel >= 0 ? ['card', CHU.sel] : CHU.mv >= 0 ? ['mv', CHU.mv] : null;
/* Les cases où le coup choisi peut aller, avec ce qu'il rapporte (pour toi, moins pour l'adversaire). */
function chHints(S) {
  const h = {}, k = chPick();
  if (!chMy(S) || !k) return h;
  if (k[0] === 'card' && (!S.p[0].hand[k[1]] || chCard(S.p[0].hand[k[1]]).cost > S.p[0].nrg)) return h;
  chEmpty(S, 0).forEach(i => { const T = chTry(S, k[0], k[1], i); if (T) h[i] = chSigned(chSwing(S, T).net); });
  return h;
}
/* Case visée (survol à la souris, ou carte glissée au-dessus) : le terrain montre la partie après le coup. */
function chSetPv(i) {
  const S = CH, k = chPick(), cur = CHU.pv && CHU.pv.S0 === S ? CHU.pv.i : -1;
  if (i === cur) return;
  CHU.pv = null;
  if (i >= 0 && k && chMy(S) && !S.p[0].b[i]) { const T = chTry(S, k[0], k[1], i); if (T) CHU.pv = { S0: S, i, k, T, P0: chPerm(S) }; }
  chRedraw();
}
function chPvText(pv) {
  const S = pv.S0, T = pv.T, sw = chSwing(S, T), me = S.p[0], tm = T.p[0], foe = esc(S.p[1].name), card = pv.k[0] === 'card';
  const id = card ? me.hand[pv.k[1]] : me.b[pv.k[1]].id, cost = card ? chCard(id).cost : 0;
  const extra = [], dn = tm.nrg - (me.nrg - cost), dh = tm.hand.length - (me.hand.length - (card ? 1 : 0));
  if (dn > 0) extra.push(`+${dn} énergie`);
  if (dh > 0) extra.push(`pioche ${dh}`);
  const gone = [0, 1].reduce((n, s) => n + chUnits(S, s).filter(({ u }) => !T.p[s].b.some(v => v && v.uid === u.uid)).length, 0);
  if (gone) extra.push(`${gone} héros retiré${gone > 1 ? 's' : ''}`);
  return `<b>Aperçu</b> ${esc(CARDS[id].name)} : ${chSigned(sw.me)} pour toi, ${chSigned(sw.foe)} pour ${foe}${extra.length ? ' · ' + extra.join(', ') : ''}`;
}
function chBoardHTML(S, s, pv) {
  const p = S.p[s], P = chPerm(S), g = chRate(S, s, P, true), H = s === 0 && !pv ? chHints(S) : {}, g0 = pv ? chRate(pv.S0, s, pv.P0, true) : null;
  const tiles = CHT.map((t, i) => chTileHTML(S, s, i, P, H[i], pv));
  const accs = [0, 1].map(a => {
    const d = pv ? p.acc[a] + g[a] - pv.S0.p[s].acc[a] - g0[a] : 0;
    return `<div class="ch-acc a${a}" data-s="${s}" data-a="${a}" title="Accumulateur : ${p.acc[a]} de charge, +${g[a]} à la fin de la manche"><b>${p.acc[a]}</b><small>+${g[a]}</small>${d ? `<i class="ch-pva ${d > 0 ? 'up' : 'dn'}">${chSigned(d)}</i>` : ''}</div>`;
  });
  return `<div class="ch-b s${s}${pv ? ' pv' : ''}" style="--fc:${(FACTIONS[p.fac] || FACTIONS.neutre).c}">${tiles.join('')}${accs.join('')}</div>`;
}
function chHandHTML(S) {
  const p = S.p[0], my = chMy(S);
  return p.hand.map((id, hi) => chCardHTML(id, { act: 'chcard', attr: ` data-hi="${hi}"`, cls: (CHU.sel === hi ? 'sel' : '') + (!my || chCard(id).cost > p.nrg ? ' no' : '') })).join('') || '<p class="muted ch-empty">Plus de cartes en main.</p>';
}
function chStatus(S) {
  const foe = S.p[1], who = esc(foe.name);
  if (S.over) return 'Partie terminée';
  if (CHU.busy && S.turn === 0) return 'Mode auto : l’IA joue pour toi…';
  if (CHU.busy || S.turn === 1) return S.last && S.last.pi === 1 ? `${who} pose ${esc(CARDS[S.last.id].name)}` : `${who} réfléchit…`;
  const last = S.last && S.last.pi === 1 && S.done[1] ? ` · ${who} a posé ${esc(CARDS[S.last.id].name)}` : '';
  return (S.done[1] ? 'À toi, tu joues en second' : 'À toi de jouer') + last;
}
SCR.charge = el => {
  const S = CH;
  if (!S) { el.innerHTML = '<div class="page"><p>Aucune partie en cours.</p><button class="btn primary" data-act="go" data-to="duel">Retour</button></div>'; return; }
  const me = S.p[0], foe = S.p[1], my = chMy(S), pv = my && CHU.pv && CHU.pv.S0 === S ? CHU.pv : null, V = pv ? pv.T : S, undo = my && !META.chAuto && CHU.undo && CHU.undo.length;
  const T = chT(S), sky = T.bg && typeof skyline === 'function' ? skyline(T.bg) : '', logo = f => (typeof facLogo === 'function' ? facLogo(f, 'ch-logo') : '');
  const nc = foe.hand.length;
  el.innerHTML = `<div class="chg"${sky ? ` style="--sky:url('${sky}')"` : ''}>
    <div class="ch-main">
      <div class="ch-field">
        <div class="ch-pl foe${!S.over && S.turn === 1 ? ' turn' : ''}">${logo(foe.fac)}<span class="ch-who"><b>${esc(foe.name)}</b><small>${nc} carte${nc > 1 ? 's' : ''} · ${icon('bolt')}${foe.nrg}${S.done[1] && !S.over ? ' · a fini' : ''}</small></span>
          <b class="ch-sc foe" title="Score de ${esc(foe.name)}">${chScore(S, 1)}</b><button class="ch-menu" data-act="chmenu" aria-label="Menu : mode auto, conseils, abandon">⋮</button></div>
        ${chBoardHTML(V, 1, pv)}
        <div class="ch-cen">
          <button class="ch-rnd${S.r === CH_ROUNDS ? ' last' : ''}" data-act="chterr" aria-label="Manche ${S.r} sur ${CH_ROUNDS}. Terrain : ${esc(T.n || '')}">${T.i ? `<i class="ch-ti">${icon(T.i)}</i>` : ''}<b>${S.r}<i>/${CH_ROUNDS}</i></b><small>Manche</small></button>
          ${pv ? `<span class="ch-pvbox">${chPvText(pv)}</span>` : ''}
          ${chTimeHTML(S)}
        </div>
        ${chBoardHTML(V, 0, pv)}
        <div class="ch-pl me${!S.over && S.turn === 0 ? ' turn' : ''}">${logo(me.fac)}<span class="ch-nrg" title="Ton énergie">${icon('bolt')}<b>${me.nrg}</b></span><span class="ch-who"><b>Toi</b><small>${me.deck.length} dans le deck</small></span>
          ${undo ? `<button class="btn small chundo" data-act="chundo" title="Reprendre ton dernier coup">↶ Annuler</button>` : ''}<b class="ch-sc me" title="Ton score">${chScore(S, 0)}</b></div>
        <span class="ch-live" aria-live="polite">${chStatus(S)}</span>
      </div>
      <div class="ch-panel"><div class="ch-hand">${chHandHTML(S)}</div></div>
    </div>
  </div>`;
};
/* Petits textes animés sur les cases et les accumulateurs touchés. */
function chShowFx() {
  const S = CH; if (!S || !S.fx.length) return;
  S.fx.splice(0).forEach((f, k) => {
    const host = f.j < 0 ? SCREEN.querySelector(`.ch-acc[data-s="${f.s}"][data-a="${-1 - f.j}"]`) : SCREEN.querySelector(`.ch-b.s${f.s} .ch-t[data-i="${f.j}"]`);
    if (!host) return;
    const x = document.createElement('i'); x.className = 'ch-fx k-' + f.k; x.textContent = f.t || ''; x.style.animationDelay = Math.min(k, 6) * 0.06 + 's';
    host.appendChild(x); setTimeout(() => x.remove(), 1400);
  });
}
/* Pendant un glisser, la carte (ou le héros) touchée au départ ne doit pas quitter la page : le téléphone continue
   d'envoyer « doigt bougé / levé » à cet élément-là. On la met de côté, invisible, au lieu de la laisser remplacer. */
const chStash = () => document.getElementById('chstash') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'chstash', className: 'ch-stash' }));
function chRedraw() {
  if (CUR !== 'charge') return;
  if (CHDRAG && CHDRAG.el && SCREEN.contains(CHDRAG.el)) chStash().appendChild(CHDRAG.el);
  draw(); chShowFx();
}
/* Fin d'un glisser, quelle qu'elle soit : plus de carte fantôme ni d'élément mis de côté. */
function chDragKill() {
  const D = CHDRAG; CHDRAG = null;
  if (D && D.g) D.g.remove();
  document.querySelectorAll('.ch-ghost').forEach(g => g.remove());
  const st = document.getElementById('chstash'); if (st) st.textContent = '';
}

/* ---------- Déroulé : l'IA, le mode auto, la fin de manche ---------- */
function chFlow() {
  const S = CH; if (!S || CUR !== 'charge') return;
  if (S.over) { CHU.busy = 0; chRedraw(); setTimeout(chEndGame, 900); return; }
  // Le coup suivant est programmé avant de redessiner : un souci d'affichage ne peut pas arrêter l'IA.
  if (S.turn === 1 && !S.done[1]) { CHU.busy = 1; CHU.sel = -1; CHU.mv = -1; CHU.pv = null; CHU.undo = []; CHU.aiT = Date.now(); setTimeout(() => chAiNext(S, 1), 600); chRedraw(); return; }
  if (S.turn === 0 && META.chAuto) { CHU.busy = 1; CHU.sel = -1; CHU.mv = -1; CHU.aiT = Date.now(); setTimeout(() => chAiNext(S, 0), 600); chRedraw(); return; }
  CHU.busy = 0; chRedraw();
}
/* Un coup de l'IA (pi = 1), ou de l'IA qui joue pour toi en mode auto (pi = 0). */
function chAiNext(S, pi) {
  if (CH !== S || CUR !== 'charge' || S.turn !== pi || S.over) return;
  if (pi === 0 && !META.chAuto) { CHU.busy = 0; chRedraw(); return; }
  const a = chAiPick(S, pi, pi === 1 ? S.p[1].ai : 2);
  if (a) { chAiDo(S, pi, a); CHU.aiT = Date.now(); setTimeout(() => chAiNext(S, pi), 850); SFX.play('card'); chRedraw(); return; }
  const r = S.r; chPass(S, pi); CHU.busy = 0;
  if (S.r !== r || S.over) chRoundDone(S); else chFlow();
}
/* Qui commence la manche, et pourquoi. */
function chFirstMsg(S) {
  const name = S.p[1].name;
  if (S.r === 1 || S.tie) return `Manche ${S.r} : égalité, tirage au sort : ${S.first === 0 ? 'tu joues en premier' : name + ' joue en premier'}`;
  return `Manche ${S.r} : ${S.first === 0 ? 'tu mènes, tu joues en premier' : name + ' mène et joue en premier'}`;
}
function chRoundDone(S) {
  CHU.aiT = Date.now(); setTimeout(chFlow, 1100);
  SFX.play('buff'); chRedraw();
  if (!S.over) toast(chFirstMsg(S));
}
function chEndGame() {
  const S = CH; if (!S || CUR !== 'charge') return;
  const a = chScore(S, 0), b = chScore(S, 1);
  SFX.play(a > b ? 'win' : 'lose');
  const r = chSettle(S);
  CH = null;
  go('result', r);
}
/* ---------- Tout le jeu se joue en mode Charge (v161) ----------
   startBattle (histoire, épreuves, patrouilles, duel contre l'IA) passe ici : mêmes adversaires, mêmes decks, mêmes récompenses.
   Le duel en ligne garde encore l'ancien combat. */
const chFacOf = (chefId, deck) => {
  const f = Object.keys(FACTIONS).find(k => FACTIONS[k].chef === chefId);
  if (f) return f;
  const n = {}; (deck || []).forEach(id => { const c = CARDS[id]; if (c && c.f) n[c.f] = (n[c.f] || 0) + 1; });
  return Object.keys(n).sort((x, y) => n[y] - n[x])[0] || 'neutre';
};
function chStart(cfg) {
  const me = cfg.sides[0], op = cfg.sides[1], info = cfg.info;
  CH = chNew([{ name: 'Toi', fac: info.fac, deck: (me.deck || info.deck).slice() }, { name: op.name, fac: chFacOf(op.chefId, op.deck), ai: op.ai === 1 ? 1 : 2, deck: op.deck.slice() }], cfg.terr || info.terr);
  CH.cfg = { mode: cfg.mode, info };
  if (cfg.first === 0) CH.first = CH.turn = 0;   // premier combat de l'histoire : tu commences
  CHU = { sel: -1, mv: -1, busy: 0, undo: [] };
  go('charge');
  SFX.play('ult');
  if (!META.tips.charge) { META.tips.charge = 1; save(); openModal(CH_RULES); } else chIntro(CH);
  chFlow();
}
/* Récompenses : on prête au calcul habituel (settle) un combat résumé, puis on remet B à zéro. */
function chSettle(S) {
  const a = chScore(S, 0), b = chScore(S, 1), win = a > b && !S.forfeit, st = Object.assign({ hero: 0, obj: 0, moves: 0, sup: 0, power: 0, kills: 0 }, S.st || {});
  const foePct = Math.round(b / Math.max(1, a + b) * 100);   // patrouille : la part de l'adversaire compte comme les dégâts reçus par ton chef
  B = { mode: S.cfg.mode, me: 0, winner: win ? 0 : 1, info: S.cfg.info, st: [st, st], why: '', vic: '', sim: null, round: S.r, done: 1, over: 1, seen: [S.mine || {}],
    p: [{ board: [], lo: {}, lv: 0, chef: { hp0: 100, maxHp: 100, hp: 100 - foePct } }, { board: [], lo: {}, lv: 0, chef: { hp0: 100, maxHp: 100, hp: 100 } }] };
  let r;
  try { r = settle(); } finally { B = null; }
  r.title = S.forfeit ? 'Abandon' : win ? 'Victoire !' : a === b ? 'Égalité' : 'Défaite';
  r.sub = (S.forfeit ? 'Tu as quitté la partie. ' : `Charge finale : ${a} à ${b}${a === b ? ' : une égalité ne suffit pas' : ''}. `) + (r.sub || '');
  if (!win) r.tip = chTip(S);
  return r;
}
function chTip(S) {
  const me = S.p[0], foe = S.p[1], heroes = me.b.filter(chHero).length;
  if (heroes <= 3) return 'Pose plus de héros : chaque case remplie charge tes accumulateurs à chaque fin de manche. Un héros posé tôt rapporte plusieurs fois.';
  if (me.acc[0] === 0 || me.acc[1] === 0) return 'Un de tes accumulateurs est resté vide : les deux comptent. La case centrale de ta ligne du milieu atteint les deux dès la portée 2.';
  if (foe.acc[0] + foe.acc[1] > (me.acc[0] + me.acc[1]) * 1.4) return 'Gêne l’adversaire : les sorts qui baissent la force, gèlent ou vident ses accumulateurs font perdre des points chaque manche.';
  return pick(['Les cases proches d’un accumulateur (bord doré) l’atteignent même avec une petite portée.',
    'Un héros Mobile peut changer de case une fois par manche : rapproche-le de l’accumulateur qui en a besoin.',
    'Garde de l’énergie pour la dernière manche : un gros héros posé là charge tout de suite, avant la fin.']);
}
const CH_RULES = `<h2 class="caption">Mode Charge</h2><i class="ch-rules" hidden></i>
  <p><b>But :</b> avoir le plus de points après ${CH_ROUNDS} manches. Tes points, c’est la charge de tes deux accumulateurs, au bout de ta ligne de 3 cases.</p>
  <p><b>Cartes :</b> tu commences avec ${CH_HAND0} cartes au hasard et tu en pioches 1 par manche. <b>Énergie :</b> autant que le numéro de la manche (${CH_NMAX} au plus).</p>
  <p><b>Jouer :</b> glisse une carte sur une case vide de ton camp. Touche une carte ou un héros pour l’agrandir. Un héros Mobile (flèche verte) se glisse sur une autre case une fois par manche.</p>
  <p><b>Héros :</b> un coût, une force et une portée (◆). À la fin de chaque manche, chaque accumulateur se charge de la force de tes héros qui l’atteignent : la portée compte les cases jusqu’à lui. La case centrale atteint les deux accumulateurs dès la portée 2. Un héros qui atteint les deux charge les deux.</p>
  <p><b>Sorts :</b> un sort se pose sur une case vide. Il agit depuis elle (« en face » : la case adverse d’en face ; « voisins » : les cases qui la touchent), puis il s’efface à la fin de la manche.</p>
  <p><b>Tour :</b> chacun joue à son tour. Celui qui mène au score commence la manche ; en cas d’égalité (et à la première manche), c’est au hasard. Tu as ${CH_TURN_S} secondes pour jouer ton tour (le chrono, au milieu à droite) : touche-le pour finir ton tour plus tôt, sinon il se termine tout seul. Pas d’attaque : on se gêne avec les effets. Le menu ⋮ (en haut à droite) propose le mode auto, où l’IA joue à ta place, et l’abandon.</p>
  <p><b>En face :</b> le héros adverse sur la même case, sinon le plus proche sur la même ligne.</p>
  <p><b>Effets :</b> Arrivée (quand il est posé), Fin de manche (avant la charge), Après la charge, Permanent (tant qu’il est là), Détruit (quand il est détruit).</p>
  <p><b>Sur le terrain :</b> la force est verte quand elle dépasse celle de la carte, rouge quand elle est plus basse, avec l’écart à côté. Bord doré : Bouclier. Bleu : Gelé. Orange : Brûlure.</p>
  <p><b>États :</b> Gelé : il ne charge pas à la prochaine fin de manche. Brûlure : il perd 1 force par brûlure à chaque fin de manche. Silence : il perd ses effets et ses mots-clés. Soin : retire Gel et Brûlure et rend la force perdue.</p>
  <p><b>Terrain :</b> chaque partie se joue sur un terrain tiré au hasard, avec une règle pour les deux camps. Touche le numéro de manche (au milieu, à gauche) pour la relire. Les cases favorisées portent son icône.</p>
  <p>${Object.values(CH_KW).map(k => `<b>${k[0]}</b> : ${k[1]}`).join('<br>')}</p>
  <h3 class="sub">Conseils</h3>
  <p>• Regarde les chiffres sur les cases avant de poser : c’est ce que le coup te rapporte, effets compris. Garde le doigt sur une case pour voir la partie après le coup.</p>
  <p>• La case centrale atteint les deux accumulateurs dès la portée 2 : places-y tes héros les plus forts.</p>
  <p>• Celui qui joue en second voit tout : garde un sort pour répondre, surtout à la dernière manche.</p>
  <p>• Un coup raté ? ↶ Annuler le reprend tant que tu n’as pas touché le chrono (centre droit) pour finir ton tour.</p>
  <div class="row"><button class="btn primary" data-act="close">Compris</button></div>`;

/* ---------- Agrandir une carte ---------- */
function chZoom(html, btns, note) {
  SFX.play('click');
  openModal(`<div class="czoom chzoom">${html}${note ? `<p class="ch-znote">${note}</p>` : ''}<div class="row center">${btns || ''}<button class="btn alt" data-act="close">Fermer</button></div></div>`, true);
  const b = MODAL.querySelector('.mbox'); if (b) b.classList.add('zoombox');
}
function chZoomHand(hi) {
  const S = CH, id = S.p[0].hand[hi]; if (!id) return;
  const ok = chMy(S) && chCard(id).cost <= S.p[0].nrg && chEmpty(S, 0).length;
  chZoom(chCardHTML(id, { act: 'close' }), ok ? `<button class="btn primary" data-act="chpick" data-hi="${hi}">Choisir une case</button>` : '', chMy(S) && !ok ? 'Pas assez d’énergie pour la jouer cette manche.' : '');
}
function chZoomUnit(s, i) {
  const S = CH, u = S.p[s].b[i]; if (!u) return;
  if (u.sp) { chZoom(chCardHTML(u.sp, { act: 'close' }), '', 'Ce sort s’efface à la fin de la manche.'); return; }
  const P = chPerm(S), f = chF(S, s, i, P), r = chRange(S, s, i, P), txt = chText({ hero: 1, fx: u.fx, kw: u.kw });
  const st = [s === 1 ? 'Héros adverse' : '', u.tok ? 'Invoqué' : '', f !== u.f0 ? `Force ${f} (carte : ${u.f0}, ${f > u.f0 ? '+' + (f - u.f0) : chMinus(f - u.f0)})` : '', u.shd ? 'Bouclier' : '', u.frz > 0 ? `Gelé (${u.frz} manche${u.frz > 1 ? 's' : ''})` : '', u.brn > 0 ? `Brûlure ${u.brn}` : '', u.sil ? 'Réduit au silence' : '', `Atteint ${['aucun accumulateur', 'un accumulateur', 'les deux accumulateurs'][chReach(S, s, i, P).length]}`].filter(Boolean).join(' · ');
  const mv = s === 0 && chMovable(S, i) && chEmpty(S, 0).length;
  chZoom(chCardHTML(u.id, { act: 'close', f, r, txt: txt || '<i>Pas d’effet.</i>' }), mv ? `<button class="btn primary" data-act="chmvpick" data-i="${i}">Déplacer</button>` : '', st);
}

/* ---------- Glisser-déposer : une carte de la main, ou un héros Mobile, vers une case vide ---------- */
let CHDRAG = null;
const chNoClick = () => CHU.drop && Date.now() - CHU.drop < 400;
function chDragOver(x, y) {
  const el = document.elementFromPoint(x, y), t0 = el && el.closest('.ch-b.s0 .ch-t');
  const i = t0 && (t0.classList.contains('pick') || t0.classList.contains('pvt')) ? +t0.dataset.i : -1;
  chSetPv(i);   // aperçu du coup sur cette case (le terrain est redessiné)
  const t = i >= 0 ? SCREEN.querySelector(`.ch-b.s0 .ch-t[data-i="${i}"]`) : null;
  SCREEN.querySelectorAll('.ch-t.over').forEach(e => e.classList.remove('over'));
  if (t) t.classList.add('over');
  return t;
}
document.addEventListener('pointerdown', e => {
  if (CHDRAG) chDragKill();   // un nouveau toucher : le glisser précédent est fini, même si son « doigt levé » s'est perdu
  if (CUR !== 'charge' || !CH || e.button > 0 || !MODAL.hidden) return;
  const card = e.target.closest('.ch-hand .card[data-hi]'), tile = e.target.closest('.ch-b.s0 .ch-t.mob');
  if (card) CHDRAG = { k: 'card', hi: +card.dataset.hi, x: e.clientX, y: e.clientY, el: card };
  else if (tile) CHDRAG = { k: 'mv', from: +tile.dataset.i, x: e.clientX, y: e.clientY, el: tile };
});
document.addEventListener('pointermove', e => {
  const D = CHDRAG; if (!D) return;
  if (!D.g) {
    if (Math.hypot(e.clientX - D.x, e.clientY - D.y) < 10) return;
    const S = CH;
    if (!chMy(S) || (D.k === 'card' && chCard(S.p[0].hand[D.hi]).cost > S.p[0].nrg)) { CHDRAG = null; if (D.k === 'card' && chMy(S)) toast('Pas assez d’énergie.'); return; }
    if (D.k === 'card') { CHU.sel = D.hi; CHU.mv = -1; } else { CHU.mv = D.from; CHU.sel = -1; }
    const r = D.el.getBoundingClientRect();
    chRedraw();
    D.g = document.createElement('div'); D.g.className = 'ch-ghost' + (D.k === 'mv' ? ' unit' : '');
    D.g.innerHTML = D.k === 'card' ? chCardHTML(S.p[0].hand[D.hi]) : `<span class="ch-fig">${figure(heroArt(CARDS[S.p[0].b[D.from].id], 1))}</span>`;
    D.g.style.setProperty('--cs', Math.min(r.width, 110) / 15.6 + 'px');
    document.body.appendChild(D.g);
    SFX.play('click');
  }
  D.g.style.left = e.clientX + 'px'; D.g.style.top = e.clientY + 'px';
  chDragOver(e.clientX, e.clientY);
  e.preventDefault();
}, { passive: false });
function chDragEnd(e, cancel) {
  const D = CHDRAG; if (!D) return;
  if (!D.g) { chDragKill(); return; }
  const t = cancel || CUR !== 'charge' ? null : chDragOver(e.clientX, e.clientY);
  chDragKill(); CHU.drop = Date.now();
  const S = CH;
  const i = t ? +t.dataset.i : -1;
  CHU.pv = null;
  if (i >= 0 && chMy(S) && !S.p[0].b[i]) {
    chSnap();
    if (D.k === 'card') { if (chPlay(S, 0, D.hi, i)) SFX.play('card'); else CHU.undo.pop(); }
    else if (chMove(S, 0, D.from, i)) SFX.play('click'); else CHU.undo.pop();
  }
  CHU.sel = -1; CHU.mv = -1; chRedraw();
}
document.addEventListener('pointerup', e => chDragEnd(e, false));
document.addEventListener('pointercancel', e => chDragEnd(e, true));
/* Une carte de la main glissée vers le haut : le téléphone ne doit pas faire défiler la main à la place (il annulerait le glisser). */
document.addEventListener('touchmove', e => {
  const D = CHDRAG, t = e.touches[0]; if (!D || !t || !e.cancelable) return;
  if (D.g || D.k === 'mv' || Math.abs(t.clientY - D.y) > Math.abs(t.clientX - D.x)) e.preventDefault();
}, { passive: false });

/* ---------- Actions ---------- */
ACT.playcharge = () => ACT.playai();
ACT.chrules = () => openModal(CH_RULES);
ACT.chauto = () => {
  if (!MODAL.hidden) closeModal();
  META.chAuto = META.chAuto ? 0 : 1; save(); SFX.play('click'); CHU.undo = []; CHU.pv = null;
  if (META.chAuto && CH && CH.turn === 0 && !CH.over && !CHU.busy) chFlow(); else chRedraw();
};
ACT.chquit = () => {
  if (!CH || CH.over) { go(CH && CH.cfg ? (CH.cfg.info.kind === 'story' ? 'story' : CH.cfg.info.kind === 'trial' ? 'trials' : CH.cfg.info.kind === 'patrol' ? 'patrol' : 'duel') : 'duel'); return; }
  openModal(`<h2 class="caption">Abandonner ?</h2><p>${CH.cfg ? 'La partie compte comme une défaite.' : 'La partie en cours sera perdue.'}</p><div class="row"><button class="btn primary" data-act="chquityes">Abandonner</button><button class="btn" data-act="close">Continuer</button></div>`, true);
};
ACT.chquityes = () => {
  closeModal();
  const S = CH; if (!S) { go('duel'); return; }
  if (!S.cfg) { CH = null; go('duel'); return; }
  S.over = 1; S.forfeit = 1; CHU.busy = 0;
  chEndGame();
};
ACT.chcard = el => { if (!CH || chNoClick()) return; chZoomHand(+el.dataset.hi); };
ACT.chpick = el => { closeModal(); CHU.sel = +el.dataset.hi; CHU.mv = -1; chRedraw(); };
ACT.chmvpick = el => { closeModal(); CHU.mv = +el.dataset.i; CHU.sel = -1; chRedraw(); };
ACT.chtile = el => {
  const S = CH; if (!S || chNoClick()) return;
  const s = +el.dataset.s, i = +el.dataset.i, u = S.p[s].b[i];
  if (chMy(S) && s === 0 && !u && CHU.sel >= 0) {
    if (chCard(S.p[0].hand[CHU.sel]).cost > S.p[0].nrg) { toast('Pas assez d’énergie.'); SFX.play('nope'); return; }
    CHU.pv = null; chSnap(); if (!chPlay(S, 0, CHU.sel, i)) CHU.undo.pop(); SFX.play('card'); CHU.sel = -1; chRedraw(); return;
  }
  if (chMy(S) && s === 0 && !u && CHU.mv >= 0) { CHU.pv = null; chSnap(); if (!chMove(S, 0, CHU.mv, i)) CHU.undo.pop(); SFX.play('click'); CHU.mv = -1; chRedraw(); return; }
  if (u) { chZoomUnit(s, i); return; }
  if (CHU.sel >= 0 || CHU.mv >= 0) { CHU.sel = -1; CHU.mv = -1; CHU.pv = null; chRedraw(); }
};
ACT.chend = () => {
  const S = CH; if (!chMy(S)) return;
  CHU.sel = -1; CHU.mv = -1; CHU.pv = null; CHU.undo = []; SFX.play('click');
  const r = S.r; chPass(S, 0);
  if (S.r !== r || S.over) chRoundDone(S); else chFlow();
};
ACT.dumode = el => { DU.ch = el.dataset.f === 'ch' ? 1 : 0; SFX.play('click'); draw(); };

/* ---------- Temps limité pour jouer son tour (CH_TURN_S secondes) ---------- */
/* Le compte démarre quand ton tour commence ; il s'arrête pendant les règles et la question « Quitter ? », pas pendant l'agrandissement d'une carte.
   À zéro, ton tour se termine comme si tu avais touché Fin du tour. Le mode auto n'a pas de limite. */
function chTimeLeft() { return CHU.tEnd ? Math.max(0, (CHU.tEnd - Date.now()) / 1000) : CH_TURN_S; }
/* Centre droit : le temps de ton tour ; le toucher termine le tour. Pendant le tour adverse : il attend ; en mode auto : l'arrêter. */
function chTimeHTML(S) {
  if (S.over) return '';
  if (S.turn === 0 && META.chAuto) return `<button class="ch-time auto" data-act="chauto" aria-label="Arrêter le mode auto"><b>A<small>Auto</small></b></button>`;
  if (!chMy(S)) return `<span class="ch-time wait" aria-label="Tour de ${esc(S.p[1].name)}"><b><span class="ch-dots"><i></i><i></i><i></i></span><small>${S.turn === 1 ? 'Adversaire' : '…'}</small></b></span>`;
  const s = chTimeLeft();
  return `<button class="ch-time${s <= 10 ? ' hot' : ''}" data-act="chend" style="--p:${(s / CH_TURN_S).toFixed(3)}" role="timer" aria-label="${Math.ceil(s)} secondes. Toucher pour terminer ton tour"><b><span class="ch-n">${Math.ceil(s)}</span><small>Fin</small></b></button>`;
}
setInterval(() => {
  // Filet de sécurité : jamais de carte fantôme hors d'un glisser, ni de glisser hors de ton tour.
  if (CHDRAG ? CUR !== 'charge' || !CH || !chMy(CH) : document.querySelector('.ch-ghost')) chDragKill();
  // Chien de garde : si ce n'est pas ton tour et que rien ne bouge depuis 5 s, on relance le déroulé (l'IA ne reste jamais figée).
  if (CUR === 'charge' && CH && !CH.over && !chMy(CH) && Date.now() - (CHU.aiT || 0) > 5000) { CHU.aiT = Date.now(); CHU.busy = 0; chFlow(); }
  const S = CH;
  if (!S || CUR !== 'charge' || !chMy(S) || META.chAuto) { CHU.tEnd = 0; CHU.tLast = 0; return; }
  const now = Date.now();
  if (!CHU.tEnd) CHU.tEnd = now + CH_TURN_S * 1000;
  if (!MODAL.hidden && !MODAL.querySelector('.chzoom') && CHU.tLast) CHU.tEnd += now - CHU.tLast;   // règles ou « Quitter ? » ouverts : pause
  CHU.tLast = now;
  const el = SCREEN.querySelector('.ch-time'), s = chTimeLeft();
  if (el) { el.style.setProperty('--p', (s / CH_TURN_S).toFixed(3)); el.classList.toggle('hot', s <= 10); const b = el.querySelector('.ch-n'); if (b && b.textContent !== String(Math.ceil(s))) b.textContent = Math.ceil(s); }
  if (s > 0) return;
  chDragKill();
  if (!MODAL.hidden) closeModal();
  CHU.tEnd = 0; CHU.tLast = 0;
  toast('Temps écoulé : fin de ton tour');
  SFX.play('nope');
  ACT.chend();
}, 200);

/* ---------- Annuler : tant que tu n'as pas touché Fin du tour, tes coups se reprennent un par un ---------- */
function chSnap() { (CHU.undo = CHU.undo || []).push(JSON.stringify(CH)); if (CHU.undo.length > 30) CHU.undo.shift(); }
ACT.chundo = () => {
  if (!chMy(CH) || !CHU.undo || !CHU.undo.length) return;
  const T = JSON.parse(CHU.undo.pop()); T.fx = [];
  CH = T; CHU.sel = -1; CHU.mv = -1; CHU.pv = null;
  SFX.play('click'); chRedraw();
};
/* Survol à la souris d'une case quand une carte est choisie : aperçu du coup. */
document.addEventListener('pointerover', e => {
  if (CUR !== 'charge' || CHDRAG || e.pointerType !== 'mouse' || !CH || !chMy(CH) || !chPick() || !MODAL.hidden) return;
  const t = e.target.closest('.ch-b.s0 .ch-t');
  chSetPv(t && (t.classList.contains('pick') || t.classList.contains('pvt')) ? +t.dataset.i : -1);
});

/* ---------- Menu ⋮ : mode auto, conseils et règles, terrain, abandon ---------- */
ACT.chmenu = () => {
  if (!CH) return;
  const T = chT(CH);
  SFX.play('click');
  openModal(`<h2 class="caption">Menu</h2><div class="ch-menul">
    <button class="btn" data-act="chauto">${META.chAuto ? 'Arrêter le mode auto' : 'Mode auto : l’IA joue pour toi'}</button>
    <button class="btn" data-act="chrules">Conseils et règles</button>
    ${T.n ? `<button class="btn" data-act="chterr">${icon(T.i)} Terrain : ${esc(T.n)}</button>` : ''}
    <button class="btn danger" data-act="chquit">Abandonner la partie</button>
    <button class="btn primary" data-act="close">Reprendre</button></div>`, true);
};
ACT.chterr = () => {
  const S = CH; if (!S) return;
  const T = chT(S);
  SFX.play('click');
  openModal(`<h2 class="caption">${icon(T.i || 'star')} ${esc(T.n || 'Terrain')}</h2><p class="ch-terrd">${esc(T.d || '')}</p>
    <p>Manche <b>${S.r}</b> sur ${CH_ROUNDS}. Le terrain change à chaque partie, et sa règle vaut pour les deux camps.</p>
    <div class="row"><button class="btn primary" data-act="close">OK</button></div>`, true);
};
/* Début de partie : le terrain, puis qui commence. */
function chIntro(S) {
  const T = chT(S);
  if (T.n) { toast(`${T.n} : ${T.d}`); setTimeout(() => { if (CH === S && CUR === 'charge') toast(chFirstMsg(S)); }, 1800); }
  else toast(chFirstMsg(S));
}
