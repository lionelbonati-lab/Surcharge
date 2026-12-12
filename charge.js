/* Surcharge — mode Charge (v156) : un autre jeu avec les mêmes cartes, en duel contre l'IA.
   Pas d'attaque. Chaque héros a un coût, une force et une portée. Chaque camp a 11 cases (4-3-4)
   et deux accumulateurs, au bout de la ligne de 3 cases. À la fin de chaque manche, chaque accumulateur
   se charge de la force des héros qui l'atteignent (distance en cases ≤ portée). Tes points, c'est la charge
   de tes deux accumulateurs. 6 manches, énergie = numéro de la manche. Les cartes agissent par leurs effets.
   Un sort se pose sur une case vide : il agit depuis cette case, puis s'efface à la fin de la manche. */
const CH_ROUNDS = 6, CH_HAND0 = 4, CH_HANDMAX = 8, CH_NMAX = 6;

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

/* ---------- État d'une partie ---------- */
let CH = null, CHU = { sel: -1, mv: -1, info: null, busy: 0 };
const chRnd = S => ((S.seed = (S.seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
const chRi = (S, n) => Math.floor(chRnd(S) * n);
const chClone = S => { const C = JSON.parse(JSON.stringify(S)); C.fx = []; C.sim = 1; return C; };
const chHero = u => !!u && !u.sp;
const chScore = (S, pi) => S.p[pi].acc[0] + S.p[pi].acc[1];
function chNew(sides) {
  const S = { r: 1, first: 0, turn: 0, done: [0, 0], seed: (Math.random() * 2147483647) | 0, over: 0, uid: 0, kills: 0, p: [], fx: [] };
  sides.forEach(sd => {
    const deck = sd.deck.filter(id => CARDS[id]);
    for (let i = deck.length - 1; i > 0; i--) { const j = chRi(S, i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    S.p.push({ name: sd.name, fac: sd.fac, ai: sd.ai || 0, deck, hand: [], nrg: 1, nx: 0, nmax: 0, acc: [0, 0], gain: [0, 0], b: Array(11).fill(null), dead: [], played: 0 });
  });
  S.p.forEach(p => {
    chDraw(S, p, CH_HAND0);
    // Main de départ jouable : au moins une carte à 1 et deux cartes à 2 ou moins, si le deck en a.
    [1, 2].forEach(lim => {
      if (p.hand.filter(id => chCard(id).cost <= lim).length >= lim) return;
      const j = p.deck.findIndex(id => chCard(id).cost <= lim); if (j < 0) return;
      const k = p.hand.reduce((m, id, x) => (chCard(id).cost > chCard(p.hand[m]).cost ? x : m), 0);
      if (chCard(p.hand[k]).cost <= lim) return;
      [p.hand[k], p.deck[j]] = [p.deck[j], p.hand[k]];
    });
  });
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
  [0, 1].forEach(pi => { const g = chRate(S, pi, P, true); S.p[pi].acc[0] += g[0]; S.p[pi].acc[1] += g[1]; S.p[pi].gain = g; g.forEach((v, a) => chFx(S, pi, -1 - a, 'chg', '+' + v)); });
  run('post');
  [0, 1].forEach(pi => S.p[pi].b.forEach((u, i) => { if (!u) return; if (u.sp) { S.p[pi].b[i] = null; return; } if (u.frz > 0) u.frz--; u.mv = 0; }));
  S.r++;
  if (S.r > CH_ROUNDS) { S.over = 1; S.r = CH_ROUNDS; return; }
  S.first = 1 - S.first; S.turn = S.first; S.done = [0, 0];
  S.p.forEach(p => { p.nrg = Math.min(CH_NMAX, S.r) + p.nx + p.nmax; p.nx = 0; p.played = 0; chDraw(S, p, 1); });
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
const chIco = u => [u.shd ? icon('shield') : '', u.frz > 0 ? icon('snow') : '', u.brn > 0 ? icon('flame') + (u.brn > 1 ? u.brn : '') : '', u.sil ? icon('mask') : '', u.kw.mob && !u.mv ? icon('speed') : '', u.kw.gar ? icon('wall') : '', u.kw.imm ? icon('lock') : '', u.kw.elus ? icon('eye') : ''].join('');
function chTileHTML(S, s, i, P, hint) {
  const t = CHT[i], u = S.p[s].b[i], ry = s === 0 ? t.y : 2 - t.y, cx = t.y === 1 ? t.x + 1.5 : t.x + 1;
  let inner = '', cls = Math.min(CHD[i][0], CHD[i][1]) === 1 ? ' near' : '';
  if (chHero(u)) {
    const c = CARDS[u.id], f = chF(S, s, i, P), r = chRange(S, s, i, P);
    inner = `<span class="ch-fig">${figure(heroArt(c, 1, s === 0 ? undefined : 0))}</span><b class="ch-f${f > u.f0 ? ' up' : f < u.f0 ? ' dn' : ''}">${f}</b><i class="ch-r">${'◆'.repeat(Math.min(r, 4))}</i><i class="ch-st">${chIco(u)}</i>`;
    cls += ' hero' + (u.frz > 0 ? ' frz' : '');
    if (s === 0 && CHU.mv === i) cls += ' on';
  } else if (u && u.sp) { inner = `<span class="ch-spl">${icon(CARDS[u.sp].icon || 'star')}</span>`; cls += ' spl'; }
  else if (hint != null) { cls += hint === "+0" ? " pick z" : " pick"; inner = hint === "" ? "" : `<em class="ch-hint">${hint}</em>`; }
  return `<button class="ch-t${cls}" data-act="chtile" data-s="${s}" data-i="${i}" style="--cx:${cx};--ry:${ry}" aria-label="Case ${i + 1}">${inner}</button>`;
}
function chBoardHTML(S, s) {
  const p = S.p[s], P = chPerm(S), g = chRate(S, s, P, true), mine = s === 0 && S.turn === 0 && !S.over && !CHU.busy;
  const selId = mine && CHU.sel >= 0 ? p.hand[CHU.sel] : null, d = selId ? chCard(selId) : null;
  const tiles = CHT.map((t, i) => {
    let hint = null;
    if (mine && !p.b[i] && d && d.cost <= p.nrg) hint = d.hero ? '+' + d.f * [0, 1].filter(a => CHD[i][a] <= d.r).length : '';
    if (mine && !p.b[i] && CHU.mv >= 0) hint = '';
    return chTileHTML(S, s, i, P, hint);
  });
  const accs = [0, 1].map(a => `<div class="ch-acc a${a}" data-s="${s}" data-a="${a}" title="Accumulateur : ${p.acc[a]} de charge, +${g[a]} à la fin de la manche"><b>${p.acc[a]}</b><small>+${g[a]}</small></div>`);
  return `<div class="ch-b s${s}" style="--fc:${(FACTIONS[p.fac] || FACTIONS.neutre).c}">${tiles.join('')}${accs.join('')}</div>`;
}
function chInfoHTML(S) {
  const I = CHU.info;
  if (!I) {
    if (S.over) return '<p class="muted">Partie terminée.</p>';
    if (S.turn !== 0 || CHU.busy) return `<p class="muted">${esc(S.p[1].name)} joue…</p>`;
    return '<p class="muted">Choisis une carte, puis une case vide. Un héros charge les accumulateurs à sa portée ; un sort agit depuis la case où tu le poses.</p>';
  }
  let id, f, r, extra = '';
  if (I.hand != null) { id = S.p[0].hand[I.hand]; if (!id) return ''; const d = chCard(id); f = d.f; r = d.r; }
  else {
    const u = S.p[I.s].b[I.i]; if (!u) return '';
    if (u.sp) { id = u.sp; } else {
      id = u.id; const P = chPerm(S); f = chF(S, I.s, I.i, P); r = chRange(S, I.s, I.i, P);
      extra = [u.shd ? 'Bouclier' : '', u.frz > 0 ? `Gelé (${u.frz} manche${u.frz > 1 ? 's' : ''})` : '', u.brn > 0 ? `Brûlure ${u.brn}` : '', u.sil ? 'Réduit au silence' : '', u.tok ? 'Invoqué' : ''].filter(Boolean).join(' · ');
    }
  }
  const c = CARDS[id], d = chCard(id), txt = d.hero && (CHU.info.s != null) ? chText({ hero: 1, fx: S.p[I.s].b[I.i].fx, kw: S.p[I.s].b[I.i].kw }) : d.txt;
  return `<p><b>${esc(c.name)}</b> <span class="ch-meta">${d.hero ? `${icon('bolt')}${d.cost} · force ${f} · portée ${r}` : `Sort · ${icon('bolt')}${d.cost}`}${I.s === 1 ? ' · adverse' : ''}</span>${extra ? ` <span class="ch-meta st">${extra}</span>` : ''}</p><p class="ch-txt">${txt || '<i>Pas d’effet.</i>'}</p>`;
}
function chHandHTML(S) {
  const p = S.p[0], my = S.turn === 0 && !S.over && !CHU.busy;
  return p.hand.map((id, hi) => {
    const c = CARDS[id], d = chCard(id), hero = d.hero;
    const sart = !hero && typeof ILLUS_SORT !== 'undefined' && ILLUS_SORT.includes(id);
    const art = hero ? figure(Object.assign(heroArt(c, 1), { cut: 1 })) : sart ? `<img src="illus/sort-${id}.jpg" alt="" draggable="false">` : icon(c.icon || 'star');
    return `<button class="ch-c${CHU.sel === hi ? ' sel' : ''}${!my || d.cost > p.nrg ? ' no' : ''}${hero ? '' : ' sp'}" data-act="chcard" data-i="${hi}" style="--tc:${(FACTIONS[c.f] || FACTIONS.neutre).c}">
      <span class="ch-cart">${art}</span><span class="ch-cost">${d.cost}</span>
      ${hero ? `<b class="ch-cf">${d.f}</b><i class="ch-cr">${'◆'.repeat(d.r)}</i>` : '<i class="ch-cs">Sort</i>'}
      <span class="ch-cn">${esc(c.name)}</span></button>`;
  }).join('') || '<p class="muted ch-empty">Plus de cartes en main.</p>';
}
SCR.charge = el => {
  const S = CH;
  if (!S) { el.innerHTML = '<div class="page"><p>Aucune partie en cours.</p><button class="btn primary" data-act="go" data-to="duel">Retour</button></div>'; return; }
  const me = S.p[0], foe = S.p[1], my = S.turn === 0 && !S.over && !CHU.busy;
  const status = S.over ? 'Partie terminée' : CHU.busy || S.turn === 1 ? `${esc(foe.name)} joue…` : S.done[1] ? 'À toi : tu joues en second' : 'À toi de jouer';
  el.innerHTML = `<div class="chg">
    <div class="ch-top"><button class="btn small" data-act="chquit" aria-label="Quitter">◀</button>
      <span class="ch-round">Manche <b>${S.r}</b>/${CH_ROUNDS}</span>
      <span class="ch-score"><b class="me">${chScore(S, 0)}</b><small>toi</small> – <small>${esc(foe.name)}</small><b class="foe">${chScore(S, 1)}</b></span>
      <button class="btn small" data-act="chrules" aria-label="Règles">?</button></div>
    <div class="ch-side foe">${typeof facLogo === 'function' ? facLogo(foe.fac, 'ch-logo') : ''}<span>${esc(foe.name)} · ${foe.hand.length} carte${foe.hand.length > 1 ? 's' : ''} en main · ${icon('bolt')}${foe.nrg}</span></div>
    ${chBoardHTML(S, 1)}
    <div class="ch-mid"><span>${status}</span></div>
    ${chBoardHTML(S, 0)}
    <div class="ch-info">${chInfoHTML(S)}</div>
    <div class="ch-bar"><span class="ch-nrg" title="Énergie">${icon('bolt')}<b>${me.nrg}</b></span><span class="ch-deck muted">${me.deck.length} dans le deck</span>
      <button class="btn primary" data-act="chend"${my ? '' : ' disabled'}>${S.done[1] ? 'Fin de la manche' : 'Fin du tour'}</button></div>
    <div class="ch-hand">${chHandHTML(S)}</div>
  </div>`;
};
/* Petits textes animés sur les cases et les accumulateurs touchés. */
function chShowFx() {
  const S = CH; if (!S || !S.fx.length) return;
  const l = S.fx.splice(0);
  l.forEach((f, k) => {
    const host = f.j < 0 ? SCREEN.querySelector(`.ch-acc[data-s="${f.s}"][data-a="${-1 - f.j}"]`) : SCREEN.querySelector(`.ch-b.s${f.s} .ch-t[data-i="${f.j}"]`);
    if (!host) return;
    const x = document.createElement('i'); x.className = 'ch-fx k-' + f.k; x.textContent = f.t || ''; x.style.animationDelay = Math.min(k, 6) * 0.06 + 's';
    host.appendChild(x); setTimeout(() => x.remove(), 1400);
  });
}
function chRedraw() { if (CUR === 'charge') { draw(); chShowFx(); } }
function chFlow() {
  const S = CH; if (!S || CUR !== 'charge') return;
  if (S.over) { chRedraw(); setTimeout(chEndGame, 900); return; }
  if (S.turn === 1 && !S.done[1]) { CHU.busy = 1; CHU.sel = -1; CHU.mv = -1; chRedraw(); setTimeout(() => chAiNext(S), 600); return; }
  CHU.busy = 0; chRedraw();
}
function chAiNext(S) {
  if (CH !== S || CUR !== 'charge') return;
  const a = chAiPick(S, 1, S.p[1].ai);
  if (a) { chAiDo(S, 1, a); SFX.play('card'); CHU.info = a.k === 'play' && S.p[1].b[a.t] ? { s: 1, i: a.t } : CHU.info; chRedraw(); setTimeout(() => chAiNext(S), 850); return; }
  const r = S.r; chPass(S, 1); CHU.busy = 0; CHU.info = null;
  if (S.r !== r || S.over) chRoundDone(S); else chFlow();
}
function chRoundDone(S) {
  SFX.play('buff'); chRedraw();
  if (!S.over) toast(`Manche ${S.r} : ${S.first === 0 ? 'tu joues en premier' : S.p[1].name + ' joue en premier'}`);
  setTimeout(chFlow, 1100);
}
function chEndGame() {
  const S = CH; if (!S || CUR !== 'charge') return;
  const a = chScore(S, 0), b = chScore(S, 1), res = a > b ? 'Victoire !' : a < b ? 'Défaite' : 'Égalité';
  SFX.play(a >= b ? 'ult' : 'nope');
  openModal(`<h2 class="caption">${res}</h2><p>Charge finale : <b>${a}</b> pour toi, <b>${b}</b> pour ${esc(S.p[1].name)}.</p>
    <p class="muted">Mode d’essai : il ne rapporte pas encore de récompense.</p>
    <div class="row"><button class="btn primary" data-act="playcharge">Rejouer</button><button class="btn" data-act="go" data-to="duel">Retour</button></div>`, true);
}
const CH_RULES = `<h2 class="caption">Mode Charge</h2>
  <p><b>But :</b> avoir le plus de points après ${CH_ROUNDS} manches. Tes points, c’est la charge de tes deux accumulateurs, au bout de ta ligne de 3 cases.</p>
  <p><b>Énergie :</b> autant que le numéro de la manche (${CH_NMAX} au plus). Tu pioches 1 carte par manche.</p>
  <p><b>Héros :</b> un coût, une force et une portée (◆). Pose-le sur une case vide. À la fin de chaque manche, chaque accumulateur se charge de la force de tes héros qui l’atteignent : la portée compte les cases jusqu’à lui. La case centrale atteint les deux accumulateurs dès la portée 2. Un héros qui atteint les deux charge les deux.</p>
  <p><b>Sorts :</b> un sort se pose sur une case vide. Il agit depuis elle (« en face » : la case adverse d’en face ; « voisins » : les cases qui la touchent), puis il s’efface à la fin de la manche.</p>
  <p><b>Tour :</b> chacun joue à son tour ; celui qui commence change à chaque manche. Pas d’attaque : on se gêne avec les effets.</p>
  <p><b>En face :</b> le héros adverse sur la même case, sinon le plus proche sur la même ligne.</p>
  <p><b>Effets :</b> Arrivée (quand il est posé), Fin de manche (avant la charge), Après la charge, Permanent (tant qu’il est là), Détruit (quand il est détruit).</p>
  <p><b>États :</b> Gelé : il ne charge pas à la prochaine fin de manche. Brûlure : il perd 1 force par brûlure à chaque fin de manche. Silence : il perd ses effets et ses mots-clés. Soin : retire Gel et Brûlure et rend la force perdue.</p>
  <p>${Object.values(CH_KW).map(k => `<b>${k[0]}</b> : ${k[1]}`).join('<br>')}</p>
  <div class="row"><button class="btn primary" data-act="close">Compris</button></div>`;

/* ---------- Actions ---------- */
ACT.playcharge = () => {
  const f = META.fac;
  if (!needDeck(f)) return;
  const of = DU.ai === 'rnd' ? pick(PLAYABLE) : DU.ai, deck = (DU.lvl === 1 ? STARTER : PRESET)[of].slice();
  CH = chNew([{ name: 'Toi', fac: f, deck: deckOf(f).slice() }, { name: CHEFS[FACTIONS[of].chef].n, fac: of, ai: DU.lvl, deck }]);
  CHU = { sel: -1, mv: -1, info: null, busy: 0 };
  go('charge');
  if (!META.tips.charge) { META.tips.charge = 1; save(); openModal(CH_RULES); }
};
ACT.chrules = () => openModal(CH_RULES);
ACT.chquit = () => {
  if (!CH || CH.over) { go('duel'); return; }
  openModal(`<h2 class="caption">Quitter la partie ?</h2><p>La partie en cours sera perdue.</p><div class="row"><button class="btn primary" data-act="chquityes">Quitter</button><button class="btn" data-act="close">Continuer</button></div>`, true);
};
ACT.chquityes = () => { CH = null; go('duel'); };
ACT.chcard = el => {
  const S = CH; if (!S) return;
  const hi = +el.dataset.i;
  CHU.mv = -1;
  if (CHU.sel === hi) { CHU.sel = -1; CHU.info = null; }
  else { CHU.sel = S.turn === 0 && !S.over && !CHU.busy ? hi : -1; CHU.info = { hand: hi }; SFX.play('click'); }
  chRedraw();
};
ACT.chtile = el => {
  const S = CH; if (!S) return;
  const s = +el.dataset.s, i = +el.dataset.i, u = S.p[s].b[i], my = S.turn === 0 && !S.over && !CHU.busy;
  if (my && s === 0 && !u && CHU.sel >= 0) {
    const d = chCard(S.p[0].hand[CHU.sel]);
    if (d.cost > S.p[0].nrg) { toast('Pas assez d’énergie.'); SFX.play('nope'); return; }
    chPlay(S, 0, CHU.sel, i); SFX.play('card'); CHU.sel = -1; CHU.info = S.p[0].b[i] ? { s: 0, i } : null; chRedraw(); return;
  }
  if (my && s === 0 && !u && CHU.mv >= 0) { chMove(S, 0, CHU.mv, i); SFX.play('click'); CHU.mv = -1; CHU.info = { s: 0, i }; chRedraw(); return; }
  if (u) {
    CHU.info = { s, i };
    if (my && s === 0 && chHero(u) && u.kw.mob && !u.mv && !(u.frz > 0) && CHU.sel < 0) CHU.mv = CHU.mv === i ? -1 : i;
    chRedraw(); return;
  }
  CHU.info = null; CHU.sel = -1; CHU.mv = -1; chRedraw();
};
ACT.chend = () => {
  const S = CH; if (!S || S.turn !== 0 || S.over || CHU.busy) return;
  CHU.sel = -1; CHU.mv = -1; CHU.info = null; SFX.play('click');
  const r = S.r; chPass(S, 0);
  if (S.r !== r || S.over) chRoundDone(S); else chFlow();
};
ACT.dumode = el => { DU.ch = el.dataset.f === 'ch' ? 1 : 0; SFX.play('click'); draw(); };
