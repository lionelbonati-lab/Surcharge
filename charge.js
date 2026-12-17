/* Surcharge — mode Charge (v156-v165) : un autre jeu avec les mêmes cartes, en manches simultanées.
   Pas d'attaque. Chaque héros a un coût, une force et une portée. Chaque camp a 11 cases (4-3-4)
   et deux accumulateurs, au bout de la ligne de 3 cases. v179 : un seul décompte, à la fin de la dernière manche :
   chaque accumulateur reçoit la force des héros qui l'atteignent (distance en cases ≤ portée), en plus de la charge
   que les cartes y ont mise ou retirée. Tes points, c'est la charge de tes deux accumulateurs. 6 manches,
   énergie = numéro de la manche. Les cartes agissent par leurs effets.
   v188 (règle de l'utilisateur) : un sort se pose sur n'importe quelle case, même occupée : un sort d'attaque dans le camp adverse,
   les autres (défense, soin, énergie…) dans le tien. Il agit depuis cette case, puis s'efface à la fin de la manche. */
const CH_ROUNDS = 6, CH_HAND0 = 3, CH_HANDMAX = 6, CH_NMAX = 6, CH_TURN_S = 40, CH_TURN_UP = 10;   // temps pour préparer sa manche : 40 s à la première, 10 s de plus à chaque manche
const chTurnS = S => CH_TURN_S + CH_TURN_UP * (Math.min(CH_ROUNDS, (S && S.r) || 1) - 1);

/* ---------- Le terrain : 11 cases par camp ---------- */
const CHT = [];
[[4, 0], [3, 1], [4, 2]].forEach(([w, y]) => { for (let x = 0; x < w; x++) CHT.push({ x, y }); });
const chI = (x, y) => CHT.findIndex(t => t.x === x && t.y === y);
const CHN = CHT.map(({ x, y }) => (y === 1 ? [[x - 1, 1], [x + 1, 1], [x, 0], [x + 1, 0], [x, 2], [x + 1, 2]] : [[x - 1, y], [x + 1, y], [x - 1, 1], [x, 1]]).map(([a, b]) => chI(a, b)).filter(i => i >= 0));
const CHD = CHT.map(({ x, y }) => [x + 1, y === 1 ? 3 - x : 4 - x]);   // distance de chaque case aux accumulateurs (0 : gauche, 1 : droite)
const CH_MID = chI(1, 1);   // la case centrale : la seule à 2 cases des deux accumulateurs
const CH_NA = 2;   // deux accumulateurs par camp
const CHDD = CHT.map((_, a) => { const d = CHT.map(() => 99), q = [a]; d[a] = 0; while (q.length) { const x = q.shift(); CHN[x].forEach(y => { if (d[y] > d[x] + 1) { d[y] = d[x] + 1; q.push(y); } }); } return d; });   // v190 : distance en cases entre deux cases d'un camp

/* ---------- Les cartes : « coût force portée|effets » (héros) ou « coût|effets » (sorts) ----------
   Effet : « quand action cible [nombre] [xmultiplicateur] [?condition] ». Quand : arr (Arrivée), fin (Fin de manche),
   post (après la manche), perm (Permanent), die (quand il est détruit), ally (quand un allié est détruit),
   anyd (quand un héros est détruit). kw : mots-clés (shd Bouclier, imm Inébranlable, gar Garde, mob Mobile, elus Insaisissable). */
/* v209 (demande de l'utilisateur : « pouvoirs trop répétitifs, trouver des combos et des archétypes, des cartes qui travaillent ensemble ») :
   chaque faction a un archétype, avec des cartes qui le lancent et des cartes qui en profitent.
   Acier : Boucliers (xshd, shielded, shb) · Brasier : Brûlure à entretenir (fbrn, xbrn, burning ; une brûlure s'éteint par manche)
   Céleste : soins et sorts (heal, spl, xsp) · Foudre : héros Mobiles (mvs, mv, xmob) · Givre : Gel (ffrz, xfrz, frozen)
   Meute : le nombre (join, xallies, toks) · Néon : vol de charge (vol) · Psy : repousser et main adverse (psh, xfhand).
   Réglé sur des parties IA contre IA (zz_harness.js, non publié) : chaque faction entre 40 et 55 % de victoires, à 2 points près en moyenne (avant : de 25 à 80 %). */
const CHX = {
  // Acier : protéger, tenir, faire bloc
  recrue: '1 3 1|kw shd', forgeron: '2 4 1|arr hpow self 1', medic: '2 3 2|fin shd weakA', bonhomme: '2 6 1|kw imm',
  armurier: '2 3 2|arr drawS self 1', riveteuse: '2 4 2|arr prc face 2', ferrailleur: '2 4 1|shb pow self 2', soudeuse: '2 3 2|arr shd adj',
  bouclier: '3 6 1|kw gar shd', enclume: '3 5 1|arr pow face -2 xshd', coach: '3 4 2|perm pow shielded 2', sentinelle: '4 8 1|fin pow face -1',
  commandant: '4 5 1|perm pow self 2 xshd', blindor: '4 8 1|kw shd;fin shd self', vaillant: '5 10 1|die back self', titan: '6 11 1|kw imm;perm pow adj 2',
  forteresse: '6 12 1|kw imm;arr shd allies', bastion: '6 11 1|kw mob shd;arr shd adj', atlas: '6 13 1|perm pow allies 1', airain: '6 12 1|kw imm;arr pow self 2 xshd',
  // Brasier : brûler, exploser, renaître
  allumette: '1 2 1|arr brn face 2', cracheuse: '2 2 2|arr brn row 1', boxeur: '2 4 1|arr pow face -4 ?brn', flammejumelle: '2 3 1|arr sum flammejumelle 1 2',
  petard: '2 6 1|post kill self;die pow face -3', salamandre: '2 3 1|fin brn face 1', cracheur: '2 3 1|arr brn face 2', pyromane: '2 2 1|fbrn pow self 1',
  brasero: '3 4 1|fin brn burning 1', flambeur: '3 6 1|arr dbl self ?behind', feudejoie: '3 2 2|perm pow adj 2', fondeuse: '3 5 1|arr pow face -2;arr mill foe 2',
  artificiere: '4 5 2|arr brn rnd3 1', cendre: '4 5 2|arr brn face 1;die rez self 3', ameardente: '5 7 1|perm pow self 1 xbrn;fin brn face 1', golem: '6 11 1|perm pow burning -2',
  magma: '6 12 1|kw imm;arr brn face 2', solaris: '6 10 2|arr brn foes 1', supernova: '6 12 2|arr pow foes -2;arr pow allies -1', phenix: '6 11 1|die rez self',
  volcanis: '6 11 2|arr brn row 1;arr kill burning 4',
  // Céleste : soigner, bénir, ramener
  novice: '1 2 2|spl pow self 1', gardienlum: '2 5 1|kw shd;heal pow self 1', ange: '2 2 2|perm prot adj', paladin: '3 6 1|arr pow face -2;arr cln adj',
  pretresse: '3 3 2|arr cln allies;heal pow it 1', templier: '3 6 1|kw shd;perm pow adj 1', archange: '4 6 2|spl pow strong -2', oracleaube: '4 4 2|arr drawS self 2',
  seraphin: '5 8 2|perm rng adj 1', jugement: '5 5 2|arr kill strong', lumiere: '6 8 2|perm pow allies 2', valkyrie: '6 9 1|arr rez dead',
  astreaube: '6 11 2|arr chg accs 2 xsp',
  // Foudre : vitesse, énergie, accumulateurs
  coursier: '1 2 1|kw mob;mvs pow self 1', fusible: '1 2 1|die drn accE 4', etincelle: '2 3 2|arr drn accE 3', ohm: '2 3 1|kw mob;mvs pow face -1',
  farceuse: '2 3 1|arr push face', etincelante: '2 2 2|mv drn accE 1', voltige: '3 6 1|kw mob;mvs pow self 2', dynamo: '3 3 2|fin chg acc 2',
  aurore: '3 4 2|arr pow self 3 ?first', paratonnerre: '3 8 1|kw gar', generatrice: '3 3 2|arr hcost self -1;fin nrg1 self 1', arcvolt: '3 5 2|arr pow face -2;arr drn accE 2',
  foudroyeur: '4 5 2|arr pow row -2', recordwoman: '4 7 1|kw mob;perm pow self 1 xmob', tempete: '5 7 1|arr chg accs 3;arr mob adj', flash: '5 7 1|kw mob;arr pow foes -1',
  magnetar: '5 5 2|perm pow both 2', zenith: '6 10 2|arr dbl self ?center', tempestaire: '6 9 2|arr pow rnd4 -2', apex: '6 11 1|kw mob;arr pow face -2 xmob',
  tonnerre: '6 10 2|arr drn accEs 4;arr pow face -3',
  // Givre : geler, ralentir, durer
  flocon: '1 2 2|arr frz face', lutin: '1 2 2|arr drawS self 1', bucheron: '2 4 1|arr kill face ?frz', patineuse: '2 3 1|kw mob;ffrz pow self 2',
  glaconfarceur: '2 3 2|arr frz rnd2', sentinellegel: '2 5 1|fin pow frozen -1', lamegivre: '2 4 1|arr pow face -2;arr pow face -2 ?frz', glacier: '3 6 1|kw imm;arr frz face',
  brisegivre: '3 6 1|arr pow frozen -3', cryo: '4 6 2|arr frz row', dameblanche: '4 5 2|arr frz strong;arr pow strong -3', coeurgivre: '4 5 2|arr frz face;ffrz pow it -2',
  yeti: '4 7 1|perm pow self 2 xfrz', iceberg: '5 9 1|kw imm;fin pow self 2', sorciereneige: '5 6 2|arr hcost foe 1;fin frz face', reinehiver: '6 9 2|arr frz faceN;arr kill frozen 5',
  reineglace: '6 10 2|arr frz row;perm pow adj 1', permafrost: '6 12 1|kw imm;perm pow frozen -3', hiverneur: '6 10 2|arr frz row;arr pow frozen -3', zeroabs: '6 9 2|arr frz foes;arr pow frozen -1',
  // Meute : le nombre, grandir ensemble
  louveteau: '1 2 1|fin pow self 1 ?adj', hyene: '1 1 1|join pow self 1', chacal: '1 2 1|anyd pow self 2', loupgris: '2 4 1|perm pow self 1 xadj',
  faucon: '2 3 2|arr kill weak 2', ours: '3 7 1|perm pow toks 2', chamane: '3 3 2|arr sum louveteau 2', alpha: '4 5 1|perm pow self 1 xallies',
  tigredents: '5 8 1|arr kill face 5', lycan: '5 7 1|fin dbl self ?last', mammouth: '6 9 1|arr sum louveteau 2;arr pow allies 1', fenrir: '6 9 1|arr eat face',
  behemoth: '6 12 1|arr kill row 5',
  // Néon : voler, pirater, casser
  voyou: '1 1 1|arr vol accE 1', glitch: '1 1 1|arr swp face', hackeuse: '2 2 2|kw vis;arr sil face', guirlande: '2 3 2|die pow face -2',
  receleur: '2 2 1|vol pow self 2', coureuse: '2 3 1|kw mob;mvs vol accE 1', casseur: '3 4 1|arr kill face 3', pyro: '3 3 2|arr brn row 1;arr mill foe 1',
  clown: '3 3 1|arr push row', hologramme: '3 2 2|kw gar shd', amplificateur: '3 1 2|arr dbl adjbest', cameleon: '3 1 1|arr cpy face',
  pirate: '3 2 2|fin vol accE 1;vol pow self 1', hacktiviste: '4 4 2|arr sil strong', sniper: '4 4 2|arr pow strong -4', fossoyeur: '4 5 1|arr pow self 2 xdead',
  mecha: '5 8 1|kw gar shd', essaim: '5 3 2|arr sum drone 3 2', demolisseur: '5 6 1|arr kill face', baronr: '6 9 1|arr sil row',
  matrice: '6 7 2|arr pow allies 2;arr cln allies', binaire: '6 9 2|arr vol accEs 3',
  // Neutres
  medecin: '2 3 2|fin cln adj', robomedic: '2 2 2|perm pow adj 1', brouilleur: '2 2 2|arr sil face', mercenaire: '3 7 1|arr nrg1 self -1',
  kamikaze: '3 2 1|arr kill face;arr kill self', ombre: '3 4 1|kw elus;fin pow self 1 ?alone', chasseurprime: '3 4 2|arr pow strong -3', spectre: '4 2 1|arr stl face 4',
  voleuse: '4 4 2|arr thf self 1;arr dis foe 1', tacticien: '4 3 2|kw vis;arr prc foes 1', ouvrefaille: '4 2 2|arr port self', chimere: '3 4 1|spl pow self 2',
  jongleur: '2 3 1|fin agen self',   // v314 (demande de l'utilisateur) : joue tout seul une carte générée de sa main
  colosse: '5 9 1|arr duel face', chasseuse: '5 4 2|arr kill strong 8', origine: '6 8 3|perm rng allies 1', firmament: '6 10 3|arr pow foes -2',
  eternite: '6 12 1|perm prot allies',
  // Psy : déplacer, endormir, renvoyer, posséder
  apprentie: '1 2 2|arr push face', oracle: '2 4 2|kw vis;arr draw self 1', insomnie: '2 4 2|arr slp face;arr hpow foe -1', somnambule: '2 3 2|kw mob;psh pow self 2',
  marchand: '3 3 2|arr frz faceN', cauchemar: '3 4 1|arr push face;psh pow it -2', exorciste: '3 4 2|arr sil face;arr cln adj', mentaliste: '3 4 2|arr dis foe 1;arr pow faceN -1',
  miroir: '4 5 2|arr mir row', cupidon: '4 4 2|arr stl weak', brumeuse: '4 5 2|arr shd allies', hypno: '5 6 2|fin frz strong',
  reveur: '6 9 2|arr pow allies 1;arr pow foes -1', sibylle: '6 8 2|arr pick foe 1;perm pow self 1 xfhand', morphee: '6 9 2|arr frz row;arr pow row -2', psyche: '6 7 2|arr stl strong',
  tisseuse: '6 9 2|arr push foes', neant: '6 9 2|arr rtn row',
  // Jetons (invoqués)
  drone: '1 1 1|', braise: '1 1 1|', poisson: '1 1 1|', otage: '1 1 1|', cadeau: '0 0 1|',
  perenoel: '3 4 1|arr gft cadeau',   // v256
  // Sorts : posés sur une case (attaque : camp adverse ; les autres : ton camp), ils agissent depuis elle
  plastron: '1|arr shd adj', blindage: '2|arr shd adj;arr pow adj 2', aimantation: '1|arr push face', rivets: '3|arr pow faceN -1 xshd',
  cocktail: '2|arr brn face 2', essence: '3|arr pow burning -3', lanceflammes: '3|arr brn face 1;arr pow face -2', napalm: '3|arr brn row 1',
  feubrousse: '4|arr brn foes 1', firestorm: '5|arr pow row -3;arr brn row 1', pluiecendres: '5|arr kill burning 5',
  eaubenite: '1|arr cln adj;arr pow adj 1', aube: '3|arr pow allies 1;arr hpow self 1', gracedivine: '3|arr rez dead', sanctuaire: '4|arr shd allies',
  survolt: '1|arr nrg1 self 2', arc: '2|arr pow face -3', chaineeclair: '3|arr pow row -2', giboulee: '4|arr frz rnd2;arr pow rnd2 -1',
  bobine: '4|arr chg acc 5', orage: '4|arr drn accE 5',
  congel: '1|arr frz face 2', igloo: '2|arr shd adj;arr draw self 1', grele: '2|arr pow rnd3 -1', banquise: '2|arr frz faceN', verglas: '2|arr frz row',
  morsurefroid: '2|arr frz face;arr pow face -2', eredeglace: '4|arr frz foes', blizzard: '3|arr pow frozen -3',
  odeursang: '1|arr pow adjbest 2', pistage: '2|arr pow weak -3', hurlelune: '1|arr pow allies 1', appelmeute: '2|arr sum louveteau 2',
  potdevin: '0|arr nrg1 self 1', surtension: '2|arr vol accE 2', contrebande: '2|arr pick foe 2', virus: '2|arr sil face;arr hcost foe 1', piratage: '3|arr stl face 3',
  serum: '1|arr cln adj', remontant: '1|arr pow adj 1', adrenaline: '1|arr pow adjbest 2;arr cln adjbest', kitsurvie: '1|arr shd adj;arr cln adj',
  grappin: '2|arr mob adjbest;arr draw self 1', gants: '2|arr pow adjbest 3', lunette: '2|arr rng adjbest 1', gilet: '2|arr shd adj;arr pow adj 1', fumigene: '2|arr frz face',
  katana: '2|arr pow adjbest 4', blaster: '2|arr pow face -4', leurre: '2|arr sum drone 1 1 gar', grenade: '3|arr pow faceN -2', reacteur: '3|arr nrgmax self 1',
  ondechoc: '3|arr push faceN', generateur: '3|arr shd allies', bouclierplasma: '3|arr shd adj;arr pow adj 2', champneutre: '3|arr sil row',
  bombefrag: '4|arr pow faceN -3', omega: '5|arr dbl adjbest', frappeorbitale: '6|arr kill face;arr pow faceN -3',
  migraine: '1|arr pow face -2', amnesie: '2|arr sil face', troumemoire: '2|arr rtd face 5', labyrinthe: '3|arr push face;arr frz face',
  cauchemareveille: '3|arr pow faceN -2;arr push faceN', emprise: '4|arr stl face 5', poissonavril: '3|arr sil face;arr set face 1',
};

/* v215 (demande de l'utilisateur : audit et rééquilibrage) : parties IA contre IA avec des decks construits par le deck auto
   (courbe d'énergie et archétype), en communes et rares puis toutes raretés. Céleste gagnait 65 à 79 % de ses parties, Foudre 60 à 65 % :
   ses meilleures cartes baissent un peu. Néon (20 à 28 % avec ses cartes de base), Brasier, Meute et Psy : leurs héros de base montent d'un point. */
Object.assign(CHX, {
  lumiere: '6 10 2|perm pow allies 1', templier: '3 5 1|kw shd;perm pow adj 1', paladin: '3 5 1|arr pow face -2;arr cln adj', gardienlum: '2 4 1|kw shd;heal pow self 1',
  pretresse: '3 3 2|arr cln adj;heal pow it 1',   // elle soignait tous les alliés : Brasier perdait 96 % de ses parties contre Céleste
  arcvolt: '3 4 2|arr pow face -2;arr drn accE 2', etincelle: '2 3 2|arr drn accE 2', dynamo: '3 4 2|fin chg acc 1',
  commandant: '4 6 1|perm pow self 2 xshd', blindor: '4 9 1|kw shd;fin shd self', forteresse: '6 13 1|kw imm;arr shd allies',
  brumeuse: '4 6 2|arr shd allies', morphee: '6 10 2|arr frz row;arr pow row -2',
  flocon: '1 3 2|arr frz face', patineuse: '2 4 1|kw mob;ffrz pow self 2', cryo: '4 7 2|arr frz row',
  lanceflammes: '3|arr brn face 2;arr pow face -2', essence: '3|arr pow burning -4', golem: '6 12 1|perm pow burning -2', ameardente: '5 8 1|perm pow self 1 xbrn;fin brn face 1',
  voyou: '1 2 1|arr vol accE 1', hackeuse: '2 3 2|kw vis;arr sil face', casseur: '3 5 1|arr kill face 3', mecha: '5 10 1|kw gar shd', sniper: '4 5 2|arr pow strong -4', glitch: '1 2 1|arr swp face',
  pyro: '3 4 2|arr brn row 1;arr mill foe 1', hacktiviste: '4 5 2|arr sil strong', pirate: '3 3 2|fin vol accE 1;vol pow self 1',
  binaire: '6 9 2|arr vol accEs 2',   // volait 3 charges à chacun des deux accumulateurs (12 points d'écart d'un coup)
  brasero: '3 5 1|fin brn burning 1', salamandre: '2 4 1|fin brn face 1', pyromane: '2 3 1|fbrn pow self 1',
  allumette: '1 3 1|arr brn face 2', cracheuse: '2 3 2|arr brn row 1', cracheur: '2 4 1|arr brn face 2', artificiere: '4 6 2|arr brn rnd3 1',
  hyene: '1 2 1|join pow self 1', alpha: '4 6 1|perm pow self 1 xallies', chamane: '3 4 2|arr sum louveteau 2',
  cauchemar: '3 5 1|arr push face;psh pow it -2', hypno: '5 7 2|fin frz strong',
});
/* v228 (demande de l'utilisateur : rééquilibrage) : le Front Polaire gagnait 76 % de ses parties (matrice IA contre IA). Son bonus passe à
   1 charge par accumulateur, et les quatre cartes qui faisaient le plus gagner baissent un peu (parties où elles sont jouées : +8 à +19 points
   de victoire par rapport aux autres). */
Object.assign(CHX, {
  patineuse: '2 4 1|kw mob;ffrz pow self 1', glacier: '3 5 1|kw imm;arr frz face', sorciereneige: '5 5 2|arr hcost foe 1;fin frz face',
  hiverneur: '6 10 2|arr frz row;arr pow frozen -2',
});
/* v230 (demande de l'utilisateur : « les pouvoirs ont souvent plus d'impact que la force pure ») : le Syndicat Néon ne gagnait que 29 % de
   ses parties. Ses cartes de contrôle volent maintenant aussi de la charge, pour nourrir le Receleur et le Pirate des Ondes
   (« ce que tu voles te renforce ») ; leur force ne change pas. Mesure : 48 % sur 420 parties IA contre IA. */
Object.assign(CHX, {
  hackeuse: '2 3 2|kw vis;arr thx face', demolisseur: '5 6 1|arr kill face;arr vol accE 1', baronr: '6 9 1|arr sil row;arr vol accEs 1',
  casseur: '3 5 1|arr kill face 4', hacktiviste: '4 5 2|arr sil strong;arr pow strong -2', potdevin: '0|arr nrg1 self 2',
});
/* v231 (demande de l'utilisateur : renforts de pouvoirs) : la Garde d'Acier ne gagnait que 20 % de ses parties contre le Cercle Onirique,
   qui repousse, renvoie et prend les héros (le Bouclier n'arrête que les destructions). Inébranlable arrive plus tôt dans la courbe, et le
   Titan de Chrome et la Forteresse Vivante, qui la faisaient perdre quand elle les jouait, gagnent un pouvoir. Mesure : 47 % → 52 % sur 700
   parties, 20 % → 31 % contre le Cercle Onirique. */
Object.assign(CHX, {
  recrue: '1 3 1|kw shd imm', bouclier: '3 6 1|kw gar shd imm', blindor: '4 9 1|kw shd imm;fin shd self',
  titan: '6 11 1|kw imm;arr shd adj;perm pow adj 2', forteresse: '6 13 1|kw imm;arr shd allies;arr pow allies 1',
});
/* v232 (demande de l'utilisateur : « toutes les cartes ont un pouvoir différent ») : 6 cartes n'avaient que des mots-clés et 46 autres
   partageaient leur pouvoir avec une autre carte (au nombre près). 52 cartes reçoivent un pouvoir qu'aucune autre n'a : un autre moment
   (En main, Début de manche, Voisin arrivé, Adverse détruit…), une autre condition, une autre cible, ou l'ancien pouvoir suivi d'un
   second qui n'appartient qu'à elle. Dans chaque groupe de doublons, une carte garde l'ancien pouvoir. La vérification (aucun doublon)
   se relance dans la console avec chDoublons(). Les nombres ont été réglés sur 1120 parties IA contre IA : voir le message du commit. */
Object.assign(CHX, {
  // Survoltés
  voltige: '3 6 1|kw mob;mvs chg acc 2', foudroyeur: '4 5 2|arr kill face ?big;arr pow face -2', arc: '2|arr pow face -2;arr push face',
  paratonnerre: '3 8 1|kw gar;perm pacc acc', farceuse: '2 3 1|kw mob;mvs push face', flash: '5 6 1|kw mob;mvs pow row -2',
  orage: '3|arr drn accE 2 xmob',
  // Garde d'Acier
  recrue: '1 3 1|kw shd imm;main frc self 1', bouclier: '3 6 1|kw gar shd imm;jn shd it', bonhomme: '2 6 1|kw imm;arr give adj imm',
  plastron: '1|arr shd adjbest;arr give adjbest imm', bastion: '6 11 1|kw mob shd;fin shd adj', aimantation: '1|arr give adjbest gar',
  armurier: '2 3 2|arr arm self 2', blindage: '2|arr pow shielded 3',
  // Cercle Onirique
  marchand: '3 3 2|arr frz face;arr hpow foe -1', migraine: '2|arr pow face -1 xfhand', brumeuse: '4 6 2|arr give allies elus',
  // Syndicat Néon
  mecha: '5 10 1|kw gar shd;vol shd self', hologramme: '3 2 2|kw gar;arr holo self', potdevin: '1|arr nrgv self 1',
  piratage: '3|arr stl face ?sil', surtension: '2|arr vol accE 1;arr vol accE 2 ?behind', amplificateur: '3 1 2|jn pow it 3',
  // Incendiaires
  cocktail: '2|arr brn face 1;arr brn faceN 1', cracheur: '2 4 1|arr brn strong 2', magma: '6 12 1|kw imm;fin brn row 2',
  napalm: '2|arr brn face 3 ?brn', solaris: '6 9 2|arr brn foes 1;arr pow strong -2',
  // Front Polaire
  glacier: '3 6 1|kw imm;jn frz face', cryo: '4 7 2|arr frz row;spl frz face', congel: '1|arr pow face -3 ?frz;arr frz face 2',
  lutin: '1 2 2|ffrz chg acc 1', grele: '2|arr pow faceN -1;arr pow faceN -2 ?frz', blizzard: '3|arr pow face -2 xfrz',
  // Meute
  chamane: '3 4 2|fin sum louveteau 1', tigredents: '5 9 1|arr kill face 6;fd pow self 3',
  odeursang: '1|arr pow adjbest 1;arr pow adjbest 1 xdead',
  /* Le Louveteau passe à la portée 2 : avec la portée 1, il ne touchait un accumulateur que depuis 6 des 11 cases, et près de la moitié
     des Louveteaux invoqués (à côté de leur invocateur) ne comptaient pas au décompte. Mesuré : 3,6 Louveteaux par partie, 2,0 à portée. */
  louveteau: '1 2 2|fin pow self 1 ?adj',
  // Ordre de l'Aube
  lumiere: '6 9 2|fin cln allies;fin pow allies 1', sanctuaire: '4|arr cln allies;arr shd allies', templier: '3 5 1|kw shd;heal shd it',
  jugement: '5 7 2|arr kill strong ?behind', valkyrie: '6 9 1|ally rez dead',
  // Neutres
  fumigene: '1|arr give adjbest elus', spectre: '4 2 1|arr stl face ?talone', brouilleur: '2 2 2|perm rng face -1',
  chasseurprime: '3 4 2|fd draw self 1', robomedic: '2 2 2|deb cln adj', chimere: '3 4 1|deb cpy face',
  bombefrag: '4|arr pow face -3;arr pow faceN -2', katana: '2|arr pow adjbest 3;arr pow adjbest 3 ?alone',
  bouclierplasma: '3|arr pow adj 2;arr ward adj',
});
/* v251 (idées de l'utilisateur) : rangée = horizontale, ligne = verticale. Le Clown Triste lâche un ballon à chaque fin de manche ;
   quatre héros : la Sangsue (vole 1 force à chaque adverse révélé dans sa rangée opposée), Polarité (inverse la force du héros devant elle,
   allié ou adverse), la Siphonneuse (vole 1 force à chaque héros de sa ligne, les siens compris) et la Vestale (verse sa force dans
   son accumulateur le plus proche). */
Object.assign(CHX, {
  clown: '3 3 1|fin bal self 1',
  sangsue: '2 3 1|frv sap it 1', polarite: '4 5 1|arr inv fwd', siphon: '3 4 1|arr sap col 1', vestale: '4 2 1|fin bnk acc',
});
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
/* v307 (demande de l'utilisateur) : pouvoir alternatif d'un héros, débloqué au niveau ALT_LV et choisi sur sa fiche. Même coût, même force,
   même portée : seul l'effet change (CHX2 : ce qui suit « | » dans CHX). S.p[pi].alt : les héros de ce camp joués avec leur pouvoir alternatif. */
const ALT_LV = 25, CHX2 = {
  // Meute (pilote, v307) : le nombre, autrement
  mammouth: 'arr sum louveteau 1;perm pow toks 1', louveteau: 'jn pow self 1', loupgris: 'fin pow adj 1', ours: 'perm pow self 1 xtok', faucon: 'fd pow allies 1',
  alpha: 'fin pow allies 1', chamane: 'fin pow toks 2', tigredents: 'arr pow face -3;fd pow self 3', fenrir: 'arr eat weak', hyene: 'fd pow self 2',
  chacal: 'ally pow self 3', lycan: 'deb pow self 2', behemoth: 'arr pow self 2 xadj',
  // v308 : les 157 autres héros (Foudre, Acier, Psy, Néon, Neutres, Brasier, Givre, Céleste)
  coursier: 'kw mob;mvs drn accE 1', etincelle: 'arr mob adjbest;arr chg acc 1', voltige: 'kw mob;mvs pow adj 1', dynamo: 'fin chg acc 1 xmob', 
  foudroyeur: 'arr pow face -1 xmob;arr drn accE 1', ohm: 'kw mob;mvs sap face 1', tempete: 'arr mob allies;arr pow mobs 1', 
  zenith: 'arr dbl self ?alone', aurore: 'arr nrg self 2 ?first', recordwoman: 'kw mob;mvs pow mobs 1', fusible: 'die chg accs 2', 
  paratonnerre: 'kw gar imm;arr chg accs 2', farceuse: 'kw mob;mvs frz face', apex: 'kw mob;mvs kill face 4', flash: 'kw mob;mvs drn accEs 1', 
  generatrice: 'arr nrg1 self 2;arr hcost self -1', arcvolt: 'arr pow row -1;arr chg acc 1', tempestaire: 'arr mob allies;arr drn accEs 2', 
  etincelante: 'mv pow it 1', magnetar: 'perm rng mobs 1', polarite: 'arr swp strong', tonnerre: 'arr kill row 4;arr chg accs 2', 
  recrue: 'kw shd imm;deb shd self;deb pow self 1', forgeron: 'arr shd weakA;arr pow weakA 1', bouclier: 'kw gar shd imm;shb shd self', 
  sentinelle: 'deb pow face -1', enclume: 'arr prc row 1', medic: 'deb shd weakA', titan: 'kw imm;fin shd adj;fin pow adj 1', 
  atlas: 'fin pow weakA 3', bonhomme: 'kw imm;arr give adj gar', coach: 'shb pow allies 2', vaillant: 'die shd allies;die pow allies 1', armurier: 'fin arm self 1', 
  forteresse: 'kw imm;arr give allies imm', riveteuse: 'arr prc strong 3', bastion: 'kw mob shd;mvs shd adj', 
  commandant: 'perm pow shielded 2;arr shd adj', ferrailleur: 'shb chg acc 3', soudeuse: 'fin shd adjbest', 
  blindor: 'kw shd imm;fin chg acc 1 xshd', airain: 'kw imm;arr shd allies;fin shd allies', apprentie: 'arr hpow foe -1', marchand: 'arr thf self 1', 
  oracle: 'kw vis;arr drawH self 1', cauchemar: 'arr slp face;psh pow self 2', miroir: 'arr cpy strong', insomnie: 'arr slp weak;arr dis foe 1', 
  hypno: 'fin push strong', morphee: 'arr slp row', cupidon: 'arr rtn strong 6', somnambule: 'kw mob;psh chg acc 1', 
  reveur: 'arr hpow foe -2;arr hpow self 1', psyche: 'arr thx strong', brumeuse: 'arr give adj elus;arr push face', 
  exorciste: 'arr sil strong;arr cln allies', tisseuse: 'arr push row;arr pow row -2', mentaliste: 'arr dis foe 2', 
  sibylle: 'arr thf self 1;perm pow self 1 xhand', sangsue: 'frv pow it -2', neant: 'arr rtd strong', voyou: 'die vol accE 2', 
  hackeuse: 'kw vis;arr thx weak', casseur: 'arr duel weak;arr vol accE 1', pyro: 'arr brn face 2;arr mill foe 2', mecha: 'kw gar shd;vol chg acc 2', 
  sniper: 'fin pow strong -2', fossoyeur: 'anyd chg acc 2', baronr: 'arr sum drone 2 3;arr vol accE 2', essaim: 'fin sum drone 2 2', 
  guirlande: 'die drn accEs 1', receleur: 'vol chg accs 2', demolisseur: 'arr kill strong 7;arr vol accE 1', clown: 'arr bal self 2', 
  matrice: 'perm pow allies 1;arr cln allies', glitch: 'arr inv face', hologramme: 'kw gar;die sum drone 2 2', amplificateur: 'jn rng it 1;jn pow it 1', 
  cameleon: 'deb cpy strong', pirate: 'deb vol accE 1', coureuse: 'kw mob;mvs sil face', hacktiviste: 'arr sil faceN', siphon: 'arr sap row 2', 
  binaire: 'arr vol accE 3;arr nrg1 self 1', mercenaire: 'arr hcost self 1', chimere: 'fin cpy strong', spectre: 'arr rtn face', 
  voleuse: 'arr thf self 1;arr hpow foe -1', medecin: 'fin cln weakA;fin pow weakA 1', kamikaze: 'die kill face', colosse: 'arr duel strong', 
  ombre: 'kw elus;deb chg acc 1', robomedic: 'heal chg acc 1', chasseuse: 'arr kill weak 5;arr pow self 2', tacticien: 'kw vis;arr rng allies 1', 
  ouvrefaille: 'arr drawH self 1;arr hcost self -1', brouilleur: 'arr rng face -2', chasseurprime: 'fd chg acc 2', 
  jongleur: 'arr gen self 1;fin agen self',   perenoel: 'arr draw self 2;arr gft cadeau', origine: 'arr rng allies 1;arr chg accs 1', firmament: 'arr pow weak -4;arr pow strong -4', 
  eternite: 'perm prot self;fin pow allies 1', allumette: 'die brn face 2', cracheuse: 'arr brn faceN 1', brasero: 'deb brn burning 1', 
  boxeur: 'arr pow face -2;fbrn pow self 1', flambeur: 'arr pow self 4 ?behind', artificiere: 'fin brn rnd2 1', cendre: 'die brn row 2', 
  golem: 'kw imm;fbrn pow it -1', solaris: 'fin brn foes 1', feudejoie: 'arr brn row 1;perm pow self 1 xbrn', fondeuse: 'arr mill foe 3', 
  flammejumelle: 'die sum flammejumelle 1 2', petard: 'post kill self;die brn faceN 1', supernova: 'arr brn foes 2;arr pow allies -2', 
  salamandre: 'fbrn chg acc 1', phenix: 'die brn foes 2', ameardente: 'fbrn pow it -1;fbrn pow self 1', cracheur: 'arr brn weak 3', 
  pyromane: 'fbrn pow adj 1', magma: 'kw imm;deb brn foes 1', volcanis: 'arr brn strong 3;arr kill burning 3', flocon: 'arr frz weak', 
  bucheron: 'arr frz face;arr pow frozen -2', glacier: 'kw imm;fin frz face 2', patineuse: 'kw mob;mvs pow frozen -1', 
  cryo: 'arr frz face 2;spl pow frozen -1', iceberg: 'kw imm;deb frz face;fin pow self 1', dameblanche: 'arr frz strong 2;arr pow face -2', 
  permafrost: 'kw imm;fin frz row', lutin: 'ffrz drn accE 1', coeurgivre: 'arr frz strong;ffrz chg acc 1', 
  glaconfarceur: 'arr frz weak;arr pow weak -1', reinehiver: 'arr frz foes;arr kill frozen 3', yeti: 'perm pow frozen -2;arr frz face', 
  sorciereneige: 'arr hcost foe 2;deb frz weak', brisegivre: 'arr kill frozen 4', sentinellegel: 'deb pow frozen -1', 
  reineglace: 'arr frz row;perm pow self 1 xfrz', lamegivre: 'arr frz face;ffrz pow self 1', hiverneur: 'arr frz strong 2;arr frz weak 2', 
  zeroabs: 'perm pow frozen -2;arr frz rnd2', novice: 'spl chg acc 1', gardienlum: 'kw shd;spl shd self', paladin: 'arr shd adj;arr pow face -1', 
  archange: 'spl pow adj 1', pretresse: 'fin cln weakA;heal pow self 1', seraphin: 'arr cln allies;arr rng allies 1', 
  oracleaube: 'arr drawS self 1;spl draw self 1', lumiere: 'arr cln allies;heal pow it 1', ange: 'arr ward allies', 
  jugement: 'arr kill strong ?last', templier: 'kw shd;heal pow adj 1', valkyrie: 'ally pow allies 1', vestale: 'spl pow self 1;fin bnk acc', 
  astreaube: 'arr pow adj 1 xsp', 
};
const chAlt = (S, pi, id) => !!(S && S.p[pi] && S.p[pi].alt && S.p[pi].alt.includes(id) && CHX2[id]);
function chCard(id, alt) {
  if (alt && CHX2[id] && CHX[id]) {
    const k = id + '~2'; if (CH_CACHE[k]) return CH_CACHE[k];
    const b = chCard(id), p = chParse(CHX2[id]), d = Object.assign({}, b, { fx: p.fx, kw: p.kw, alt: 1 }); d.txt = chText(d);
    return (CH_CACHE[k] = d);
  }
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
  if (c.rar === 'T' && !d.txt) {   // v201 : un invoqué dit qui l'invoque
    const by = Object.keys(CHX).filter(k => CARDS[k] && k !== id && new RegExp('\\b(sum|gft) ' + id + '\\b').test(CHX[k])).map(k => CARDS[k].name);
    d.txt = `<b>Invoqué</b>${by.length ? ' par ' + by.join(' et ') : ''}.`;
  }
  return (CH_CACHE[id] = d);
}

/* ---------- Texte des cartes, écrit à partir des effets ---------- */
const CH_WHEN = { arr: 'Arrivée', fin: 'Fin de manche', post: 'Après la manche', perm: 'Permanent', die: 'Détruit', ally: 'Allié détruit', anyd: 'Héros détruit',
  /* v209 : les déclencheurs d'archétype. Ils réagissent à ce que font tes autres cartes : c'est ce qui fait travailler un deck ensemble. */
  join: 'Allié arrivé', mvs: 'Déplacement', mv: 'Allié déplacé', heal: 'Allié soigné', shb: 'Bouclier allié brisé', spl: 'Sort joué', ffrz: 'Adverse gelé', fbrn: 'Adverse brûlé', psh: 'Adverse repoussé', vol: 'Charge volée',
  /* v232 (demande de l'utilisateur : « toutes les cartes ont un pouvoir différent ») : de nouveaux moments, pour sortir du tout-« Arrivée ».
     main : chaque manche passée dans ta main · deb : au début de chaque manche · jn : un allié arrive sur une case voisine · fd : un héros adverse est détruit. */
  main: 'En main', deb: 'Début de manche', jn: 'Voisin arrivé', fd: 'Adverse détruit',
  frv: 'Adverse révélé dans la rangée opposée' };   // v251 : un héros adverse est posé dans la rangée qui fait face à la sienne
const CH_TRG = new Set(['join', 'mvs', 'mv', 'heal', 'shb', 'spl', 'ffrz', 'fbrn', 'psh', 'vol', 'jn', 'fd', 'frv']);
const CH_MULT = { adj: ' par voisin', dead: ' par héros détruit depuis le début de la partie', shd: ' par Bouclier allié', brn: ' par héros adverse brûlé', frz: ' par héros adverse gelé', allies: ' par autre héros allié', tok: ' par invoqué allié', mob: ' par héros Mobile allié', hand: ' par carte dans ta main', fhand: ' par carte dans la main adverse', sp: ' par sort que tu as joué' };
const CH_KW = { shd: ['Bouclier', 'empêche sa prochaine destruction par l’adversaire, puis se brise. Malus, gel, renvoi et autres effets passent.'], imm: ['Inébranlable', 'l’adversaire ne peut ni le détruire, ni le déplacer, ni le prendre, ni le renvoyer.'], gar: ['Garde', 'les effets adverses qui visent un de ses voisins le visent à sa place.'], mob: ['Mobile', 'tu peux le déplacer sur une case vide une fois par manche.'], elus: ['Insaisissable', 'les effets adverses ne peuvent pas le choisir pour cible (ceux de zone le touchent).'], vis: ['Voyance', 'tant qu’il est sur ton terrain, tu vois les cases où l’adversaire pose ses cartes pendant la préparation et la révélation.'] };
function chTgt(t, sp) {
  const m = /^rnd(\d)$/.exec(t);
  // v188 : un sort d'attaque se pose sur la case adverse qu'il vise
  const V = sp && {
    face: ['le héros visé', 'au héros visé', 'du héros visé'],
    faceN: ['les héros adverses', 'aux héros adverses', 'des héros adverses', 1],   // v200 (règle de l'utilisateur) : le rayon se lit sur la carte, pas dans le texte
    row: ['les héros adverses de la rangée visée', 'aux héros adverses de la rangée visée', 'des héros adverses de la rangée visée', 1],
    accE: ['l’accumulateur adverse', 'à l’accumulateur adverse', 'de l’accumulateur adverse'],
    acc: ['ton accumulateur', 'à ton accumulateur', 'de ton accumulateur'],
    adj: ['tes héros', 'à tes héros', 'de tes héros', 1],
    adjbest: ['ton héros visé', 'à ton héros visé', 'de ton héros visé'],
  }[t];
  if (V) return { o: V[0], d: V[1], g: V[2], pl: V[3] || 0 };
  if (m) return { o: `${m[1]} héros adverses au hasard`, d: `à ${m[1]} héros adverses au hasard`, g: `de ${m[1]} héros adverses au hasard`, pl: 1 };
  const T = {
    face: ['le héros en face', 'au héros en face', 'du héros en face'],
    faceN: ['le héros en face et ses voisins', 'au héros en face et à ses voisins', 'du héros en face et de ses voisins', 1],
    row: ['les héros adverses de la rangée opposée', 'aux héros adverses de la rangée opposée', 'des héros adverses de la rangée opposée', 1],
    foes: ['tous les héros adverses', 'à tous les héros adverses', 'de tous les héros adverses', 1],
    strong: ['le héros adverse le plus fort', 'au héros adverse le plus fort', 'du héros adverse le plus fort'],
    weak: ['le héros adverse le plus faible', 'au héros adverse le plus faible', 'du héros adverse le plus faible'],
    rnd: ['un héros adverse au hasard', 'à un héros adverse au hasard', 'd’un héros adverse au hasard'],
    burning: ['les héros adverses brûlés', 'aux héros adverses brûlés', 'des héros adverses brûlés', 1],
    frozen: ['les héros adverses gelés', 'aux héros adverses gelés', 'des héros adverses gelés', 1],
    shielded: ['tes héros avec Bouclier', 'à tes héros avec Bouclier', 'de tes héros avec Bouclier', 1],
    toks: ['tes invoqués', 'à tes invoqués', 'de tes invoqués', 1],
    mobs: ['tes héros Mobiles', 'à tes héros Mobiles', 'de tes héros Mobiles', 1],
    it: ['ce héros', 'à ce héros', 'de ce héros'],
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
    fwd: ['le premier héros devant lui, allié ou adverse', 'au premier héros devant lui, allié ou adverse', 'du premier héros devant lui, allié ou adverse'],   // v251
    col: ['chaque autre héros de sa ligne, les tiens compris', 'à chaque autre héros de sa ligne, les tiens compris', 'de chaque autre héros de sa ligne, les tiens compris', 1],
  }[t] || ['?', '?', '?'];
  return { o: T[0], d: T[1], g: T[2], pl: T[3] || 0 };
}
const chMinus = n => '−' + Math.abs(n);
function chPhrase(e, sp) {
  const T = chTgt(e.t, sp), n = e.n == null ? 1 : e.n, self = e.t === 'self', pl = T.pl;
  const mult = CH_MULT[e.m] || '';
  const lim = (v, plural) => (v ? (plural ? ` qui ont ${v} force ou moins` : ` s’il a ${v} force ou moins`) : '');
  switch (e.a) {
    case 'pow': return self ? (n > 0 ? `gagne +${n} force${mult}` : `perd ${-n} force`) : `${n > 0 ? '+' + n : chMinus(n)} force ${T.d}${mult}`;
    case 'dbl': return self ? 'double sa force' : `double la force ${T.g}`;
    case 'set': return `${T.o} passe à ${n} force`;
    case 'kill': return self ? 'se détruit' : `détruit ${T.o}${lim(e.n, pl)}`;
    case 'eat': return `détruit ${T.o} et gagne sa force`;
    case 'frz': return e.t === 'frozen' ? 'les héros adverses gelés restent gelés' : `gèle ${T.o}${n > 1 ? ` pendant ${n} manches` : ''}`;
    case 'brn': return e.t === 'burning' ? 'brûle une fois de plus les héros adverses déjà brûlés' : `brûle ${T.o}${n > 1 ? ` ${n} fois` : ''}`;
    case 'give': return `donne ${(CH_KW[e.k] || ['?'])[0]} ${T.d}`;
    case 'ward': return `protège ${T.o} des effets adverses jusqu’à la fin de la manche`;
    case 'pacc': return `${T.o} ne peut être ni vidé ni volé`;
    case 'frc': return `gagne +${n} force à chaque manche`;
    case 'cst': return `coûte ${n} de moins à chaque manche`;
    case 'nrgv': return `vole ${n} énergie à l’adversaire pour la prochaine manche`;
    case 'drawH': return `pioche ${n > 1 ? n + ' héros' : 'un héros'} de ton deck`;
    case 'mob': return `donne Mobile ${T.d}`;
    case 'shd': return self ? 'regagne Bouclier' : `donne Bouclier ${T.d}`;
    case 'cln': return `soigne ${T.o}`;
    case 'push': return `repousse ${T.o} loin des accumulateurs`;
    case 'sil': return `réduit au silence ${T.o}`;
    case 'slp': return `endort ${T.o}`;
    case 'stl': return `prend ${T.o}${lim(e.n, pl)}`;
    case 'rtn': return `renvoie ${T.o} dans la main de son joueur${lim(e.n, pl)}`;
    case 'back': return 'revient dans ta main';
    case 'swp': return `échange sa force avec celle ${T.g}`;
    case 'cpy': return `copie la force ${T.g}`;
    case 'duel': return `affronte ${T.o} : le moins fort des deux est détruit`;
    case 'prc': return `retire le Bouclier ${T.g}, puis ${chMinus(n)} force`;
    case 'drn': return `vide ${n} charge ${T.g}${mult}`;
    case 'vol': return `vole ${n} charge ${T.d}`;
    case 'chg': return `+${n} charge ${T.d}${mult}`;
    case 'draw': return `pioche ${n} carte${n > 1 ? 's' : ''}`;
    case 'drawS': return `pioche ${n > 1 ? n + ' sorts' : 'un sort'} de ton deck`;
    case 'nrg': return `+${n} énergie pour cette manche`;
    case 'nrg1': return `${n > 0 ? '+' + n : chMinus(n)} énergie à la prochaine manche`;
    case 'nrgmax': return `+${n} énergie à chaque manche suivante`;
    case 'thf': return `vole ${n > 1 ? n + ' cartes' : 'une carte'} dans la main adverse`;
    case 'dis': return `${e.t === 'self' ? 'tu défausses' : 'l’adversaire défausse'} ${n > 1 ? n + ' cartes' : 'une carte'} au hasard`;
    case 'mill': return `détruit ${n > 1 ? `les ${n} cartes` : 'la carte'} du dessus ${e.t === 'self' ? 'de ton deck' : 'du deck adverse'}`;
    case 'pick': return `prend ${n > 1 ? `les ${n} cartes` : 'la carte'} du dessus du deck adverse`;
    case 'hpow': return `${n > 0 ? '+' + n : chMinus(n)} force aux héros ${e.t === 'self' ? 'de ta main' : 'de la main adverse'}`;
    case 'hcost': return `${n > 0 ? '+' + n : chMinus(n)} coût aux cartes ${e.t === 'self' ? 'de ta main' : 'de la main adverse'}`;
    case 'rtd': return `renvoie ${T.o} dans le deck de son joueur${lim(e.n, pl)}`;
    case 'sum': { const c = CARDS[e.t], nm = c ? c.name : e.t; return `invoque ${n} ${n > 1 ? nm.replace(/^(\S+?)(eau)?(\b|$)/, (m, a, b) => a + (b ? 'eaux' : 's')) : nm}${e.n2 ? ` de ${e.n2} force` : ''}${e.k && CH_KW[e.k] ? ` avec ${CH_KW[e.k][0]}` : ''}`; }
    case 'rez': return e.t === 'dead' ? 'ramène en jeu ton dernier héros détruit' : `revient sur sa case${e.n ? ` avec ${e.n} force` : ''} (une fois)`;
    case 'agen': return 'joue gratuitement, au hasard, une carte générée de ta main';
    case 'gen': return `ajoute ${n > 1 ? n + ' cartes générées' : 'une carte générée'} au hasard à ta main`;
    case 'arm': return `ajoute ${n > 1 ? n + ' armes' : 'une arme'} au hasard à ta main`;
    case 'bal': return `ajoute ${n > 1 ? n + ' ballons' : 'un ballon'} au hasard à ta main`;   // v251
    case 'gft': return 'offre un Cadeau de force 0 à l’adversaire, sur une de ses cases vides au hasard';   // v256
    case 'inv': return `inverse la force ${T.g}`;
    case 'sap': return `vole ${n} force ${T.d}`;
    case 'bnk': return `verse sa force en charge ${T.d}`;
    case 'holo': return 'crée une copie de lui-même sur une case vide au hasard';
    case 'mir': return `copie ${T.o} sur les cases libres en face, avec leur effet d’Arrivée`;   // v259 : Dame Miroir
    case 'thx': return `prend le pouvoir ${T.g} (il le perd)`;
    case 'port': return 'pose gratuitement le héros le plus cher de ta main';
    case 'rng': return `${n > 0 ? '+' + n : chMinus(n)} portée ${T.d}`;
    case 'prot': return `${self ? 'il est protégé' : pl ? T.o + ' sont protégés' : T.o + ' est protégé'} des effets adverses`;
  }
  return e.a;
}
/* v200 (règle de l'utilisateur : des textes plus légers) : un effet qui suit un autre sur la même cible ne la répète pas
   (« Gèle le héros visé, puis −2 force », « Donne Bouclier à tes héros, puis les soigne »). */
function chPron(e, ph, T) {
  const pl = T.pl;
  if (e.a === 'pow' || e.a === 'chg' || e.a === 'rng' || e.a === 'vol') return ph.replace(' ' + T.d, '');
  if (e.a === 'drn') return ph.replace(' ' + T.g, '');
  if (e.a === 'give') return (pl ? 'leur' : 'lui') + ' donne ' + (CH_KW[e.k] || ['?'])[0];
  if (e.a === 'shd') return (pl ? 'leur' : 'lui') + ' donne Bouclier';
  if (e.a === 'mob') return (pl ? 'leur' : 'lui') + ' donne Mobile';
  if (e.a === 'set') return (pl ? 'ils passent' : 'il passe') + ph.slice(ph.indexOf(' passe') + 6);
  if (e.a === 'dbl') return 'double ' + (pl ? 'leur' : 'sa') + ' force';
  const i = ph.indexOf(' ' + T.o); if (i < 0) return ph;
  const v = ph.slice(0, i);
  return (pl ? 'les ' : /^[aeéèiouh]/i.test(v) ? 'l’' : 'le ') + v + ph.slice(i + 1 + T.o.length);
}
const CH_COND = { adj: 's’il a un voisin', behind: 'si tu es mené', first: 'si c’est ta première carte de la manche', center: 's’il est posé sur la case centrale', last: 'à la dernière manche', frz: 's’il est gelé',
  brn: 's’il est brûlé', alone: 's’il n’a aucun voisin',
  big: 's’il a 8 force ou plus', sil: 's’il est réduit au silence', talone: 's’il n’a aucun voisin' };   // v232 : trois conditions sur la cible
const CH_CONDP = { frz: 'sont gelés', brn: 'sont brûlés', big: 'ont 8 force ou plus', sil: 'sont réduits au silence', talone: 'n’ont aucun voisin' };
/* v209 : conditions qui portent sur la cible (les autres portent sur le héros qui agit ou sur ton camp). v232 : la cible, puis la partie, son camp et sa case. */
const CH_TQ = { frz: u => u.frz > 0, brn: u => u.brn > 0,
  big: (u, S, s, j) => chF(S, s, j) >= 8, sil: u => !!u.sil, talone: (u, S, s, j) => !CHN[j].some(n => chHero(S.p[s].b[n])) };
function chText(d) {
  const sp = !d.hero, parts = [];
  Object.keys(d.kw || {}).forEach(k => CH_KW[k] && parts.push(`<b>${CH_KW[k][0]}</b>`));
  const groups = [];
  d.fx.forEach(e => {
    const g = groups.find(x => x.w === e.w), rep = g && e.t && g.t === e.t && e.t !== 'self' && !/^rnd/.test(e.t);
    const plq = e.q && CH_TQ[e.q] && CH_CONDP[e.q] && chTgt(e.t, sp).pl;   // v232 : la condition s'accorde quand elle porte sur plusieurs héros
    const ph = (rep ? chPron(e, chPhrase(e, sp), chTgt(e.t, sp)) : chPhrase(e, sp)) + (!e.q ? '' : ' ' + (plq ? (rep && e.a === 'pow' ? 'à ceux qui ' : 's’ils ') + CH_CONDP[e.q] : CH_COND[e.q]));
    const kq = e.a === 'kill' && !!e.q;   // v232 : après « détruit … s’il … », l’effet suivant sur la même cible ne joue que si elle est encore là : « sinon »
    if (g) { g.l.push((rep && g.kq ? ', sinon ' : ', puis ') + ph); g.t = e.t; g.kq = kq; } else groups.push({ w: e.w, l: [ph], t: e.t, kq });
  });
  const kwTxt = parts.join(', ');
  const fxTxt = groups.map(g => (sp ? '' : `<b>${CH_WHEN[g.w]}</b> : `) + g.l.join('')).join('. ');
  const all = [kwTxt, fxTxt].filter(Boolean).join('. ');
  return all ? all.replace(/^[a-zé]/, x => x.toUpperCase()) + '.' : '';
}

/* v232 : la règle « un pouvoir par carte » se vérifie ici. La forme d'un pouvoir : ses effets (moment, action, cible, multiplicateur,
   condition), sans les nombres, mais avec leur signe (gagner de la force et en retirer sont deux pouvoirs) ; un sort et une « Arrivée »
   comptent pour le même moment. Renvoie les groupes de cartes jouables qui partagent une forme, et les cartes sans pouvoir à elles. */
function chForme(id, alt) {
  const d = chCard(id, alt);
  return d.fx.map(e => [e.w === 'arr' || !d.hero ? 'arr' : e.w, e.a + (e.n < 0 ? '-' : ''), String(e.t).replace(/^rnd\d$/, 'rnd'), e.m ? 'x' + e.m : '', e.q ? '?' + e.q : '', e.k || ''].filter(Boolean).join(' ')).join(';');
}
function chDoublons() {
  const g = {};
  Object.keys(CARDS).filter(id => CARDS[id].rar !== 'T' && (CARDS[id].f === 'neutre' || (typeof PLAYABLE !== 'undefined' && PLAYABLE.includes(CARDS[id].f)))).forEach(id => { const s = chForme(id); (g[s] = g[s] || []).push(id); });
  Object.keys(CHX2).forEach(id => { if (!CARDS[id]) return; const s = chForme(id, 1); (g[s] = g[s] || []).push(id + ' (pouvoir 2)'); });   // v307 : les pouvoirs alternatifs aussi
  return Object.entries(g).filter(([s, l]) => !s || l.length > 1).map(([s, l]) => (s || 'sans pouvoir') + ' : ' + l.join(', '));
}

/* v233 (demande de l'utilisateur) : les 5 armes de l'Armurier. Elles n'existent que par lui (rareté T : jamais dans un deck). */
const CH_ARM = ['marteau', 'clous', 'grappin', 'gantelet', 'chalumeau'];
Object.assign(CHX, { marteau: '1|arr pow adjbest 2;arr shd adjbest', clous: '1|arr pow foes -1', grappin: '1|arr mob adjbest;arr rng adjbest 1',
  gantelet: '1|arr frz face;arr pow adjbest 1', chalumeau: '1|arr brn face 2;arr pow face -1' });
/* v251 (demande de l'utilisateur) : les 6 ballons du Clown Triste (rareté T). Un ballon coûte 1, et 0 si un héros adverse est brûlé (chCost). */
const CH_BAL = ['ballonpetard', 'ballongivre', 'ballonpile', 'ballongonfle', 'balloncalin', 'ballonbrise'];
/* v319 (demande de l'utilisateur) : les cartes générées (qu'on n'a pas dans son deck) : ballons et armes, plus celles à venir. Liste lue à l'exécution. */
const CH_GEN = CH_BAL.concat(CH_ARM), chGen = id => CH_GEN.includes(id);
Object.assign(CHX, { ballonpetard: '1|arr brn face 1', ballongivre: '1|arr frz face', ballonpile: '1|arr chg acc 2',
  ballongonfle: '1|arr pow adjbest 2', balloncalin: '1|arr shd adjbest', ballonbrise: '1|arr pow face -2' });
const chBalFree = (S, pi) => chUnits(S, 1 - pi).some(o => o.u.brn > 0);

/* ---------- Terrains : chaque partie se joue sur un terrain tiré au hasard, avec une règle pour les deux camps ----------
   pow(S, pi, i, u) : force en plus · rng : portée en plus · tile(i) : cases marquées · nrg : énergie en plus par manche ·
   hand : cartes de départ en plus · draw : pioche en plus · mob : héros Mobiles · shd : héros avec Bouclier ·
   spc : sorts moins chers · fin : force gagnée (ou perdue) par chaque héros à chaque fin de manche (sauf la dernière). */
const CH_TERR = {
  toits: { n: 'Toits de Néo-Lutèce', i: 'target', bg: 1, d: 'Tous les héros ont +1 portée.', rng: 1 },
  ruelle: { n: 'Ruelle des Néons', i: 'fist', bg: 2, d: 'Les héros de la rangée du milieu ont +2 force.', tile: i => CHT[i].y === 1, pow: (S, pi, i) => (CHT[i].y === 1 ? 2 : 0) },
  pont: { n: 'Pont suspendu', i: 'burst', bg: 5, d: 'Les héros collés à un accumulateur ont +2 force.', tile: i => Math.min(CHD[i][0], CHD[i][1]) === 1, pow: (S, pi, i) => (Math.min(CHD[i][0], CHD[i][1]) === 1 ? 2 : 0) },
  labo: { n: 'Laboratoire secret', i: 'crown', bg: 8, d: 'Les héros à 5 énergie ou plus ont +3 force.', pow: (S, pi, i, u) => (chCard(u.id).cost >= 5 ? 3 : 0) },
  metro: { n: 'Métro abandonné', i: 'wall', bg: 3, d: 'Les héros à 1 ou 2 énergie ont +2 force.', pow: (S, pi, i, u) => (chCard(u.id).cost <= 2 ? 2 : 0) },
  centrale: { n: 'Centrale électrique', i: 'bolt', bg: 12, d: '+1 énergie à chaque manche, pour les deux camps.', nrg: 1 },
  marche: { n: 'Marché couvert', i: 'coin', bg: 7, d: 'Chaque camp commence avec 2 cartes de plus en main.', hand: 2 },
  antenne: { n: 'Grande Antenne', i: 'wave', bg: 13, d: 'Chaque camp pioche 2 cartes par manche au lieu d’une.', draw: 1 },
  gare: { n: 'Gare de triage', i: 'speed', bg: 4, d: 'Tous les héros sont Mobiles : chacun peut changer de case une fois par manche.', mob: 1 },
  bunker: { n: 'Bunker', i: 'shield', bg: 11, d: 'Les héros arrivent avec un Bouclier.', shd: 1 },
  tempete: { n: 'Tempête magnétique', i: 'volt', bg: 9, d: 'Les sorts coûtent 1 énergie de moins.', spc: 1 },
  raffinerie: { n: 'Raffinerie en feu', i: 'flame', bg: 10, d: 'À la fin de chaque manche (sauf la dernière), chaque héros perd 1 force.', fin: -1 },
  jardin: { n: 'Jardin suspendu', i: 'heart', bg: 6, d: 'À la fin de chaque manche (sauf la dernière), chaque héros gagne 1 force.', fin: 1 },
  stade: { n: 'Stade de Néo-Lutèce', i: 'crown', bg: 7, d: 'Les points se comptent à la fin de chaque manche et s’additionnent.', cum: 1 },   // v233 (demande de l'utilisateur) ; v246 : son image vue de dessus
};
/* ---------- v223 (demande de l'utilisateur) : l'événement de mi-partie ----------
   Au début de la manche CH_EVR, une deuxième règle tombe pour les deux camps, jusqu'à la fin de la partie. Elle est tirée dès le
   début (S.evk, cachée) et ne compte qu'une fois tombée (S.ev). Mêmes clés que les terrains, qui s'ajoutent à celles du terrain,
   plus : hc : héros moins chers · now(S, lead) : ce qui arrive à l'instant où il tombe (lead : avance du camp 0) · no : terrains
   où il ne changerait rien ou annulerait leur règle. */
const CH_EVR = 4;
const chEvTop = (S, pi) => { const P = chPerm(S); let b = null; chUnits(S, pi).forEach(o => { const f = chF(S, pi, o.i, P); if (!b || f > b.f) b = { i: o.i, u: o.u, f }; }); return b; };
const CH_EV = {
  panne: { n: 'Panne de courant', i: 'lock', d: 'Jusqu’à la fin de la partie, chaque camp a 1 énergie de moins à chaque manche.', nrg: -1, no: ['centrale'] },
  surtension: { n: 'Surtension', i: 'volt', d: 'Jusqu’à la fin de la partie, chaque camp a 1 énergie de plus à chaque manche.', nrg: 1 },
  renforts: { n: 'Renforts', i: 'cards', d: 'Chaque camp pioche 2 cartes tout de suite.', now: S => S.p.forEach(p => chDraw(S, p, 2)) },
  debris: { n: 'Pluie de débris', i: 'burst', d: 'Le héros le plus fort de chaque camp perd 3 force.',
    now: S => [0, 1].forEach(pi => { const b = chEvTop(S, pi); if (b) { b.u.f -= 3; chFx(S, pi, b.i, 'dn', chMinus(3)); } }) },
  brouillard: { n: 'Brouillard', i: 'eye', d: 'Jusqu’à la fin de la partie, tous les héros ont −1 portée.', rng: -1, no: ['toits'] },
  projecteurs: { n: 'Projecteurs', i: 'target', d: 'Jusqu’à la fin de la partie, tous les héros ont +1 portée.', rng: 1 },
  canicule: { n: 'Canicule', i: 'flame', d: `À la fin des manches ${CH_EVR} et ${CH_ROUNDS - 1}, chaque héros perd 1 force.`, fin: -1, no: ['jardin'] },
  adrenaline: { n: 'Adrénaline', i: 'heart', d: `À la fin des manches ${CH_EVR} et ${CH_ROUNDS - 1}, chaque héros gagne 1 force.`, fin: 1, no: ['raffinerie'] },
  alerte: { n: 'Alerte générale', i: 'speed', d: 'Tous les héros deviennent Mobiles : chacun peut changer de case une fois par manche.', mob: 1, no: ['gare'],
    now: S => [0, 1].forEach(pi => chUnits(S, pi).forEach(({ u, i }) => { if (!u.kw.mob) { u.kw.mob = 1; chFx(S, pi, i, 'up', 'Mobile'); } })) },
  champ: { n: 'Champ de force', i: 'shield', d: 'Chaque héros en jeu reçoit un Bouclier.', no: ['bunker'],
    now: S => [0, 1].forEach(pi => chUnits(S, pi).forEach(({ u, i }) => { if (!u.shd) { u.kw.shd = 1; u.shd = 1; chFx(S, pi, i, 'up', 'Bouclier'); } })) },
  marche: { n: 'Marché noir', i: 'coin', d: 'Jusqu’à la fin de la partie, les héros coûtent 1 énergie de moins.', hc: 1 },
  sursaut: { n: 'Sursaut', i: 'fist', d: 'Le camp mené gagne 2 énergie pour cette manche. À égalité, les deux.',
    now: (S, lead) => [0, 1].forEach(pi => { if (lead === 0 || (lead > 0) === (pi === 1)) { S.p[pi].nrg += 2; chFx(S, pi, -7, 'up', '+2'); } }) },
};
const chEvKeys = terr => Object.keys(CH_EV).filter(k => !(CH_EV[k].no || []).includes(terr));
/* ---------- v227 (demande de l'utilisateur) : la règle farfelue du défi du jour ----------
   Elle s'ajoute au terrain et à l'événement, pour les deux camps, pendant toute la partie (S.dm). Seulement dans le défi du jour, contre l'IA. */
const CH_DM = {
  braderie: { n: 'Grande braderie', i: 'coin', d: 'Les héros coûtent 2 énergie de moins.', hc: 2, no: ['marche'] },
  turbo: { n: 'Turbo', i: 'bolt', d: '+2 énergie à chaque manche, pour les deux camps.', nrg: 2, no: ['centrale'] },
  deluge: { n: 'Déluge de cartes', i: 'cards', d: 'Chaque camp pioche 3 cartes par manche.', draw: 2, no: ['antenne'] },
  longuevue: { n: 'Longue-vue', i: 'target', d: 'Tous les héros ont +2 portée.', rng: 2, no: ['toits'] },
  serre: { n: 'Serre géante', i: 'heart', d: 'À la fin de chaque manche (sauf la dernière), chaque héros gagne 2 force.', fin: 2, no: ['jardin', 'raffinerie'] },
  usure: { n: 'Usure', i: 'flame', d: 'À la fin de chaque manche (sauf la dernière), chaque héros perd 1 force. Chaque camp a +2 énergie par manche.', fin: -1, nrg: 2, no: ['jardin', 'raffinerie', 'centrale'] },
  remparts: { n: 'Remparts', i: 'shield', d: 'Les héros arrivent avec un Bouclier et sont Mobiles.', shd: 1, mob: 1, no: ['gare', 'bunker'] },
  grimoire: { n: 'Grimoire ouvert', i: 'spiral', d: 'Les sorts coûtent 2 énergie de moins. Chaque camp commence avec 2 cartes de plus.', spc: 2, hand: 2, no: ['tempete', 'marche'] },
  ballet: { n: 'Ballet aérien', i: 'speed', d: 'Tous les héros sont Mobiles et ont +1 portée.', mob: 1, rng: 1, no: ['gare', 'toits'] },
  abondance: { n: 'Abondance', i: 'star', d: 'Chaque camp commence avec 3 cartes de plus et pioche 2 cartes par manche.', hand: 3, draw: 1, no: ['marche', 'antenne'] },
};
const chDm = S => (S && S.dm && Object.prototype.hasOwnProperty.call(CH_DM, S.dm) && CH_DM[S.dm]) || null;
/* La règle en cours : celle du terrain, celle de l'événement une fois tombé et celle du défi du jour (elles s'additionnent). */
const CH_TM = {};
const chT = S => {
  const t = (S && CH_TERR[S.terr]) || {}, e = chE(S), m = chDm(S); if (!e && !m) return t;
  const k = S.terr + '|' + (e ? S.ev : '') + '|' + (m ? S.dm : ''); if (CH_TM[k]) return CH_TM[k];
  const M = Object.assign({}, t);
  ['nrg', 'draw', 'rng', 'fin', 'hc', 'spc', 'hand'].forEach(f => { const v = (t[f] || 0) + ((e || {})[f] || 0) + ((m || {})[f] || 0); if (v) M[f] = v; else delete M[f]; });
  [e, m].forEach(x => { if (x && x.mob) M.mob = 1; if (x && x.cum) M.cum = 1; if (x && x.shd) M.shd = 1; });
  return (CH_TM[k] = M);
};
const chE = S => (S && S.ev && Object.prototype.hasOwnProperty.call(CH_EV, S.ev) && CH_EV[S.ev]) || null;
/* ---------- v172 : Atelier et Armurerie en mode Charge ----------
   Les objets des héros et les artéfacts des chefs agissent dans les parties contre l'IA (histoire, épreuves, patrouille, duels contre l'IA).
   En duel en ligne et à deux, on joue à armes égales : ni objets ni artéfacts. L'IA a les siens, selon son niveau.
   Objets : un effet par famille, qui grandit avec la rareté (C, R, E, L, M, X). Clés :
   f : + force à l'arrivée ; r : + portée ; s : Bouclier à l'arrivée ; g : + force à chaque fin de manche ;
   h : à chaque fin de manche, récupère jusqu'à h force perdue (sans dépasser sa force d'arrivée) ;
   v : Survolté, + v force à l'arrivée puis - 1 à chaque fin de manche jusqu'à épuisement ; b : retrouve son Bouclier à chaque fin de manche ;
   k : mot-clé gagné (mob Mobile, gar Garde, imm Inébranlable, vis Voyance) ; n : + n énergie à ta manche suivante, à son arrivée. */
const CH_IT = {
  force: [{ f: 1 }, { f: 2 }, { f: 2, v: 1 }, { f: 3, v: 1 }, { f: 3, v: 2 }, { f: 4, v: 3 }],
  precision: [{ f: 1 }, { r: 1 }, { r: 1, f: 1 }, { r: 1, f: 2 }, { r: 1, f: 3 }, { r: 2, f: 3 }],
  vitalite: [{ f: 1 }, { g: 1 }, { g: 1, f: 1 }, { g: 1, f: 2 }, { g: 2, f: 1 }, { g: 2, f: 2 }],
  rempart: [{ s: 1 }, { s: 1, f: 1 }, { k: 'gar' }, { k: 'gar', f: 1 }, { k: 'gar', s: 1, f: 1 }, { k: 'gar', s: 1, f: 2 }],
  blindage: [{ s: 1 }, { s: 1, f: 1 }, { s: 1, h: 1, f: 1 }, { s: 1, b: 1 }, { s: 1, b: 1, f: 1 }, { s: 1, b: 1, k: 'imm', f: 1 }],
  soin: [{ h: 1 }, { h: 1, f: 1 }, { h: 2 }, { h: 2, f: 1 }, { h: 3, f: 1 }, { h: 3, f: 2 }],
  survolte: [{ v: 2 }, { v: 3 }, { v: 3, f: 1 }, { v: 4, f: 1 }, { v: 5, f: 1 }, { v: 6, f: 2 }],
  assaut: [{ f: 1 }, { k: 'mob' }, { k: 'mob', f: 1 }, { k: 'mob', f: 2 }, { k: 'mob', f: 2, v: 2 }, { k: 'mob', f: 3, v: 2 }],
  survie: [{ h: 1 }, { s: 1 }, { s: 1, h: 1 }, { s: 1, h: 1, f: 1 }, { s: 1, h: 2, f: 1 }, { s: 1, k: 'imm', h: 2, f: 1 }],
  focus: [{ f: 1 }, { f: 1, v: 1 }, { f: 2, v: 1 }, { k: 'vis', f: 1 }, { k: 'vis', f: 2 }, { k: 'vis', f: 3, v: 1 }],
  mobilite: [{ k: 'mob' }, { k: 'mob', f: 1 }, { k: 'mob', r: 1 }, { k: 'mob', r: 1, f: 1 }, { k: 'mob', r: 1, f: 2 }, { k: 'mob', r: 1, f: 2, v: 2 }],
  talisman: [{ n: 1 }, { n: 1, s: 1 }, { n: 1, s: 1, h: 1 }, { n: 2, s: 1 }, { n: 2, s: 1, f: 1 }, { n: 2, s: 1, k: 'imm', f: 1 }],
  vision: [{ f: 1 }, { k: 'vis' }, { k: 'vis', f: 1 }, { k: 'vis', r: 1 }, { k: 'vis', r: 1, f: 1 }, { k: 'vis', r: 1, f: 2, v: 1 }],
};
const CH_IT_FAM = { force: 'force à l’arrivée', precision: 'portée, puis force', vitalite: 'force gagnée à chaque fin de manche', rempart: 'Bouclier, puis Garde', blindage: 'Bouclier, puis Bouclier retrouvé à chaque fin de manche', soin: 'force perdue récupérée à chaque fin de manche', survolte: 'grosse force à l’arrivée, qui retombe peu à peu', assaut: 'Mobile, puis force', survie: 'Bouclier et force récupérée', focus: 'force, puis Voyance', mobilite: 'Mobile, puis portée et force', talisman: 'énergie en plus à la manche suivante, puis Bouclier', vision: 'Voyance, puis portée et force' };
const chItE = x => (typeof ITEMS !== 'undefined' && ITEMS[x] && CH_IT[ITEMS[x].fam] && CH_IT[ITEMS[x].fam][ITEMS[x].tier]) || {};
/* Effet cumulé des objets d'un héros (liste d'identifiants). */
function chItSum(l) {
  const o = { f: 0, r: 0, s: 0, g: 0, h: 0, v: 0, b: 0, n: 0, k: {} };
  (l || []).forEach(x => { const e = chItE(x); ['f', 'r', 'g', 'h', 'v', 'n'].forEach(c => { o[c] += e[c] || 0; }); if (e.s) o.s = 1; if (e.b) o.b = 1; if (e.k) o.k[e.k] = 1; });
  return o;
}
function chItText(x) {
  const e = typeof x === 'string' ? chItE(x) : x, out = [];
  if (e.k) out.push(`<b>${CH_KW[e.k][0]}</b> (${CH_KW[e.k][1].replace(/\.$/, '')})`);
  if (e.f) out.push(`+${e.f} force à l’arrivée`);
  if (e.v) out.push(`<b>Survolté</b> : +${e.v} force à l’arrivée, puis −1 à chaque fin de manche jusqu’à épuisement`);
  if (e.r) out.push(`+${e.r} portée`);
  if (e.s) out.push('arrive avec un <b>Bouclier</b>');
  if (e.b) out.push('retrouve son Bouclier à chaque fin de manche');
  if (e.g) out.push(`+${e.g} force à chaque fin de manche`);
  if (e.h) out.push(`à chaque fin de manche, récupère jusqu’à ${e.h} force perdue`);
  if (e.n) out.push(`à son arrivée, +${e.n} énergie à ta manche suivante`);
  const s = out.join(' · ');
  return s ? s.charAt(0).toUpperCase() + s.slice(1) + '.' : '';
}
/* Artéfacts : un effet par type, réglé par la rareté (index 0 à 5 = C à X).
   v198 : chaque rareté est plus forte que la précédente (avant, plusieurs raretés avaient le même effet). */
const chEndOf = t => (t > 1 ? `À la fin des manches ${t} à ${CH_ROUNDS}` : 'À la fin de chaque manche'), chStartOf = t => (t > 1 ? `Au début des manches ${t} à ${CH_ROUNDS}` : 'Au début de chaque manche');
const CH_ART = {
  couronne: { n: [[1, 1], [2, 1], [2, 2], [3, 2], [3, 3], [4, 4]], d: (n, r, j) => { const [g, d] = CH_ART.couronne.n[j], c = k => `${k} charge${k > 1 ? 's' : ''}`;
    return g === d ? `Tes deux accumulateurs commencent la partie à ${c(g)} chacun.` : `Ton accumulateur de gauche commence la partie à ${c(g)}, celui de droite à ${c(d)}.`; } },
  egide: { n: [1, 2, 3, 4, 5, 6], d: n => `${n > 1 ? `Tes ${n} premiers héros arrivent` : 'Ton premier héros arrive'} avec un Bouclier.` },
  amulette: { n: [1, 1, 2, 2, 3, 3], t: [3, 2, 2, 1, 2, 1], d: (n, r, j) => `${chEndOf(CH_ART.amulette.t[j])}, ${n > 1 ? `tes ${n} héros les plus faibles gagnent` : 'ton héros le plus faible gagne'} +1 force.` },
  grimoire: { d: (n, r) => { const [s, t] = ARTS.grimoire.v[r]; return [s ? `Tu commences avec ${s > 1 ? s + ' cartes' : 'une carte'} de plus en main` : '', t ? `${s ? 'tu' : 'Tu'} pioches une carte de plus au début de la manche ${t}` : ''].filter(Boolean).join(', et ') + '.'; } },
  orbe: { n: [1, 1, 1, 2, 2, 3], t: [3, 2, 1, 2, 1, 1], d: (n, r, j) => `${chEndOf(CH_ART.orbe.t[j])}, un héros adverse au hasard perd ${n} force.` },
  /* n : coût à partir duquel une carte coûte 1 de moins ; m : à partir duquel elle coûte 2 de moins (0 : jamais). */
  cape: { n: [6, 5, 4, 4, 3, 3], m: [0, 0, 0, 6, 6, 5], d: (n, r, j) => { const m = CH_ART.cape.m[j];
    return `Tes cartes à ${n} énergie ou plus coûtent 1 énergie de moins${m ? `, et celles à ${m} ou plus 2 de moins` : ''}.`; } },
  etendard: { n: [2, 3, 4, 6, 99, 99], d: (n, r, j) => `${n >= 99 ? 'Tous tes héros arrivent' : `Tes ${n} premiers héros arrivent`} avec +${j === 5 ? 2 : 1} force.` },
  gantelet: { n: [1, 2, 4, 6, 6, 6], d: (n, r, j) => `+1 énergie ${n >= 6 ? 'à chaque manche' : n > 1 ? `à chacune de tes ${n} premières manches` : 'à ta première manche'}${j >= 4 ? `, et +${j - 3} de plus à la première` : ''}.` },
  sablier: { n: [1, 1, 2, 2, 3, 3], t: [3, 2, 3, 2, 3, 2], d: (n, r, j) => `${chStartOf(CH_ART.sablier.t[j])}, ${n > 1 ? `${n} de tes héros au hasard gagnent` : 'un de tes héros au hasard gagne'} un Bouclier.` },
};
const chArtJ = r => Math.max(0, RAR_ORD.indexOf(r));
const chArtText = (a, r) => { const A = CH_ART[a], j = chArtJ(r); return A ? A.d(A.n ? A.n[j] : 0, r, j) : ''; };
/* Les textes de l'Atelier, de l'Armurerie et des fiches de héros décrivent maintenant les effets en mode Charge. */
if (typeof ITEMS !== 'undefined') {
  itemText = x => chItText(x);
  for (const f in IT_FAM) if (CH_IT_FAM[f]) IT_FAM[f].d = CH_IT_FAM[f].charAt(0).toUpperCase() + CH_IT_FAM[f].slice(1) + '.';
}
if (typeof ARTS !== 'undefined') {
  for (const a in ARTS) if (CH_ART[a]) ARTS[a].d = r => chArtText(a, r);
  if (typeof ART_FX !== 'undefined') for (const c in ART_FX) delete ART_FX[c];
}
/* Bonus de faction en mode Charge : un deck qui compte au moins FB_MIN cartes de la faction de son chef reçoit le bonus de cette faction.
   Il ne dépend que du deck : il vaut dans toutes les parties, en ligne comprise. */
const CH_FB = {
  foudre: 'Tes 4 premiers héros arrivent avec +1 force.',
  acier: 'Ton premier héros de chaque manche arrive avec un Bouclier et +1 force.',
  psy: 'Tu commences avec une carte de plus en main.',
  neon: '+1 énergie à chacune de tes trois premières manches.',   // v228 : deux manches seulement, le Syndicat Néon gagnait 33 % de ses parties
  brasier: 'Tes héros à 3 énergie ou plus arrivent avec +1 force.',   // v215 : à 4 ou plus, Brasier restait sous les 40 %
  givre: 'Tes deux accumulateurs commencent la partie à 1 charge chacun.',   // v228 : à 2, le Front Polaire gagnait 76 % de ses parties
  meute: 'Tes héros à 2 énergie ou moins arrivent avec +1 force.',
  celeste: 'À la fin des manches 1, 3 et 5, ton héros le plus faible gagne +1 force.',   // v215 : à chaque manche, Céleste gagnait 65 à 70 % de ses parties
};
if (typeof FBONUS !== 'undefined') for (const f in CH_FB) if (FBONUS[f]) FBONUS[f].d = CH_FB[f];
const chFbOf = (fac, deck) => (CH_FB[fac] && typeof FB_MIN !== 'undefined' && deck.filter(id => CARDS[id] && CARDS[id].f === fac).length >= FB_MIN ? fac : '');
/* Force en plus à l'arrivée d'un héros, selon le bonus de faction (n : rang du héros parmi ceux joués depuis la main). */
const chFbF = (p, id, n) => { const c = chCard(id); return p.fb === 'foudre' && n <= 4 ? 1 : p.fb === 'brasier' && c.cost >= 3 ? 1 : p.fb === 'meute' && c.cost <= 2 ? 1 : 0; };
/* Artéfact d'un camp : { a, j } (type, rareté 0 à 5) ou null. */
const chAc = p => { if (!p || !p.art) return null; const [a, r] = p.art.split(':'); return CH_ART[a] ? { a, r, j: chArtJ(r) } : null; };
/* Début de partie : accumulateurs, main, énergie de la 1re manche. */
function chArtStart(S, p) {
  if (p.fb === 'psy') chDraw(S, p, 1);
  if (p.fb === 'neon') p.nrg += 1;
  if (p.fb === 'givre') { p.acc[0] += 1; p.acc[1] += 1; }
  if (p.a0 > 0) { p.acc[0] += p.a0; p.acc[1] += p.a0; }   // v215 : avance des hauts paliers du duel contre l'IA
  const I = chImpOf(p);
  if (I.reacteur) p.nrg += 1;
  if (I.batterie) { p.acc[0] += 1; p.acc[1] += 1; }
  if (I.sacoche) chDraw(S, p, 1);
  const A = chAc(p); if (!A) return;
  if (A.a === 'couronne') { const n = CH_ART.couronne.n[A.j]; p.acc[0] += n[0]; p.acc[1] += n[1]; }
  if (A.a === 'grimoire') { const s = ARTS.grimoire.v[A.r][0]; if (s) chDraw(S, p, s); }
  if (A.a === 'gantelet') p.nrg += 1 + Math.max(0, A.j - 3);
}
/* Début de chaque manche (à partir de la 2e) : énergie, pioche, Boucliers. */
function chArtRound(S, pi) {
  const p = S.p[pi], A = chAc(p); p.rh = 0;
  if (p.fb === 'neon' && (S.r === 2 || S.r === 3)) p.nrg += 1;
  if (chImpOf(p).escorte && S.r === 2) chDraw(S, p, 1);
  if (!A) return;
  if (A.a === 'gantelet' && S.r <= CH_ART.gantelet.n[A.j]) p.nrg += 1;
  if (A.a === 'grimoire' && ARTS.grimoire.v[A.r][1] === S.r) chDraw(S, p, 1);
  if (A.a === 'sablier' && S.r >= CH_ART.sablier.t[A.j]) {
    const l = chUnits(S, pi).filter(o => !o.u.shd);
    for (let k = 0; k < CH_ART.sablier.n[A.j] && l.length; k++) { const o = l.splice(chRi(S, l.length), 1)[0]; o.u.shd = 1; chFx(S, pi, o.i, 'up', 'Bouclier'); }
  }
}
/* À chaque fin de manche : objets (croissance, récupération, Survolté, Bouclier retrouvé), puis artéfacts (Amulette, Orbe). */
function chGearCharge(S) {
  [0, 1].forEach(pi => chUnits(S, pi).forEach(({ u, i }) => {
    const e = u.it; if (!e) return;
    if (e.g && !(u.frz > 0)) { u.f += e.g; chFx(S, pi, i, 'up', '+' + e.g); }
    if (e.h && u.f < u.fa && !(u.frz > 0)) { const n = Math.min(e.h, u.fa - u.f); u.f += n; chFx(S, pi, i, 'up', '+' + n); }
    if (u.sv > 0) { u.sv--; u.f--; chFx(S, pi, i, 'dn', '−1'); }   // v194 : la force peut passer en négatif
    if (e.b && !u.shd) u.shd = 1;
  }));
  [0, 1].forEach(pi => chImpRound(S, pi));
  [0, 1].forEach(pi => { if (S.p[pi].fb === 'celeste' && S.r % 2 === 1) { const o = chUnits(S, pi).sort((x, y) => x.u.f - y.u.f || x.i - y.i)[0]; if (o) { o.u.f++; chFx(S, pi, o.i, 'up', '+1'); } } });
  [0, 1].forEach(pi => {
    const A = chAc(S.p[pi]); if (!A) return;
    if (A.a === 'amulette' && S.r >= CH_ART.amulette.t[A.j]) chUnits(S, pi).sort((x, y) => x.u.f - y.u.f || x.i - y.i).slice(0, CH_ART.amulette.n[A.j]).forEach(o => { o.u.f++; chFx(S, pi, o.i, 'up', '+1'); });
    if (A.a === 'orbe' && S.r >= CH_ART.orbe.t[A.j]) {
      const l = chUnits(S, 1 - pi); if (!l.length) return;
      const o = l[chRi(S, l.length)], n = CH_ART.orbe.n[A.j];
      o.u.f -= n; chFx(S, 1 - pi, o.i, 'dn', chMinus(n));   // v221 : le Bouclier n'arrête pas un malus
    }
  });
}
/* Un héros joué depuis la main : ses objets et l'artéfact de son chef (Étendard, Égide). Renvoie le bonus de force (pour l'aperçu en main). */
function chGearArrive(S, pi, u) {
  const p = S.p[pi], e = p.eq && p.eq[u.id] ? chItSum(p.eq[u.id]) : null, A = chAc(p);
  p.hn = (p.hn || 0) + 1; p.rh = (p.rh || 0) + 1;
  let f = chFbF(p, u.id, p.hn);
  if (p.fb === 'acier' && p.rh === 1) { u.kw.shd = 1; u.shd = 1; f += 1; }   // v222 : +1 force, en échange du Bouclier qui n'arrête plus que les destructions
  f += chImpF(p, u.id, p.hn);
  { const I = chImpOf(p), c = chCard(u.id).cost; if ((I.blindage && p.rh === 1) || (I.egide && p.hn <= 2) || (I.champ && c >= 4)) { u.kw.shd = 1; u.shd = 1; } }
  if (e) u.eqn = p.eq[u.id].length;
  if (e) {
    f += e.f + e.v; u.rb += e.r; if (e.s) { u.kw.shd = 1; u.shd = 1; } Object.assign(u.kw, e.k);
    if (e.v) u.sv = e.v;
    if (e.n) p.nx += e.n;
    if (e.g || e.h || e.b) u.it = { g: e.g, h: e.h, b: e.b };
  }
  if (A && A.a === 'etendard' && p.hn <= CH_ART.etendard.n[A.j]) f += A.j === 5 ? 2 : 1;
  if (A && A.a === 'egide' && p.hn <= CH_ART.egide.n[A.j]) { u.kw.shd = 1; u.shd = 1; }
  if (f) u.f += f;
  u.fa = u.f;
  return f;
}
/* Bonus de force qu'aurait ce héros en arrivant maintenant (main, aperçu). */
function chGearF(S, pi, id) {
  const p = S.p[pi]; if (!chCard(id).hero) return 0;
  const e = p.eq && p.eq[id] ? chItSum(p.eq[id]) : null, A = chAc(p), hn = (p.hn || 0) + 1;
  return chFbF(p, id, hn) + (p.fb === 'acier' && !(p.rh || 0) ? 1 : 0) + chImpF(p, id, hn) + (e ? e.f + e.v : 0) + (A && A.a === 'etendard' && hn <= CH_ART.etendard.n[A.j] ? (A.j === 5 ? 2 : 1) : 0);
}
/* v177 : les implants de la patrouille en mode Charge (textes : IMPLANTS dans patrol.js, champ ch). Ils ne servent qu'au joueur en patrouille. */
const CH_IMP = {
  reacteur: 'Énergie +1 à la première manche.',
  batterie: 'Tu commences la partie avec 1 charge sur chaque accumulateur.',
  turbo: 'Tes héros qui coûtent 3 ou moins arrivent avec +1 force.',
  blindage: 'Ton premier héros de chaque manche arrive avec Bouclier.',
  adrenaline: 'Tes deux premiers héros de la partie arrivent avec +2 force.',
  nanobots: 'À la fin de chaque manche (sauf la dernière), tes héros affaiblis récupèrent 1 force.',
  tourelle: 'À la fin de chaque manche (sauf la dernière), −1 force à un héros adverse au hasard.',
  egide: 'Tes deux premiers héros de la partie arrivent avec Bouclier.',
  sacoche: 'Tu commences la partie avec une carte de plus.',
  escorte: 'Tu pioches une carte de plus à la 2e manche.',
  braise: 'À la fin de chaque manche (sauf la dernière), brûle un héros adverse au hasard.',
  noyau: 'À la fin de l’avant-dernière manche, gèle un héros adverse au hasard pendant la dernière (il ne gagne plus de force et ses effets sont bloqués).',
  champ: 'Tes héros qui coûtent 4 ou plus arrivent avec Bouclier.',
  fureur: 'À la fin de chaque manche (sauf la dernière), +1 force à un de tes héros au hasard.',
  sangfroid: 'Après une victoire, ta patrouille perd moitié moins de PV.',
  aimant: 'À la fin de chaque manche (sauf la dernière), +1 charge pour toi sur un accumulateur au hasard.',
};
/* Implants d'un camp : { id: nombre d'exemplaires }. */
const chImpOf = p => { const o = {}; (p && p.imp || []).forEach(x => { if (CH_IMP[x]) o[x] = (o[x] || 0) + 1; }); return o; };
/* Force en plus à l'arrivée : implants (Turbo, Adrénaline) et entraînement de patrouille (+1 force par séance, 5 niveaux chacune). */
function chImpF(p, id, hn) {
  const I = chImpOf(p), c = chCard(id); if (!c.hero) return 0;
  return (I.turbo && c.cost <= 3 ? I.turbo : 0) + (I.adrenaline && hn <= 2 ? 2 * I.adrenaline : 0) + Math.floor(((p.tr || {})[id] || 0) / 5);
}
/* Fin de manche (sauf la dernière) : Nanobots, Tourelle, Braise, Noyau de givre, Fureur, Aimant. */
function chImpRound(S, pi) {
  const I = chImpOf(S.p[pi]); if (!Object.keys(I).length) return;
  const foes = () => chUnits(S, 1 - pi);
  if (I.nanobots) chUnits(S, pi).forEach(({ u, i }) => { if (u.f < u.fa) { u.f++; chFx(S, pi, i, 'up', '+1'); } });
  for (let k = 0; k < (I.tourelle || 0); k++) { const l = foes(); if (!l.length) break; const o = l[chRi(S, l.length)]; o.u.f = (o.u.f - 1); chFx(S, 1 - pi, o.i, 'dn', '−1'); }   // v221 : le Bouclier n'arrête pas un malus
  for (let k = 0; k < (I.braise || 0); k++) { const l = foes(); if (!l.length) break; const o = l[chRi(S, l.length)]; o.u.brn++; chFx(S, 1 - pi, o.i, 'brn', 'Brûlure'); }
  if (I.noyau && S.r === CH_ROUNDS - 1) { const l = foes().filter(o => !(o.u.frz > 0)); for (let k = 0; k < I.noyau && l.length; k++) { const o = l.splice(chRi(S, l.length), 1)[0]; o.u.frz = 2; chFx(S, 1 - pi, o.i, 'frz', 'Gelé'); } }
  for (let k = 0; k < (I.fureur || 0); k++) { const l = chUnits(S, pi); if (!l.length) break; const o = l[chRi(S, l.length)]; o.u.f++; chFx(S, pi, o.i, 'up', '+1'); }
  for (let k = 0; k < (I.aimant || 0); k++) { const a = chRi(S, CH_NA); S.p[pi].acc[a]++; chFx(S, pi, -1 - a, 'chg', '+1'); }
}
/* ---------- v171 : fond et ambiance animée propres à chaque terrain ----------
   Un calque fixe (#chamb) derrière le jeu : ciel du terrain, voile coloré et particules animées (pluie, braises, bulles…).
   Il n'est pas redessiné à chaque coup : l'animation continue sans à-coup. ac : couleur du terrain (éclairs, bannière). */
const CH_AMB = {
  toits: { ac: '#ffb36a', t: ['rgba(30,10,30,.40)', 'rgba(14,10,24,.84)'], l: [['tw', { c: 'rgba(255,250,230,A)', n: 26, w: 300, h: 220, r: 1.4, a: .9, d: 3.2 }], ['tw', { c: 'rgba(255,250,230,A)', n: 18, w: 240, h: 260, r: 1.1, a: .8, d: 4.6, s: 7 }], ['drift', { c: 'rgba(255,215,200,A)', n: 5, w: 700, h: 300, r: [90, 18], a: .12, d: 70, dx: -700 }], ['glow', { g: [[12, 80, 3, 'rgba(255,60,60,.9)'], [63, 72, 2.4, 'rgba(255,60,60,.9)'], [88, 84, 3, 'rgba(255,60,60,.9)']], k: 'blink', d: 1.8 }]] },
  ruelle: { ac: '#ff4fd8', t: ['rgba(30,8,50,.38)', 'rgba(12,6,26,.86)'], l: [['glow', { g: [[6, 34, 48, 'rgba(255,60,200,.30)'], [94, 62, 48, 'rgba(60,230,255,.26)']], k: 'flick', d: 5 }], ['fall', { c: 'rgba(170,215,255,A)', n: 22, w: 220, h: 180, r: [.9, 10], a: .55, d: .7 }], ['fall', { c: 'rgba(170,215,255,A)', n: 16, w: 160, h: 140, r: [.7, 7], a: .35, d: 1, s: 5 }]] },
  pont: { ac: '#ffd76a', t: ['rgba(40,12,30,.40)', 'rgba(16,8,20,.86)'], l: [['tw', { c: 'rgba(255,214,110,A)', n: 8, w: 260, h: 400, r: 1.8, a: .85, d: 2.4 }], ['drift', { c: 'rgba(235,225,255,A)', n: 4, w: 800, h: 300, r: [220, 40], a: .13, d: 45, dx: -800 }], ['drift', { c: 'rgba(235,225,255,A)', n: 3, w: 600, h: 240, r: [180, 30], a: .1, d: 30, dx: 600, s: 9 }]] },
  labo: { ac: '#5dffb0', t: ['rgba(6,30,30,.40)', 'rgba(6,14,20,.86)'], l: [['glow', { g: [[50, 104, 80, 'rgba(60,255,170,.22)']], k: 'pulse', d: 4 }], ['rise', { c: 'rgba(120,255,190,A)', n: 12, w: 200, h: 240, r: 3.4, a: .45, d: 7, o: 1 }], ['rise', { c: 'rgba(120,255,190,A)', n: 16, w: 150, h: 200, r: 1.6, a: .5, d: 5, s: 4 }]] },
  metro: { ac: '#ffcf8a', t: ['rgba(30,6,10,.42)', 'rgba(10,4,8,.88)'], l: [['glow', { g: [[50, -6, 80, 'rgba(255,240,200,.18)']], k: 'flick', d: 6 }], ['train', { c: 'rgba(255,230,160,.20)', y: 60, d: 9 }], ['drift', { c: 'rgba(255,200,180,A)', n: 14, w: 260, h: 200, r: 1.2, a: .4, d: 22, dx: -260 }]] },
  centrale: { ac: '#ffe14a', t: ['rgba(10,4,22,.42)', 'rgba(6,4,14,.86)'], l: [['glow', { g: [[50, 50, 90, 'rgba(160,90,255,.16)']], ctr: 1, k: 'pulse', d: 2.6 }], ['flash', { c: 'rgba(255,240,150,1)', o: .2, d: 5 }], ['rise', { c: 'rgba(255,225,90,A)', n: 10, w: 200, h: 220, r: 1.6, a: .85, d: 3, dx: 200 }], ['rise', { c: 'rgba(255,225,90,A)', n: 8, w: 140, h: 180, r: 1.2, a: .7, d: 2.2, dx: -140, s: 3 }]] },
  marche: { ac: '#ffb347', t: ['rgba(40,20,8,.46)', 'rgba(18,10,6,.86)'], l: [['glow', { g: [[15, 16, 20, 'rgba(255,170,60,.32)'], [50, 10, 22, 'rgba(255,170,60,.30)'], [85, 18, 20, 'rgba(255,170,60,.32)']], k: 'pulse', d: 3.4 }], ['rise', { c: 'rgba(255,230,170,A)', n: 14, w: 240, h: 260, r: 1.8, a: .55, d: 16, dx: 240 }]] },
  antenne: { ac: '#6ef3ff', t: ['rgba(4,24,34,.40)', 'rgba(4,10,18,.86)'], l: [['rings', { c: 'rgba(110,243,255,.55)', ctr: 1, n: 3, d: 4.5 }], ['tw', { c: 'rgba(110,243,255,A)', n: 10, w: 260, h: 260, r: 1.3, a: .75, d: 2 }]] },
  gare: { ac: '#8fd0ff', t: ['rgba(8,18,40,.46)', 'rgba(6,10,24,.86)'], l: [['glow', { g: [[5, 30, 4, 'rgba(255,60,60,.8)']], k: 'blink', d: 2 }], ['glow', { g: [[95, 30, 4, 'rgba(80,255,120,.75)']], k: 'blink', d: 2, s: 1 }], ['drift', { c: 'rgba(220,240,255,A)', n: 10, w: 320, h: 160, r: [26, .9], a: .38, d: .9, dx: -320 }], ['drift', { c: 'rgba(220,240,255,A)', n: 8, w: 260, h: 120, r: [18, .7], a: .22, d: 1.4, dx: -260, s: 6 }]] },
  bunker: { ac: '#ff5a4a', t: ['rgba(16,16,20,.48)', 'rgba(8,8,12,.88)'], l: [['alarm', { c: 'rgba(255,40,40,.42)', d: 2.8 }], ['fall', { c: 'rgba(220,220,230,A)', n: 12, w: 220, h: 240, r: 1.1, a: .4, d: 14 }]] },
  tempete: { ac: '#c78bff', t: ['rgba(20,6,40,.40)', 'rgba(8,4,20,.86)'], l: [['flash', { c: 'rgba(200,140,255,1)', o: .26, d: 4.2 }], ['flash', { c: 'rgba(170,200,255,1)', o: .16, d: 6.8, s: 2 }], ['fall', { c: 'rgba(210,170,255,A)', n: 14, w: 200, h: 200, r: [1, 6], a: .5, d: 1.1, dx: -200 }]] },
  raffinerie: { ac: '#ff7a2f', t: ['rgba(40,10,4,.38)', 'rgba(16,6,4,.86)'], l: [['glow', { g: [[50, 108, 120, 'rgba(255,90,30,.38)']], k: 'flick', d: 1.6 }], ['drift', { c: 'rgba(50,34,34,A)', n: 4, w: 600, h: 300, r: [160, 60], a: .4, d: 40, dx: -600 }], ['rise', { c: 'rgba(255,150,50,A)', n: 14, w: 200, h: 220, r: 1.8, a: .9, d: 4, dx: 200 }], ['rise', { c: 'rgba(255,220,120,A)', n: 10, w: 150, h: 170, r: 1.2, a: .8, d: 2.8, dx: -150, s: 8 }]] },
  jardin: { ac: '#9dff7a', t: ['rgba(8,26,10,.40)', 'rgba(6,14,8,.86)'], l: [['glow', { g: [[72, 8, 70, 'rgba(255,250,200,.18)']], k: 'pulse', d: 6 }], ['fall', { c: 'rgba(255,170,210,A)', n: 9, w: 240, h: 260, r: [3, 2], a: .75, d: 9, dx: 240 }], ['fall', { c: 'rgba(150,230,120,A)', n: 9, w: 200, h: 240, r: [3.2, 1.8], a: .65, d: 12, dx: -200, s: 3 }]] },
};
const CH_AMB0 = { ac: '#ffd21f', t: ['rgba(14,12,26,.55)', 'rgba(14,12,26,.88)'], l: [['tw', { c: 'rgba(255,250,230,A)', n: 20, w: 280, h: 240, r: 1.2, a: .8, d: 3.6 }]] };
/* Un champ de points tirés au hasard (toujours les mêmes pour un terrain) dans une tuile de w × h qui se répète. */
function chDots(o, seed) {
  let s = seed % 2147483646 + 1; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const [rx, ry] = Array.isArray(o.r) ? o.r : [o.r, o.r], g = [];
  for (let k = 0; k < o.n; k++) {
    const x = Math.round(R() * o.w), y = Math.round(R() * o.h), a = (o.a * (.45 + R() * .55)).toFixed(2), m = .6 + R() * .7, c = o.c.replace('A', a);
    g.push(`radial-gradient(${(rx * m).toFixed(1)}px ${(ry * m).toFixed(1)}px at ${x}px ${y}px, ${o.o ? `transparent 50%, ${c} 72%, transparent` : `${c}, ${c} 35%, transparent`})`);
  }
  return g.join(',');
}
function chAmbLayer([k, o], n, key) {
  const seed = [...key].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 7) + n * 977 + (o.s || 0) * 131, del = o.s ? `animation-delay:-${o.s}s;` : '';
  if (k === 'fall' || k === 'rise' || k === 'drift' || k === 'tw') {
    const dx = o.dx || 0, ext = Math.abs(dx) + 4, st = `background-image:${chDots(o, seed)};background-size:${o.w}px ${o.h}px;animation-duration:${o.d}s;${del}`;
    if (k === 'tw') return `<i class="tw" style="inset:0;${st}"></i>`;
    if (k === 'drift') return `<i class="mv" style="top:0;bottom:0;left:${dx > 0 ? -ext : 0}px;right:${dx < 0 ? -ext : 0}px;--mx:${dx}px;--my:0px;${st}"></i>`;
    const dy = k === 'fall' ? o.h : -o.h;
    return `<i class="mv" style="top:${k === 'fall' ? -o.h : 0}px;bottom:${k === 'rise' ? -o.h : 0}px;left:${dx > 0 ? -ext : 0}px;right:${dx < 0 ? -ext : 0}px;--mx:${dx}px;--my:${dy}px;${st}"></i>`;
  }
  // v187 : ctr : l'effet part du centre du plateau (--bx / --by, posés par chAmbCenter), pas d'un point fixe de l'écran.
  const at = (x, y) => o.ctr ? 'left:var(--bx,50%);top:var(--by,50%);' : `left:${x}%;top:${y}%;`;
  if (k === 'glow') return o.g.map(([x, y, sz, c]) => `<i class="gl ${o.k}" style="${at(x, y)}width:${sz}vmax;height:${sz}vmax;background:radial-gradient(closest-side,${c},transparent);animation-duration:${o.d}s;${del}"></i>`).join('');
  if (k === 'flash') return `<i class="fl" style="inset:0;background:${o.c};--o2:${o.o};animation-duration:${o.d}s;${del}"></i>`;
  if (k === 'alarm') return `<i class="al" style="inset:0;box-shadow:inset 0 0 90px 24px ${o.c};animation-duration:${o.d}s"></i>`;
  if (k === 'train') return `<i class="tr" style="left:0;right:0;top:${o.y}%;height:16%;background:linear-gradient(90deg,transparent,${o.c} 30%,${o.c} 70%,transparent);animation-duration:${o.d}s"></i>`;
  if (k === 'rings') return Array.from({ length: o.n }, (_, r) => `<i class="rg" style="${at(o.x, o.y)}border-color:${o.c};animation-duration:${o.d}s;animation-delay:-${(o.d * r / o.n).toFixed(2)}s"></i>`).join('');
  return '';
}
/* Pose (ou met à jour) le calque du terrain derrière l'écran de jeu. */
/* v187 : le centre du plateau (entre les deux camps), en px dans le calque du terrain : les effets du terrain en partent. */
function chAmbCenter() {
  const a = document.getElementById('chamb'), c = CUR === 'charge' && SCREEN.querySelector('.ch-cen'); if (!a || !c) return;
  const ra = a.getBoundingClientRect(), rc = c.getBoundingClientRect(); if (!rc.width && !rc.height) return;
  a.style.setProperty('--bx', Math.round(rc.left + rc.width / 2 - ra.left) + 'px'); a.style.setProperty('--by', Math.round(rc.top + rc.height / 2 - ra.top) + 'px');
}
addEventListener('resize', () => setTimeout(chAmbCenter, 60));
/* v235 : fonds dessinés par l'utilisateur, illus/terrains/<terrain>-l.jpg (paysage) ou -p.jpg (portrait) ; sinon l'autre sens. */
const CH_TIMG = { toits: 'lp', ruelle: 'lp', pont: 'lp', labo: 'lp', metro: 'lp', centrale: 'lp', marche: 'lp', antenne: 'lp', gare: 'lp', bunker: 'lp', tempete: 'lp', raffinerie: 'lp', jardin: 'lp', stade: 'lp' };
const CH_TLEFT = {};   // v237 : terrains dont l'image paysage est la verticale prolongée à droite → calée à gauche, sous le plateau (ex. toits: 1)
const CH_TIMG_V = { 'toits-p': 3, 'toits-l': 3, 'ruelle-p': 2, 'ruelle-l': 2, 'pont-p': 2, 'pont-l': 2, 'labo-p': 3, 'labo-l': 3, 'metro-p': 2, 'metro-l': 2, 'centrale-p': 2, 'centrale-l': 2, 'marche-p': 2, 'marche-l': 2, 'antenne-p': 2, 'antenne-l': 2, 'gare-p': 2, 'gare-l': 2, 'bunker-p': 2, 'bunker-l': 2, 'jardin-p': 2, 'jardin-l': 2, 'raffinerie-p': 2, 'raffinerie-l': 2, 'tempete-l': 2 };   // v237 : image remplacée (vue de dessus) → nouveau numéro, pour ne pas garder l'ancienne en cache
function chTerrImg(k) { const o = CH_TIMG[k]; if (!o) return ''; const w = innerWidth > innerHeight ? 'l' : 'p', f = `${k}-${o.includes(w) ? w : o[0]}`; return `illus/terrains/${f}.jpg${CH_TIMG_V[f] ? '?' + CH_TIMG_V[f] : ''}`; }
function chAmb(S) {
  const app = document.getElementById('app'); if (!app || !S) return;
  setTimeout(chAmbCenter, 0);
  const A = CH_AMB[S.terr] || CH_AMB0, T = chT(S), hot = T.last2 && S.r === CH_ROUNDS, img = chTerrImg(S.terr), key = S.terr + (hot ? '!' : '') + img;
  let el = document.getElementById('chamb');
  if (el && el.dataset.k === key) return;
  if (!el) { el = document.createElement('div'); el.id = 'chamb'; el.setAttribute('aria-hidden', 'true'); app.insertBefore(el, app.firstChild); }
  const sky = img || (T.bg && typeof skyline === 'function' ? skyline(T.bg) : '');
  el.dataset.k = key; el.className = hot ? 'hot' : '';
  el.style.cssText = `--ac:${A.ac};${sky ? `--sky:url('${sky}');` : ''}${img && CH_TLEFT[S.terr] && /-l\.jpg/.test(img) ? '--skx:0%;' : ''}`;
  el.innerHTML = `<b style="background:linear-gradient(${img ? 'rgba(14,12,26,.12),rgba(14,12,26,.5)' : A.t[0] + ',' + A.t[1]})"></b>` + A.l.map((l, n) => chAmbLayer(l, n, S.terr || 'x')).join('');
}
const chAmbOff = () => { const el = document.getElementById('chamb'); if (el) el.remove(); };
/* Le terrain agit (énergie, pioche, force, charge double) : un éclair à sa couleur traverse le fond. */
function chAmbBurst() {
  const el = document.getElementById('chamb'); if (!el) return;
  el.classList.remove('ambhit'); void el.offsetWidth; el.classList.add('ambhit');   // v265 : « burst » était déjà la bulle BOUM (132 px) : le fond rétrécissait
  clearTimeout(chAmbBurst.t); chAmbBurst.t = setTimeout(() => el.classList.remove('ambhit'), 1200);
}
/* Début de partie : le terrain s'annonce en grand, puis s'efface. */
function chTerrBanner(S) {
  const T = chT(S); if (!T.n) return;
  document.querySelectorAll('.ch-tban').forEach(x => x.remove());
  const A = CH_AMB[S.terr] || CH_AMB0, b = document.createElement('div');
  b.className = 'ch-tban'; b.setAttribute('role', 'status'); b.style.setProperty('--ac', A.ac);
  b.innerHTML = `<i>${icon(T.i || 'star')}</i><span><small>Terrain</small><b>${esc(T.n)}</b><em>${esc(T.d)}</em></span>`;
  document.body.appendChild(b); setTimeout(() => b.remove(), 3300);
  chAmbBurst();
}

/* ---------- État d'une partie ---------- */
let CH = null, CHU = { sel: -1, mv: -1, info: null, busy: 0 };
const chRnd = S => ((S.seed = (S.seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
const chRi = (S, n) => Math.floor(chRnd(S) * n);
const chClone = S => { const C = JSON.parse(JSON.stringify(S)); C.fx = []; C.sim = 1; return C; };
const chHero = u => !!u && !u.sp;
/* v188 : un sort d'attaque vise l'adversaire (ses héros, ses accumulateurs, sa main ou son deck) : il se pose dans le camp adverse.
   Les autres sorts (défense, soin, énergie, pioche…) se posent dans ton camp. Dans les deux cas, sur n'importe quelle case. */
const CH_FOE_T = /^(face|faceN|row|foes|strong|weak|rnd\d?|burning|frozen|accE|accEs|foe)$/;
const chSpFoe = id => { const d = chCard(id); return !d.hero && d.fx.some(e => CH_FOE_T.test(e.t || '') || e.a === 'thf' || e.a === 'pick'); };
const chSpls = (S, s, i) => (S.p[s].spl || []).filter(x => x.t === i);   // les sorts posés sur la case i du camp s
/* v193 (règle de l'utilisateur) : chaque sort a un RAYON D'ACTION autour de sa case, écrit sur sa carte et montré pendant l'aperçu
   (v190 : une portée, trop grande : 2 couvrait presque tout le camp). Rayon 0 : un sort qui vise un seul héros touche celui de sa case,
   et rien si elle est vide. Rayon 1 : un sort de zone touche sa case et les cases qui la touchent, et l'accumulateur qui la borde.
   Un sort de ligne agit sur toute la rangée de sa case (L) ; v203 (règle de l'utilisateur : pas de rayon infini) : un sort qui vise
   plusieurs héros d'un camp (tous, le plus fort, au hasard…) a le rayon 4 : sa case et les cases à 3 pas ou moins ;
   un sort qui agit sur ta main, ton deck ou ton énergie n'a pas de rayon. */
const CH_ZT = /^(face|faceN|adj|adjbest|acc|accE)$/, CH_AT = /^(foes|allies|strong|weak|weakA|burning|frozen|shielded|toks|mobs|rnd\d?|accEs|accs|dead)$/;
const CH_ONE = /^(face|adjbest)$/;   // un seul héros : rayon 0
const chSpR = id => {
  const d = chCard(id); if (d.hero) return null;
  if (d.fx.some(e => CH_ZT.test(e.t || '') || e.a === 'sum')) return { k: 'n', r: d.fx.some(e => (CH_ZT.test(e.t || '') && !CH_ONE.test(e.t)) || e.a === 'sum') ? 1 : 0 };
  if (d.fx.some(e => e.t === 'row')) return { k: 'row', r: 0 };
  if (d.fx.some(e => CH_AT.test(e.t || '') && e.t !== 'dead')) return { k: 'n', r: 3, at: 1 };   // v203 : rayon 4 au lieu de ∞
  return { k: '', r: 0 };
};
/* Les cases d'un camp dans le rayon d'un sort posé sur la case i. */
const chZone = (R, i) => CHT.map((t, j) => (!R ? 0 : R.k === 'n' ? CHDD[i][j] <= R.r : R.k === 'row' ? t.y === CHT[i].y : R.k === 'all' ? 1 : 0) ? 1 : 0);
// v202 (règle de l'utilisateur) : le rayon affiché compte les cases comme la portée d'un héros : 1 = sa case seule, 2 = sa case et ses voisines.
const chSpRTxt = R => !R || !R.k ? '' : R.k === 'n' ? String(R.r + 1) : R.k === 'row' ? 'L' : '';
const chSpRDesc = R => R.k === 'row' ? 'toute la rangée de sa case' : R.k !== 'n' ? 'tout le camp' : !R.r ? 'le héros de sa case seulement' : R.r === 1 ? 'sa case et les cases qui la touchent' : `sa case et les cases à ${R.r} pas ou moins`;
/* v190 (règle de l'utilisateur) : une carte n'agit qu'une fois révélée. S.pd[pi] : les cartes que le camp pi a posées en attente pendant
   sa préparation ({ id, t, s : camp où elle est posée (0 : le sien), c : énergie payée, f : force prévue d'un héros }). */
const chPd = (S, pi) => (S.pd && S.pd[pi]) || [];
const chPdAt = (S, pi, s, t) => chPd(S, pi).filter(x => x.s === s && x.t === t);
const chPdHero = (S, pi, t) => chPdAt(S, pi, 0, t).some(x => chCard(x.id).hero);
const chFree = (S, pi) => chEmpty(S, pi).filter(t => !chPdHero(S, pi, t));   // cases libres : ni héros, ni héros en attente
/* v179 : un seul décompte, à la fin de la dernière manche. Pendant la partie, un accumulateur se lit « si la partie finissait
   maintenant » : sa réserve (la charge que les cartes y ont mise ou retirée) plus la force des héros qui l'atteignent (hors gelés).
   Partie finie : la réserve contient déjà le décompte final. */
const chAccNow = (S, pi, P) => { const a = S.p[pi].acc; if (S.over) return a.slice(); const g = chRate(S, pi, P, true); return [a[0] + g[0], a[1] + g[1]]; };
const chScore = (S, pi, P) => { const g = chAccNow(S, pi, P); return g[0] + g[1] + (S.p[pi].bank || 0); };   // v233 : bank, les points des manches déjà comptées (terrain Stade)
function chNew(sides, terr, ev, o) {
  const S = { terr: '', r: 1, first: 0, ph: 'plan', done: [0, 0], pl: [[], []], mn: [{}, {}], sts: [{ hero: 0, obj: 0 }, { hero: 0, obj: 0 }], seed: (Math.random() * 2147483647) | 0, over: 0, uid: 0, kills: 0, p: [], fx: [] };
  if (o && Number.isInteger(o.seed)) S.seed = o.seed & 0x7fffffff;   // v227 défi du jour : la même partie pour tout le monde
  if (o && o.dm && Object.prototype.hasOwnProperty.call(CH_DM, o.dm)) S.dm = o.dm;
  sides.forEach(sd => {
    let deck = sd.deck.filter(id => CARDS[id]);
    if (new Set(deck).size < deck.length) deck = typeof soloDeck === 'function' ? soloDeck(deck) : [...new Set(deck)];   // v171 : une seule carte de chaque par deck (seul un pouvoir en donne une deuxième)
    for (let i = deck.length - 1; i > 0; i--) { const j = chRi(S, i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    S.p.push({ name: sd.name, fac: sd.fac, ai: sd.ai || 0, deck, alt: Array.isArray(sd.alt) ? sd.alt.filter(x => typeof x === 'string' && CHX2[x] && deck.includes(x)) : [], hand: [], nrg: 1, nx: 0, nmax: 0, acc: [0, 0], gain: [0, 0], b: Array(11).fill(null), dead: [], played: 0, hm: {}, eq: sd.eq || {}, art: sd.art || '', imp: sd.imp || [], tr: sd.tr || {}, hn: 0, rh: 0, a0: sd.a0 || 0, fb: sd.nofb ? '' : chFbOf(sd.fac, deck), chef: sd.chef || '' });
  });
  const tk = Object.keys(CH_TERR); S.terr = CH_TERR[terr] ? terr : tk[chRi(S, tk.length)];
  { const ek = chEvKeys(S.terr); S.evk = ev === '' ? '' : Object.prototype.hasOwnProperty.call(CH_EV, ev || '') ? ev : ek[chRi(S, ek.length)]; S.ev = ''; }   // v223 : l'événement de mi-partie, tiré dès le début (ev '' : aucun)
  const T = chT(S);
  S.p.forEach(p => { chDraw(S, p, CH_HAND0 + (T.hand || 0)); p.nrg += T.nrg || 0; });   // main de départ : 3 cartes au hasard
  S.p.forEach(p => chArtStart(S, p));   // v172 : artéfact du chef (accumulateurs, main, énergie)
  S.first = chRi(S, 2);   // première manche : au hasard (0 à 0), celui-là révèle ses cartes en premier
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
  const d = chCard(id, o && o.alt), tok = o && o.tok;
  const u = { id, alt: d.alt ? 1 : undefined, f: o && o.f != null ? o.f : d.f, f0: d.f, r: d.r, rb: 0, fx: tok ? [] : d.fx.map(e => Object.assign({}, e)), kw: Object.assign({}, tok ? {} : d.kw, o && o.kw), frz: 0, brn: 0, mv: 0, uid: ++S.uid };
  if (tok) u.tok = 1;
  const T = chT(S); if (T.mob) u.kw.mob = 1; if (T.shd) u.kw.shd = 1;
  u.shd = u.kw.shd ? 1 : 0;
  return u;
}
const chEmpty = (S, pi) => S.p[pi].b.map((u, i) => (u ? -1 : i)).filter(i => i >= 0);
const chUnits = (S, pi) => S.p[pi].b.map((u, i) => ({ u, i })).filter(o => chHero(o.u));
/* Effets sur la main : force et coût modifiés carte par carte (p.hm[id] = { f, c }). Une carte qui quitte la main perd ses modifications. */
const chHM = (p, id) => (p.hm && p.hm[id]) || null;
const chCost = (S, pi, id) => { const m = chHM(S.p[pi], id), d = chCard(id), c = d.cost, A = chAc(S.p[pi]); return Math.max(0, c + (m ? m.c || 0 : 0) - (A && A.a === 'cape' ? (CH_ART.cape.m[A.j] && c >= CH_ART.cape.m[A.j] ? 2 : c >= CH_ART.cape.n[A.j] ? 1 : 0) : 0) - (!d.hero ? chT(S).spc || 0 : 0) - (d.hero ? chT(S).hc || 0 : 0) - (CH_BAL.includes(id) && chBalFree(S, pi) ? 1 : 0)); };   // v251 : ballon gratuit si un héros adverse est brûlé ; v227 : le défi du jour peut baisser de 2
const chHandF = (S, pi, id) => { const m = chHM(S.p[pi], id); return (chCard(id).f || 0) + (m ? m.f || 0 : 0) + chGearF(S, pi, id); };
const chHMdel = (p, id) => { if (p.hm && p.hm[id] && !p.hand.includes(id)) delete p.hm[id]; };
function chHMadd(p, k, n, heroes) { p.hm = p.hm || {}; p.hand.forEach(id => { if (heroes && !chCard(id).hero) return; const m = p.hm[id] = p.hm[id] || { f: 0, c: 0 }; m[k] += n; }); }

/* Effets permanents : force, portée et protection ajoutées à chaque case.
   v184 (Gel) : un héros gelé n'émet plus ses effets Permanents et ne reçoit plus de force en plus (les malus le touchent toujours). */
const chFrz = (S, s, j) => { const u = S.p[s].b[j]; return !!(u && u.frz > 0); };
function chPerm(S) {
  const m = [0, 1].map(() => Array.from({ length: 11 }, () => ({ pow: 0, rng: 0, prot: 0 })));
  const each = fn => [0, 1].forEach(pi => chUnits(S, pi).forEach(({ u, i }) => !(u.frz > 0) && u.fx.forEach(e => e.w === 'perm' && fn(pi, i, u, e))));
  each((pi, i, u, e) => { if (e.a === 'prot') chPermT(S, pi, i, e).forEach(([s, j]) => (m[s][j].prot = 1)); });
  [0, 1].forEach(pi => chUnits(S, pi).forEach(({ u, i }) => { if (u.wd === S.r) m[pi][i].prot = 1; }));   // v232 : protégé jusqu'à la fin de la manche (Bouclier Plasma)
  each((pi, i, u, e) => {
    if (e.a === 'pow') { const k = chMul(S, pi, i, e); chPermT(S, pi, i, e).forEach(([s, j]) => { if (s !== pi && m[s][j].prot) return; if (e.n * k > 0 && chFrz(S, s, j)) return; m[s][j].pow += e.n * k; }); }
    else if (e.a === 'rng') chPermT(S, pi, i, e).forEach(([s, j]) => { if (s !== pi && m[s][j].prot) return; m[s][j].rng += e.n; });   // v232 : une portée retirée par l'adversaire (Brouilleur) ne passe pas une protection
  });
  const T = chT(S);
  if (T.pow || T.rng) [0, 1].forEach(pi => chUnits(S, pi).forEach(({ u, i }) => { if (T.pow) { const v = T.pow(S, pi, i, u); if (!(v > 0 && u.frz > 0)) m[pi][i].pow += v; } if (T.rng) m[pi][i].rng += T.rng; }));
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
    case 'frozen': return chUnits(S, q).filter(o => o.u.frz > 0).map(o => [q, o.i]);
    case 'burning': return chUnits(S, q).filter(o => o.u.brn > 0).map(o => [q, o.i]);
    case 'shielded': return chUnits(S, pi).filter(o => o.u.shd).map(o => [pi, o.i]);
    case 'toks': return chUnits(S, pi).filter(o => o.u.tok).map(o => [pi, o.i]);
    case 'mobs': return chUnits(S, pi).filter(o => o.u.kw.mob).map(o => [pi, o.i]);
  }
  return [];
}
/* v209 : le multiplicateur d'un effet (« par voisin », « par héros adverse gelé »…), compté au moment où l'effet agit. */
function chMul(S, pi, i, e) {
  if (!e.m) return 1;
  const p = S.p[pi], q = 1 - pi;
  switch (e.m) {
    case 'adj': return CHN[i].filter(j => chHero(p.b[j])).length;
    case 'dead': return S.kills;
    case 'shd': return chUnits(S, pi).filter(o => o.u.shd).length;
    case 'brn': return chUnits(S, q).filter(o => o.u.brn > 0).length;
    case 'frz': return chUnits(S, q).filter(o => o.u.frz > 0).length;
    case 'allies': return chUnits(S, pi).filter(o => o.i !== i).length;
    case 'tok': return chUnits(S, pi).filter(o => o.u.tok).length;
    case 'mob': return chUnits(S, pi).filter(o => o.u.kw.mob).length;
    case 'hand': return p.hand.length;
    case 'fhand': return S.p[q].hand.length;
    case 'sp': return p.spn || 0;
  }
  return 1;
}
/* v209 : déclencheurs d'archétype. Chaque héros du camp pi qui porte un effet « w » le joue ; ctx : la case du héros concerné
   (celui qui arrive, qui est soigné, gelé, repoussé…), que l'effet peut viser avec la cible « it ». Un héros gelé ne réagit pas. */
function chTrig(S, pi, w, ctx, except) {
  const c0 = S.ctx;
  chUnits(S, pi).forEach(({ u }) => {
    if (u === except || u.frz > 0) return;
    u.fx.filter(e => e.w === w).forEach(e => { const i = S.p[pi].b.indexOf(u); if (i < 0) return; S.ctx = ctx || null; chDo(S, pi, i, e, u); });
  });
  S.ctx = c0;
}
/* v194 (règle de l'utilisateur) : la force d'un héros peut être négative ; elle retire alors de la charge aux accumulateurs qu'il atteint. */
const chF = (S, pi, i, P) => { const u = S.p[pi].b[i]; if (!chHero(u)) return 0; P = P || chPerm(S); return u.f + P[pi][i].pow; };
const chRange = (S, pi, i, P) => { const u = S.p[pi].b[i]; P = P || chPerm(S); return Math.max(0, u.r + u.rb + P[pi][i].rng); };
const chReach = (S, pi, i, P) => { const r = chRange(S, pi, i, P); return [0, 1].filter(a => CHD[i][a] <= r); };
/* v213 (bug signalé par l'utilisateur) : la portée d'un héros pas encore révélé suit les bonus, comme celle d'un héros en jeu.
   En main : objets et terrain (Toits : +1). Sur une case (carte posée en attente, aperçu) : en plus, les auras qui toucheraient cette case. */
const chItR = (p, id) => { const e = p.eq && p.eq[id] ? chItSum(p.eq[id]) : null; return e ? e.r || 0 : 0; };
const chHandR = (S, pi, id) => { const d = chCard(id); return d.hero ? Math.max(0, d.r + chItR(S.p[pi], id) + (chT(S).rng || 0)) : undefined; };
function chRangeAt(S, pi, id, t) {
  const d = chCard(id), b = S.p[pi].b; if (!d.hero) return undefined;
  if (!(t >= 0 && t < b.length) || b[t]) return chHandR(S, pi, id);
  const uid = S.uid, u = chUnit(S, id); S.uid = uid; u.rb += chItR(S.p[pi], id);
  b[t] = u; try { return chRange(S, pi, t); } finally { b[t] = null; }
}
/* Charge que gagnerait chaque accumulateur si la manche finissait maintenant (now : les héros gelés ne chargent pas). */
function chRate(S, pi, P, now) {
  P = P || chPerm(S);
  const g = [0, 0];
  chUnits(S, pi).forEach(({ u, i }) => { const f = chF(S, pi, i, P); chReach(S, pi, i, P).forEach(a => (g[a] += f)); });   // v193 : un héros gelé compte aussi (il ne gagne simplement pas de force)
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
function chTargets(S, pi, i, e, R) {
  const q = 1 - pi, P = chPerm(S), mine = S.p[pi].b, theirs = S.p[q].b, out = [];
  const inR = j => !(R && R.at) || CHDD[i][j] <= R.r, U = s => chUnits(S, s).filter(o => inR(o.i));   // v203 : un sort de rayon 4 n'atteint que les héros dans son rayon
  const foes = U(q), pickable = foes.filter(o => !o.u.kw.elus);
  const one = j => j >= 0 && out.push([q, chGuard(S, q, j)]);
  const Z = R && R.k === 'n' && CH_ZT.test(e.t) ? (CH_ONE.test(e.t) ? 0 : R.r) : -1;   // v193 : un sort agit dans son rayon (un seul héros : celui de sa case)
  if (Z >= 0) {
    const near = (b, ok) => CHT.map((_, j) => j).filter(j => CHDD[i][j] <= Z && chHero(b[j]) && ok(j)).sort((a, c) => CHDD[i][a] - CHDD[i][c] || a - c);
    if (e.t === 'face') { const l = near(theirs, j => !theirs[j].kw.elus); if (l.length) one(l[0]); }
    else if (e.t === 'faceN') near(theirs, () => 1).forEach(j => out.push([q, j]));
    else if (e.t === 'adj') near(mine, () => 1).forEach(j => out.push([pi, j]));
    else if (e.t === 'adjbest') { const l = chHero(mine[i]) ? [i] : near(mine, () => 1).sort((a, c) => chF(S, pi, c, P) - chF(S, pi, a, P) || a - c); if (l.length) out.push([pi, l[0]]); }
    return out;
  }
  const m = /^rnd(\d)$/.exec(e.t);
  if (m || e.t === 'rnd') { const k = m ? +m[1] : 1; for (let n = 0; n < k; n++) { const l = U(q).filter(o => !o.u.kw.elus); if (!l.length) break; one(l[chRi(S, l.length)].i); } return out; }
  switch (e.t) {
    case 'self': if (chHero(mine[i])) out.push([pi, i]); break;
    case 'face': one(chFace(S, pi, i)); break;
    case 'faceN': { const j = chFace(S, pi, i); if (j >= 0) { out.push([q, j]); CHN[j].forEach(n => chHero(theirs[n]) && out.push([q, n])); } break; }
    case 'row': foes.filter(o => CHT[o.i].y === CHT[i].y).forEach(o => out.push([q, o.i])); break;
    case 'foes': foes.forEach(o => out.push([q, o.i])); break;
    case 'burning': foes.filter(o => o.u.brn > 0).forEach(o => out.push([q, o.i])); break;
    case 'frozen': foes.filter(o => o.u.frz > 0).forEach(o => out.push([q, o.i])); break;
    case 'shielded': U(pi).filter(o => o.u.shd).forEach(o => out.push([pi, o.i])); break;
    case 'toks': U(pi).filter(o => o.u.tok).forEach(o => out.push([pi, o.i])); break;
    case 'mobs': U(pi).filter(o => o.u.kw.mob).forEach(o => out.push([pi, o.i])); break;
    case 'it': if (S.ctx && chHero(S.p[S.ctx[0]].b[S.ctx[1]])) out.push(S.ctx.slice()); break;
    case 'strong': case 'weak': {
      if (!pickable.length) break;
      const s = pickable.map(o => ({ i: o.i, f: chF(S, q, o.i, P) })).sort((a, b) => (e.t === 'strong' ? b.f - a.f : a.f - b.f) || a.i - b.i);
      one(s[0].i); break;
    }
    case 'adj': CHN[i].forEach(n => chHero(mine[n]) && out.push([pi, n])); break;
    case 'adjbest': { const l = CHN[i].filter(n => chHero(mine[n])).sort((a, b) => chF(S, pi, b, P) - chF(S, pi, a, P) || a - b); if (l.length) out.push([pi, l[0]]); break; }
    case 'allies': U(pi).forEach(o => (R || o.i !== i) && out.push([pi, o.i])); break;   // un sort : tes héros, celui de sa case compris
    case 'weakA': { const l = U(pi).sort((a, b) => chF(S, pi, a.i, P) - chF(S, pi, b.i, P) || a.i - b.i); if (l.length) out.push([pi, l[0].i]); break; }
    case 'fwd': { const k = chCol(i).find(([s, j]) => { const u = S.p[s === 0 ? pi : q].b[j]; return chHero(u) && !(s === 0 && CHT[j].y > CHT[i].y) && !(s === 1 && u.kw.elus); }); if (k) out.push([k[0] === 0 ? pi : q, k[1]]); break; }   // v251 : devant lui seulement
    case 'col': chCol(i).forEach(([s, j]) => { const c = s === 0 ? pi : q; if (chHero(S.p[c].b[j])) out.push([c, j]); }); break;
  }
  return out;
}
/* v251 (règle de l'utilisateur) : une ligne est verticale. Les cases d'une rangée de 4 et celles de la rangée de 3 ne sont pas alignées :
   la ligne d'une case de rangée de 4 passe par les deux rangées de 4 des deux camps, celle d'une case du milieu par les cases du milieu.
   Rend les autres cases de la ligne, de la plus proche devant elle (côté adverse) à la plus lointaine : [0, case] dans son camp, [1, case] en face.
   Les rangées y = 0 des deux camps se touchent au centre du plateau. */
function chCol(i) {
  const { x, y } = CHT[i], out = [];
  if (y === 1) out.push([1, i]);
  else {
    if (y === 2) out.push([0, chI(x, 0)]);
    out.push([1, chI(x, 0)], [1, chI(x, 2)]);
    if (y === 0) out.push([0, chI(x, 2)]);
  }
  return out;
}

const CH_HOST = new Set(['pow', 'set', 'kill', 'eat', 'frz', 'brn', 'push', 'sil', 'slp', 'thx', 'stl', 'rtn', 'rtd', 'swp', 'duel', 'prc', 'inv', 'sap']);
const CH_IMMA = new Set(['kill', 'eat', 'push', 'stl', 'rtn', 'rtd', 'duel']);
function chCond(S, pi, i, q) {
  const p = S.p[pi];
  switch (q) {
    case 'adj': return CHN[i].some(j => chHero(p.b[j]));
    case 'behind': return chScore(S, pi) < chScore(S, 1 - pi);
    case 'first': return p.played === 1;
    case 'center': return i === CH_MID;
    case 'last': return S.r === CH_ROUNDS;
    case 'alone': return !CHN[i].some(j => chHero(p.b[j]));
  }
  return true;
}
/* v180 : chaque effet affiché note aussi son visuel (v) et la case du héros ou du sort qui l'a lancé (o), d'où part un projectile. */
const chFx = (S, s, j, k, t, v) => { if (S.sim) return; const su = S.src && S.p[S.src[0]] && S.p[S.src[0]].b[S.src[1]];
  if ((j === -1 || j === -2) && (k === 'chg' || k === 'drn') && su && su.id && !S.over && S.p[s]) { const n = parseInt(String(t).replace('−', '-'), 10); if (n) { const L = S.p[s].accl = S.p[s].accl || [[], []]; L[-1 - j].push([su.id, n]); } }   // v277 (demande de l'utilisateur) : d'où vient la réserve d'un accumulateur
  S.fx.push({ s, j, k, t, v: v || '', o: S.src && !(S.src[0] === s && S.src[1] === j) ? S.src.slice() : null, th: S.th || '', h: su && !su.sp && CARDS[su.id] && CARDS[su.id].type === 'hero' ? su.id : '' }); };   // h (v261) : le héros d'où part l'effet   // th (v189) : le thème du sort qui agit
/* v309 (demande de l'utilisateur) : une carte que reçoit la main par un pouvoir se montre (dc). op : visible même chez l'adversaire (carte volée). */
const chDc = (S, ids, op) => { if (S.sim || !ids.length) return; const lf = S.fx[S.fx.length - 1]; if (lf) { lf.dc = ids.slice(); if (op) lf.op = 1;
    if (lf.s === 0 && typeof CHU !== "undefined" && (S === CH || (typeof CHM !== "undefined" && CHM && S === CHM.S)) && !CH_RM && !(CHM && CHM.mode === "local")) { const t = Date.now() + 9000; CHU.dcx = (CHU.dcx || []).concat(ids.map(id => ({ id, s: "w", t }))); } } };   // v311 : pas dans la main avant son animation

/* Applique un effet. me : le héros qui le porte (null pour un sort ; il peut déjà avoir quitté le terrain). */
function chDo(S, pi, i, e, me, src) {
  const R = S.spr || null; if (R) delete S.spr;   // v190 : la portée du sort qui agit (seulement pour son propre effet)
  if ((S.depth = (S.depth || 0) + 1) > 40) { S.depth--; return; }
  const src0 = S.src; if (!S.sim) S.src = src || [pi, i];   // src : la vraie case d'un sort posé dans le camp adverse   // v180 : d'où part l'effet (pour son projectile)
  try {
    const p = S.p[pi], q = 1 - pi, n = e.n == null ? 1 : e.n;
    if (e.q && !CH_TQ[e.q] && !chCond(S, pi, i, e.q)) return;
    switch (e.a) {
      case 'draw': case 'drawS': case 'drawH': { const h = p.hand.length; chDraw(S, p, n, e.a === 'drawS' ? 'S' : e.a === 'drawH' ? 'H' : undefined); const k = p.hand.length - h; if (k) { chFx(S, pi, -9, 'up', `+${k} carte${k > 1 ? 's' : ''}`, 'cardin'); chDc(S, p.hand.slice(h)); } return; }
      case 'frc': case 'cst': case 'pacc': return;   // v232 : « En main » se joue au début de la manche (chMainTick) ; pacc se lit quand on vide un accumulateur
      case 'nrgv': { p.nx += n; S.p[q].nx -= n; const s0 = S.src; S.src = null; chFx(S, q, -7, 'dn', `${chMinus(n)} énergie`, 'nrg'); S.src = [q, -7]; chFx(S, pi, -7, 'up', `+${n} énergie`, 'nrgv'); S.src = s0; return; }   // v266 : l'énergie part de celui qui la perd vers celui qui la reçoit   // v232 : Pot-de-vin
      case 'nrg': p.nrg += n; chFx(S, pi, -7, 'up', `+${n} énergie`, 'nrg'); return;
      case 'nrg1': p.nx += n; chFx(S, pi, -7, 'up', `+${n} énergie`, 'nrg'); return;
      case 'nrgmax': p.nmax += n; chFx(S, pi, -7, 'up', `+${n} énergie`, 'nrg'); return;
      case 'thf': { const o = S.p[q], got = []; for (let k = 0; k < n && o.hand.length && p.hand.length < CH_HANDMAX; k++) { const id = o.hand.splice(chRi(S, o.hand.length), 1)[0]; p.hand.push(id); chHMdel(o, id); got.push(id); } if (got.length) { chFx(S, pi, -9, 'up', `+${got.length} carte${got.length > 1 ? 's' : ''}`, 'cardin'); chDc(S, got, 1); } return; }
      /* Main et deck : les tiens (self) ou ceux de l'adversaire (foe). */
      case 'dis': { const s = e.t === 'self' ? pi : q, o = S.p[s]; let k = 0; for (; k < n && o.hand.length; k++) { const id = o.hand.splice(chRi(S, o.hand.length), 1)[0]; chHMdel(o, id); } if (k) chFx(S, s, -9, 'dn', `Défausse ${k}`); return; }
      case 'mill': { const s = e.t === 'self' ? pi : q, gone = S.p[s].deck.splice(0, n), k = gone.length; if (k) { chFx(S, s, -9, 'dn', `Deck ${chMinus(k)}`); const lf = S.fx[S.fx.length - 1]; if (lf) lf.mc = gone; } return; }   // v290 : les cartes détruites se montrent (mc)
      case 'pick': { const o = S.p[q], h = p.hand.length; let k = 0; for (; k < n && o.deck.length && p.hand.length < CH_HANDMAX; k++) p.hand.push(o.deck.shift()); if (k) { chFx(S, pi, -9, 'up', `+${k} carte${k > 1 ? 's' : ''}`, 'cardin'); chDc(S, p.hand.slice(h)); chFx(S, q, -9, 'dn', `Deck ${chMinus(k)}`); } return; }
      case 'hpow': case 'hcost': { const s = e.t === 'self' ? pi : q; chHMadd(S.p[s], e.a === 'hpow' ? 'f' : 'c', n, e.a === 'hpow'); chFx(S, s, -9, (e.a === 'hpow') === (n > 0) ? 'up' : 'dn', `${n > 0 ? '+' + n : chMinus(n)} ${e.a === 'hpow' ? 'force' : 'coût'} en main`); return; }
      case 'sum': chSummon(S, pi, i, e.t, n, e.n2, e.k); return;
      case 'gft': { const q = 1 - pi, em = chEmpty(S, q); if (!em.length || !CARDS[e.t]) return; const t = em[chRi(S, em.length)]; S.p[q].b[t] = chUnit(S, e.t, { tok: 1, f: 0 }); if (pi === 0 && typeof altOf === 'function' && altOf(p.b[i] ? p.b[i].id : '') >= 0) S.p[q].b[t].av = 1; chFx(S, q, t, 'in', 'Cadeau'); return; }   // v256
      case 'bal': { const h = p.hand.length; let k = 0; for (; k < n && p.hand.length < CH_HANDMAX; k++) p.hand.push(CH_BAL[chRi(S, CH_BAL.length)]); if (k) { chFx(S, pi, -9, 'up', `+${k} ballon${k > 1 ? 's' : ''}`, 'cardin'); chDc(S, p.hand.slice(h)); } return; }   // v251 : un ballon au hasard parmi les 6
      case 'bnk': {   // v251 : sa force (négative : elle retire de la charge) va dans son accumulateur le plus proche ; à égale distance, le moins chargé
        if (!chHero(p.b[i])) return;
        const v = chF(S, pi, i); if (!v) return;
        let a = chNear(i); if (a < 0) a = p.acc[0] <= p.acc[1] ? 0 : 1;
        p.acc[a] += v; chFx(S, pi, -1 - a, v < 0 ? 'drn' : 'chg', v < 0 ? chMinus(v) : '+' + v); return;
      }
      case 'agen': { const L = p.hand.map((x, hi) => hi).filter(hi => chGen(p.hand[hi])); if (!L.length) return; const hi = L[chRi(S, L.length)], id = p.hand[hi], t = chRi(S, CHT.length), s0 = S.src; p.nrg += chCost(S, pi, id); chFx(S, pi, i, 'jg', '', 'jg'); const lf = !S.sim && S.fx[S.fx.length - 1]; if (lf && lf.v === 'jg') lf.jg = { id, sd: chSpFoe(id) ? 1 - pi : pi, t }; chPlay(S, pi, hi, t); S.src = s0; return; }
      case 'gen': { const G = CH_GEN, h = p.hand.length; let k = 0; for (; k < n && p.hand.length < CH_HANDMAX; k++) p.hand.push(G[chRi(S, G.length)]); if (k) { chFx(S, pi, -9, 'up', `+${k} carte${k > 1 ? 's' : ''}`, 'cardin'); chDc(S, p.hand.slice(h)); } return; }   // v319 : une carte générée au hasard   // v314 : le Jongleur, carte jouée sur une case au hasard, sans coût
      case 'arm': { const L = CH_ARM.slice(), h = p.hand.length; let k = 0; for (; k < n && L.length && p.hand.length < CH_HANDMAX; k++) p.hand.push(L.splice(chRi(S, L.length), 1)[0]); if (k) { chFx(S, pi, -9, 'up', `+${k} arme${k > 1 ? 's' : ''}`, 'cardin'); chDc(S, p.hand.slice(h)); } return; }   // v233 : armes différentes, tirées au hasard
      case 'holo': { const b = p.b, o = b[i], em = chEmpty(S, pi); if (!chHero(o) || !em.length) return; const t = em[chRi(S, em.length)], c = JSON.parse(JSON.stringify(o)); c.uid = ++S.uid; c.tok = 1; c.mv = 0; c.fx = c.fx.filter(x => x.a !== 'holo'); b[t] = c; chFx(S, pi, t, 'in'); chJoin(S, pi, t, c); return; }   // v233 : la copie telle qu'il est à cet instant
      // v259 (idée de l'utilisateur) : Dame Miroir. Chaque héros adverse visé est copié tel quel (force du moment, pouvoirs) sur une case vide de ton camp, de préférence dans sa rangée.
      case 'mir': { const b = p.b; chTargets(S, pi, i, e).forEach(([s, j]) => { const o = S.p[s].b[j], t = j; if (s !== q || !chHero(o) || b[t]) return; const c = JSON.parse(JSON.stringify(o)); c.uid = ++S.uid; c.tok = 1; c.mv = 0; c.frz = 0; c.brn = 0; c.fx = c.fx.filter(x => x.a !== 'mir'); b[t] = c; chFx(S, pi, t, 'in', 'Reflet'); c.fx.filter(x => x.w === 'arr').forEach(x => b[t] === c && chDo(S, pi, t, x, c)); if (b[t] === c) chJoin(S, pi, t, c);   /* v300 (demande de l'utilisateur) : le reflet va sur la case d'en face, seulement si elle est libre, et rejoue son Arrivée */ }); return; }
      case 'back': if (me && !me.tok && p.hand.length < CH_HANDMAX) { p.hand.push(me.id); const k = p.dead.lastIndexOf(me.id); if (k >= 0) p.dead.splice(k, 1); } return;   // revenu en main : il n'est plus parmi les détruits
      case 'rez':
        if (e.t === 'dead') { const id = p.dead.pop(); if (!id) return; const t = chBestTile(S, pi, chCard(id), i); if (t < 0) { p.dead.push(id); return; } p.b[t] = chUnit(S, id); chFx(S, pi, t, 'in'); chJoin(S, pi, t, p.b[t]); }
        else if (me && !me.rz && !p.b[i]) { const u = chUnit(S, me.id, { f: e.n || undefined }); u.rz = 1; p.b[i] = u; const k = p.dead.lastIndexOf(me.id); if (k >= 0) p.dead.splice(k, 1); chFx(S, pi, i, 'in', '↺'); }
        return;
      case 'port': {
        const hs = p.hand.map((id, k) => ({ id, k, c: chCard(id) })).filter(o => o.c.hero).sort((a, b) => b.c.cost - a.c.cost);
        if (!hs.length) return;
        const t = chBestTile(S, pi, hs[0].c, i); if (t < 0) return;
        p.hand.splice(hs[0].k, 1); chPut(S, pi, hs[0].id, t, 0, 1); return;
      }
      case 'drn': case 'vol': case 'chg': {
        const acc = /^accE/.test(e.t) ? S.p[q].acc : p.acc, all = /s$/.test(e.t);
        let as = all ? [0, 1] : [chNear(i)];
        if (!all && R && R.k === 'n') { const l = [0, 1].filter(a => CHD[i][a] <= R.r); if (!l.length) return; if (l.length === 1) as = l; }   // v190 : un sort charge ou vide l'accumulateur à sa portée
        if (as[0] < 0) as = [acc[0] >= acc[1] ? (e.a === 'chg' ? 1 : 0) : (e.a === 'chg' ? 0 : 1)];
        const nn = n * chMul(S, pi, i, e);   // v209 : « +1 charge par héros Mobile allié »
        let got = 0;
        as.forEach(a => {
          if (e.a === 'chg') { if (nn) { acc[a] += nn; chFx(S, pi, -1 - a, 'chg', '+' + nn); } return; }
          if (/^accE/.test(e.t) && chAccProt(S, q, a)) { chFx(S, q, -1 - a, 'chg', 'Protégé'); return; }   // v232 : Paratonnerre
          const v = nn; acc[a] -= v;   // un accumulateur peut passer en négatif
          chFx(S, q, -1 - a, 'drn', chMinus(v));
          if (e.a === 'vol' && v) { got += v; p.acc[a] += v; const so = S.src; S.src = [q, -1 - a]; chFx(S, pi, -1 - a, 'chg', '+' + v, 'vol'); S.src = so; }
        });
        if (e.a === 'vol' && got) chTrig(S, pi, 'vol', null);
        return;
      }
    }
    chTargets(S, pi, i, e, R).forEach(([s, j]) => chHit(S, pi, i, e, me, s, j));
  } finally { S.depth--; if (!S.sim) { if (src0) S.src = src0; else delete S.src; } }
}
/* v221 (règle de l'utilisateur) : le Bouclier n'empêche qu'une destruction voulue par l'adversaire. Il se brise à la place du héros,
   qui reste en jeu. Malus, gel, brûlure, silence, renvoi, vol, déplacement… passent, et le Bouclier reste en place. */
function chShdSave(S, pi, s, j, u) {
  if (s === pi || !u.shd) return false;
  u.shd = 0; chFx(S, s, j, 'shd', 'Bouclier', 'brk'); chTrig(S, s, 'shb', [s, j], u); return true;
}
/* v232 : l'accumulateur a du camp q est-il protégé ? Un héros non gelé qui porte « pacc » protège l'accumulateur le plus proche de lui
   (les deux s'il est à égale distance). */
const chAccProt = (S, q, a) => chUnits(S, q).some(({ u, i }) => !(u.frz > 0) && u.fx.some(x => x.w === 'perm' && x.a === 'pacc') && (chNear(i) < 0 || chNear(i) === a));
/* v232 : un héros arrive sur la case t. « Allié arrivé » pour tout son camp, puis « Voisin arrivé » pour ses voisins (ctx : sa case). */
function chJoin(S, pi, t, u) {
  chTrig(S, pi, 'join', [pi, t], u);
  const b = S.p[pi].b, c0 = S.ctx;
  CHN[t].forEach(n => { const a = b[n]; if (!chHero(a) || a === u || a.frz > 0) return; a.fx.filter(e => e.w === 'jn').forEach(e => { const i = b.indexOf(a); if (i < 0 || b[t] !== u) return; S.ctx = [pi, t]; chDo(S, pi, i, e, a); }); });
  S.ctx = c0;
}
/* v232 : « En main ». Au début d'une manche, chaque carte restée dans la main change (force gagnée, coût baissé), une fois par carte. */
function chMainTick(S, p) {
  [...new Set(p.hand)].forEach(id => chCard(id, p.alt && p.alt.includes(id)).fx.forEach(e => {
    if (e.w !== 'main') return;
    const n = e.n == null ? 1 : e.n, m = (p.hm = p.hm || {})[id] = p.hm[id] || { f: 0, c: 0 };
    if (e.a === 'frc') m.f += n; else if (e.a === 'cst') m.c -= n;
  }));
}
/* v283 (demande de l'utilisateur) : Endormi dure jusqu'à un Soin, qui rend les effets et mots-clés mis de côté. */
function chWake(u) { if (!u.slp) return; u.slp = 0; if (u.zz) { u.fx = u.zz.fx.concat(u.fx); u.kw = Object.assign({}, u.zz.kw, u.kw); } u.zz = 0; }
function chHit(S, pi, i, e, me, s, j) {
  const b = S.p[s].b, u = b[j]; if (!chHero(u)) return;
  const n = e.n == null ? 1 : e.n;
  if (CH_TQ[e.q] && !CH_TQ[e.q](u, S, s, j)) return;   // v209 : la condition sur la cible se lit avant son Bouclier
  if (s !== pi && CH_HOST.has(e.a) && !(e.a === 'pow' && n > 0)) {
    if (chPerm(S)[s][j].prot) { chFx(S, s, j, 'shd', 'Protégé', 'blk'); return; }
    if (u.kw.imm && CH_IMMA.has(e.a)) { chFx(S, s, j, 'shd', 'Inébranlable', 'blk'); return; }
  }
  const meAt = me ? S.p[pi].b.indexOf(me) : -1;
  // v184 (Gel) : un héros gelé ne gagne pas de force.
  if (u.frz > 0 && ((e.a === 'pow' && n > 0) || e.a === 'dbl')) { chFx(S, s, j, 'frz', 'Gelé'); return; }
  switch (e.a) {
    case 'pow': { const k = chMul(S, pi, i, e); if (!k) break; u.f += n * k; chFx(S, s, j, n > 0 ? 'up' : 'dn', (n > 0 ? '+' + n * k : chMinus(n * k))); break; }
    case 'dbl': { const f = chF(S, s, j); u.f += f; chFx(S, s, j, 'up', '×2', 'dbl'); break; }
    case 'set': u.f = u.frz > 0 ? Math.min(u.f, n) : n; chFx(S, s, j, 'dn', '=' + n, 'set'); break;
    case 'kill': if ((!e.n || chF(S, s, j) <= e.n) && !chShdSave(S, pi, s, j, u)) chKill(S, s, j); break;
    case 'eat': { if (chShdSave(S, pi, s, j, u)) break; const f = chF(S, s, j); chKill(S, s, j); if (me && meAt >= 0 && !(me.frz > 0)) { me.f += f; chFx(S, pi, meAt, 'up', '+' + f, 'eat'); } break; }
    case 'frz': { const was = u.frz > 0; u.frz = Math.max(u.frz, n); chFx(S, s, j, 'frz', 'Gelé'); if (s !== pi && !was) chTrig(S, pi, 'ffrz', [s, j]); break; }   // « Adverse gelé » : quand il le devient
    case 'brn': u.brn += n; chFx(S, s, j, 'brn', 'Brûlure'); if (s !== pi) chTrig(S, pi, 'fbrn', [s, j]); break;
    case 'shd': u.shd = 1; chFx(S, s, j, 'shd', 'Bouclier'); break;
    case 'give': if (CH_KW[e.k] && !u.kw[e.k]) { u.kw[e.k] = 1; u.gk = (u.gk || 0) + 1; if (e.k === 'shd') u.shd = 1; chFx(S, s, j, 'up', CH_KW[e.k][0]); } break;   // v232 : donne un mot-clé (gk : pour l'IA)
    case 'ward': u.wd = S.r; chFx(S, s, j, 'shd', 'Protégé'); break;   // v232 : protégé jusqu'à la fin de la manche (chPerm)
    case 'mob': u.kw.mob = 1; chFx(S, s, j, 'up', 'Mobile', 'move'); break;
    case 'cln': u.frz = 0; u.brn = 0; chWake(u); chFx(S, s, j, 'up', 'Soin', 'heal');   /* v281 (demande de l'utilisateur) : le soin retire seulement les statuts, il ne rend plus la force perdue */ chTrig(S, s, 'heal', [s, j], u); break;   // « Allié soigné » : un autre de tes héros
    case 'push': chPush(S, s, j); break;
    case 'sil': u.fx = []; u.kw = {}; u.shd = 0; u.sil = 1; u.zz = 0; chFx(S, s, j, 'dn', 'Silence', 'sil'); break;
    /* v282 (demande de l'utilisateur) : Endormi : ses effets et mots-clés sont mis de côté, rendus par un Soin */
    case 'slp': if (!u.slp) { u.zz = { fx: u.fx, kw: u.kw }; u.fx = []; u.kw = {}; } u.slp = 1; chFx(S, s, j, 'dn', 'Endormi', 'slp'); break;
    case 'thx': if (me && meAt >= 0) { me.fx = me.fx.filter(x => x.a !== 'thx').concat(JSON.parse(JSON.stringify(u.fx))); Object.keys(u.kw).forEach(k => { me.kw[k] = 1; }); if (u.shd) me.shd = 1; chFx(S, pi, meAt, 'up', 'Pouvoir', 'copy'); } u.fx = []; u.kw = {}; u.shd = 0; u.sil = 1; chFx(S, s, j, 'dn', 'Volé', 'sil'); break;   // v233
    case 'stl': if (!e.n || chF(S, s, j) <= e.n) chSteal(S, s, j, pi); break;
    case 'rtn': if (!e.n || chF(S, s, j) <= e.n) { b[j] = null; if (!u.tok && S.p[s].hand.length < CH_HANDMAX) S.p[s].hand.push(u.id); chFx(S, s, j, 'dn', 'Renvoyé', 'warp'); } break;
    case 'rtd': if (!e.n || chF(S, s, j) <= e.n) { b[j] = null; if (!u.tok) { const dk = S.p[s].deck; dk.splice(chRi(S, dk.length + 1), 0, u.id); } chFx(S, s, j, 'dn', 'Au deck', 'warp'); } break;
    case 'swp': if (me && meAt >= 0) { const a = me.f; me.f = u.f; u.f = a; chFx(S, s, j, 'dn', '⇄', 'swap'); chFx(S, pi, meAt, 'up', '⇄', 'swap'); } break;
    case 'cpy': if (me && meAt >= 0 && !(me.frz > 0)) { me.f = Math.max(me.f, chF(S, s, j)); chFx(S, pi, meAt, 'up', '=' + me.f, 'copy'); } break;
    case 'duel': if (me && meAt >= 0) { const a = chF(S, pi, meAt), d = chF(S, s, j); if (a > d) { if (!chShdSave(S, pi, s, j, u)) chKill(S, s, j); } else if (d > a) chKill(S, pi, meAt); } break;
    case 'prc': { const had = u.shd; u.shd = 0; u.f -= n; chFx(S, s, j, 'dn', chMinus(n), 'prc'); if (had) chTrig(S, s, 'shb', [s, j], u); break; }
    case 'rng': u.rb += n; chFx(S, s, j, 'up', '+' + n + ' portée', 'rng'); break;
    /* v251 : inverser la force (un héros gelé ne peut pas y gagner) ; voler de la force (celui qui vole la gagne, sauf s'il est gelé). */
    case 'inv': if (u.f < 0 && u.frz > 0) { chFx(S, s, j, 'frz', 'Gelé'); break; } if (u.f) { u.f = -u.f; chFx(S, s, j, u.f > 0 ? 'up' : 'dn', '±' + Math.abs(u.f), 'swap'); } break;
    case 'sap': u.f -= n; chFx(S, s, j, 'dn', chMinus(n)); if (me && meAt >= 0 && !(s === pi && j === meAt) && !(me.frz > 0)) { me.f += n; chFx(S, pi, meAt, 'up', '+' + n, 'eat'); } break;
  }
}
function chKill(S, s, j) {
  const p = S.p[s], u = p.b[j]; if (!chHero(u)) return;
  p.b[j] = null; S.kills++; chFx(S, s, j, 'kill', 'Détruit');
  if (!S.sim && S.sts && S.sts[1 - s]) S.sts[1 - s].kills = (S.sts[1 - s].kills || 0) + 1;   // héros adverses détruits (quêtes)
  if (!u.tok) p.dead.push(u.id);
  u.fx.filter(e => e.w === 'die').forEach(e => chDo(S, s, j, e, u));
  chUnits(S, s).forEach(o => o.u.fx.filter(e => e.w === 'ally').forEach(e => S.p[s].b[o.i] === o.u && chDo(S, s, o.i, e, o.u)));
  [0, 1].forEach(pi => chUnits(S, pi).forEach(o => o.u.fx.filter(e => e.w === 'anyd').forEach(e => S.p[pi].b[o.i] === o.u && chDo(S, pi, o.i, e, o.u))));
  chTrig(S, 1 - s, 'fd', [s, j]);   // v232 : « Adverse détruit », pour le camp d'en face
}
/* Repousse : vers une case voisine vide d'où il atteint moins d'accumulateurs (rien si aucune). */
function chPush(S, s, j) {
  const b = S.p[s].b, u = b[j], r = chRange(S, s, j);
  const cnt = k => [0, 1].filter(a => CHD[k][a] <= r).length;
  let best = -1, bc = cnt(j);
  CHN[j].forEach(k => { if (!b[k] && cnt(k) < bc) { bc = cnt(k); best = k; } });
  if (best < 0) return;
  b[best] = u; b[j] = null; chFx(S, s, best, 'dn', 'Repoussé', 'push');
  chTrig(S, 1 - s, 'psh', [s, best]);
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
  chFx(S, s, j, 'kill', 'Pris', 'steal'); chFx(S, pi, t, 'in', 'Pris');
}
function chSummon(S, pi, i, id, n, f, kw) {
  if (!CARDS[id]) return;
  for (let k = 0; k < n; k++) {
    const b = S.p[pi].b, near = CHN[i].filter(t => !b[t]);
    const d = chCard(id), cands = near.length ? near : chEmpty(S, pi);
    if (!cands.length) return;
    const t = cands.sort((a, c) => [0, 1].filter(x => CHD[c][x] <= d.r).length - [0, 1].filter(x => CHD[a][x] <= d.r).length || a - c)[0];
    b[t] = chUnit(S, id, { tok: 1, f: f || undefined, kw: kw ? { [kw]: 1 } : undefined }); chFx(S, pi, t, 'in');
    chJoin(S, pi, t, b[t]);
  }
}
/* Pose un héros (ses effets d'Arrivée s'appliquent). */
function chPut(S, pi, id, t, fb, hand) {
  const u = chUnit(S, id, { alt: chAlt(S, pi, id) }); if (fb) u.f += fb; if (hand) chGearArrive(S, pi, u); S.p[pi].b[t] = u; chFx(S, pi, t, 'in');   // hand : joué depuis la main (objets, artéfact)
  u.fx.filter(e => e.w === 'arr').forEach(e => S.p[pi].b.includes(u) && chDo(S, pi, S.p[pi].b.indexOf(u), e, u));
  if (S.p[pi].b.includes(u)) chJoin(S, pi, S.p[pi].b.indexOf(u), u);   // v209 : ses alliés réagissent à son arrivée
  const at = S.p[pi].b.indexOf(u), q = 1 - pi;   // v251 : « Adverse révélé dans la rangée opposée » (la Sangsue), pour le camp d'en face
  if (at >= 0) chUnits(S, q).forEach(({ u: a, i }) => {
    if (a.frz > 0 || CHT[i].y !== CHT[at].y) return;
    a.fx.filter(e => e.w === 'frv').forEach(e => { const k = S.p[q].b.indexOf(a); if (k < 0 || S.p[pi].b[at] !== u) return; const c0 = S.ctx; S.ctx = [pi, at]; chDo(S, q, k, e, a); S.ctx = c0; });
  });
}
/* Joue la carte hi de la main sur la case t : un héros sur une case vide de ton camp, un sort sur n'importe quelle case de son camp (v188). */
function chPlay(S, pi, hi, t) {
  const p = S.p[pi], id = p.hand[hi]; if (!id || !Number.isInteger(t) || t < 0 || t >= CHT.length) return false;
  const d = chCard(id); if (d.hero && p.b[t]) return false;
  const cost = chCost(S, pi, id), m = chHM(p, id); if (cost > p.nrg) return false;
  p.hand.splice(hi, 1); p.nrg -= cost; p.played++; chHMdel(p, id);
  if (!S.sim) { S.last = { pi, id }; S.mn[pi][id] = 1; S.sts[pi][d.hero ? 'hero' : 'obj']++; }   // pour les récompenses : cartes jouées, héros qui gagnent de l'expérience
  if (d.hero) chPut(S, pi, id, t, m ? m.f || 0 : 0, 1);
  else {   // v188 : le sort ne prend pas la case ; il est noté dans le camp où il est posé (own : posé par le joueur de ce camp)
    const sd = chSpFoe(id) ? 1 - pi : pi, o = S.p[sd];
    (o.spl = o.spl || []).push({ id, t, uid: ++S.uid, own: sd === pi ? 1 : 0 });
    const R = chSpR(id);
    p.spn = (p.spn || 0) + 1;   // v209 : sorts joués depuis le début de la partie
    S.th = chSpTheme(id); chFx(S, sd, t, 'sp'); d.fx.forEach(e => { if (e.w === 'main') return; S.spr = R; chDo(S, pi, t, e, null, [sd, t]); }); delete S.th; delete S.spr;   // v189 : chaque sort a son effet visuel ; v190 : sa portée
    chTrig(S, pi, 'spl', null);
  }
  return true;
}
function chMove(S, pi, from, to) {
  const b = S.p[pi].b, u = b[from];
  if (!chHero(u) || !u.kw.mob || u.mv || u.frz > 0 || b[to]) return false;
  b[to] = u; b[from] = null; u.mv = 1; chFx(S, pi, to, 'in', '', 'move');
  if (!S.sim && S.sts && S.sts[pi]) S.sts[pi].mobmv = (S.sts[pi].mobmv || 0) + 1;   // quêtes : héros Mobiles déplacés
  u.fx.filter(e => e.w === 'mvs').forEach(e => { const i = b.indexOf(u); if (i >= 0) chDo(S, pi, i, e, u); });   // v209 : « Déplacement » (lui) puis « Allié déplacé » (les autres)
  if (b.indexOf(u) >= 0) chTrig(S, pi, 'mv', [pi, b.indexOf(u)], u);
  return true;
}
/* Fin de manche (v179) : effets de fin de manche, brûlures. À la dernière manche, le décompte final : chaque accumulateur
   reçoit la force des héros qui l'atteignent (hors gelés), en plus de sa réserve. Sinon : effets d'après la manche,
   terrain, artéfacts et implants, puis la manche suivante. Pas de charge entre-temps. */
function chEndRound(S) {
  const order = [S.first, 1 - S.first];
  // v184 (Gel) : les effets de Fin de manche d'un héros gelé ne se déclenchent pas.
  const run = w => order.forEach(pi => chUnits(S, pi).forEach(({ u }) => u.fx.filter(e => e.w === w).forEach(e => { const i = S.p[pi].b.indexOf(u); if (i >= 0 && !(w === 'fin' && u.frz > 0)) chDo(S, pi, i, e, u); })));
  run('fin');
  [0, 1].forEach(pi => chUnits(S, pi).forEach(({ u, i }) => { if (u.brn > 0) { u.f -= u.brn; chFx(S, pi, i, 'brn', chMinus(u.brn)); u.brn--; } }));   // v209 : une brûlure s'éteint à chaque manche (à entretenir)
  const T = chT(S);
  if (T.cum && S.r < CH_ROUNDS) [0, 1].forEach(pi => { const g = chAccNow(S, pi), v = g[0] + g[1]; S.p[pi].bank = (S.p[pi].bank || 0) + v; chFx(S, pi, -9, v < 0 ? 'dn' : 'up', v < 0 ? chMinus(v) : '+' + v); });   // v233 : terrain Stade, les points de la manche sont gardés
  if (S.r >= CH_ROUNDS) {
    const P = chPerm(S);
    // v180 : au décompte, l'énergie de chaque héros file vers les accumulateurs qu'il atteint.
    // v287 (demande de l'utilisateur) : plus d'effet « flow » des héros vers les accumulateurs ; les points volent ensuite vers le score (chScoreFly)
    [0, 1].forEach(pi => { const g = chRate(S, pi, P, true); S.p[pi].acc[0] += g[0]; S.p[pi].acc[1] += g[1]; S.p[pi].gain = g; g.forEach((v, a) => chFx(S, pi, -1 - a, 'chg', v < 0 ? chMinus(v) : '+' + v)); });
    [0, 1].forEach(pi => { S.p[pi].b.forEach((u, i) => { if (u && u.sp) S.p[pi].b[i] = null; }); S.p[pi].spl = []; });
    S.over = 1; S.r = CH_ROUNDS; S.ph = 'end'; return;
  }
  run('post');
  if (T.fin) [0, 1].forEach(pi => chUnits(S, pi).forEach(({ u, i }) => { if (T.fin > 0 && u.frz > 0) return; const f = u.f + T.fin; if (f !== u.f) chFx(S, pi, i, T.fin > 0 ? 'up' : 'dn', T.fin > 0 ? '+' + T.fin : chMinus(T.fin)); u.f = f; }));
  chGearCharge(S);   // bonus de faction, artéfacts et implants qui agissent en fin de manche
  if (T.fin || T.nrg || T.draw) chFx(S, 0, -8, 'terr');   // le terrain agit : éclair sur le fond
  [0, 1].forEach(pi => { S.p[pi].spl = []; S.p[pi].b.forEach((u, i) => { if (!u) return; if (u.sp) { S.p[pi].b[i] = null; return; } if (u.frz > 0) u.frz--; u.mv = 0; }); });
  S.r++;
  const E = S.r === CH_EVR && S.evk && Object.prototype.hasOwnProperty.call(CH_EV, S.evk) ? CH_EV[S.ev = S.evk] : null, T2 = E ? chT(S) : T;   // v223 : l'événement de mi-partie tombe
  // Celui qui mène (si la partie finissait maintenant) révèle en premier ; égalité : au hasard.
  const lead = chScore(S, 0) - chScore(S, 1);
  S.first = lead > 0 ? 0 : lead < 0 ? 1 : chRi(S, 2); S.done = [0, 0]; S.pl = [[], []]; S.ph = 'plan'; S.tie = lead === 0 ? 1 : 0;
  S.p.forEach(p => { p.nrg = Math.max(0, Math.min(CH_NMAX, S.r) + p.nx + p.nmax + (T2.nrg || 0)); p.nx = 0; p.played = 0; chMainTick(S, p); chDraw(S, p, 1 + (T2.draw || 0)); });   // v232 : « En main » agit sur les cartes restées en main, avant la pioche
  [0, 1].forEach(pi => chArtRound(S, pi));
  if (E) { if (E.now) E.now(S, lead); chFx(S, 0, -8, 'terr'); }
  // v232 : « Début de manche », dans l'ordre de la révélation ; un héros gelé ne déclenche rien.
  [S.first, 1 - S.first].forEach(pi => chUnits(S, pi).forEach(({ u }) => u.fx.filter(e => e.w === 'deb').forEach(e => { const i = S.p[pi].b.indexOf(u); if (i >= 0 && !(u.frz > 0)) chDo(S, pi, i, e, u); })));
}
/* ---------- Manche simultanée (v165) ----------
   Les deux camps préparent leur manche en même temps, chacun sur sa copie de la partie : ses coups y sont joués et notés (S.pl).
   Quand les deux ont fini, la vraie partie les rejoue : d'abord tous ceux de celui qui mène (S.first), puis ceux de l'autre,
   dans l'ordre où ils ont été joués. */
/* Joue un coup et le note. a : { k: 'play', hi, t } (carte hi de la main sur la case t) ou { k: 'mv', f, t } (héros Mobile). */
function chRec(S, pi, a) {
  const p = S.p[pi], plan = S.ph === 'plan';   // v190 : pendant la préparation, une carte jouée est posée en attente (chPose)
  if (a.k === 'play') { const id = p.hand[a.hi]; if (!(plan ? chPose(S, pi, a.hi, a.t) : chPlay(S, pi, a.hi, a.t))) return false; S.pl[pi].push({ k: 'play', id, t: a.t }); return true; }
  const u = p.b[a.f]; if ((plan && chPdHero(S, pi, a.t)) || !chMove(S, pi, a.f, a.t)) return false;
  S.pl[pi].push({ k: 'mv', id: u.id, u: u.uid, f: a.f, t: a.t }); return true;
}
/* v190 (règle de l'utilisateur) : une carte n'agit qu'une fois révélée. Posée pendant la préparation, elle paie son énergie et réserve
   sa case (un héros), puis attend la révélation : ni effet, ni charge, ni Voyance d'ici là. */
function chPose(S, pi, hi, t) {
  const p = S.p[pi], id = p.hand[hi]; if (!id || !Number.isInteger(t) || t < 0 || t >= CHT.length) return false;
  const d = chCard(id), c = chCost(S, pi, id); if (c > p.nrg) return false;
  if (d.hero && (p.b[t] || chPdHero(S, pi, t))) return false;
  const f = d.hero ? chHandF(S, pi, id) + chGearF(S, pi, id) : 0;
  p.hand.splice(hi, 1); p.nrg -= c;
  (S.pd = S.pd || [[], []])[pi].push({ id, t, s: d.hero || !chSpFoe(id) ? 0 : 1, c, f, hi });
  return true;
}
/* v212 (règle de l'utilisateur) : pendant la préparation, la dernière carte posée, et elle seule (on reprend dans l'ordre de pose),
   se déplace sur une autre case ou revient dans la main. chPdLast : cette carte, si le dernier coup du camp pi est bien sa pose. */
function chPdLast(S, pi) {
  const pl = S.pl && S.pl[pi], a = pl && pl[pl.length - 1], pd = chPd(S, pi), x = pd[pd.length - 1];
  return S.ph === 'plan' && a && a.k === 'play' && x && x.id === a.id && x.t === a.t ? x : null;
}
/* Reprend en main la dernière carte posée (son énergie revient) : renvoie sa place dans la main, -1 si ce n'est pas possible. */
function chUnpose(S, pi) {
  const x = chPdLast(S, pi); if (!x) return -1;
  const p = S.p[pi], hi = Math.max(0, Math.min(x.hi != null ? x.hi : p.hand.length, p.hand.length));
  S.pd[pi].pop(); S.pl[pi].pop(); p.nrg += x.c; p.hand.splice(hi, 0, x.id);
  return hi;
}
/* Rejoue un coup noté sur la vraie partie. Sa case a pu être prise entre-temps (héros repoussé) : la carte va sur une case voisine libre.
   Une carte volée entre-temps, ou un héros retiré ou gelé : le coup est perdu (la carte reste en main, l'énergie aussi). */
function chApply(S, pi, a) {
  const p = S.p[pi];
  if (!a || !p) return false;
  if (a.k === 'play') {
    const hi = p.hand.indexOf(a.id); if (hi < 0) return false;
    let t = a.t;
    if (chCard(a.id).hero && p.b[t]) { const r = chCard(a.id).r, n = j => [0, 1].filter(x => CHD[j][x] <= r).length; t = CHN[t].filter(j => !p.b[j]).sort((x, y) => n(y) - n(x))[0]; if (t == null) return false; }
    return chPlay(S, pi, hi, t);
  }
  let f = p.b.findIndex(u => chHero(u) && u.uid === a.u);
  if (f < 0 && p.b[a.f] && p.b[a.f].id === a.id) f = a.f;
  return f >= 0 && chMove(S, pi, f, a.t);
}
/* L'ordre de la révélation : [camp, coup]. */
const chQueue = S => [S.first, 1 - S.first].flatMap(pi => (S.pl[pi] || []).map(a => [pi, a]));
/* Une manche entière sans animation (simulations) : les coups notés, puis la fin de manche. */
function chResolve(S) { S.ph = 'rev'; chQueue(S).forEach(([pi, a]) => chApply(S, pi, a)); chEndRound(S); }
/* Le plan de l'IA, préparé sur une copie : elle ne voit pas les cartes posées par l'autre camp pendant cette manche. */
function chAiPlan(S, pi, lvl) {
  const C = chClone(S); C.pl = [[], []];
  for (let k = 0; k < 20; k++) { const a = chAiPick(C, pi, lvl); if (!a || !chRec(C, pi, a)) break; }
  return C.pl[pi];
}

/* ---------- IA : elle essaie chaque carte sur chaque case et garde le meilleur coup ---------- */
function chFinVal(S, pi, P, R) {
  let v = 0;
  chUnits(S, pi).forEach(({ u, i }) => { v += 0.8 * (u.gk || 0) + (u.wd === S.r ? 0.7 : 0); });   // v232 : un mot-clé reçu, une protection pour la manche
  chUnits(S, pi).forEach(({ u, i }) => u.fx.forEach(e => {
    if (CH_TRG.has(e.w) && !(u.frz > 0)) { v += 0.9 * Math.min(R, 3); return; }   // v209 : un héros qui réagit vaut pour les manches qui restent
    if (e.w === 'perm' && e.a === 'pacc' && !(u.frz > 0)) { v += 1.5; return; }   // v232 : Paratonnerre
    if (e.w !== 'fin' && e.w !== 'deb') return;
    const n = e.n == null ? 1 : e.n, k = Math.max(0, R + (e.w === 'fin' ? 1 : 0) - (u.frz || 0));   // v184 : gelé, il ne déclenche rien tant que le gel dure ; v232 : « Début de manche » joue une fois de moins
    if (!k) return;
    if (e.a === 'chg' || e.a === 'drn') v += n * k * (/s$/.test(e.t) ? 2 : 1);
    else if (e.a === 'bnk') v += chF(S, pi, i, P) * k;   // v251 : la Vestale verse sa force à chaque fin de manche
    else if (e.a === 'bal') v += 2 * Math.min(k, CH_HANDMAX - S.p[pi].hand.length);   // v251 : un ballon par manche, tant que la main a de la place
    else if (e.a === 'pow' && e.t === 'self') v += n * chReach(S, pi, i, P).length * k;
    else if (e.a === 'pow') v += Math.abs(n) * k * (e.t === 'adj' ? CHN[i].filter(j => chHero(S.p[pi].b[j])).length : 1);
    else if (e.a === 'frz') v += 2 * k;
    else if (e.a === 'brn') v += k;
    else if (e.a === 'nrg1') v += 1.5 * n * R;
    else v += 1;
  }));
  return v;
}
/* v179 : la charge totale que ce camp aurait au décompte final si plus rien ne bougeait : sa réserve, plus la force de ses héros
   (moins les brûlures à venir) sur chaque accumulateur qu'ils atteignent ; v193 : un héros gelé compte aussi. */
function chProj(S, pi, P, R) {
  let t = S.p[pi].acc[0] + S.p[pi].acc[1];
  chUnits(S, pi).forEach(({ u, i }) => { let burn = 0; for (let k = 0; k <= R && k < u.brn; k++) burn += u.brn - k; t += (chF(S, pi, i, P) - burn) * chReach(S, pi, i, P).length; });
  return t;
}
/* Ce que valent les modifications de la main (force gagnée, coût baissé). */
function chHandVal(S, pi) { const p = S.p[pi]; let v = 0; p.hand.forEach(id => { const m = chHM(p, id); if (m) v += (m.f || 0) * 0.5 - (m.c || 0) * 0.9; }); return v; }
function chEval(S, pi) {
  const q = 1 - pi, P = chPerm(S), R = Math.max(0, CH_ROUNDS - S.r);
  let v = chProj(S, pi, P, R) - chProj(S, q, P, R);
  v += chFinVal(S, pi, P, R) - chFinVal(S, q, P, R);
  v += chHandVal(S, pi) - chHandVal(S, q) + 0.15 * (S.p[pi].deck.length - S.p[q].deck.length);
  v += 0.6 * (S.p[pi].hand.length - S.p[q].hand.length) + 1.2 * (S.p[pi].nx - S.p[q].nx) + 1.2 * R * (S.p[pi].nmax - S.p[q].nmax);
  return v;
}
function chOpts(S, pi) {
  // v190 : pendant la préparation, un coup se juge sur la partie où les cartes déjà posées (en attente) sont révélées
  const p = S.p[pi], B = S.ph === 'plan' ? chSim(S, pi) : S, base = chEval(B, pi), out = [], seen = {}, empty = chFree(S, pi);
  p.hand.forEach((id, hi) => {
    if (seen[id] || chCost(S, pi, id) > p.nrg) return; seen[id] = 1;
    const tl = chCard(id).hero ? empty : CHT.map((_, t) => t);   // v188 : un sort peut viser chaque case de son camp
    tl.forEach(t => { const C = chClone(B), h = C.p[pi].hand.indexOf(id); if (h < 0 || !chPlay(C, pi, h, t)) return; out.push({ k: 'play', hi, t, v: chEval(C, pi) - base, C }); });
  });
  p.b.forEach((u, f) => { if (chHero(u) && u.kw.mob && !u.mv && !(u.frz > 0)) empty.forEach(t => { const C = chClone(B); if (!chMove(C, pi, f, t)) return; out.push({ k: 'mv', f, t, v: chEval(C, pi) - base - 0.5, C }); }); });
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
const chMy = S => !!S && S.ph === 'plan' && !S.done[0] && !S.over && !CHU.busy && !CHU.pass;   // tu prépares ta manche
const chMovable = (S, i) => { const u = S.p[0].b[i]; return chMy(S) && chHero(u) && !!u.kw.mob && !u.mv && !(u.frz > 0); };
const chIco = u => [u.shd ? ['shd', icon('shield')] : 0, u.frz > 0 ? ['frz', icon('snow')] : 0, u.brn > 0 ? ['brn', icon('flame') + (u.brn > 1 ? '<small>' + u.brn + '</small>' : '')] : 0, u.sil ? ['sil', icon('mask')] : 0, u.slp ? ['slp', icon('moon')] : 0, u.kw.gar ? ['kw', icon('wall')] : 0, u.kw.imm ? ['kw', icon('lock')] : 0, u.kw.elus ? ['kw', icon('eye')] : 0].filter(Boolean).map(([k, x]) => `<span class="i-${k}">${x}</span>`).join('');
/* Tout le jeu se joue en mode Charge : hors du combat classique (duel en ligne ou à deux sur le même écran),
   chaque carte montre sa version Charge (coût, force, portée, texte), avec la finition et l'allure choisies par le joueur. */
const cardHTML0 = cardHTML;
cardHTML = function (id, o) {
  o = o || {};
  const c = CARDS[id];
  if (CUR === 'battle' || !c) return cardHTML0(id, o);   // v201 : les invoqués aussi au format des autres cartes
  return chCardHTML(id, Object.assign({ alt: typeof altOn === 'function' && altOn(id) }, o, { own: 1, lv: o.lv || (c.type === 'hero' ? hlv(id) : 1) }));
};
/* Fiche d'un héros (collection) : ce qu'il fait en partie. */
function chSheetHTML(id) {
  const on = typeof altOn === 'function' && altOn(id), d = chCard(id, on), kw = [];
  if (d.kw.mob) kw.push('<b>Mobile</b> : une fois par manche, il peut changer de case (glisse-le sur une case vide).');
  return `<h3 class="sub">En partie</h3>
    <div class="chsh"><span><small>Coût</small><b>${d.cost}</b></span><span><small>Force</small><b>${d.f}</b></span><span><small>Portée</small><b>${d.r}</b></span></div>
    ${CHX2[id] ? chAltPick(id, on) : `<p class="chsh-t">${d.txt || '<i>Pas d’effet : il compte par sa force.</i>'}</p>`}${kw.map(k => `<p class="muted">${k}</p>`).join('')}${chSumHTML(id, 'sh', on)}`;
}
/* v307 : les deux pouvoirs du héros, le second verrouillé avant le niveau ALT_LV. */
function chAltPick(id, on) {
  const ok = hlv(id) >= ALT_LV, row = (k, txt) => `<button class="altp-b${(k === 1) === !!on ? ' on' : ''}${k && !ok ? ' lockd' : ''}" data-act="altp" data-id="${id}" data-k="${k}"${k && !ok ? ' disabled' : ''}><small>Pouvoir ${k + 1}${k && !ok ? ` · ${icon('lock')}Niv. ${ALT_LV}` : ''}</small><span>${txt || '<i>Pas d’effet.</i>'}</span></button>`;
  return `<div class="altp">${row(0, chCard(id).txt)}${row(1, chCard(id, 1).txt)}</div>`;
}
/* Carte du mode Charge : le cadre des cartes du jeu, avec le coût, la force, la portée et le texte du mode Charge. */
function chCardHTML(id, o) {
  o = o || {};
  const d = chCard(id, o.alt), f = o.f != null ? o.f : d.f, r = o.r != null ? o.r : d.r, txt = o.txt != null ? o.txt : d.txt, cost = o.cost != null ? o.cost : d.cost;
  let h = cardHTML0(id, { lv: o.lv || 1, fin: o.own && o.fin === undefined ? undefined : o.fin || 0, act: o.act, cls: 'chcard' + (o.cls ? ' ' + o.cls : ''), attr: o.attr || '', badge: o.badge });
  h = h.replace(/^(<\w+ class="[^"]*?) tl\b/, '$1').replace(/<span class="c-cost[^"]*">[^<]*<\/span>/, `<span class="c-cost${cost < d.cost ? ' cheap' : cost > d.cost ? ' dear' : ''}">${cost}</span>`);
  if (d.hero) h = h.replace(/<span class="c-stats[^"]*">[\s\S]*?<\/span>(?=\s*<span class="c-text)/, `<span class="c-stats n2 chstats"><b class="c-atq${f > d.f ? ' up' : f < d.f ? ' dn' : ''}" title="Force">${icon('fist')}${f}</b><b class="c-spd${r > d.r ? ' up' : r < d.r ? ' dn' : ''}" title="Portée : nombre de cases jusqu’à un accumulateur">${icon('target')}${r}</b></span>`);
  const n = String(txt).replace(/<[^>]+>/g, '').length;
  h = h.replace(/<span class="c-text[^"]*"><span>[\s\S]*<\/span><\/span>/, `<span class="c-text chtxt${n > 105 ? ' long xl xxl' : n > 78 ? ' long xl' : n > 48 ? ' long' : ''}"><span>${txt || '<i>Pas d’effet.</i>'}</span></span>`);
  if (!d.hero) {   // v193 : le rayon d'action du sort
    const R = chSpR(id), rt = chSpRTxt(R);
    if (rt) h = h.replace(/<span class="c-text/, `<span class="c-stats n2 chstats sprng"><b class="c-ph" aria-hidden="true"></b><b class="c-spd" title="Rayon d’action : ${chSpRDesc(R)}">${icon('target')}${rt}</b></span><span class="c-text`);
  }
  if (d.kw.mob) h = h.replace(/(<\/(div|button)>)\s*$/, `<i class="ch-mobb" title="Mobile : se déplace une fois par manche">${icon('speed')}</i>$1`);
  return h;
}
/* v203 (demande de l'utilisateur) : la carte qu'un héros ou un sort invoque, montrée sous son aperçu et dans la fiche du héros,
   avec la force et le mot-clé que l'invocation lui donne. Une carte qui invoque une copie d'elle-même ne se répète pas. */
function chSumList(id, alt) {
  if (!CARDS[id]) return [];
  const out = [];
  chCard(id, alt).fx.forEach(e => { if ((e.a === 'sum' || e.a === 'gft') && e.t !== id && CARDS[e.t] && !out.some(x => x.t === e.t && x.n2 === e.n2 && x.k === e.k)) out.push(e); });
  return out;
}
function chSumHTML(id, cls, alt) {
  const L = chSumList(id, alt); if (!L.length) return '';
  return `<div class="ch-sum${cls ? ' ' + cls : ''}">${L.map(e => {
    const d = chCard(e.t), n = e.n || 1, tok = CARDS[e.t].rar === 'T' && /^<b>Invoqué<\/b>/.test(d.txt);
    const txt = e.k ? chText({ hero: d.hero, fx: d.fx, kw: Object.assign({}, d.kw, { [e.k]: 1 }) }) : tok ? '<b>Invoqué</b> : il compte par sa force.' : d.txt;
    return `<figure><figcaption>Invoque${n > 1 ? ` <b>×${n}</b>` : ''}</figcaption>${chCardHTML(e.t, { f: e.n2 || d.f, txt })}</figure>`;
  }).join('')}</div>`;
}
/* pv : aperçu d'un coup (voir chSetPv). S est alors la partie après le coup, pv.S0 celle d'avant. */
/* v181 : cadrage des héros dans les hexagones. Comme sur les cartes et l'ancien plateau, on cale la tête (repère ILLUS_HEAD : position
   dans l'image et échelle du héros) au milieu de la case, à 30 % de sa hauteur (voir style.css). Un détouré sans repère : on l'estime
   une fois sur sa silhouette (canal alpha), réglé sur les repères connus. Ces estimations ne servent qu'au plateau : les cartes
   (main, Collection, decks) ne changent pas. */
const CH_HEAD = {};
function chHeadCalc(im) {
  const iw = im.naturalWidth, ih = im.naturalHeight; if (!iw || !ih) return '';
  const q = Math.max(1, Math.round(Math.max(iw, ih) / 320)), w = Math.ceil(iw / q), h = Math.ceil(ih / q);
  let d; try { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h); d = g.getImageData(0, 0, w, h).data; } catch (e) { return ''; }
  let y0 = -1, y1 = -1; const rows = [];
  for (let y = 0; y < h; y++) { let sx = 0, n = 0; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128) { sx += x; n++; } rows.push(n > 1 ? sx / n : -1); if (n > 1) { if (y0 < 0) y0 = y; y1 = y; } }
  if (y0 < 0 || y1 - y0 < h * .2) return '';
  // centre médian de la tête et du buste (5 à 40 % de la silhouette en partant du haut) ; tête ~9 % sous le haut de la silhouette
  const band = rows.slice(y0 + Math.round((y1 - y0) * .05), y0 + Math.round((y1 - y0) * .4) + 1).filter(v => v >= 0).sort((a, b) => a - b);
  const r = v => Math.round(v * 1000) / 1000, hx = (band.length ? band[band.length >> 1] : w / 2) / w + .01, hy = y0 / h + .09, k = Math.max(1.2, Math.min(2, 1.55 / ((y1 - y0) / h)));
  return `--hx:${r(hx)};--hy:${r(hy)};--k:${r(k)}`;
}
function chHeadEst(src) {
  if (src in CH_HEAD) return CH_HEAD[src];
  CH_HEAD[src] = '';
  const im = new Image();
  im.onload = () => {
    const v = CH_HEAD[src] = chHeadCalc(im); if (!v) return;
    document.querySelectorAll('.ch-b .ch-fig').forEach(el => { const i = el.querySelector('img.figcut'); if (i && i.getAttribute('src') === src) el.setAttribute('style', v); });
    // v185 : aussi les miniatures du deck (le style va sur l'image : la case garde son fond)
    document.querySelectorAll('.mi-art img.figcut').forEach(i => { if (i.getAttribute('src') === src && !/--hy/.test(i.getAttribute('style') || '')) v.split(';').forEach(p => { const k = p.split(':'); if (k[1]) i.style.setProperty(k[0].trim(), k[1].trim()); }); });
  };
  im.src = src; return '';
}
function chFigHTML(c, sk, va) {
  // v257 : va = jeton venu d'une carte posée en variante (le Cadeau d'un Père Noël variante) : son image variante
  let h = figure(heroArt(c, 1, sk)); if (va && typeof ILLUS_CUT !== 'undefined' && ILLUS_CUT[c.id + '-variante']) h = h.replace(ILLUS_CUT[c.id], ILLUS_CUT[c.id + '-variante']);
  const src = / class="fig[^"]*figcut/.test(h) && !/--hy/.test(h) ? (/src="([^"]+)"/.exec(h) || [])[1] : '';
  const st = src ? chHeadEst(src) : '';
  return `<span class="ch-fig"${st ? ` style="${st}"` : ''}>${h}</span>`;
}
function chTileHTML(S, s, i, P, hint, pv, fd, rb) {
  const t = CHT[i], u = S.p[s].b[i], ry = s === 0 ? t.y : 2 - t.y, cx = t.y === 1 ? t.x + 1 : t.x + 0.5;
  let inner = '<span class="ch-in"></span>', cls = Math.min(CHD[i][0], CHD[i][1]) === 1 ? ' near' : '', pick = '';
  // v190 : tes cartes posées en attente sur cette case, et la carte de l'aperçu (gh)
  const spl = chSpls(S, s, i), pds = chPdAt(S, 0, s, i), gh = pv && pv.id && s === pv.s && i === pv.i ? pv.id : '';
  const pdH = pds.find(x => chCard(x.id).hero) || (gh && chCard(gh).hero ? { id: gh, f: pv.f, g: 1 } : null);
  const spx = pds.filter(x => !chCard(x.id).hero).concat(gh && !chCard(gh).hero ? [{ id: gh, g: 1 }] : []), sps = spx.map(x => x.id), spTop = spx[spx.length - 1];
  // v212 : la dernière carte posée se déplace ou se reprend (bord pointillé, on la glisse)
  const L = chMy(S) && !pv ? chPdLast(S, 0) : null;
  if (L && L.s === s && L.t === i) cls += ' pdl';
  if (pv && s === pv.s && i === pv.i) cls += ' pvt';
  if (pv && pv.z[s] && pv.z[s][i]) cls += ' pvz';   // v190 : la portée du sort de l'aperçu
  if (hint != null) { cls += hint.me || hint.foe ? ' pick' : ' pick z'; pick = `<em class="ch-hint">${chHintTxt(hint)}</em>`; }
  if (chHero(u)) {
    const c = CARDS[u.id], f = chF(S, s, i, P), r = chRange(S, s, i, P), dl = f - u.f0, mv = s === 0 && chMovable(S, i);
    const pvc = [];
    if (pv) {   // v190 : l'aperçu ne joue pas le coup sur le terrain ; il montre ce qu'il changerait une fois révélé
      const jb = pv.B.p[s].b.findIndex(v => v && v.uid === u.uid), jt = pv.T.p[s].b.findIndex(v => v && v.uid === u.uid);
      if (jb >= 0 && jt < 0) { cls += ' pvgone pvx'; pvc.push('<i class="ch-pv dn">✖</i>'); }
      else if (jb >= 0) {
        const o = pv.B.p[s].b[jb], w = pv.T.p[s].b[jt], pd = chF(pv.T, s, jt, pv.PT) - chF(pv.B, s, jb, pv.PB);
        if (pd) pvc.push(`<i class="ch-pv ${pd > 0 ? 'up' : 'dn'}">${chSigned(pd)}</i>`);
        if (w.frz > 0 && !(o.frz > 0)) pvc.push(`<i class="ch-pv fz">${icon('snow')}</i>`);
        if (w.brn > (o.brn || 0)) pvc.push(`<i class="ch-pv br">${icon('flame')}</i>`);
        if (o.shd && !w.shd) pvc.push(`<i class="ch-pv dn">${icon('shield')}✖</i>`);
        else if (w.shd && !o.shd) pvc.push(`<i class="ch-pv up">${icon('shield')}</i>`);
        if (w.sil && !o.sil) pvc.push(`<i class="ch-pv dn">${icon('mask')}</i>`);
        if (jt !== jb) pvc.push('<i class="ch-pv dn">⇢</i>');
        if (pvc.length) cls += ' pvx';
      }
    }
    cls += ' hero' + (u.shd ? ' shd' : '') + (u.frz > 0 ? ' frz' : '') + (u.brn > 0 ? ' brn' : '') + (u.sil ? ' sil' : '') + (u.slp ? ' slp' : '') + (dl > 0 ? ' buff' : dl < 0 ? ' debuff' : '') + (mv && !pv ? ' mob' : '') + (s === 0 && CHU.mv === i && !pv ? ' on' : '');
    inner += `${pick}${chFigHTML(c, s === 0 ? undefined : 0, u.av)}${u.shd ? '<i class="ch-shd"></i>' : ''}<i class="ch-r">${'◆'.repeat(Math.min(r, 4))}</i>
      <b class="ch-f${dl > 0 ? ' up' : dl < 0 ? ' dn' : ''}${f < 0 ? ' neg' : ''}">${f < 0 ? chMinus(f) : f}</b>${dl ? `<i class="ch-d ${dl > 0 ? 'up' : 'dn'}">${dl > 0 ? '+' + dl : chMinus(dl)}</i>` : ''}
      <i class="ch-st">${chIco(u)}</i>${u.eqn ? `<i class="ch-eqd" title="Équipé">${icon('hex')}</i>` : ''}${mv && !pv ? `<i class="ch-mv" title="Mobile : glisse-le sur une case vide">${icon('speed')}</i>` : ''}${pvc.length ? `<i class="ch-pvs">${pvc.join('')}</i>` : ''}`;
    if (sps.length) { cls += ' pdo'; inner += chPdCardHTML(spTop, 'ov'); }   // v212 : un sort posé sur ce héros, au format carte
    else if (spl.length && !chSpGone(S, s, i)) {   // v188 : un sort révélé sur ce héros : son image passe sur la case, puis s'efface
      const x = spl[spl.length - 1], T0 = CHU.spT || (CHU.spT = {}), t0 = T0[x.uid] || (T0[x.uid] = Date.now());
      inner += `<span class="ch-spa ov" style="background-image:url('${chSpImg(x.id)}');animation-delay:-${((Date.now() - t0) / 1000).toFixed(2)}s"></span>`;
    }
  } else if (pdH) {   // v190 : un héros posé en attente (ou celui de l'aperçu) : il n'agit pas encore. v212 : il reste au format carte jusqu'à sa révélation
    cls += ' hero pd' + (pdH.g ? ' pvnew' : '');
    inner += pick + chPdCardHTML(pdH, sps.length ? 'und' : '', S);
    if (sps.length) inner += chPdCardHTML(spTop, 'ov');
  } else if (!u && (sps.length || (spl.length && !chSpGone(S, s, i)))) {   // un sort sur une case vide : le tien en attente, ou un sort révélé (jusqu'à la fin de la manche)
    cls += ' spl' + (sps.length ? ' pd' : '') + (gh && !chCard(gh).hero ? ' pvnew' : '');
    inner += (sps.length ? chPdCardHTML(spTop) : chSpTile(spl[spl.length - 1].id)) + pick;
  } else if (u && u.sp && !chSpGone(S, s, i)) {   // v184 : un sort révélé montre son image sur sa case
    cls += ' spl';
    inner += chSpTile(u.sp);
  }
  else if (fd) { cls += ' fd'; inner += chBackHTML(S.p[s].fac) + pick; }   // carte posée, pas encore révélée (Voyance)
  else inner += pick;
  if (rb) { if (!/ (hero|spl)\b/.test(cls)) cls += ' fd'; inner += chBackHTML(rb.f) + (rb.n > 1 ? `<i class="ch-bkn">×${rb.n}</i>` : ''); }   // v199 : face cachée jusqu'à sa révélation
  const FL = CHU.flip, fa = FL && FL.s === s && FL.i === i ? Date.now() - FL.t : -1;   // v199 : la carte qui vient de se retourner
  let fst = '';
  if (fa >= 0 && fa < 900) { cls += ' flip'; fst = `;--fd:-${(fa / 1000).toFixed(2)}s`; inner += chBackHTML(FL.f, 'out'); }
  if (!u) { const T = chT(S); if (T.tile && T.tile(i)) { cls += ' tb'; inner += `<i class="ch-tb">${icon(T.i)}</i>`; } }   // cases favorisées par le terrain
  return `<button class="ch-t${cls}" data-act="chtile" data-s="${s}" data-i="${i}" style="--cx:${cx};--ry:${ry}${fst}" aria-label="Case ${i + 1}${chHero(u) ? ' : ' + esc(CARDS[u.id].name) : pdH ? ' : ' + esc(CARDS[pdH.id].name) + ' (en attente)' : rb ? ' : carte face cachée' : ''}">${inner}</button>`;
}
const chSpImg = id => typeof sortImg === 'function' ? sortImg(id) : '';   // v251 : image variante des ballons et des armes
/* v287 (demande de l'utilisateur) : un sort lancé disparaît avec son effet ; il ne revient plus sur sa case de la manche. */
const chSpGone = (S, s, i) => !!(CHU.spGone && CHU.spGone.r === S.r && CHU.spGone[s + ':' + i]);
function chSpOut(host, s, j, d) {
  if (!CHU.spGone || CHU.spGone.r !== CH.r) CHU.spGone = { r: CH.r };
  if (CHU.spGone[s + ':' + j] === 0) return; CHU.spGone[s + ':' + j] = 0;   // déjà en train de partir
  setTimeout(() => { if (host.isConnected && !host.classList.contains('hero')) host.classList.remove('spl'); }, d * 1000 + 950);   // la case perd aussi son fond violet
  const el = host.querySelector('.ch-spa, .ch-spl'); setTimeout(() => { CHU.spGone[s + ':' + j] = 1; }, d * 1000 + 700);
  if (!el || CH_RM) return;
  el.animate([{ transform: 'scale(1)', opacity: 1, filter: 'none' }, { transform: 'scale(1.18)', opacity: 1, filter: 'brightness(2.2)', offset: .35 }, { transform: 'scale(.2) rotate(-20deg)', opacity: 0, filter: 'brightness(3) blur(2px)' }], { duration: 700, delay: d * 1000 + 250, easing: 'ease-in', fill: 'forwards' });
}
const chSpTile = id => chSpImg(id) ? `<span class="ch-spa" style="background-image:url('${chSpImg(id)}')"></span>` : `<span class="ch-spl">${icon(CARDS[id].icon || 'star')}</span>`;
/* v212 (règle de l'utilisateur) : une carte posée reste au format carte jusqu'à sa révélation (x : { id, f : force prévue, c : énergie payée }).
   cls 'ov' : un sort posé sur un héros (décalé, par-dessus) ; 'und' : le héros sous ce sort. */
const chPdCardHTML = (x, cls, S) => `<span class="ch-pdc${cls ? ' ' + cls : ''}">${chCardHTML(x.id, { alt: S && chAlt(S, 0, x.id), f: chCard(x.id).hero && x.f != null ? x.f : undefined, r: S && chCard(x.id).hero ? chRangeAt(S, 0, x.id, x.t) : undefined, cost: x.c != null ? x.c : undefined })}</span>`;
const chSpOv = id => chSpImg(id) ? `<span class="ch-spa ov hold" style="background-image:url('${chSpImg(id)}')"></span>` : `<span class="ch-spl ov">${icon(CARDS[id].icon || 'star')}</span>`;
/* v188 : où peut aller la carte hi de ta main ? Un héros : camp 0, case vide (v190 : ni réservée par un héros en attente). Un sort : son camp (1 pour une attaque), toute case. */
const chCardSide = (S, hi) => { const id = S.p[0].hand[hi]; return id && !chCard(id).hero && chSpFoe(id) ? 1 : 0; };
function chCanDrop(S, hi, s, i) {
  const id = S.p[0].hand[hi]; if (!id || i < 0 || i >= CHT.length) return false;
  return chCard(id).hero ? s === 0 && !S.p[0].b[i] && !chPdHero(S, 0, i) : s === chCardSide(S, hi);
}
/* ---------- Aperçu d'un coup (v190) ----------
   Le coup n'est pas joué sur le terrain : une carte n'agit qu'une fois révélée. On le simule sur une copie où tes cartes en attente
   sont révélées (B), puis avec le coup en plus (T) : l'écart entre les deux, c'est ce que le coup changerait (l'adversaire n'y joue rien). */
function chSim(S, pi) {
  const C = chClone(S), p = C.p[pi]; C.ph = 'rev'; C.pd = null;
  chPd(S, pi).forEach(x => { p.hand.push(x.id); p.nrg += x.c; chApply(C, pi, { k: 'play', id: x.id, t: x.t }); });
  return C;
}
function chTry(B, k, a, i, id) {   // k 'card' : la carte id ; k 'mv' : a = case de départ
  const T = chClone(B);
  if (k === 'card') { const h = T.p[0].hand.indexOf(id); return h >= 0 && chPlay(T, 0, h, i) ? T : null; }
  return chMove(T, 0, a, i) ? T : null;
}
/* Ce que le coup change au décompte (si la partie finissait maintenant), pour chaque camp. */
function chSwing(S, T) {
  const P0 = chPerm(S), P1 = chPerm(T);
  const side = pi => chScore(T, pi, P1) - chScore(S, pi, P0);
  const me = side(0), foe = side(1);
  return { me, foe, net: me - foe };
}
const chSigned = n => n > 0 ? '+' + n : n < 0 ? chMinus(n) : '+0';
const chPick = () => CHU.sel >= 0 ? ['card', CHU.sel] : CHU.mv >= 0 ? ['mv', CHU.mv] : null;
/* v190 (règle de l'utilisateur) : sur chaque case possible, ce que le coup te rapporte (en haut) et ce qu'il change pour l'adversaire
   (en bas, en rouge), séparément : plus de total qui additionne les deux. */
const chHintTxt = h => h.me || h.foe ? `${h.me || !h.foe ? `<b class="m">${chSigned(h.me)}</b>` : ''}${h.foe ? `<b class="o" title="Pour l’adversaire">${chSigned(h.foe)}</b>` : ''}` : '+0';
let CHHC = null;   // les chiffres des cases, gardés tant que rien ne change
function chHints(S) {
  const h = { s: 0 }, k = chPick();
  if (!chMy(S) || !k) return h;
  const id = k[0] === 'card' ? S.p[0].hand[k[1]] : '';
  if (k[0] === 'card' && (!id || chCost(S, 0, id) > S.p[0].nrg)) return h;
  const key = [k, id, S.r, S.p[0].nrg, S.p[0].hand.join(), JSON.stringify(S.pl[0]), S.p[0].b.map(u => u ? u.uid : 0).join()].join('|');
  if (CHHC && CHHC.S === S && CHHC.key === key) return CHHC.h;
  const sp = !!id && !chCard(id).hero, B = chSim(S, 0);   // v188 : un sort vise toutes les cases de son camp
  if (sp) h.s = chCardSide(S, k[1]);
  (sp ? CHT.map((_, i) => i) : chFree(S, 0)).forEach(i => { const T = chTry(B, k[0], k[1], i, id); if (T) { const w = chSwing(B, T); h[i] = { me: w.me, foe: w.foe }; } });
  CHHC = { S, key, h };
  return h;
}
/* Case visée (survol à la souris, ou carte glissée au-dessus) : la portée de la carte et ce que le coup changerait (v190 : sans le jouer). */
function chSetPv(i, s) {
  s = s || 0;
  const S = CH, k = chPick(), cur = CHU.pv && CHU.pv.S0 === S ? CHU.pv.i + ':' + (CHU.pv.s || 0) : '-1:0';
  if (i + ':' + (i < 0 ? 0 : s) === cur) return;
  CHU.pv = null;
  const ok = i >= 0 && k && (k[0] === 'card' ? chCanDrop(S, k[1], s, i) : s === 0 && !S.p[0].b[i] && !chPdHero(S, 0, i));
  if (ok && chMy(S) && !chAutoOn()) {   // v187 : pas d'aperçu en mode auto
    const card = k[0] === 'card', id = card ? S.p[0].hand[k[1]] : S.p[0].b[k[1]].id, B = chSim(S, 0), T = chTry(B, k[0], k[1], i, id);
    if (T) {
      const d = chCard(id), z = [[], []];
      if (card && !d.hero) z[s] = chZone(chSpR(id), i);
      CHU.pv = { S0: S, B, T, PB: chPerm(B), PT: chPerm(T), i, s, k, id: card ? id : '', f: card && d.hero ? chHandF(S, 0, id) + chGearF(S, 0, id) : 0, z };
    }
  }
  chRedraw();
}
function chPvText(pv) {
  const B = pv.B, T = pv.T, sw = chSwing(B, T), foe = esc(pv.S0.p[1].name), id = pv.id || pv.S0.p[0].b[pv.k[1]].id;
  const extra = [], tm = T.p[0], bm = B.p[0], dn = tm.nx + tm.nmax - bm.nx - bm.nmax, dh = tm.hand.length - bm.hand.length + (pv.id ? 1 : 0);
  if (dn > 0) extra.push(`+${dn} énergie ensuite`);
  if (dh > 0) extra.push(`pioche ${dh}`);
  const gone = [0, 1].reduce((n, s) => n + chUnits(B, s).filter(({ u }) => !T.p[s].b.some(v => v && v.uid === u.uid)).length, 0);
  if (gone) extra.push(`${gone} héros retiré${gone > 1 ? 's' : ''}`);
  const R = pv.id ? chSpR(pv.id) : null, rt = R && R.k ? ` · rayon : ${chSpRTxt(R)} (${chSpRDesc(R)})` : '';
  return `<b>Aperçu</b> ${esc(CARDS[id].name)} : ${chSigned(sw.me)} pour toi, ${chSigned(sw.foe)} pour ${foe}${rt}${extra.length ? ' · ' + extra.join(', ') : ''}`;
}
/* v180 : les auras. Un héros à effet Permanent porte un cercle qui pulse, de la taille de ce qu'il touche : sa case (lui seul),
   ses voisins, ou tout ton camp. Vert : il renforce les tiens · rouge : il affaiblit l'adversaire · cyan : il protège · bleu : portée.
   v183 : chaque héros porte un cercle jaune, sa portée : il englobe les accumulateurs qu'il atteint (v187 : en permanence, discret).
   Le dernier révélé brille. Ces cercles disparaissent après la révélation ; seules les auras restent.
   Une aura qui vise l'adversaire marque aussi, en pointillé, les héros adverses qu'elle touche. La pulsation garde sa cadence
   d'un affichage à l'autre (délai négatif tiré de l'horloge). */
function chAuraHTML(S, s, P, pv) {
  const out = [], ph = `animation-delay:-${(Date.now() % 2000) / 1000}s`;
  // v187 : la portée est montrée en permanence par un fin cercle jaune discret ; pendant la révélation, celle du dernier révélé ressort un peu.
  const rv = S.ph === 'rev' && !S.over && CHM && CHM.rvu || [];
  if (!S.over) {
    P = P || chPerm(S); const last = rv[rv.length - 1], dl = `animation-delay:-${(Date.now() - (CHU.rvT || 0)) / 1000}s`;
    chUnits(S, s).forEach(({ u, i }) => {
      const t = CHT[i], ry = s === 0 ? t.y : 2 - t.y, cx = t.y === 1 ? t.x + 1 : t.x + 0.5, r = chRange(S, s, i, P), now = u.uid === last;
      out.push(`<i class="ch-rng${now ? ' now' : ''}" style="--cx:${cx};--ry:${ry};--rr:${Math.max(.5, .25 + .9 * r)};${now ? dl : ''}"></i>`);
    });
  }
  if (!S.over && S.ph === 'plan') {   // v190 : la portée des héros posés en attente (pointillés) ; celle de la carte de l'aperçu
    const at = (i, rr, c) => { const t = CHT[i], ry = s === 0 ? t.y : 2 - t.y, cx = t.y === 1 ? t.x + 1 : t.x + 0.5; out.push(`<i class="ch-rng ${c}" style="--cx:${cx};--ry:${ry};--rr:${Math.max(.5, rr)}"></i>`); };
    if (s === 0) chPd(S, 0).forEach(x => { const d = chCard(x.id); if (d.hero) at(x.t, .25 + .9 * chRangeAt(S, 0, x.id, x.t), 'pd'); });
    if (pv && pv.id && pv.s === s) { const d = chCard(pv.id), R = chSpR(pv.id); if (d.hero) at(pv.i, .25 + .9 * chRangeAt(S, s, pv.id, pv.i), 'pvr'); else if (R && R.k === 'n') at(pv.i, .25 + .9 * R.r, 'pvr sp'); }
  }
  const ring = (i, cls) => { const t = CHT[i], ry = s === 0 ? t.y : 2 - t.y, cx = t.y === 1 ? t.x + 1 : t.x + 0.5; out.push(`<i class="ch-aura ${cls}" style="--cx:${cx};--ry:${ry};${ph}"></i>`); };
  const col = e => e.a === 'prot' ? 'au-p' : e.a === 'rng' ? 'au-r' : (e.n || 0) < 0 ? 'au-m' : 'au-b';
  chUnits(S, s).forEach(({ u, i }) => {
    const e = !(u.frz > 0) && u.fx.find(x => x.w === 'perm'); if (!e) return;   // v184 : gelé, son aura s'éteint
    const foe = e.t === 'face' || e.t === 'foes' || e.t === 'frozen' || e.t === 'burning';
    ring(i, col(e) + ' ' + (e.t === 'self' || foe ? 'r0' : e.t === 'adj' ? 'r1' : 'r2'));
  });
  chUnits(S, 1 - s).forEach(({ u, i }) => {
    const e = !(u.frz > 0) && u.fx.find(x => x.w === 'perm' && (x.t === 'face' || x.t === 'foes' || x.t === 'frozen' || x.t === 'burning')); if (!e) return;
    chPermT(S, 1 - s, i, e).forEach(([z, j]) => z === s && ring(j, col(e) + ' r0 tgt'));
  });
  return out.length ? `<div class="ch-auras">${out.join('')}</div>` : '';
}
function chBoardHTML(S, s, pv) {
  // v194 : les chiffres des cases restent pendant l'aperçu (atténués) : sans eux, les autres cases n'étaient plus jouables et l'aperçu clignotait d'une case à l'autre.
  const p = S.p[s], P = chPerm(S), n = chAccNow(S, s, P), H0 = chHints(S), H = H0.s === s ? H0 : {}, FD = chFdTiles(s), RB = chRvBacks()[s];
  const tiles = CHT.map((t, i) => chTileHTML(S, s, i, P, H[i], pv, FD[i], RB[i]));
  // v179 : la charge de chaque accumulateur si la partie finissait maintenant (décompte final une fois la partie finie). v190 : sans les cartes en attente.
  const nb = pv ? chAccNow(pv.B, s, pv.PB) : null, nt = pv ? chAccNow(pv.T, s, pv.PT) : null;
  const R = pv && pv.id && pv.s === s && chCard(pv.id).fx.some(e => /^acc/.test(e.t || '')) ? chSpR(pv.id) : null;   // un sort qui charge ou vide : les accumulateurs à sa portée
  const accs = [0, 1].map(a => {
    const v = n[a], d = pv ? nt[a] - nb[a] : 0, z = R && (R.k === 'all' || (R.k === 'n' && CHD[pv.i][a] <= R.r));
    return `<div class="ch-acc a${a}${v < 0 ? ' neg' : ''}${S.over ? ' fin' : ''}${z ? ' pvz' : ''}" data-act="chacc" role="button" tabindex="0" data-s="${s}" data-a="${a}" title="Accumulateur : ${chNum(v)} de charge ${S.over ? 'au décompte final' : 'si la partie finissait maintenant'}"><b>${chNum(v)}</b>${d ? `<i class="ch-pva ${d > 0 ? 'up' : 'dn'}">${chSigned(d)}</i>` : ''}</div>`;
  });
  return `<div class="ch-b s${s}${pv ? ' pv' : ''}" style="--fc:${(FACTIONS[p.fac] || FACTIONS.neutre).c}">${tiles.join('')}${chAuraHTML(S, s, P, pv)}${accs.join('')}</div>`;
}
function chHandHTML(S) {
  const p = S.p[0], my = chMy(S), dw = chDrawMark(S);
  const st = chDcState(S);   // v311 : une carte reçue par un pouvoir n'est pas encore dans la main (pas de trou) ; elle y entre quand son animation descend
  return p.hand.map((id, hi) => st[hi] === 'w' || st[hi] === 'd' ? '' : chCardHTML(id, { alt: chAlt(S, 0, id), act: 'chcard', attr: ` data-hi="${hi}"${dw[hi] && !st[hi] ? ` data-dd="${dw[hi]}"` : ''}`, cost: chCost(S, 0, id), f: chHandF(S, 0, id), r: chHandR(S, 0, id), cls: (CHU.sel === hi ? 'sel' : '') + (!my || chCost(S, 0, id) > p.nrg ? ' no' : '') + (st[hi] ? ' dcw' : dw[hi] ? ' drw' : '') })).join('') || '<p class="muted ch-empty">Plus de cartes en main.</p>';
}
/* v311 : place dans la main → 'w' (pas encore arrivée : absente) ou 'i' (en train d'arriver : place prise, carte invisible).
   CHU.dcx : [{ id, s: 'w' | 'i' }] ; une carte reçue est l'une des dernières de la main portant cet id. */
function chDcState(S) {
  const out = {}, L = (CHU.dcx = (CHU.dcx || []).filter(x => x.t > Date.now())).slice(), h = S.p[0].hand;
  for (let hi = h.length - 1; hi >= 0 && L.length; hi--) { const k = L.findIndex(x => x.id === h[hi]); if (k >= 0) { out[hi] = L[k].s; L.splice(k, 1); } }
  // v315 : ta pioche qui attend la fin d'une carte reçue par un pouvoir n'est pas encore dans la main ('d')
  const K = CHU.hk, now = Date.now(), key = CHM && CHM.mode === 'local' ? CHM.vr || 0 : 0;
  if (K && CHU.dcEnd > now) h.forEach((id, hi) => { const t0 = K.t[key + ':' + id]; if (!(hi in out) && t0 >= CHU.dcEnd - 5 && t0 > now + 30) out[hi] = 'd'; });
  return out;
}
const chHandN = S => S.p[0].hand.length - Object.values(chDcState(S)).filter(v => v === 'w' || v === 'd').length;
/* v212 (demande de l'utilisateur) : animation de pioche. Une carte qui arrive dans la main (main de départ, pioche de chaque manche,
   effet qui pioche) part du deck (en haut, sous ton nom) et vient se poser dans la main. Une carte reprise du terrain n'est pas une pioche.
   Renvoie { place dans la main : heure de départ de son animation }. Chaque joueur de l'appareil a sa propre main (duel à deux). */
const CH_DRW = 700;
function chDrawMark(S) {
  const K = CHU.hk || (CHU.hk = { v: {}, t: {} }), key = CHM && CHM.mode === 'local' ? CHM.vr || 0 : 0, now = Date.now(), p = S.p[0];
  const pool = (K.v[key] || []).slice(), out = {};
  let n = 0;
  p.hand.forEach((id, hi) => {
    const j = pool.indexOf(id), tk = key + ':' + id;
    if (j >= 0) { pool.splice(j, 1); const t0 = K.t[tk]; if (t0 && now - t0 < CH_DRW) out[hi] = t0; return; }
    const t0 = Math.max(now, CHU.cd || 0, CHU.dcEnd || 0) + (n++) * 170;   // v315 : ta pioche attend que les cartes reçues par un pouvoir soient arrivées
    K.t[tk] = t0; out[hi] = t0;
    if (!CH_RM) setTimeout(() => { if (CUR === 'charge') SFX.play('draw'); }, t0 - now + 60);
  });
  K.v[key] = p.hand.concat(chPd(S, 0).map(x => x.id));
  return out;
}
/* Après chaque dessin : d'où part chaque carte piochée (le compteur du deck) et où elle en est de son animation. */
/* v315 (demande de l'utilisateur) : une carte reçue par un pouvoir (ballon…) se place d'abord ; ta pioche n'arrive qu'après (t). */
function chDrawDelay(t) {
  CHU.dcEnd = Math.max(CHU.dcEnd || 0, t);
  const K = CHU.hk; if (!K || !CH) return;
  const key = CHM && CHM.mode === 'local' ? CHM.vr || 0 : 0, now = Date.now(); let n = 0;
  SCREEN.querySelectorAll('.ch-hand .card.drw[data-hi]').forEach(el => {
    if (+el.dataset.dd >= CHU.dcEnd) return;
    const t0 = CHU.dcEnd + (n++) * 170; K.t[key + ':' + CH.p[0].hand[+el.dataset.hi]] = t0; el.dataset.dd = t0;
    setTimeout(() => { if (CUR === 'charge') SFX.play('draw'); }, t0 - now + 60);
  });
  if (n) { draw(); [...new Set(Object.values(K.t).filter(x => x >= CHU.dcEnd - 5 && x > now))].forEach(x => setTimeout(() => { if (CUR === 'charge') draw(); }, x - now + 10)); }
}
function chDrawFly(el) {
  const cs = el.querySelectorAll('.ch-hand .card.drw'); if (!cs.length) return;
  const dk = el.querySelector('.ch-pl.me .ch-who small') || el.querySelector('.ch-pl.me'), r0 = dk ? dk.getBoundingClientRect() : null, now = Date.now();
  cs.forEach(c => {
    c.style.animation = 'none';
    const r = c.getBoundingClientRect();
    c.style.setProperty('--dd', ((+c.dataset.dd || now) - now) + 'ms');
    if (r0) { c.style.setProperty('--dx', Math.round(r0.left + r0.width / 2 - r.left - r.width / 2) + 'px'); c.style.setProperty('--dy', Math.round(r0.top + r0.height / 2 - r.top - r.height / 2) + 'px'); }
    c.style.animation = '';
  });
}
function chStatus(S) {
  const loc = CHM && CHM.mode === 'local', who = esc(S.p[1].name);
  if (CHM && CHM.co && (CHM.stage === 'cwait' || CHM.stage === 'cend')) return `En attente de ${esc(CHM.co.n)}…`;
  if (S.over) return 'Partie terminée';
  if (S.ph === 'rev') { const l = S.last; return l ? (l.pi === 0 && !loc ? 'Tu révèles ' : esc(S.p[l.pi].name) + ' révèle ') + esc(CARDS[l.id].name) : 'Révélation'; }
  if (CHU.pass) return `À ${esc(S.p[0].name)} de jouer`;
  if (CHU.busy && chAutoOn()) return 'Mode auto : l’IA prépare ta manche…';
  if (S.done[0]) return `${loc ? esc(S.p[0].name) + ' a fini' : 'Tu as fini'} : en attente de ${who}…`;
  return loc ? esc(S.p[0].name) + ' : prépare ta manche' : 'Prépare ta manche';   // règle de l'utilisateur : rien ne dit si l'adversaire a fini
}
const chNum = n => (n < 0 ? chMinus(n) : String(n));
SCR.charge = el => {
  const S = CH, M = CHM;
  if (!S || !M) { el.innerHTML = '<div class="page"><p>Aucune partie en cours.</p><button class="btn primary" data-act="go" data-to="duel">Retour</button></div>'; return; }
  const loc = M.mode === 'local', plan = S.ph === 'plan', rv = S.ph === 'rev', me = S.p[0], foe = S.p[1], my = chMy(S);
  const pv = my && CHU.pv && CHU.pv.S0 === S ? CHU.pv : null, V = S, undo = my && !chAutoOn() && CHU.undo && CHU.undo.length;
  const T = chT(S), logo = f => (typeof facLogo === 'function' ? facLogo(f, 'ch-logo') : '');
  chAmb(S);   // fond et ambiance du terrain, derrière l'écran (v171)
  const bg = ` style="--t0:-${(performance.now() / 1000).toFixed(2)}s"`;   // les animations du terrain continuent d'un dessin à l'autre
  if (loc && CHU.pass && plan && !S.over) {   // duel à deux : l'autre joueur ne doit pas voir cette main
    el.innerHTML = `<div class="chg"${bg}><div class="ch-pass">${logo(me.fac)}<h2 class="caption">À ${esc(me.name)} de jouer</h2>
      <p>Manche ${S.r} sur ${CH_ROUNDS}. Passe l’appareil à ${esc(me.name)} : ${esc(foe.name)} ne doit pas voir sa main.</p>
      <button class="btn primary" data-act="chgo">C’est moi, ${esc(me.name)} : jouer</button><button class="btn small alt" data-act="chmenu">Menu</button></div></div>`;
    return;
  }
  const nc = foe.hand.length;
  /* v232 : le joueur qui mène est en surbrillance (plus de message « X mène »). Pendant la préparation, c’est celui qui révélera en premier
     (S.first : le meneur, tiré au sort à égalité) ; pendant la révélation et à la fin, celui qui a le meilleur score. */
  const sc0 = chScore(S, 0), sc1 = chScore(S, 1), lead = plan && !S.over ? S.first : sc0 > sc1 ? 0 : sc1 > sc0 ? 1 : -1;
  const fTurn = !S.over && (plan ? true : rv && M.cur === 1), mTurn = !S.over && (plan ? !S.done[0] : rv && M.cur === 0);
  const showHand = !loc || (plan && !S.done[0]);
  /* v176 : en haut les deux joueurs (toi à gauche, l'adversaire à droite) et la manche au milieu ; puis les terrains et la main ;
     en bas le menu, ta réserve d'énergie et le bouton de fin du tour avec son chrono. */
  el.innerHTML = `<div class="chg"${bg}>
    <div class="ch-main">
      <div class="ch-field">
        <div class="ch-hd">
          <div class="ch-pl me${mTurn ? ' turn' : ''}${lead === 0 ? ' lead' : ''}">${chAvHTML(S, 0)}<span class="ch-who"><b>${loc ? esc(me.name) : 'Toi'}</b><small>${me.deck.length} au deck</small></span><b class="ch-sc me" title="Ton score">${chNum(chScore(S, 0))}</b></div>
          <button class="ch-rnd${S.r === CH_ROUNDS ? ' last' : ''}" data-act="chterr" aria-label="Manche ${S.r} sur ${CH_ROUNDS}. Terrain : ${esc(T.n || '')}${chE(S) ? '. Événement : ' + esc(chE(S).n) : ''}">${T.i ? `<i class="ch-ti">${icon(T.i)}</i>` : ''}${chE(S) ? `<i class="ch-evi">${icon(chE(S).i)}</i>` : ''}<b>${S.r}<i>/${CH_ROUNDS}</i></b><small>Manche</small></button>
          <div class="ch-pl foe${fTurn ? ' turn' : ''}${lead === 1 ? ' lead' : ''}"><b class="ch-sc foe" title="Score de ${esc(foe.name)}">${chNum(chScore(S, 1))}</b><span class="ch-who"><b>${esc(foe.name)}</b><small>${nc} carte${nc > 1 ? 's' : ''} · ${icon('bolt')}${foe.nrg}</small></span>${chAvHTML(S, 1)}</div>
          ${typeof msChipHTML === 'function' ? msChipHTML() : ''}
        </div>
        ${chBoardHTML(V, 1, pv)}
        <div class="ch-cen">${pv ? `<span class="ch-pvbox">${chPvText(pv)}</span>` : M.co ? coBarHTML(S, M) : ''}</div>
        ${chBoardHTML(V, 0, pv)}
        <span class="ch-live" aria-live="polite">${chStatus(S)}</span>
      </div>
      <div class="ch-panel"><div class="ch-hand" style="--n:${showHand ? Math.max(1, chHandN(S)) : 1}">${showHand ? chHandHTML(S) : `<p class="muted ch-empty">${rv ? 'Révélation…' : 'Mains cachées'}</p>`}</div>
        <div class="ch-bot">
          <span class="ch-bl"><button class="ch-menu" data-act="chmenu" aria-label="Menu : mode auto, conseils, abandon">${icon(ICONS.menu ? 'menu' : 'cards')}</button>${typeof cnEmoOn === 'function' && cnEmoOn() ? `<button class="ch-menu ch-emo" data-act="chemo" aria-label="Réactions" title="Réactions">${icon('echo')}</button>` : ''}${undo ? `<button class="ch-undo chundo" data-act="chundo" title="Reprendre ton dernier coup" aria-label="Annuler ton dernier coup">↶</button>` : ''}</span>
          <span class="ch-orb${me.nrg > 0 ? '' : ' z'}" title="Ton énergie" aria-label="Ton énergie : ${me.nrg}">${icon('bolt')}<b>${me.nrg}</b></span>
          <span class="ch-br">${chTimeHTML(S)}</span>
        </div>
      </div>
    </div>
  </div>`;
  chDrawFly(el);
  chGhostPaint();
};
/* Portrait rond du chef d'un camp, avec son artéfact en pastille. */
function chAvHTML(S, pi) {
  const p = S.p[pi], F = FACTIONS[p.fac] || FACTIONS.neutre || {};
  const ck = p.chef && CHEFS[p.chef] ? p.chef : F.chef;   // v177 : le vrai adversaire (méchant de l'histoire, champion d'épreuve), sinon le chef de la faction
  const av = typeof avatarHTML === 'function' && ck && CHEFS[ck] ? avatarHTML(ck, 'ch-av') : typeof facLogo === 'function' ? facLogo(p.fac, 'ch-logo') : '';
  return `<span class="ch-avw" style="--hc:${F.c || '#888'}">${av}${chArtChip(S, pi)}${typeof rkChip === 'function' ? rkChip(pi) : ''}</span>`;
}
/* Petits textes animés sur les cases et les accumulateurs touchés. */
/* ---------- v180 : effets visuels ----------
   Chaque effet a son visuel (pose d'un héros selon sa faction et sa rareté, sort, buff, gel, brûlure, Bouclier, destruction…),
   dessiné dans un calque fixe au-dessus du plateau (rien n'est coupé par les cases en hexagone). Quand un héros ou un sort lance
   un effet sur une autre case, une boule d'énergie part de lui vers sa cible. Les cartes (main, Collection, decks) ne changent pas. */
const CH_RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const CH_VIS = { up: 'buff', dn: 'debuff', frz: 'frz', brn: 'brn', shd: 'shd', kill: 'kill', in: 'land', sp: 'spell', chg: 'chg', drn: 'drn' };
const CH_VCOL = { buff: '#46e07a', debuff: '#ff4a3a', frz: '#9fe0ff', brn: '#ff8a1f', shd: '#7ff3ff', brk: '#7ff3ff', blk: '#ffd21f', kill: '#ff5a3a', dbl: '#ffd21f',
  set: '#c8cbe0', heal: '#b8ffcf', sil: '#b0b4c8', slp: '#a99bff', warp: '#7ab8ff', swap: '#c78bff', copy: '#7ff3ff', prc: '#ff4a3a', rng: '#5abeff', eat: '#c060ff', push: '#ffffff',
  steal: '#c78bff', chg: '#7dff9b', drn: '#ff4a3a', vol: '#ffd21f', flow: '#ffe14a', cardin: '#7dff9b', cardout: '#ff8a7a', nrg: '#ffd21f', spell: '#b98bff', land: '#ffffff', move: '#3dff8a' };
/* Particules de chaque visuel : nombre, et le signe qu'elles portent (vide : un point). */
const CH_VPART = { buff: [3, '▲'], debuff: [3, '▼'], frz: [6, '❄'], brn: [6, ''], brk: [7, ''], kill: [10, ''], heal: [4, '✚'], prc: [6, ''], chg: [8, ''], drn: [8, ''],
  vol: [6, '✦'], steal: [6, ''], warp: [6, ''], spell: [6, ''], nrg: [5, '✦'], cardin: [1, ''], cardout: [1, ''], dbl: [4, '✦'], eat: [6, ''] };
const CH_FACP = { foudre: '◆', givre: '❄', celeste: '✦', neon: '■', acier: '■' };   // la forme des éclats de pose, selon la faction (sinon un point)
function chFxLayer() {
  let L = document.getElementById('chfxl');
  if (!L) { L = document.createElement('div'); L.id = 'chfxl'; L.className = 'ch-fxl'; document.body.appendChild(L); }
  return L;
}
const chHostOf = (s, j) => j === -7 ? SCREEN.querySelector(s === 0 ? '.ch-orb' : '.ch-pl.foe') : j === -9 ? SCREEN.querySelector(s === 0 ? '.ch-pl.me' : '.ch-pl.foe') : j < 0 ? SCREEN.querySelector(`.ch-acc[data-s="${s}"][data-a="${-1 - j}"]`) : SCREEN.querySelector(`.ch-b.s${s} .ch-t[data-i="${j}"]`);
const chMid = el => { const a = el.classList.contains('ch-pl') ? el.querySelector('.ch-av') || el : el, r = a.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.min(r.width, a === el && el.classList.contains('ch-pl') ? 56 : 1e4) }; };   // l'avatar, pour les effets sur la main et le deck
/* La boule d'énergie : de la case qui lance l'effet à sa cible. */
function chShot(L, a, b, col, d) {
  const A = chMid(a), B = chMid(b), o = document.createElement('i');
  o.className = 'ch-shot'; o.style.cssText = `left:${A.x}px;top:${A.y}px;--c:${col};--sw:${Math.round(Math.max(18, Math.min(B.w, A.w, 220) * .24))}px`; L.appendChild(o);
  const tr = (x, y, k) => `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${k})`;
  if (o.animate) o.animate([{ transform: tr(0, 0, .3), opacity: 0 }, { transform: tr(0, 0, 1), opacity: 1, offset: .18 }, { transform: tr(B.x - A.x, B.y - A.y, .75), opacity: 1 }],
    { duration: 500, delay: d * 1000, easing: 'cubic-bezier(.45,0,.7,.5)', fill: 'both' });   // v207 : la boule se voit partir (0,5 s au lieu de 0,34)
  setTimeout(() => o.remove(), d * 1000 + 530);
}
/* ---------- v189 (demande de l'utilisateur) : un effet visuel par sort ----------
   Chaque sort a un thème (éclairs, flammes, glace, ondes psy, pixels néon, acier, bouclier, lumière, griffes, explosion, rayon,
   soin, fumée, pièces, lame, viseur) : il se joue en grand sur la case où le sort est posé, puis sur chaque cible ; le projectile
   prend la couleur du thème (un arc électrique pour la foudre). Un sort sans thème prend celui de sa faction. */
const CH_SPTH = {
  arc: 'bolt', survolt: 'bolt', bobine: 'bolt', orage: 'bolt', chaineeclair: 'bolt', surtension: 'bolt', gants: 'bolt', reacteur: 'bolt',
  giboulee: 'ice', grele: 'ice', congel: 'ice', igloo: 'ice', banquise: 'ice', verglas: 'ice', eredeglace: 'ice', blizzard: 'ice', morsurefroid: 'ice',
  cocktail: 'fire', essence: 'fire', firestorm: 'fire', feubrousse: 'fire', lanceflammes: 'fire', napalm: 'fire', pluiecendres: 'fire',
  migraine: 'psy', emprise: 'psy', amnesie: 'psy', poissonavril: 'psy', labyrinthe: 'psy', cauchemareveille: 'psy', troumemoire: 'psy',
  potdevin: 'coins', contrebande: 'coins', virus: 'cyber', piratage: 'cyber', leurre: 'cyber',
  plastron: 'steel', blindage: 'steel', rivets: 'steel', aimantation: 'steel', gilet: 'shield', generateur: 'shield', bouclierplasma: 'shield',
  eaubenite: 'holy', sanctuaire: 'holy', aube: 'holy', gracedivine: 'holy', omega: 'holy',
  pistage: 'beast', appelmeute: 'beast', hurlelune: 'beast', odeursang: 'beast',
  grenade: 'blast', bombefrag: 'blast', ondechoc: 'blast', frappeorbitale: 'beam', blaster: 'beam',
  serum: 'heal', remontant: 'heal', adrenaline: 'heal', kitsurvie: 'heal', fumigene: 'smoke', katana: 'slash', grappin: 'slash', lunette: 'target',
};
const CH_FTH = { foudre: 'bolt', brasier: 'fire', givre: 'ice', psy: 'psy', neon: 'cyber', acier: 'steel', celeste: 'holy', meute: 'beast' };
const chSpTheme = id => CH_SPTH[id] || CH_FTH[(CARDS[id] || {}).f] || (chSpFoe(id) ? 'blast' : 'heal');
const CH_THC = { bolt: '#ffe14a', fire: '#ff7a1f', ice: '#9fe0ff', psy: '#c060ff', cyber: '#ff4fd8', steel: '#d8dde8', shield: '#7ff3ff', holy: '#ffe9a0', beast: '#ff4a3a',
  blast: '#ffb020', beam: '#ff5a3a', heal: '#7dff9b', smoke: '#b8bcc8', coins: '#ffd21f', slash: '#ffffff', target: '#ff4a3a' };
/* Un éclair en zigzag (SVG), vertical (de haut en bas) ou horizontal. */
function chBoltSVG(h) {
  const n = 7, pts = [];
  for (let k = 0; k <= n; k++) { const t = k / n * 100, o = k === 0 || k === n ? 50 : 50 + (Math.random() * 64 - 32) * (k % 2 ? 1 : -1) * .9; pts.push(h ? `${t.toFixed(1)},${(o / 5).toFixed(1)}` : `${(o * .4).toFixed(1)},${t.toFixed(1)}`); }
  const p = pts.join(' ');
  return `<svg viewBox="${h ? '0 0 100 20' : '0 0 40 100'}" preserveAspectRatio="none"><polyline class="g" points="${p}"/><polyline class="c" points="${p}"/></svg>`;
}
/* Le projectile de la foudre : un arc électrique de la case du sort à sa cible. */
function chZap(L, a, b, d) {
  const A = chMid(a), B = chMid(b), dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy), o = document.createElement('i');
  o.className = 'ch-zap'; o.style.cssText = `left:${A.x}px;top:${A.y}px;width:${len}px;transform:rotate(${Math.atan2(dy, dx)}rad);--d:${d}s`;
  o.innerHTML = chBoltSVG(1); L.appendChild(o); setTimeout(() => o.remove(), d * 1000 + 950);
}
/* v277 (demande de l'utilisateur) : les effets tracés par le code sont remplacés par les effets dessinés (vfx/<nom><1-4>.png). */
const CH_VSPR = { buff: 'statut21', dbl: 'statut21', debuff: 'statut22', drn: 'statut22', frz: 'statut11', brn: 'statut12', shd: 'statut13', kill: 'statut14', brk: 'givre4', blk: 'neon21',
  set: 'commun23', heal: 'commun3', sil: 'psy23', slp: 'psy21', warp: 'statut23', swap: 'statut23', copy: 'psy21', prc: 'acier24', rng: 'neon23', eat: 'meute3', push: 'statut24',
  steal: 'statut33', vol: 'statut33', chg: 'statut31', nrg: 'statut31', cardin: 'statut34', cardout: 'commun24', spell: 'statut34' };
const CH_THSPR = { bolt: 'foudre1', fire: 'brasier1', ice: 'givre4', psy: 'psy2', cyber: 'neon1', steel: 'acier1', shield: 'statut13', holy: 'celeste4', beast: 'meute1',
  blast: 'commun21', beam: 'foudre24', heal: 'commun3', smoke: 'commun2', coins: 'statut33', slash: 'meute1', target: 'acier24' };
/* v280 (demande de l'utilisateur) : chaque effet bouge selon ce qu'il montre (les flèches montent, la glace tombe, l'onde s'étale…), sans tournoyer. */
const SPR_MV = {};
[['up', ['statut21', 'commun3', 'statut31', 'celeste3', 'psy4']], ['down', ['statut22']], ['fall', ['givre23', 'celeste24', 'foudre1', 'foudre22']],
  ['rise', ['celeste2', 'brasier2', 'statut34', 'brasier21', 'givre1', 'meute23']], ['spin', ['statut23', 'psy1', 'psy23', 'celeste23', 'acier4', 'givre21']],
  ['ground', ['statut12', 'foudre23', 'meute21', 'commun4', 'givre22', 'foudre4', 'psy2', 'neon3']], ['sweep', ['statut24', 'neon23', 'foudre21', 'foudre24', 'neon22', 'commun22', 'meute24']]]
  .forEach(([k, l]) => l.forEach(n => { SPR_MV[n] = k; }));
function sprKf(name, h) {
  const T = (x, y, sx, sy, r) => `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${sx}, ${sy}) rotate(${r || 0}deg)`, F = (t, o, off) => off == null ? { transform: t, opacity: o } : { transform: t, opacity: o, offset: off };
  switch (SPR_MV[name] || 'pop') {
    case 'up': return [F(T(0, h * .35, .8, .8), 0), F(T(0, h * .1, 1, 1), 1, .25), F(T(0, -h * .25, 1, 1), 1, .7), F(T(0, -h * .45, 1, 1), 0)];
    case 'down': return [F(T(0, -h * .35, .8, .8), 0), F(T(0, -h * .1, 1, 1), 1, .25), F(T(0, h * .25, 1, 1), 1, .7), F(T(0, h * .45, 1, 1), 0)];
    case 'fall': return [F(T(0, -h * .9, 1, 1), 0), F(T(0, 0, 1, 1), 1, .3), F(T(0, 0, 1.06, .94), 1, .4), F(T(0, 0, 1, 1), 1, .75), F(T(0, 0, 1.04, 1.04), 0)];
    case 'rise': return [F(T(0, h * .35, 1, .15), 0), F(T(0, 0, 1, 1.05), 1, .35), F(T(0, -h * .05, 1, 1), 1, .75), F(T(0, -h * .12, 1, 1.08), 0)];
    case 'spin': return [F(T(0, 0, .4, .4, -90), 0), F(T(0, 0, 1, 1, 0), 1, .3), F(T(0, 0, 1.05, 1.05, 110), 1, .75), F(T(0, 0, 1.1, 1.1, 180), 0)];
    case 'ground': return [F(T(0, 0, .3, .3), 0), F(T(0, 0, 1, 1), 1, .3), F(T(0, 0, 1.15, 1.15), .9, .7), F(T(0, 0, 1.3, 1.3), 0)];
    case 'sweep': return [F(T(-h * .6, 0, .9, 1), 0), F(T(-h * .1, 0, 1, 1), 1, .3), F(T(h * .2, 0, 1, 1), 1, .7), F(T(h * .6, 0, 1, 1), 0)];
    default: { const r = Math.random() * 10 - 5; return [F(T(0, 0, .3, .3, r), 0), F(T(0, 0, 1.08, 1.08, r), 1, .2), F(T(0, 0, 1.12, 1.12, r), .95, .6), F(T(0, 0, 1.2, 1.2, r), 0)]; }
  }
}
/* v287 (demande de l'utilisateur) : le son suit l'image : chaque effet dessiné joue le son de ce qu'il montre, au moment où il apparaît.
   Pas plus de deux sons à la fois, pas deux fois le même son collé. */
const SPR_SND = {};
('foudre1 thunder,foudre2 zap,foudre3 zap,foudre4 zap,foudre21 zap,foudre22 thunder,foudre23 zap,foudre24 laser,'
 + 'acier1 clang,acier2 clang,acier3 zap,acier4 clang,acier21 whoosh,acier22 crunch,acier23 clang,acier24 tick,'
 + 'psy1 warble,psy2 warble,psy3 magic,psy4 magic,psy21 magic,psy22 magic,psy23 warble,psy24 chime,'
 + 'brasier1 boom,brasier2 fire,brasier3 fire,brasier4 firework,brasier21 fire,brasier22 roar,brasier23 fire,brasier24 boom,'
 + 'givre1 ice,givre2 ice,givre3 ice,givre4 ice,givre21 wind,givre22 ice,givre23 crack,givre24 wind,'
 + 'neon1 glitch,neon2 laser,neon3 buzz,neon4 glitch,neon21 buzz,neon22 glitch,neon23 laser,neon24 warble,'
 + 'celeste1 choir,celeste2 choir,celeste3 swish,celeste4 chime,celeste21 swish,celeste22 chime,celeste23 magic,celeste24 clang,'
 + 'meute1 swish,meute2 wind,meute3 crunch,meute4 wind,meute21 crunch,meute22 howl,meute23 crunch,meute24 howl,'
 + 'commun1 crunch,commun2 whoosh,commun3 heal,commun4 wind,commun21 boom,commun22 whoosh,commun23 chime,commun24 bubble,'
 + 'statut11 ice,statut12 fire,statut13 bubble,statut14 boom,statut21 buff,statut22 groan,statut23 warble,statut24 wind,statut31 zap,statut32 bubble,statut33 coin,statut34 magic'
 + ',acier31 slash,acier32 clang,acier33 saw,acier34 chain,brasier31 flame,brasier32 flame,brasier33 flame,brasier34 sizzle,celeste31 holy,celeste32 holy,celeste33 starfall,celeste34 slash,'
 + 'foudre31 crackle,foudre32 crackle,foudre33 crackle,foudre34 zap,givre31 slash,givre32 spike,givre33 ice,givre34 ice,meute31 bite,meute32 swish,meute33 crack,meute34 crunch,'
 + 'neon31 slash,neon32 digital,neon33 disc,neon34 digital,psy31 psywave,psy32 slash,psy33 shatter,psy34 psywave,'
 + 'meute1 slash,celeste24 slash,brasier2 flame,brasier3 flame,brasier21 flame,brasier23 sizzle,statut12 flame,psy1 psywave,psy2 psywave,neon1 digital,neon4 digital,neon22 digital,acier3 crackle,foudre2 crackle')
  .split(',').forEach(p => { const [n, s] = p.split(' '); SPR_SND[n] = s; });
const VSND = [];
function vfxSnd(name, d) {
  const k = SPR_SND[name]; if (!k || typeof SFX === 'undefined') return;
  const now = performance.now(), t = now + (d || 0) * 1000; while (VSND.length && VSND[0].t < now - 400) VSND.shift();
  if (VSND.filter(x => Math.abs(x.t - t) < 220).length >= 2 || VSND.some(x => x.k === k && Math.abs(x.t - t) < 160)) return;
  VSND.push({ k, t }); VSND.sort((a, b) => a.t - b.t); SFX.play(k, (d || 0) * 1000);
}
function chSpr(L, host, name, d, k) {
  vfxSnd(name, d);
  const M = chMid(host), w = Math.max(M.w, 34) * (k || .9), e = document.createElement('i'), r = Math.random() * 30 - 15;
  e.className = 'ha ha-spr'; e.style.cssText = `left:${M.x}px;top:${M.y}px;width:${w}px;height:${w}px;background-image:url(vfx/${name}.png)`; L.appendChild(e);
  e.animate(sprKf(name, w), { duration: 900, delay: d * 1000, easing: 'ease-out', fill: 'both' }).onfinish = () => e.remove();
}
function chSprFly(L, a, b, name, d) {
  vfxSnd('commun22', d);   // v287 : le projectile part dans un souffle ; son impact sonne à l'arrivée
  const A = chMid(a), B = chMid(b), w = Math.max(A.w, 34) * .5, e = document.createElement('i');
  e.className = 'ha ha-spr'; e.style.cssText = `left:${A.x}px;top:${A.y}px;width:${w}px;height:${w}px;background-image:url(vfx/${name}.png)`; L.appendChild(e);
  const T = (x, y, k2, rr) => `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${k2}) rotate(${rr}deg)`, dx = B.x - A.x, dy = B.y - A.y;
  e.animate([{ transform: T(0, 0, .4, 0), opacity: 0 }, { transform: T(dx * .1, dy * .1, 1, 40), opacity: 1, offset: .15 }, { transform: T(dx, dy, 1, 360), opacity: 1, offset: .95 }, { transform: T(dx, dy, .7, 380), opacity: 0 }], { duration: 460, delay: d * 1000, easing: 'linear', fill: 'both' }).onfinish = () => e.remove();
  return .46;
}
function chThVis(L, host, th, d, src) {
  if (CH_THSPR[th]) { chSpr(L, host, CH_THSPR[th], d, src ? .8 : 1); return; }   // v277
  // v207 : effets plus grands (ils débordent de la case), et la case touchée s'allume dans la couleur du sort
  const M = chMid(host), x = document.createElement('i'), tw = Math.max(M.w, 34), w = tw * (src ? 1.05 : 1.4), R = (a, b) => a + Math.random() * (b - a);
  // v190 : src : la case d'où part le sort (une charge qui s'allume) ; sinon l'impact sur la cible
  x.className = `ch-th th-${th}${src ? ' src' : ''}`; x.style.cssText = `left:${M.x}px;top:${M.y}px;--w:${w.toFixed(1)}px;--tw:${tw.toFixed(1)}px;--thh:${(host.getBoundingClientRect().height || tw).toFixed(1)}px;--d:${d}s;--c:${CH_THC[th] || '#fff'}`;
  const add = (n, f) => { for (let k = 0; k < n; k++) { const b = document.createElement('b'); b.style.cssText = f(k, n); x.appendChild(b); if (th === 'bolt') b.innerHTML = chBoltSVG(); } };
  switch (th) {
    case 'bolt': add(src ? 4 : 6, (k, n) => `--a:${Math.round(k * 360 / n + R(-18, 18))}deg;--k:${k};--s:${R(.75, 1.15).toFixed(2)}`); break;   // des éclairs qui jaillissent du point touché
    case 'fire': add(src ? 6 : 8, (k, n) => `--x:${(k / (n - 1) - .5).toFixed(2)};--k:${k};--s:${R(.75, 1.25).toFixed(2)}`); break;
    case 'ice': case 'steel': case 'shield': add(8, (k, n) => `--a:${Math.round(k * 360 / n + R(-12, 12))}deg;--k:${k};--s:${R(.7, 1.2).toFixed(2)}`); break;
    case 'psy': add(src ? 2 : 3, k => `--k:${k}`); break;
    case 'cyber': add(src ? 10 : 14, k => `--x:${R(-.95, .95).toFixed(2)};--y:${R(-.95, .95).toFixed(2)};--k:${k};--c2:${k % 2 ? '#ff4fd8' : '#3ff0ff'}`); break;
    case 'holy': case 'heal': add(6, (k, n) => `--x:${(k / (n - 1) - .5).toFixed(2)};--k:${k};--s:${R(.7, 1.2).toFixed(2)}`); break;
    case 'beast': add(3, k => `--k:${k}`); break;
    case 'blast': case 'smoke': add(th === 'smoke' ? 7 : 6, (k, n) => `--a:${Math.round(k * 360 / n + R(-15, 15))}deg;--k:${k};--s:${R(.8, 1.3).toFixed(2)}`); break;
    case 'coins': add(6, (k, n) => `--x:${(k / (n - 1) - .5).toFixed(2)};--k:${k};--s:${R(.8, 1.2).toFixed(2)}`); break;
  }
  if (th === 'holy') [...x.children].forEach(b => { b.textContent = '✦'; });
  if (th === 'heal') [...x.children].forEach(b => { b.textContent = '✚'; });
  x.insertAdjacentHTML('afterbegin', (host.classList.contains('ch-t') ? '<u class="hx"></u>' : '') + '<u class="rg"></u>');
  L.appendChild(x); setTimeout(() => x.remove(), (d + 2.7) * 1000);
}
/* Le visuel d'un effet sur sa case (ou son accumulateur, ou l'avatar du joueur). */
function chVis(L, host, v, f, d) {
  if (CH_VSPR[v]) { chSpr(L, host, CH_VSPR[v], d, f && f.hp ? .65 : .9); return; }   // v277 : l'effet dessiné du statut
  const M = chMid(host), x = document.createElement('i');
  x.className = 'ch-vx v-' + v; x.style.cssText = `left:${M.x}px;top:${M.y}px;--w:${Math.max(M.w, 34)}px;--c:${CH_VCOL[v] || '#fff'};--d:${d}s`;
  let [n, g] = CH_VPART[v] || [0, ''];
  if (v === 'land') {
    const u = CH && CH.p[f.s] && CH.p[f.s].b[f.j], c = u && u.id ? CARDS[u.id] : null, fac = c ? c.f : '', rk = c ? Math.max(0, RAR_ORD.indexOf(c.rar)) : 0;
    x.style.setProperty('--c', (FACTIONS[fac] || FACTIONS.neutre).c); x.classList.add('fa-' + (fac || 'neutre'), 'rk' + rk);
    n = 6 + rk * 2; g = CH_FACP[fac] || '';
    if (!f.flew) { host.style.setProperty('--d', d + 's'); host.classList.add('land'); }   // v285 : un invoqué arrivé en vol ne refait pas le grossissement de la case
    if (rk >= 4) { const b = host.closest('.ch-b'); if (b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 900); } }
  }
  if (CH_RM) n = 0;
  for (let k = 0; k < n; k++) {
    const p = document.createElement('b');
    p.style.cssText = `--a:${Math.round(k * 360 / n + (k % 2 ? 11 : -7))}deg;--k:${k};--n:${n}`; if (g) p.textContent = g; x.appendChild(p);
  }
  L.appendChild(x); setTimeout(() => x.remove(), (d + 1.7) * 1000);
}
/* v260 : les héros détruits restent peints sur leur case jusqu'à l'impact, même si l'écran est redessiné entre-temps. */
/* v266 (demande de l'utilisateur) : Pot-de-vin. Un éclair d'énergie est arraché à celui qui le perd (il rétrécit sur place),
   puis file en cloche jusqu'à celui qui le reçoit. Rend le temps avant l'arrivée (s). */
function chNrgFly(L, a, b, d) {
  const A = chMid(a), B = chMid(b), e = document.createElement('i'); e.className = 'ch-nrgfly'; e.innerHTML = icon('bolt') + '<b>1</b>';
  e.style.left = A.x + 'px'; e.style.top = A.y + 'px'; L.appendChild(e);
  const h = Math.hypot(B.x - A.x, B.y - A.y) * .3 + 40, k = [];
  k.push({ transform: 'translate(-50%, -50%) scale(.2)', opacity: 0, offset: 0 }, { transform: 'translate(-50%, -50%) scale(1.5)', opacity: 1, offset: .18 }, { transform: 'translate(-50%, -50%) scale(1.1) rotate(-12deg)', opacity: 1, offset: .3 });
  for (let s = 1; s <= 6; s++) { const t = s / 6; k.push({ transform: `translate(-50%, -50%) translate(${(B.x - A.x) * t}px, ${(B.y - A.y) * t - Math.sin(t * Math.PI) * h}px) scale(${1.1 + Math.sin(t * Math.PI) * .4}) rotate(${-12 + t * 372}deg)`, opacity: 1, offset: .3 + t * .62 }); }
  k.push({ transform: `translate(-50%, -50%) translate(${B.x - A.x}px, ${B.y - A.y}px) scale(.3)`, opacity: 0, offset: 1 });
  if (e.animate) e.animate(k, { duration: 1150, delay: d * 1000, fill: 'both', easing: 'ease-in-out' }).onfinish = () => e.remove(); else setTimeout(() => e.remove(), 1500);
  for (let i = 0; i < 6; i++) { const p = document.createElement('i'); p.className = 'ch-nrgsp'; p.style.left = A.x + 'px'; p.style.top = A.y + 'px'; L.appendChild(p); const a2 = i * 60 * Math.PI / 180;
    if (p.animate) p.animate([{ transform: `translate(-50%, -50%) translate(${Math.cos(a2) * 34}px, ${Math.sin(a2) * 34}px) scale(1)`, opacity: 0 }, { transform: 'translate(-50%, -50%) scale(.4)', opacity: 1 }], { duration: 330, delay: d * 1000, fill: 'both', easing: 'ease-in' }).onfinish = () => p.remove(); else p.remove(); }
  SFX.play('magic', d * 1000); SFX.play('chime', (d + 1.05) * 1000);   // v292 : plus de grondement (drain sonnait comme une explosion)
  return 1.05;
}
/* v277 : un invoqué s'envole de la case de son invocateur jusqu'à la sienne ; sa vraie image n'apparaît qu'à l'atterrissage. Renvoie la durée du vol (s). */
/* v287 (demande de l'utilisateur) : fin de partie, les points de chaque accumulateur volent vers le score de son camp, qui monte à chaque arrivée. */
/* v290 : les cartes détruites du deck sortent de la jauge du joueur, se montrent un instant, puis brûlent. Rend la durée ajoutée. */
/* v294 (idée de l'utilisateur) : à la révélation, la carte se montre en grand puis rejoint sa case.
   v295 (demande de l'utilisateur) : pas le même effet pour toutes : 7 styles, quelques-uns par faction, chaque carte garde le sien. */
const RV_STY = { foudre: ['slam', 'drop', 'glitch', 'dash'], acier: ['slam', 'drop', 'dash', 'spin'], psy: ['spin', 'pulse', 'rise', 'glitch'], brasier: ['rise', 'slam', 'pulse', 'drop'],
  givre: ['drop', 'spin', 'pulse', 'rise'], neon: ['glitch', 'dash', 'spin', 'slam'], celeste: ['pulse', 'drop', 'spin', 'rise'], meute: ['dash', 'slam', 'rise', 'drop'] };
const RV_ALL = ['slam', 'drop', 'spin', 'pulse', 'dash', 'rise', 'glitch'];
function chRevSty(id) { const L = RV_STY[CARDS[id] && CARDS[id].f] || RV_ALL; let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return L[h % L.length]; }
function chRevBig(id, s, i) {
  const host = chHostOf(s, i); if (!host || !CARDS[id]) return; const r = host.getBoundingClientRect(); if (!r.width) return;
  const sty = chRevSty(id), fa = CARDS[id].f, W = Math.min(170, innerWidth * .4), k1 = r.width * .9 / W, c = document.createElement('div'); c.className = 'ch-mill ch-rvbig'; c.innerHTML = chCardHTML(id, { alt: typeof CHM !== 'undefined' && CHM && chAlt(CHM.S, s, id) });
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, lift = cy - W * .75 - 8 > 60 ? -60 : 0, sd = s === 0 ? -1 : 1;
  c.style.cssText = `left:${cx}px;top:${cy}px;--cs:${W / 15.6}px`; document.body.appendChild(c);
  const T = (x, y, sc, rx, ry, rz) => `translate(-50%, -50%) translate(${x}px, ${y}px) perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${sc})`;
  const K = (x, y, sc, rx, ry, rz, o, off, f) => { const k = { transform: T(x, y, sc, rx, ry, rz), opacity: o }; if (off != null) k.offset = off; if (f) k.filter = f; return k; };
  let kf, land = 560, dur = 650, snd = 'card', spr = 'commun4', shake = 0, sp = { y: r.height * .18, k: 1.5, sy: .6 };
  if (sty === 'slam') { kf = [K(0, lift + 20, .55, 20, sd * 18, -4, 0), K(0, lift, 1, 8, sd * 9, -2, 1, .25), K(0, lift - 6, 1.03, 4, sd * 5, -1, 1, .6), K(0, 0, k1, 0, 0, 0, 1, .88), K(0, 0, k1 * .96, 0, 0, 0, 0)]; shake = 1; }
  else if (sty === 'drop') { const y0 = -(cy + W); kf = [K(0, y0, .9, 0, 0, sd * 14, 1), K(0, 0, k1, 0, 0, 0, 1, .7), K(0, -14, k1 * 1.04, 0, 0, sd * -3, 1, .82), K(0, 0, k1, 0, 0, 0, 1, .92), K(0, 0, k1, 0, 0, 0, 0)]; land = 460; spr = 'commun2'; sp.sy = .5; shake = 1; }
  else if (sty === 'spin') { kf = [K(0, lift - 20, .4, 0, 0, 0, 0), K(0, lift, 1, 0, 300, 0, 1, .4), K(0, 0, k1, 0, 720, 0, 1, .88), K(0, 0, k1, 0, 720, 0, 0)]; snd = 'magic'; spr = 'commun23'; sp = { y: 0, k: 1.6, sy: 1 }; }
  else if (sty === 'pulse') { const B = 'brightness(1)', H = 'brightness(1.8) saturate(1.3)'; kf = [K(0, lift, .9, 0, 0, 0, 0, 0, H), K(0, lift, 1, 0, 0, 0, 1, .15, B), K(0, lift, 1.08, 0, 0, 0, 1, .32, H), K(0, lift, 1, 0, 0, 0, 1, .48, B), K(0, lift, 1.08, 0, 0, 0, 1, .62, H), K(0, 0, k1 * .9, 0, 0, 0, 1, .88, B), K(0, 0, k1 * .9, 0, 0, 0, 0, 1, B)]; snd = 'holy'; spr = 'commun1'; sp = { y: 0, k: 1.4, sy: 1 }; }
  else if (sty === 'dash') { const x0 = sd * -(innerWidth * .65); kf = [K(x0, 0, k1 * 1.2, 0, 0, sd * -12, 1), K(sd * 12, 0, k1 * 1.05, 0, 0, sd * 6, 1, .68), K(sd * -4, 0, k1, 0, 0, sd * -2, 1, .8), K(0, 0, k1, 0, 0, 0, 1, .9), K(0, 0, k1, 0, 0, 0, 0)]; land = 440; snd = 'slash'; spr = 'commun22'; sp = { y: r.height * .1, k: 1.5, sy: .7, fx: sd < 0 }; }
  else if (sty === 'rise') { kf = [K(0, 10, .2, 30, 0, 0, 0), K(0, 0, k1, 15, 0, 0, 1, .2), K(0, lift - 10, 1, 0, 0, 0, 1, .62), K(0, lift - 40, 1.05, 0, 0, 0, 0)]; land = 60; dur = 700; snd = 'whoosh'; spr = 'statut34'; sp = { y: r.height * .2, k: 1.6, sy: .5 }; }
  else { const J = (x, o, off) => K(x, 0, k1 * 1.15, 0, 0, 0, o, off, `hue-rotate(${x * 9}deg)`); kf = [J(-10, 0, 0), J(8, 1, .1), J(-6, .3, .2), J(12, 1, .3), J(0, .5, .42), J(-8, 1, .55), J(4, .7, .68), K(0, 0, k1, 0, 0, 0, 1, .8, 'none'), K(0, 0, k1, 0, 0, 0, 0, 1, 'none')]; land = 500; snd = fa === 'foudre' ? 'crackle' : 'digital'; spr = fa === 'foudre' ? 'foudre4' : 'neon22'; sp = { y: 0, k: 1.3, sy: 1 }; }
  c.animate(kf, { duration: dur, easing: sty === 'drop' || sty === 'dash' ? 'cubic-bezier(.55, 0, .8, .6)' : 'ease-in-out', fill: 'both' }).onfinish = () => c.remove();
  setTimeout(() => {
    const Bd = document.querySelector('.ch-b'); if (shake && Bd && Bd.animate) Bd.animate([{ transform: 'translate(0, 0)' }, { transform: 'translate(-3px, 2px)' }, { transform: 'translate(3px, -2px)' }, { transform: 'translate(-2px, 1px)' }, { transform: 'translate(0, 0)' }], { duration: 240, easing: 'ease-out' });
    const f = document.createElement('i'), z = r.width * sp.k; f.className = 'ha ha-spr'; f.style.cssText = `left:${cx}px;top:${cy + sp.y}px;width:${z}px;height:${z}px;background-image:url(vfx/${spr}.png)`; chFxLayer().appendChild(f);
    const fl = sp.fx ? ' scaleX(-1)' : ''; f.animate([{ opacity: .9, transform: `translate(-50%, -50%) scale(.5, ${.5 * sp.sy})${fl}` }, { opacity: 0, transform: `translate(-50%, -50%) scale(1.2, ${1.2 * sp.sy})${fl}` }], { duration: 520, easing: 'ease-out', fill: 'both' }).onfinish = () => f.remove();
    SFX.play(snd); }, land);
}
function chMillShow(host, ids, d) {
  const M = chMid(host), n = ids.length, w = Math.min(150, (innerWidth - 40) / (n + .6));
  ids.forEach((id, k) => {
    const c = document.createElement('div'); c.className = 'ch-mill'; c.innerHTML = chCardHTML(id); c.style.cssText = `left:${M.x}px;top:${M.y}px;--cs:${w / 15.6}px`; document.body.appendChild(c);
    const tx = innerWidth / 2 - M.x + (k - (n - 1) / 2) * (w + 12), ty = innerHeight * .42 - M.y, T = (x, y, s, r) => `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${s}) rotate(${r}deg)`, st = (d + k * .2) * 1000;
    c.animate([{ transform: T(0, 0, .2, 0), opacity: 0, filter: 'none' }, { transform: T(tx, ty, 1, -3), opacity: 1, filter: 'none', offset: .22 }, { transform: T(tx, ty, 1, -3), opacity: 1, filter: 'none', offset: .62 }, { transform: T(tx, ty - 10, 1.04, -3), opacity: 1, filter: 'sepia(1) saturate(4) hue-rotate(-30deg) brightness(1.3)', offset: .78 }, { transform: T(tx, ty - 40, .6, 6), opacity: 0, filter: 'sepia(1) saturate(6) hue-rotate(-40deg) brightness(.4) blur(2px)' }], { duration: 2100, delay: st, easing: 'ease-in-out', fill: 'both' }).onfinish = () => c.remove();
    setTimeout(() => { const r = c.getBoundingClientRect(); if (r.width) { const f = document.createElement('i'); f.className = 'ha ha-spr'; f.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;width:${r.width * 1.3}px;height:${r.width * 1.3}px;background-image:url(vfx/brasier4.png)`; chFxLayer().appendChild(f); f.animate([{ opacity: 0, transform: 'translate(-50%, -50%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%, -60%) scale(1.1)', offset: .4 }, { opacity: 0, transform: 'translate(-50%, -80%) scale(1.3)' }], { duration: 900, fill: 'both' }).onfinish = () => f.remove(); if (typeof vfxSnd === 'function') vfxSnd('brasier4', 0); } }, st + 2100 * .62);
  });
  return Math.min(1.4, .4 + n * .2);
}
/* v319 (demande de l'utilisateur) : le Jongleur jongle avec 3 quilles (vfx/quille.png) au-dessus de sa case ; la carte générée sort
   de la main (de chez l'adversaire : son nom), l'une des quilles retombe dessus, puis la carte file sur sa case. Renvoie la durée (s). */
function chJuggle(host, f, d) {
  const J = f.jg; if (!J || !CARDS[J.id]) return 0;
  const L = chFxLayer(), M = chMid(host), dest = chHostOf(J.sd, J.t), D = dest ? chMid(dest) : M;
  const from = f.s === 0 ? SCREEN.querySelector('.ch-hand') : SCREEN.querySelector('.ch-pl.foe'), H = from ? chMid(from) : M;
  const T0 = d * 1000, cyc = 700, pw = Math.max(26, M.w * .32), hh = M.w * 1.25, sx = M.w * .38;
  const TT = (x, y, r, s) => `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${r}deg) scale(${s == null ? 1 : s})`;
  const pins = [0, 1, 2].map(k => {
    const e = document.createElement('img'); e.src = 'vfx/quille.png?v=1'; e.alt = ''; e.className = 'ch-quil'; e.onerror = () => e.remove();
    e.style.cssText = `left:${M.x}px;top:${M.y - M.w * .2}px;width:${pw}px`; L.appendChild(e);
    e.animate([{ transform: TT(sx, 0, 0), offset: 0 }, { transform: TT(0, -hh, 300), offset: .45 }, { transform: TT(-sx, 0, 540), offset: .8 }, { transform: TT(sx, 0, 720), offset: 1 }],
      { duration: cyc, delay: T0 + k * cyc / 3, iterations: 2, fill: 'backwards', easing: 'linear' });
    return e;
  });
  // v322 (l'utilisateur : « la quille doit tomber dans la main sur la carte, revois l'ordre des séquences ») : 1. jonglage ; 2. la carte se lève
  // dans la main (chez l'adversaire : sous son nom) ; 3. une quille retombe en plein sur elle ; 4. seulement alors la carte file se poser dans sa case.
  const cw = Math.min(110, innerWidth * .2), c = document.createElement('div'), K = { x: H.x, y: f.s === 0 ? H.y - cw * .35 : H.y + cw * .9 };
  c.className = 'ch-mill'; c.style.cssText = `left:${K.x}px;top:${K.y}px;--cs:${cw / 15.6}px`; c.innerHTML = chCardHTML(J.id); document.body.appendChild(c);
  const tHit = T0 + 2 * cyc + 520, dx = D.x - K.x, dy = D.y - K.y, T = (x, y, s, r) => `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${s}) rotate(${r}deg)`;
  const dur = tHit - T0 + 1100, at = ms => (ms - T0) / dur;
  c.animate([{ transform: T(0, cw * .4, .85, 0), opacity: 0 }, { transform: T(0, 0, 1, -3), opacity: 1, offset: at(T0 + 450) }, { transform: T(0, 0, 1, -3), opacity: 1, offset: at(tHit) },
    { transform: T(0, 12, .9, 5), opacity: 1, offset: at(tHit + 120) }, { transform: T(0, 0, 1, 0), opacity: 1, offset: at(tHit + 320) },
    { transform: T(dx, dy, .7, 0), opacity: 1, offset: at(tHit + 850) }, { transform: T(dx, dy, .3, 0), opacity: 0 }],
    { duration: dur, delay: T0, easing: 'ease-in-out', fill: 'both' }).onfinish = () => c.remove();
  // la première quille quitte la cascade et retombe en plein sur la carte dans la main ; les deux autres disparaissent
  const p0 = pins[0], bx = M.x, by = M.y - M.w * .2, ex = K.x - bx, ey = K.y - by, pk = Math.max(40 - by, Math.min(0, ey) - hh);
  // v322 : enchaînés par les délais des animations (un setTimeout arrivait en retard sur la carte)
  p0.animate([{ transform: TT(sx, 0, 0) }, { transform: TT((sx + ex) / 2, pk, 300), offset: .45 }, { transform: TT(ex, ey, 700), opacity: 1, offset: .88 }, { transform: TT(ex + 24, ey - 30, 790, .85), opacity: 0 }],
    { duration: tHit - (T0 + 2 * cyc) + 90, delay: T0 + 2 * cyc, easing: 'cubic-bezier(.3,0,.7,1)', fill: 'forwards' }).onfinish = () => p0.remove();
  pins.slice(1).forEach((e, k) => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, delay: T0 + 2 * cyc + (k + 1) * cyc / 3, fill: 'forwards' }).onfinish = () => e.remove());
  c.animate([{}, {}], { duration: tHit }).onfinish = () => { if (!c.isConnected) return; const h = document.createElement('i'); h.style.cssText = `position:fixed;left:${K.x - cw / 2}px;top:${K.y - cw / 2}px;width:${cw}px;height:${cw}px`; document.body.appendChild(h); chSpr(L, h, 'commun21', 0, .9); setTimeout(() => h.remove(), 50); };
  return (tHit - T0 + 1100) / 1000;
}
/* v309-v311 : la carte reçue part du héros (ou du deck) et se montre en grand. La tienne descend ensuite dans la main : elle n'y est pas
   avant (pas de trou), la main s'ouvre quand elle descend, et elle se pose à sa place. Chez l'adversaire elle part de dos vers son nom
   (sauf une carte volée, déjà connue). Un ballon du Clown arrive accroché à un ballon (vfx/ballon.png), en se balançant, et le lâche au-dessus de la main. */
/* v312 (demande de l'utilisateur) : une arme de l'Armurier se construit au centre de l'écran : ses 4 morceaux arrivent de partout
   devant un engrenage qui tourne, des étincelles de soudure jaillissent à chaque morceau posé, puis elle descend dans la main. */
const chArmHTML = id => `<div class="ch-dra">${[0, 1, 2, 3].map(k => `<div class="ch-drp" style="clip-path:inset(${k * 25}% 0 ${75 - k * 25}% 0)">${chCardHTML(id)}</div>`).join('')}</div>`;
function chArmBuild(c, st, w, x, y) {
  const P = [[-1.6, -.9, -40], [1.7, -.3, 35], [-1.5, .4, 30], [1.4, 1, -45]], L = chFxLayer();
  const at = (t, name, k) => setTimeout(() => { if (!c.isConnected) return; const h = document.createElement('i'); h.style.cssText = `position:fixed;left:${x - w / 2 + (k == null ? 0 : (k % 2 ? 1 : -1) * w * .5)}px;top:${y - w / 2 + (k == null ? 0 : (k - 1.5) * w * .34)}px;width:${w}px;height:${w}px`; document.body.appendChild(h); chSpr(L, h, name, 0, k == null ? 1.6 : .7); setTimeout(() => h.remove(), 50); }, t);
  c.querySelectorAll('.ch-drp').forEach((p, k) => {
    p.animate([{ transform: `translate(${P[k][0] * w}px, ${P[k][1] * w}px) rotate(${P[k][2]}deg)`, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 600, delay: st + 350 + k * 220, easing: 'cubic-bezier(.3, 0, .2, 1.25)', fill: 'both' });
    at(st + 350 + k * 220 + 520, 'acier3', k);
  });
  at(st + 150, 'acier4');
}
function chDrawShow(from, ids, s, d, op) {
  const M = chMid(from), n = ids.length, w = Math.min(130, (innerWidth - 40) / (n + .6)), loc = CHM && CHM.mode === 'local', hide = s !== 0 && !op && !loc;
  const dest = s === 0 ? SCREEN.querySelector('.ch-hand') : SCREEN.querySelector('.ch-pl.foe'), E = dest ? chMid(dest) : M, fac = CH && CH.p[s] && FACTIONS[CH.p[s].fac] ? CH.p[s].fac : 'neutre';
  const T = (x, y, sc, r) => `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${sc}) rotate(${r}deg)`;
  ids.forEach((id, k) => {
    const bal = CH_BAL.includes(id), arm = !hide && CH_ARM.includes(id), c = document.createElement('div'); c.className = 'ch-mill ch-drs' + (bal ? ' bal' : ''); c.style.cssText = `left:${M.x}px;top:${M.y}px;--cs:${w / 15.6}px`;
    c.innerHTML = (bal ? `<img class="ch-drb${hide ? ' nt' : ''}" src="vfx/ballon.png?v=1" alt="" style="--hu:${hide ? 0 : [0, 195, 55, 120, 320, 265][CH_BAL.indexOf(id)]}deg" onerror="this.remove()">` : '')
      + (hide ? `<div class="ch-dbk" style="--bk:${FACTIONS[fac].c}">${typeof facLogo === 'function' ? facLogo(fac, 'ch-bkl') : ''}</div>` : arm ? chArmHTML(id) : chCardHTML(id, { alt: CH && chAlt(CH, s, id) }));
    document.body.appendChild(c);
    const st = (d + k * .25) * 1000, ent = s === 0 && !loc ? (CHU.dcx || []).find(x => x.id === id && x.s === 'w' && !x.on) : null;
    if (ent) { ent.on = 1; ent.t = Date.now() + st + 6000; }
    const cx = innerWidth / 2 - M.x + (k - (n - 1) / 2) * (w + 14), cy = innerHeight * (s === 0 ? .45 : .3) - M.y;
    const A = bal
      ? [{ transform: T(0, 0, .3, 0), opacity: 0 }, { transform: T(cx * .5 - 30, cy * .5 - 60, .8, -8), opacity: 1, offset: .25 }, { transform: T(cx + 20, cy - 30, 1, 6), opacity: 1, offset: .52 }, { transform: T(cx - 15, cy - 10, 1, -5), opacity: 1, offset: .8 }, { transform: T(cx, cy, 1, 0), opacity: 1 }]
      : arm ? [{ transform: T(cx, cy, 1, 0), opacity: 1 }, { transform: T(cx, cy, 1, 0), opacity: 1 }]
      : [{ transform: T(0, 0, .2, 0), opacity: 0 }, { transform: T(cx, cy, 1, 2), opacity: 1, offset: .3 }, { transform: T(cx, cy, 1, 0), opacity: 1 }];
    if (arm) chArmBuild(c, st, w, M.x + cx, M.y + cy);
    const a1 = c.animate(A, { duration: bal ? 2000 : arm ? 2100 : 1300, delay: st, easing: 'ease-in-out', fill: 'both' });
    if (ent) chDrawDelay(Date.now() + st + (bal ? 2000 : arm ? 2100 : 1300) + 900);
    setTimeout(() => { if (CUR === 'charge' && typeof SFX !== 'undefined') SFX.play('draw'); }, st + 80);
    a1.onfinish = () => {
      const bi = c.querySelector('.ch-drb'); if (bi && ent) bi.animate([{ opacity: 1, transform: 'translateX(-50%)' }, { opacity: 0, transform: 'translateX(-50%) translateY(-6em)' }], { duration: 600, fill: 'both' });   // le ballon lâche la carte
      let tg = null, sc = .35, hc = null, oy = bal ? 10.25 * w / 15.6 : 0;
      if (ent && CH && CUR === 'charge') {   // la main s'ouvre : la carte y entre, encore invisible, et la carte animée vise sa place
        ent.s = 'i'; draw();
        const stt = chDcState(CH); hc = [...SCREEN.querySelectorAll('.ch-hand .card.dcw[data-hi]')].find(e => stt[+e.dataset.hi] === 'i' && CH.p[0].hand[+e.dataset.hi] === id) || null;
        if (hc) { const r = hc.getBoundingClientRect(); tg = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; sc = r.width / (w * 15 / 15.6); }
      }
      const ex = (tg ? tg.x : E.x) - M.x, ey = (tg ? tg.y : E.y) - M.y - (tg ? oy * sc : 0);
      c.animate(tg ? [{ transform: T(cx, cy, 1, 0), opacity: 1 }, { transform: T(ex, ey, sc, 0), opacity: 1 }] : [{ transform: T(cx, cy, 1, 0), opacity: 1 }, { transform: T(ex, ey, .4, 0), opacity: 1, offset: .85 }, { transform: T(ex, ey, .25, 0), opacity: 0 }], { duration: tg ? 520 : 1100, easing: 'cubic-bezier(.5, 0, .3, 1)', fill: 'both' }).onfinish = () => {
        c.remove(); if (ent) { CHU.dcx = (CHU.dcx || []).filter(x => x !== ent); if (hc && hc.isConnected) hc.classList.remove('dcw'); else if (CUR === 'charge') draw(); }
      };
    };
  });
  return Math.min(1.6, .5 + n * .25);
}
function chScoreFly(S) {
  if (CH !== S || CUR !== 'charge') return; const L = chFxLayer(); let k = 0;
  [0, 1].forEach(pi => {
    const sc = SCREEN.querySelector('.ch-sc.' + (pi ? 'foe' : 'me')); if (!sc) return;
    const g = chAccNow(S, pi); let run = S.p[pi].bank || 0; sc.textContent = chNum(run);
    g.forEach((v, a) => {
      const src = SCREEN.querySelector(`.ch-acc[data-s="${pi}"][data-a="${a}"]`); if (!src || !v) { run += v; sc.textContent = chNum(run); return; }
      const A = chMid(src), B = chMid(sc), d = k++ * 420, t = document.createElement('b');
      t.className = 'ch-scfly' + (pi ? ' foe' : '') + (v < 0 ? ' neg' : ''); t.textContent = v < 0 ? chMinus(v) : '+' + v; t.style.cssText = `left:${A.x}px;top:${A.y}px`; L.appendChild(t);
      const dx = B.x - A.x, dy = B.y - A.y, T = (x, y, s) => `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${s})`;
      t.animate([{ transform: T(0, 0, .4), opacity: 0 }, { transform: T(0, -14, 1.3), opacity: 1, offset: .25 }, { transform: T(dx * .5, dy * .5 - 50, 1.1), opacity: 1, offset: .6 }, { transform: T(dx, dy, .7), opacity: 1 }], { duration: 900, delay: d, easing: 'ease-in-out', fill: 'both' }).onfinish = () => {
        t.remove(); run += v; if (sc.isConnected) { sc.textContent = chNum(run); sc.classList.remove('bump'); void sc.offsetWidth; sc.classList.add('bump'); }
        SFX.play(v < 0 ? 'groan' : 'coin');
      };
    });
  });
}
function chSumFly(L, a, b, d, s, j) {
  const fg = b.querySelector('.ch-fig'); if (!fg) return 0;
  const A = chMid(a), B = chMid(b), r = b.getBoundingClientRect(), dx = A.x - B.x, dy = A.y - B.y, ms = 700;
  const cl = document.createElement('i'); cl.className = 'ch-sumfly'; cl.style.cssText = `left:${B.x}px;top:${B.y}px;width:${r.width}px;height:${r.height}px`; cl.innerHTML = fg.outerHTML; L.appendChild(cl);
  { const cs = getComputedStyle(b), cp = cs.clipPath && cs.clipPath !== 'none' ? cs.clipPath : 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)'; const f2 = cl.firstElementChild; f2.style.clipPath = cp; f2.style.overflow = 'hidden'; const i0 = fg.querySelector('.fig'), i1 = f2.querySelector('.fig'); if (i0 && i1) { const c = getComputedStyle(i0); ['left', 'top', 'width', 'height', 'margin', 'transform', 'objectFit', 'objectPosition'].forEach(k => { i1.style[k] = c[k]; }); i1.style.maxWidth = 'none'; i1.style.position = 'absolute'; } }   // v282 : la figure garde la découpe de sa case ; v285 : et le même cadrage que sur le plateau
  const T = (x, y, k) => `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${k})`;
  cl.animate([{ transform: T(dx, dy, .35), opacity: 0 }, { transform: T(dx * .85, dy * .85 - 10, .6), opacity: 1, offset: .12 }, { transform: T(dx * .45, dy * .45 - Math.max(40, Math.hypot(dx, dy) * .25), 1.05), opacity: 1, offset: .55 }, { transform: T(0, -6, 1.08), opacity: 1, offset: .88 }, { transform: T(0, 0, 1), opacity: 1 }], { duration: ms, delay: d * 1000, easing: 'ease-in-out', fill: 'both' }).onfinish = () => cl.remove();
  fg.animate([{ opacity: 0 }, { opacity: 0 }], { duration: d * 1000 + ms - 20 });
  /* v284 (demande de l'utilisateur) : le plateau peut bouger pendant le vol (redessin) : le vol suit la case réelle et la figure redessinée reste cachée jusqu'à l'atterrissage */
  if (s != null) { const end = performance.now() + d * 1000 + ms - 20, x0 = B.x, y0 = B.y; let hid = null;
    const tick = () => { if (!cl.isConnected) { if (hid) hid.style.opacity = ''; return; } const h = chHostOf(s, j); if (h && h.isConnected) { const M = chMid(h); cl.style.left = (M.x) + 'px'; cl.style.top = (M.y) + 'px'; const g = h.querySelector('.ch-fig'); if (g && g !== fg && g !== hid) { if (hid) hid.style.opacity = ''; hid = g; } if (hid) hid.style.opacity = performance.now() < end ? '0' : ''; } if (performance.now() >= end) { cl.remove(); if (hid) hid.style.opacity = ''; return; } if (performance.now() < end + 60) requestAnimationFrame(tick); else if (hid) hid.style.opacity = ''; };
    requestAnimationFrame(tick); }
  return ms / 1000;
}
function chGhostPaint() {
  const now = Date.now(); CHU.ghosts = (CHU.ghosts || []).filter(g => now < g.end); if (CUR !== 'charge') return;
  CHU.ghosts.forEach(g => {
    const host = chHostOf(g.s, g.j); if (!host || host.querySelector('.ch-fig')) return;
    host.insertAdjacentHTML('beforeend', chFigHTML(CARDS[g.x[1]], g.s === 0 ? undefined : 0, g.x[2]));
    const e = host.lastElementChild; e.classList.add('ch-gone'); e.style.animationDelay = (g.hit - now) / 1000 + 's'; setTimeout(() => e.remove(), g.end - now + 40);
  });
}
function chShowFx() {
  const S = CH; if (!S || !S.fx.length) return;
  let list = S.fx.splice(0);
  if (S.ph === 'plan' && !CHU.endFx) { list.forEach(f => { if (f.dc && f.v !== 'move') f.dc.forEach(id => { const L = CHU.dcx || [], k = L.findIndex(x => x.id === id && !x.on); if (k >= 0) L.splice(k, 1); }); }); list = list.filter(f => f.v === 'move'); }   // v311 : une carte reçue sans animation est tout de suite dans la main   // v268 : sauf les effets de fin de manche (CHU.endFx)   // v190 : pendant la préparation, rien n'agit encore (seul un héros Mobile se déplace)
  if (!list.length) return;
  const flow = list.some(f => f.k === 'flow'), L = chFxLayer();
  let shots = 0, snd = ''; const heard = {}; const grp = {}; let endT = 0; let jgX = 0;   // v264 : quand la dernière animation de la série se termine (s)
  // v207 : à la révélation, la carte se retourne d'abord (0,6 s) ; ses effets ne partent qu'ensuite, pour qu'on les voie.
  const rv0 = S.ph === 'rev' && CHU.flip && Date.now() - CHU.flip.t < 300 && !CH_RM ? 0.6 : 0;
  list.forEach((f, k) => {
    if (f.j === -8) { chAmbBurst(); return; }
    if (f.v === 'jg') { if (!CH_RM) { const host = chHostOf(f.s, f.j), t = host ? chJuggle(host, f, Math.min(k, 6) * 0.06 + jgX) : 0; jgX += t; endT = Math.max(endT, jgX); } return; }   // v319 : le Jongleur jongle ; la suite attend
    const host = chHostOf(f.s, f.j); if (!host) return;
    let v = f.v || (f.j === -9 ? (f.k === 'up' ? 'cardin' : 'cardout') : CH_VIS[f.k]) || '', src = f.o ? chHostOf(f.o[0], f.o[1]) : null;
    let d = f.k === 'flow' ? Math.min(shots, 14) * 0.05 : Math.min(k, 6) * 0.06 + (flow ? 0.75 : 0);
    d += jgX;
    if (CHU.endFx) { const gk2 = (f.h || '') + '@' + (f.o ? f.o.join(':') : f.s + ':' + f.j); if (!(gk2 in grp)) grp[gk2] = Object.keys(grp).length; d += Math.min(grp[gk2], 6) * .8; }   // v268 : fin de manche, un héros après l'autre
    if (rv0 && !(k === 0 && (f.k === 'in' || f.k === 'sp'))) d += rv0 + Math.min(k, 6) * 0.06;   // les effets s'enchaînent un peu plus espacés
    // v190 : l'effet part de la case du sort (ou du héros) vers sa cible : un héros, un accumulateur, ta jauge d'énergie, ta main
    const ha = typeof HA !== 'undefined' && !CH_RM ? HA : null, hp = ha && !f.th && f.h && ha[f.h] && ha[f.h].pw;   // v261 : l'animation propre au héros qui agit
    f.hp = !!hp;
    if (f.k === 'in' && src && src !== host && !CH_RM && host.classList.contains('ch-t')) { f.flew = 1; d += chSumFly(L, src, host, d, f.s, f.j); shots++; }   // v277 (demande de l'utilisateur) : l'invoqué part de la case de son invocateur
    else if (f.v === 'nrgv') { if (src && !CH_RM) { d += chNrgFly(L, src, host, d); shots++; } v = 'nrg'; }   // v266 : Pot-de-vin
    else if (f.dc && f.dc.length && !CH_RM) {}   // v315 (demande de l'utilisateur) : une carte reçue n'a pas de projectile vers le nom : on voit la carte (ou le ballon) elle-même
    else     if (src && src !== host && !CH_RM) { if (hp) d += hp(L, src, host, f, d) || 0.46; else chSprFly(L, src, host, (f.th && CH_THSPR[f.th]) || CH_VSPR[v] || 'commun23', d); if (!hp) d += 0.46; shots++; }   // v277 : un projectile dessiné
    else if (hp && !src && v !== 'land' && f.j >= 0 && !CH_RM) d += hp(L, host, host, f, d) || 0;   // v263 : un pouvoir qu'il lance sur lui-même
    const hs = v !== 'land' && f.h && ha && ha[f.h] && ha[f.h].snd;   // v263 : le son propre au pouvoir de ce héros, au moment de l'impact
    // v287 : plus de son propre au héros à l'impact : le son vient de l'effet dessiné (vfxSnd)
    const gk = f.s + ':' + f.j, gx = CHU.gone && CHU.gone[gk];   // v260 : le héros touché reste visible jusqu'à l'impact
    if (gx && CARDS[gx[1]] && !host.querySelector('.ch-fig')) {
      delete CHU.gone[gk]; const hit = Date.now() + d * 1000; (CHU.ghosts = CHU.ghosts || []).push({ s: f.s, j: f.j, x: gx, hit, end: hit + 560 }); chGhostPaint();
    }
    const fnum = ((f.t || '').match(/[+\-−]?\d+/) || [''])[0];   // v276 (demande de l'utilisateur) : plus de mots (Gelé, Brûlé, Repoussé…), seulement les chiffres
    if (f.k !== 'flow' && fnum && !(f.dc && f.dc.length && !CH_RM)) {
      const x = document.createElement('i'); x.className = 'ch-fx k-' + f.k; x.textContent = fnum; x.style.animationDelay = d + 's';
      host.appendChild(x); setTimeout(() => x.remove(), (d + 1.8) * 1000);
    }
    const th = f.th && !CH_RM ? f.th : '';
    const lu = v === 'land' && ha && CH.p[f.s] && CH.p[f.s].b[f.j], hr = lu && ha[lu.id] && ha[lu.id].rv;   // v261 : la révélation propre au héros
    if (hr) { hr(L, host, d); host.style.setProperty('--d', d + 's'); host.classList.add('land'); }
    else if (v && !(th && f.k === 'sp') && !(f.dc && f.dc.length && !CH_RM)) chVis(L, host, v, f, d);   // v189 : la pose d'un sort : son effet à lui
    if (th) chThVis(L, host, th, d, f.k === 'sp');
    if (f.dc && f.dc.length && !CH_RM) d += chDrawShow(src && src !== host ? src : host, f.dc, f.s, d, f.op);   // v309 (demande de l'utilisateur) : on voit la carte reçue arriver dans la main
    if (f.mc && f.mc.length && !CH_RM) d += chMillShow(host, f.mc, d);   // v290 (demande de l'utilisateur) : on voit les cartes détruites du deck
    if (f.k === 'sp' && f.j >= 0 && host.querySelector('.ch-spa, .ch-spl')) chSpOut(host, f.s, f.j, d);
    else if (src && f.o && f.o[1] >= 0 && src.classList.contains('spl') && src.querySelector('.ch-spa, .ch-spl')) chSpOut(src, f.o[0], f.o[1], d);   // v288 : un sort qui agit depuis sa case (Pot-de-vin…) part aussi   // v287 : la carte du sort part avec son effet
    endT = Math.max(endT, d + (hr ? 1.4 : f.k === 'flow' ? .6 : 1.1));
    if (!snd) snd = f.k === 'sp' && f.th ? 'th_' + f.th : f.k === 'chg' ? 'charge' : f.k === 'drn' ? 'drain' : v === 'nrg' ? 'energy' : '';
  });
  CHU.fxEnd = Math.max(CHU.fxEnd || 0, Date.now() + endT * 1000);
  // v287 : le son de la série vient des effets dessinés (vfxSnd)
}
/* Pendant un glisser, la carte (ou le héros) touchée au départ ne doit pas quitter la page : le téléphone continue
   d'envoyer « doigt bougé / levé » à cet élément-là. On la met de côté, invisible, au lieu de la laisser remplacer. */
const chStash = () => document.getElementById('chstash') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'chstash', className: 'ch-stash' }));
function chRedraw() {
  if (CUR !== 'charge') return;
  if (CHDRAG && CHDRAG.el && SCREEN.contains(CHDRAG.el)) chStash().appendChild(CHDRAG.el);
  draw(); chShowFx(); chHandFx();
}
/* v279 (demande de l'utilisateur) : la main change (carte piochée, gagnée, perdue) : un effet dessiné sur la carte qui arrive,
   une tache d'encre sur la main quand une carte part sans avoir été jouée. hSnap : la main au début de la révélation. */
function chHandFx() {
  const S = CH; if (!S || !S.p || !S.p[0] || CH_RM) return;
  const h = S.p[0].hand || [];
  if (S.ph !== 'plan') { if (S.ph === 'rev' && !CHU.hSnap) CHU.hSnap = { h: h.slice(), pd: chPd(S, 0).map(x => x.id) }; return; }
  const prev = CHU.hSnap ? CHU.hSnap.h : CHU.hLast;
  if (prev) {
    const pool = prev.slice(), added = [];
    h.forEach((id, i) => { const k = pool.indexOf(id); if (k >= 0) pool.splice(k, 1); else added.push(i); });
    if (CHU.hSnap) CHU.hSnap.pd.forEach(id => { const k = pool.indexOf(id); if (k >= 0) pool.splice(k, 1); });   // les cartes jouées ne comptent pas comme perdues
    const L = chFxLayer();
    added.forEach((i, n) => { const el = SCREEN.querySelector(`.ch-hand .card[data-hi="${i}"]`); if (el) chSpr(L, el, 'statut34', .35 + n * .15, 1.1); });
    if (CHU.hSnap && pool.length) { const hd = SCREEN.querySelector('.ch-hand'); if (hd) { const r = hd.getBoundingClientRect(); chSpr(L, hd, 'commun24', .2, Math.min(1, 120 / Math.max(r.width, 34))); } }
  }
  CHU.hSnap = null; CHU.hLast = h.slice();
}
/* Fin d'un glisser, quelle qu'elle soit : plus de carte fantôme ni d'élément mis de côté. */
function chDragKill() {
  const D = CHDRAG; CHDRAG = null;
  if (D && D.g) D.g.remove();
  if (D && D.pd && !D.ok && CUR === 'charge') chPdBack(D);   // v212 : glisser interrompu (temps écoulé, autre toucher) : la carte reste sur sa case
  document.querySelectorAll('.ch-ghost').forEach(g => g.remove());
  const st = document.getElementById('chstash'); if (st) st.textContent = '';
}

/* ---------- Déroulé d'une partie : préparation simultanée, puis révélation (v165) ----------
   CHM : la partie elle-même (CHM.S, camp 0 = premier joueur) et son déroulé. CH : ce que montre l'écran, vu par le joueur qui regarde
   (son camp en bas : camp 0 de CH). Pendant la préparation, CH est sa copie de travail : ses coups s'y jouent et s'y notent (CH.pl[0]),
   sans que l'adversaire les voie. Quand les deux ont fini, CHM.S rejoue tous les coups dans l'ordre de la révélation, pas à pas.
   mode 'ai' : contre l'IA (elle prépare sa manche dès le début, sur une copie) ; 'local' : à deux sur le même appareil ;
   'net' : en ligne (chnet.js), chacun calcule la même partie à partir des mêmes coups. */
let CHM = null;
function chView(S, v) {
  const T = JSON.parse(JSON.stringify(S));
  if (v) {
    ['p', 'done', 'pl', 'mn', 'sts'].forEach(k => Array.isArray(T[k]) && T[k].reverse());
    T.first = 1 - T.first; if (T.last) T.last.pi = 1 - T.last.pi; if (T.win != null) T.win = 1 - T.win;
    (T.fx || []).forEach(f => { f.s = 1 - f.s; if (f.o) f.o[0] = 1 - f.o[0]; });
  }
  if (CHM) T.cfg = CHM.cfg;
  // v199 (règle de l'utilisateur) : pendant la révélation, les cartes jouées ont quitté la main (et payé leur énergie) : elles attendent face cachée sur leur case.
  if (CHM && CHM.S === S && S.ph === 'rev' && CHM.q) CHM.q.forEach(([pi, a]) => {
    if (a.k !== 'play') return;
    const vi = v ? 1 - pi : pi, p = T.p[vi], h = p.hand.indexOf(a.id); if (h < 0) return;
    p.nrg = Math.max(0, p.nrg - chCost(T, vi, a.id)); p.hand.splice(h, 1);
  });
  return T;
}
/* v199 (règle de l'utilisateur) : à la révélation, chaque carte jouée attend face cachée sur sa case, puis se retourne à son tour.
   Par camp de l'écran : { case: { f: faction du joueur, n: cartes } }. Le dos d'une carte : le logo de sa faction. */
function chRvBacks() {
  const M = CHM, out = [{}, {}]; if (!M || !M.q || M.stage !== 'rev') return out;
  M.q.forEach(([pi, a]) => {
    if (a.k !== 'play') return;
    const sp = pi === M.vr ? 0 : 1, s = !chCard(a.id).hero && chSpFoe(a.id) ? 1 - sp : sp;
    (out[s][a.t] = out[s][a.t] || { f: M.S.p[pi].fac, n: 0 }).n++;
  });
  return out;
}
const chBackHTML = (f, cls, st) => `<span class="ch-back${cls ? ' ' + cls : ''}" style="--bk:${(FACTIONS[f] || FACTIONS.neutre).c}${st || ''}">${typeof facLogo === 'function' ? facLogo(FACTIONS[f] ? f : 'neutre', 'ch-bkl') : ''}</span>`;
/* Une manche commence : chacun prépare la sienne. */
function chPlanStart() {
  const M = CHM; if (!M) return;
  const S = M.S;
  if (M.co && coHold(M, M.co.rd < S.r - 1, 'cwait')) return;   // v212 coopération : on attend que le coéquipier ait fini la manche d'avant
  S.fx = []; M.pl = [null, null]; M.dn = [0, 0]; M.q = null; M.cur = -1; M.stage = 'plan'; M.rvu = null;
  Object.assign(CHU, { busy: 0, sel: -1, mv: -1, pv: null, undo: [], tEnd: 0, tLast: 0, fdK: '' });
  if (M.mode === 'ai') { M.pl[1] = chAiPlan(S, 1, S.p[1].ai || 2); M.dn[1] = 1; M.aiT0 = Date.now(); }
  if (M.mode === 'local') { M.v = 0; CHU.pass = 1; }
  if (M.mode === 'net' && typeof cnRound === 'function') cnRound(M);   // un plan adverse arrivé en avance, l'état envoyé par l'hôte
  chPlanView();
  if (chAutoOn() && !(CHU.cd > Date.now())) chAutoGo();   // v191 : pendant le décompte, le mode auto attend
}
/* La copie de travail du joueur qui prépare sa manche. */
function chPlanView() {
  const M = CHM;
  M.vr = M.v;
  CH = chView(M.S, M.v); CH.ph = 'plan'; CH.pl = [[], []]; CH.done = [M.dn[M.v], M.dn[1 - M.v]];
  chRedraw();
}
/* Voyance : un héros (non réduit au silence) du camp pi qui laisse voir les cases prises en face pendant la préparation. */
const chSees = (S, pi) => S.p[pi].b.some(u => chHero(u) && u.kw && u.kw.vis);
/* Cases où une carte attend sa révélation, face cachée (camp s de l'écran). */
function chFdTiles(s) {
  const M = CHM, S = CH, out = {}; if (!M || !S) return out;
  if (S.ph === 'rev') return out;   // pendant la révélation, les cartes face cachée viennent de la file de révélation (chRvBacks, v199)
  if (S.ph !== 'plan' || s !== 1 || CHU.pass) return out;
  if (!chSees(S, 0)) return out;   // règle de l'utilisateur : on ne voit les cases prises par l'adversaire qu'avec un héros à Voyance
  const fp = M.pl[1 - M.v]; if (!fp) return out;
  const n = M.mode === 'ai' ? Math.min(fp.length, Math.floor((Date.now() - M.aiT0) / 900)) : fp.length;
  fp.slice(0, n).forEach(a => { if (a.k === 'play' && !chSpFoe(a.id)) out[a.t] = 1; });   // v188 : un sort d'attaque adverse est dans ton camp : il reste caché
  return out;
}
const chFdKey = () => Object.keys(chFdTiles(1)).join(',');
/* Mode auto : l'IA prépare ta manche à ta place, coup par coup. */
function chAutoGo() { CHU.busy = 1; CHU.sel = -1; CHU.mv = -1; CHU.pv = null; CHU.aiT = Date.now(); const S = CH; setTimeout(() => chAutoNext(S), 700); chRedraw(); }
function chAutoNext(S) {
  if (CH !== S || CUR !== 'charge' || S.over || S.done[0] || S.ph !== 'plan') return;
  if (!chAutoOn()) { CHU.busy = 0; chRedraw(); return; }
  const a = chAiPick(S, 0, 2);
  if (a && chRec(S, 0, a)) { CHU.aiT = Date.now(); setTimeout(() => chAutoNext(S), 850); SFX.play('card'); chRedraw(); return; }
  CHU.busy = 0; chDone();
}
/* Ta manche est prête (chrono touché, temps écoulé ou mode auto). */
function chDone() {
  const M = CHM, S = CH; if (!M || !S || S.ph !== 'plan' || S.done[0]) return;
  if (typeof msDone === 'function') msDone(M);   // mise « Surcharge » (mise.js) : finir sa préparation sans répondre à une Surcharge, c'est tenir
  Object.assign(CHU, { sel: -1, mv: -1, pv: null, undo: [], tEnd: 0, busy: 0 });
  S.done[0] = 1; M.pl[M.v] = S.pl[0].slice(); M.dn[M.v] = 1;
  if (M.mode === 'net' && typeof cnPlan === 'function') cnPlan(M.S.r, M.pl[M.v]);
  if (M.dn[0] && M.dn[1]) { chReveal(); return; }
  if (M.mode === 'local') { M.v = 1 - M.v; CHU.pass = 1; chPlanView(); return; }
  chRedraw();
}
/* Les deux camps ont fini : on révèle. */
function chReveal() {
  const M = CHM, S = M.S;
  if (typeof msHold === 'function' && msHold(M)) return;   // mise « Surcharge » (mise.js) : la révélation attend la réponse à une Surcharge
  S.pl = [M.pl[0] || [], M.pl[1] || []]; S.ph = 'rev'; S.fx = []; S.last = null;
  M.q = chQueue(S); M.vr = M.mode === 'local' ? 0 : M.v; M.stage = 'rev'; M.cur = -1; M.rvu = [];
  Object.assign(CHU, { busy: 1, pass: 0, sel: -1, mv: -1, pv: null, undo: [], tEnd: 0 });
  chDragKill(); if (!MODAL.hidden && MODAL.querySelector('.chzoom')) closeModal();
  CH = chView(S, M.vr);
  CHU.aiT = Date.now(); CHU.flip = null; setTimeout(chRevStep, M.q.length ? 1600 : 400);
  SFX.play('draw'); chRedraw();
  if (!M.q.length) toast('Personne n’a joué cette manche');   // règle de l'utilisateur (v183) : plus de texte de révélation
}
/* Un coup de la révélation ; après le dernier, la fin de manche. */
function chRevStep() {
  const M = CHM; if (!M || M.stage !== 'rev' || !M.q) return;
  const S = M.S, st = M.q.shift();
  if (st) {
    S.fx = []; const u0 = S.uid;
    // v260 (remarque de l'utilisateur) : un héros détruit restait invisible pendant que le sort partait vers lui. On garde son image
    // sur sa case (camp de l'écran : case) jusqu'à l'impact ; chShowFx la fait disparaître au moment où l'effet le touche.
    const pre = S.p.map(p => p.b.map(u => u && !u.sp ? [u.uid, u.id, u.av] : null));
    const ok = chApply(S, st[0], st[1]);
    CHU.gone = {}; if (ok && st[1].k === 'play') pre.forEach((b, pi) => b.forEach((x, j) => { const u = x && S.p[pi].b[j]; if (x && (!u || u.uid !== x[0])) CHU.gone[(M.vr ? 1 - pi : pi) + ':' + j] = x; }));
    if (ok && st[1].k === 'play' && S.last) {   // le héros qui vient d'être révélé : son cercle de portée
      const nu = S.p[st[0]].b.find(u => u && !u.sp && u.uid > u0 && u.id === S.last.id);
      if (nu) { (M.rvu = M.rvu || []).push(nu.uid); CHU.rvT = Date.now(); }
    }
    if (ok && st[1].k === 'play') {   // v199 : la carte face cachée se retourne sur sa case (un héros déplacé faute de place : sur sa nouvelle case)
      const pi = st[0], sp = pi === M.vr ? 0 : 1, hero = chCard(st[1].id).hero, j = hero ? S.p[pi].b.findIndex(u => u && !u.sp && u.uid > u0 && u.id === st[1].id) : -1;
      CHU.flip = { s: !hero && chSpFoe(st[1].id) ? 1 - sp : sp, i: j >= 0 ? j : st[1].t, t: Date.now(), f: S.p[pi].fac };
    }
    M.cur = st[0] === M.vr ? 0 : 1;
    // v207 : la révélation prend son temps (retournement, puis effets) : 2,4 à 3,2 s pour une carte à effets, 1,5 s pour une carte seule, 0,95 s pour un déplacement.
    const nfx = S.fx.filter(f => f.k !== 'flow').length;
    CH = chView(S, M.vr); S.fx = []; CHU.fxEnd = 0;
    if (ok && !(st[1].k === 'play' && CHU.flip && !CH_RM)) SFX.play(st[1].k === 'play' ? 'card' : 'click');   // v296 : une carte révélée en grand sonne à son arrivée (chRevBig)
    chRedraw();
    if (ok && st[1].k === 'play' && CHU.flip && !CH_RM) chRevBig(st[1].id, CHU.flip.s, CHU.flip.i);   // v294 : la carte se montre en grand puis s'écrase sur sa case
    // v264 (demande de l'utilisateur) : la carte suivante attend que les animations de celle-ci soient finies, plus une courte pause.
    const base = !ok ? 60 : nfx > 1 ? Math.min(2400 + (nfx - 2) * 120, 3200) : st[1].k === 'play' ? 1500 : 950, left = CHU.fxEnd ? CHU.fxEnd - Date.now() + 700 : 0;
    CHU.aiT = Date.now(); setTimeout(chRevStep, ok ? Math.min(Math.max(base, left), 5200) : base);
    return;
  }
  M.q = null; M.cur = -1; S.fx = [];
  const pre = S.p.map(p => p.b.map(u => u && !u.sp ? [u.uid, u.id, u.av] : null));   // v268 : héros détruits en fin de manche, visibles jusqu'à l'impact
  chEndRound(S);
  CHU.gone = {}; pre.forEach((b, pi) => b.forEach((x, j) => { const u = x && S.p[pi] && S.p[pi].b[j]; if (x && (!u || u.uid !== x[0])) CHU.gone[(M.vr ? 1 - pi : pi) + ':' + j] = x; }));
  CH = chView(S, M.vr); S.fx = [];
  if (M.mode === 'net' && typeof cnSync === 'function') cnSync();
  if (M.co && typeof coProg === 'function') coProg(S);   // v212 coopération : ton score de la manche part chez ton coéquipier
  M.stage = S.over ? 'end' : 'gap';
  // v268 (demande de l'utilisateur) : les effets de fin de manche s'affichent, un héros après l'autre ; la suite attend qu'ils soient finis.
  CHU.endFx = 1; CHU.fxEnd = 0; SFX.play('buff'); chRedraw(); CHU.endFx = 0;
  const fw = CHU.fxEnd ? Math.min(Math.max(0, CHU.fxEnd - Date.now()), 6000) : 0; CHU.aiT = Date.now() + fw;
  const evNow = !S.over && S.r === CH_EVR && !!chE(S);   // v223 : l'événement de mi-partie vient de tomber
  // v278 : l'événement s'annonce dans le panneau de la manche (chRoundBanner)
  if (S.over) { CHU.busy = 0; { const V = CH; setTimeout(() => chScoreFly(V), 500 + fw); } setTimeout(chEndGame, 5000 + fw); toast(`Décompte final : ${chNum(chScore(CH, 0))} à ${chNum(chScore(CH, 1))}`); }
  else setTimeout(() => { if (CHM === M && M.stage === 'gap') { CHU.cd = Date.now() + 9000; chPlanStart(); if (CH && M.stage !== 'plan') CHU.cd = 0; if (CH && M.stage === 'plan') { chRoundBanner(CH); chRoundSay(CH); } } }, 2400 + fw);   // v207 : 2,4 s pour voir le décompte de la manche (v223 : 5,2 s quand l'événement tombe)
}
/* Le chien de garde relance l'étape en cours si rien n'a bougé depuis 6 s. */
function chKick() {
  const M = CHM; if (!M) { CHU.busy = 0; return; }
  if (M.stage === 'rev') { if (M.q) chRevStep(); else CHU.busy = 0; }
  else if (M.stage === 'gap') { chPlanStart(); if (CH && M.stage === 'plan') { chRoundSay(CH); } }
  else if (M.stage === 'end') chEndGame();
  else if (M.stage === 'plan' && chAutoOn() && CH && !CH.done[0]) chAutoNext(CH);
  else CHU.busy = 0;
}
function chEndGame() {
  const S = CH, M = CHM; if (!S || !M || CUR !== 'charge') return;
  if (M.pz) { M.stage = 'done'; const a = chScore(S, 0), b = chScore(S, 1); CH = null; CHM = null; if (typeof pzEnd === 'function') pzEnd(M.pz.k, a, b); else go('hub'); return; }   // v225 : une énigme
  if (M.dly) { M.stage = 'done'; const a = chScore(S, 0), b = chScore(S, 1), ff = !!S.forfeit; CH = null; CHM = null; SFX.play(!ff && a > b ? 'win' : 'lose'); if (typeof dlyEnd === 'function') dlyEnd(M.dly, a, b, ff); else go('hub'); return; }   // v227 : le défi du jour
  if (M.co && !S.forfeit) {   // v212 coopération : les deux charges de l'équipe contre les deux charges du boss
    const C = M.co;
    if (coHold(M, !C.over, 'cend')) return;
    const a = chScore(S, 0), b = chScore(S, 1);
    S.coop = { a, b, ma: C.a, mb: C.b, n: C.n, ta: a + C.a, tb: b + C.b, part: !C.over };
    S.win = S.coop.ta > S.coop.tb ? 0 : 1;
  }
  M.stage = 'done';
  const a = chScore(S, 0), b = chScore(S, 1), win = S.win != null ? S.win === 0 : a > b;
  SFX.play(win || M.mode === 'local' ? 'win' : 'lose');
  const r = chSettle(S);
  if (typeof msEnd === 'function') msEnd(S, M, r);   // mise « Surcharge » (mise.js) : l'enjeu de la partie, avant les rangs
  if (M.mode === 'net' && typeof rkSettle === 'function') rkSettle(S, r);   // rangs en ligne (rangs.js)
  if (M.mode === 'net' && typeof cnClose === 'function') cnClose();
  if (M.co && typeof coClose === 'function') coClose();
  CH = null; CHM = null;
  go('result', r);
}
/* ---------- v212 (demande de l'utilisateur) : coopération en ligne, « deux fronts contre un boss » ----------
   Chacun joue sa partie contre le même boss (même deck, même terrain), sur son propre appareil. Les deux avancent manche par manche :
   une manche ne commence que quand le coéquipier a fini la précédente (45 s d'attente au plus). À la fin, les deux charges de l'équipe
   s'additionnent contre les deux charges du boss. Un coéquipier parti : son dernier score connu compte. */
function coHold(M, wait, stage) {
  if (!wait || M.co.gone) return false;
  if (M.stage !== stage) M.cwT = Date.now();
  if (Date.now() - M.cwT > 45000) return false;
  M.stage = stage; CHU.busy = 0; chRedraw();
  return true;
}
/* Le coéquipier a avancé (ou il est parti) : la partie reprend là où elle attendait. */
function coWake() {
  const M = CHM; if (!M || !M.co) return;
  if (M.stage === 'cwait') { chPlanStart(); if (CH && M.stage === 'plan') { chRoundSay(CH); } }
  else if (M.stage === 'cend') chEndGame();
  else if (CUR === 'charge' && !CHDRAG) chRedraw();
}
function coBarHTML(S, M) {
  const C = M.co, ta = chScore(S, 0) + C.a, tb = chScore(S, 1) + C.b;
  const st = C.gone ? 'parti' : C.over ? 'a fini' : `manche ${Math.min(C.rd + 1, CH_ROUNDS)}`;
  return `<span class="ch-co${ta > tb ? ' up' : ''}"><span>Équipe <b>${chNum(ta)}</b></span><small>${esc(C.n)} : ${chNum(C.a)} à ${chNum(C.b)} · ${st}</small><span>Boss <b>${chNum(tb)}</b></span></span>`;
}
/* ---------- Tout le jeu se joue en mode Charge (v161) ----------
   startBattle (histoire, épreuves, patrouilles, duels contre l'IA, à deux ou en ligne) passe ici : mêmes adversaires, mêmes decks, mêmes récompenses. */
const chFacOf = (chefId, deck) => {
  const f = Object.keys(FACTIONS).find(k => FACTIONS[k].chef === chefId);
  if (f) return f;
  const n = {}; (deck || []).forEach(id => { const c = CARDS[id]; if (c && c.f) n[c.f] = (n[c.f] || 0) + 1; });
  return Object.keys(n).sort((x, y) => n[y] - n[x])[0] || 'neutre';
};
/* Objets portés par chaque héros d'un camp (loadout de mkLoadout) : { idHéros: [objets] }. */
const chEqOf = lo => { const o = {}; if (lo && typeof lo === 'object') for (const id in lo) { const l = lo[id] && Array.isArray(lo[id].it) ? lo[id].it.filter(x => typeof ITEMS !== 'undefined' && ITEMS[x]) : []; if (l.length) o[id] = l.slice(0, 6); } return o; };
function chStart(cfg) {
  const info = cfg.info, mode = cfg.mode === 'local' || cfg.mode === 'net' ? cfg.mode : 'ai';
  CH = null;
  CHM = { mode, v: cfg.me || 0, vr: cfg.me || 0, cfg: { mode: cfg.mode, info }, pl: [null, null], dn: [0, 0], stage: 'plan', co: mode === 'ai' && cfg.co ? cfg.co : null, pz: mode === 'ai' && cfg.pz ? cfg.pz : null, dly: mode === 'ai' && cfg.dly ? cfg.dly : null };   // v225 pz : une énigme ; v227 dly : le défi du jour
  if (cfg.S) CHM.S = cfg.S;   // en ligne : la partie préparée par l'hôte
  else {
    const sd = cfg.sides.map((s, i) => ({ name: i === 0 && mode === 'ai' ? 'Toi' : s.name, fac: s.fac || (i === 0 ? info.fac : chFacOf(s.chefId, s.deck)), ai: mode === 'ai' && i === 1 ? (s.ai === 1 ? 1 : 2) : 0, deck: (s.deck || info.deck).slice(),
      chef: CHEFS[s.chefId] ? s.chefId : '', nofb: s.fb === '',
      imp: mode === 'ai' && Array.isArray(s.imp) ? s.imp.filter(x => CH_IMP[x]) : [], tr: mode === 'ai' && s.tr ? s.tr : {},   // patrouille : implants et entraînement
      eq: {}, art: mode === 'ai' && typeof artCode === 'function' ? artCode(s.art || '') : '', alt: mode === 'ai' && i === 0 && typeof myAlt === 'function' ? myAlt((s.deck || info.deck)) : [], a0: mode === 'ai' && i === 1 ? Math.max(0, s.a0 | 0) : 0 }));   // v177 : plus d'objets de héros (mis de côté) ; l'artéfact du chef reste, contre l'IA seulement
    CHM.S = chNew(sd, cfg.terr || info.terr, cfg.first === 0 ? '' : cfg.ev);   // v223 : pas d'événement à la toute première partie de l'histoire
    if (cfg.first === 0) CHM.S.first = 0;   // premier combat de l'histoire : tes cartes se révèlent en premier
  }
  CHU = { sel: -1, mv: -1, busy: 0, undo: [], pass: 0 };
  if (!META.tips || typeof META.tips !== "object") META.tips = {};   // v217 : une sauvegarde sans « tips » (joueur avancé, ancienne sauvegarde) bloquait toutes les parties
  CHU.cd = Date.now() + CH_CD * 1000 + 900;   // v302 (demande de l'utilisateur) : plus d'aide des règles au lancement, toujours le décompte
  go('charge');
  SFX.play('ult');
  chPlanStart();
  chIntro(CH);
}
/* Récompenses : on prête au calcul habituel (settle) un combat résumé, puis on remet B à zéro. */
function chSettle(S) {
  const a = chScore(S, 0), b = chScore(S, 1), win = S.win != null ? S.win === 0 : a > b, st = Object.assign({ hero: 0, obj: 0, moves: 0, sup: 0, power: 0, kills: 0 }, (S.sts || [])[0] || {});
  st.chpts = S.forfeit ? 0 : Math.max(0, a); st.crush = !S.forfeit && win && a >= 2 * Math.max(1, b) ? 1 : 0;   // quêtes : points marqués, victoires écrasantes
  const pa = Math.max(0, a), pb = Math.max(0, b), foePct = Math.round(pb / Math.max(1, pa + pb) * 100);   // patrouille : la part de l'adversaire compte comme les dégâts reçus par ton chef
  B = { mode: S.cfg.mode, me: 0, winner: win ? 0 : 1, info: S.cfg.info, st: [st, st], why: '', vic: '', sim: null, round: S.r, done: 1, over: 1, seen: [(S.mn || [])[0] || {}],
    p: [{ board: [], lo: {}, lv: 0, chef: { hp0: 100, maxHp: 100, hp: 100 - foePct } }, { board: [], lo: {}, lv: 0, chef: { hp0: 100, maxHp: 100, hp: 100 } }] };
  let r;
  try { r = settle(); } finally { B = null; }
  // Les titres propres à un mode (« Épreuve terminée ! », « Quartier libéré ! »…) restent ; seuls les titres par défaut changent.
  if (!r.title || r.title === 'Victoire !' || r.title === 'Défaite') r.title = S.forfeit ? 'Abandon' : win ? 'Victoire !' : a === b ? 'Égalité' : 'Défaite';
  r.sub = (S.forfeit ? 'Tu as quitté la partie. ' : S.left ? 'Ton adversaire a quitté le duel. ' : `Décompte final : ${chNum(a)} à ${chNum(b)}${a === b ? ' : une égalité ne suffit pas' : ''}. `) + (r.sub || '');
  if (!win) r.tip = chTip(S);
  if (S.coop) {   // v212 coopération
    const c = S.coop;
    r.title = win ? 'Victoire de l’équipe !' : 'Le boss l’emporte';
    r.sub = `Équipe ${chNum(c.ta)} (toi ${chNum(c.a)}, ${esc(c.n)} ${chNum(c.ma)}) contre ${chNum(c.tb)} pour le boss${c.part ? ` (dernier score connu de ${esc(c.n)})` : ''}${c.ta === c.tb ? ' : une égalité ne suffit pas' : ''}. ` + (r.sub || '').replace(/^Décompte final[^.]*\. /, '');
  }
  if (S.cfg.info.kind === 'local') { r.title = a === b ? 'Égalité' : `Victoire de ${S.p[a > b ? 0 : 1].name}`; r.sub = `Décompte final : ${chNum(a)} à ${chNum(b)}. La revanche se lance depuis l’écran Duel.`; r.tip = ''; }
  return r;
}
function chTip(S) {
  const me = S.p[0], foe = S.p[1], heroes = me.b.filter(chHero).length, a = chScore(S, 0), b = chScore(S, 1);
  if (heroes <= 3) return 'Pose plus de héros : seuls ceux qui sont sur le terrain à la fin de la dernière manche comptent au décompte.';
  if (me.acc[0] <= 0 || me.acc[1] <= 0) return 'Un de tes accumulateurs est resté vide : les deux comptent. La case centrale de ta rangée du milieu atteint les deux dès la portée 2.';
  if (b > a * 1.4) return 'Gêne l’adversaire : baisser la force de ses héros, les geler ou vider ses accumulateurs compte au décompte final, surtout à la dernière manche.';
  return pick(['Les cases proches d’un accumulateur (bord doré) l’atteignent même avec une petite portée.',
    'Un héros Mobile peut changer de case une fois par manche : rapproche-le de l’accumulateur qui en a besoin.',
    'Garde de l’énergie pour la dernière manche : un gros héros posé là compte au décompte, et l’adversaire n’a plus le temps de répondre.']);
}
const CH_RULES = `<h2 class="caption">Mode Charge</h2><i class="ch-rules" hidden></i>
  <p><b>But :</b> avoir le plus de points à la fin des ${CH_ROUNDS} manches. Tes points, c’est la charge de tes deux accumulateurs, au bout de ta rangée de 3 cases. Un seul décompte, à la fin de la dernière manche : chaque accumulateur reçoit la force de tes héros qui l’atteignent, en plus de la charge que les cartes y ont mise ou retirée. Un accumulateur que l’adversaire vide peut passer en négatif.</p>
  <p><b>Cartes :</b> tu commences avec ${CH_HAND0} cartes au hasard et tu en pioches 1 par manche (${CH_HANDMAX} en main au plus : main pleine, pas de pioche). <b>Énergie :</b> autant que le numéro de la manche (${CH_NMAX} au plus).</p>
  <p><b>Jouer :</b> glisse un héros sur une case vide de ton camp, un sort sur n’importe quelle case de son camp. Touche une carte ou un héros pour l’agrandir. Un héros Mobile (flèche verte) se glisse sur une autre case une fois par manche. <b>Une carte n’agit qu’une fois révélée :</b> pendant ta préparation, la carte posée reste <b>en attente</b>, sous sa forme de carte ; ni ses effets, ni sa charge, ni sa Voyance ne comptent avant la révélation. <b>Ta dernière carte posée</b> (bord doré) se reprend : glisse-la sur une autre case ou dans ta main. On reprend dans l’ordre de pose : la dernière d’abord.</p>
  <p><b>Héros :</b> un coût, une force et une portée (◆) : la portée compte les cases jusqu’à un accumulateur. La case centrale atteint les deux accumulateurs dès la portée 2 ; un héros qui atteint les deux compte sur les deux. Pendant la partie, chaque accumulateur affiche sa charge si la partie finissait maintenant.</p>
  <p><b>Sorts :</b> un sort d’<b>attaque</b> (il vise l’adversaire) se pose sur n’importe quelle case du <b>camp adverse</b> ; les autres (défense, soin, énergie, pioche…) sur n’importe quelle case de <b>ton camp</b>. Chaque sort a un <b>rayon d’action</b> (◎ sur sa carte) autour de sa case. 1 : il vise un seul héros, celui de sa case (case vide : rien). 2 : sa case, les cases qui la touchent et l’accumulateur qui la borde. 4 : sa case et toutes les cases à 3 pas ou moins. L : toute la rangée de sa case. Un sort ne prend pas la case et s’efface à la fin de la manche.</p>
  <p><b>Manche :</b> les deux joueurs préparent leur manche en même temps, sans voir les cartes de l’autre ni les cases qu’il prend (sauf avec un héros à Voyance). Tu as ${CH_TURN_S} secondes à la première manche, puis ${CH_TURN_UP} de plus à chaque manche : touche <b>Fin du tour</b> (en bas à droite) quand tu as fini, sinon ton tour se termine tout seul. Pas d’attaque : on se gêne avec les effets. Le menu (en bas à gauche) propose le mode auto, où l’IA joue à ta place, et l’abandon.</p>
  <p><b>Révélation :</b> quand les deux ont fini, les cartes se révèlent une à une : d’abord toutes celles du joueur qui mène, en surbrillance en haut de l’écran (celui qui gagnerait si la partie finissait maintenant ; au hasard en cas d’égalité et à la première manche), puis celles de l’autre, dans l’ordre où elles ont été posées. Leurs effets d’Arrivée touchent ce qui est sur le terrain à ce moment-là. Chaque joueur pose sur son propre camp : deux cartes ne se disputent jamais une case. Une carte volée entre-temps reste chez son voleur.</p>
  <p><b>Événement :</b> au début de la manche ${CH_EVR}, un événement tombe : une deuxième règle, la même pour les deux camps, jusqu’à la fin de la partie. Touche le numéro de la manche pour relire le terrain et l’événement.</p>
  <p><b>En face :</b> le héros adverse sur la même case, sinon le plus proche sur la même rangée.</p>
  <p><b>Effets :</b> Arrivée (quand il est posé), Fin de manche (à la dernière manche, avant le décompte), Après la manche, Permanent (tant qu’il est là), Détruit (quand il est détruit).</p>
  <p><b>Sur le terrain :</b> la force est verte quand elle dépasse celle de la carte, rouge quand elle est plus basse, avec l’écart à côté. Hexagone d’énergie bleu : Bouclier. Bleu glacé : Gelé. Orange : Brûlure. Un cercle qui pulse autour d’un héros : son <b>aura</b> (effet Permanent), de la taille de ce qu’elle touche ; verte, elle renforce, rouge, elle affaiblit, cyan, elle protège. Un fin <b>cercle jaune</b> autour de chaque héros montre sa <b>portée</b> : il englobe les accumulateurs que le héros atteint. <b>Mode auto :</b> appui long sur le bouton « Fin du tour ». Il disparaît après la révélation ; seules les auras restent.</p>
  <p><b>États :</b> Gelé : tant qu’il est gelé, il ne gagne pas de force et ses effets Fin de manche et Permanent sont bloqués ; au décompte final, il compte quand même, avec la force qu’il a. Brûlure : il perd 1 force par brûlure à chaque fin de manche, puis une brûlure s’éteint (à entretenir). Silence : il perd ses effets et ses mots-clés. Endormi : ses effets et ses mots-clés sont en pause jusqu’à ce qu’il soit soigné. Soin : retire Gel, Brûlure et Endormi.</p>
  <p><b>Terrain :</b> chaque partie se joue sur un terrain tiré au hasard, avec une règle pour les deux camps. Touche le numéro de manche (en haut, au milieu) pour la relire. Les cases favorisées portent son icône.</p>
  <p>${Object.values(CH_KW).map(k => `<b>${k[0]}</b> : ${k[1]}`).join('<br>')}</p>
  <h3 class="sub">Conseils</h3>
  <p>• Regarde les chiffres sur les cases avant de poser : en haut, ce que le coup te rapporte au décompte ; en bas, en rouge, ce qu’il change pour l’adversaire. Garde le doigt sur une case pour voir le rayon du sort (ou la portée du héros) et ce qu’il toucherait une fois révélé.</p>
  <p>• La case centrale atteint les deux accumulateurs dès la portée 2 : places-y tes héros les plus forts.</p>
  <p>• Seuls comptent les héros présents à la fin : protège-les (Bouclier, Inébranlable) et garde un sort qui gêne pour la dernière manche.</p>
  <p>• Un coup raté ? ↶ Annuler le reprend tant que tu n’as pas touché Fin du tour.</p>
  <div class="row"><button class="btn primary" data-act="close">Compris</button></div>`;

/* ---------- Agrandir une carte ---------- */
/* v212 (demandes de l'utilisateur) : l'agrandissement montre la carte seule, sans aide en texte dessous ni bouton d'action :
   tout se joue en glisser-déposer (une carte de la main vers une case, un héros Mobile vers une autre case, la dernière carte posée vers une case ou la main). */
function chZoom(html) {
  SFX.play('click');
  openModal(`<div class="czoom chzoom">${html}<div class="row center"><button class="btn alt" data-act="close">Fermer</button></div></div>`, true);
  const b = MODAL.querySelector('.mbox'); if (b) b.classList.add('zoombox');
}
function chZoomHand(hi) {
  const S = CH, id = S.p[0].hand[hi]; if (!id) return;
  chZoom(chCardHTML(id, { act: 'close', alt: chAlt(S, 0, id), cost: chCost(S, 0, id), f: chHandF(S, 0, id), r: chHandR(S, 0, id) }) + chSumHTML(id, '', chAlt(S, 0, id)));
}
function chZoomUnit(s, i) {
  const S = CH, u = S.p[s].b[i];
  const L = chMy(S) && chPdLast(S, 0);   // v212 : la dernière carte posée (elle se reprend en la glissant)
  if (L && L.s === s && L.t === i) { chZoom(chCardHTML(L.id, { act: 'close', alt: chAlt(S, 0, L.id), cost: L.c, f: chCard(L.id).hero ? L.f : undefined, r: chRangeAt(S, 0, L.id, L.t) }) + chSumHTML(L.id)); return; }
  if (!u) {
    const w = chPdAt(S, 0, s, i).pop(); if (w) { chZoom(chCardHTML(w.id, { act: 'close', alt: chAlt(S, 0, w.id), f: chCard(w.id).hero && w.f != null ? w.f : undefined, r: chRangeAt(S, 0, w.id, w.t) }) + chSumHTML(w.id)); return; }   // v190
    const x = chSpls(S, s, i).pop(); if (x) chZoom(chCardHTML(x.id, { act: 'close' })); return;
  }
  if (u.sp) { chZoom(chCardHTML(u.sp, { act: 'close' })); return; }
  const P = chPerm(S), f = chF(S, s, i, P), r = chRange(S, s, i, P), txt = chText({ hero: 1, fx: u.fx, kw: u.kw });
  chZoom(chCardHTML(u.id, { act: 'close', f, r, txt: txt || (u.tok ? chCard(u.id).txt : '') || '<i>Pas d’effet.</i>' }) + (u.tok ? '' : chSumHTML(u.id)));
}

/* ---------- Glisser-déposer : une carte de la main, ou un héros Mobile, vers une case vide ---------- */
let CHDRAG = null;
const chNoClick = () => CHU.drop && Date.now() - CHU.drop < 400;
function chDragOver(x, y) {
  const el = document.elementFromPoint(x, y), t0 = el && el.closest('.ch-b .ch-t');   // v188 : un sort d'attaque se lâche dans le camp adverse
  const ok = t0 && (t0.classList.contains('pick') || t0.classList.contains('pvt')), i = ok ? +t0.dataset.i : -1, s = ok ? +t0.dataset.s : 0;
  if (i < 0 && CHU.pv && el && el.closest('.ch-b') && !t0) return SCREEN.querySelector('.ch-t.over');   // v194 : entre deux cases, l'aperçu reste
  chSetPv(i, s);   // aperçu du coup sur cette case (le terrain est redessiné)
  const t = i >= 0 ? SCREEN.querySelector(`.ch-b.s${s} .ch-t[data-i="${i}"]`) : null;
  SCREEN.querySelectorAll('.ch-t.over').forEach(e => e.classList.remove('over'));
  if (t) t.classList.add('over');
  return t;
}
document.addEventListener('pointerdown', e => {
  if (CHDRAG) chDragKill();   // un nouveau toucher : le glisser précédent est fini, même si son « doigt levé » s'est perdu
  if (CUR !== 'charge' || !CH || e.button > 0 || !MODAL.hidden || chAutoOn()) return;   // v187 : en mode auto, l'IA joue : pas de glisser, pas d'aperçu
  const card = e.target.closest('.ch-hand .card[data-hi]'), pdt = e.target.closest('.ch-b .ch-t.pdl'), tile = e.target.closest('.ch-b.s0 .ch-t.mob');
  if (card) CHDRAG = { k: 'card', hi: +card.dataset.hi, x: e.clientX, y: e.clientY, el: card };
  else if (pdt) CHDRAG = { k: 'pd', x: e.clientX, y: e.clientY, el: pdt };   // v212 : la dernière carte posée, reprise sur le terrain
  else if (tile) CHDRAG = { k: 'mv', from: +tile.dataset.i, x: e.clientX, y: e.clientY, el: tile };
});
document.addEventListener('pointermove', e => {
  const D = CHDRAG; if (!D) return;
  if (!D.g) {
    if (Math.hypot(e.clientX - D.x, e.clientY - D.y) < 10) return;
    const S = CH;
    if (D.k === 'pd') {   // v212 : elle revient d'abord dans la main (énergie rendue), puis se glisse comme une carte de la main
      if (!chMy(S) || !chPdLast(S, 0)) { CHDRAG = null; return; }
      D.save = JSON.stringify(S); D.usave = (CHU.undo || []).slice();
      const hi = chUnpose(S, 0); if (hi < 0) { CHDRAG = null; return; }
      if (CHU.undo && CHU.undo.length) CHU.undo.pop();
      D.k = 'card'; D.hi = hi; D.pd = 1;
    }
    if (!chMy(S) || (D.k === 'card' && chCost(S, 0, S.p[0].hand[D.hi]) > S.p[0].nrg)) { CHDRAG = null; if (D.k === 'card' && chMy(S)) toast('Pas assez d’énergie.'); return; }
    if (D.k === 'card') { CHU.sel = D.hi; CHU.mv = -1; } else { CHU.mv = D.from; CHU.sel = -1; }
    const r = D.el.getBoundingClientRect();
    chRedraw();
    D.g = document.createElement('div'); D.g.className = 'ch-ghost' + (D.k === 'mv' ? ' unit' : '');
    D.g.innerHTML = D.k === 'card' ? chCardHTML(S.p[0].hand[D.hi], { alt: chAlt(S, 0, S.p[0].hand[D.hi]), cost: chCost(S, 0, S.p[0].hand[D.hi]), f: chHandF(S, 0, S.p[0].hand[D.hi]) }) : `<span class="ch-fig">${figure(heroArt(CARDS[S.p[0].b[D.from].id], 1))}</span>`;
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
  // v212 : une carte reprise sur le terrain et lâchée sur la main y reste
  const at = !cancel && CUR === 'charge' && D.pd ? document.elementFromPoint(e.clientX, e.clientY) : null, toHand = !!(at && at.closest('.ch-panel'));
  D.ok = 1; chDragKill(); CHU.drop = Date.now();
  const S = CH;
  const i = t ? +t.dataset.i : -1, s = t ? +t.dataset.s : 0;
  CHU.pv = null;
  if (i >= 0 && chMy(S) && (D.k === 'card' ? chCanDrop(S, D.hi, s, i) : s === 0 && !S.p[0].b[i] && !chPdHero(S, 0, i))) {
    chSnap();
    if (D.k === 'card') { if (chRec(S, 0, { k: 'play', hi: D.hi, t: i })) SFX.play('card'); else { CHU.undo.pop(); if (D.pd) chPdBack(D); } }
    else if (chRec(S, 0, { k: 'mv', f: D.from, t: i })) SFX.play('click'); else CHU.undo.pop();
  } else if (D.pd) { if (toHand) SFX.play('click'); else chPdBack(D); }   // lâchée ailleurs : elle retourne sur sa case
  CHU.sel = -1; CHU.mv = -1; chRedraw();
}
/* v212 : remet la partie comme avant le glisser de la dernière carte posée (elle retrouve sa case). */
function chPdBack(D) { if (!D || !D.save) return; CH = JSON.parse(D.save); CH.fx = []; CHU.undo = D.usave || []; D.save = null; }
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
  if (CHM && CHM.mode === 'local') return;
  META.chAuto = META.chAuto ? 0 : 1; save(); SFX.play('click'); CHU.undo = []; CHU.pv = null;
  if (META.chAuto && chMy(CH)) chAutoGo(); else chRedraw();
};
ACT.pzquit = () => { closeModal(); CHM = null; CH = null; go('enigmes'); };
const chBack = () => { const k = CH && CH.cfg ? CH.cfg.info.kind : ''; return k === 'pz' ? 'enigmes' : k === 'dly' ? 'defi' : k === 'story' ? 'story' : k === 'trial' ? 'trials' : k === 'patrol' ? 'patrol' : 'duel'; };
ACT.chquit = () => {
  if (!CH || CH.over) { go(chBack()); return; }
  const loc = CHM && CHM.mode === 'local';
  openModal(`<h2 class="caption">Abandonner ?</h2><p>${loc ? 'Le duel à deux s’arrête là, sans vainqueur.' : 'La partie compte comme une défaite.'}</p><div class="row"><button class="btn primary" data-act="chquityes">Abandonner</button><button class="btn" data-act="close">Continuer</button></div>`, true);
};
ACT.chquityes = () => {
  closeModal();
  const M = CHM, S = CH; if (!M || !S) { go('duel'); return; }
  M.q = null; M.stage = 'end'; CHU.busy = 0;
  if (M.mode === 'local') { CHM = null; CH = null; go('duel'); return; }
  if ((M.mode === 'net' || M.co) && typeof cnBye === 'function') cnBye();
  S.over = 1; S.forfeit = 1; S.win = 1;
  chEndGame();
};
ACT.chcard = el => { if (!CH || chNoClick()) return; chZoomHand(+el.dataset.hi); };
/* v194 (demande de l'utilisateur) : toucher un accumulateur montre ce qui compte dans sa somme.
   v195 : juste les lignes, dans une petite bulle à côté de l'accumulateur (pas de titre ni d'explication). */
ACT.chacc = el => {
  const S = CH; if (!S || chNoClick()) return;
  const s = +el.dataset.s, a = +el.dataset.a, P = chPerm(S), tot = chAccNow(S, s, P)[a];
  const rows = [];
  chUnits(S, s).forEach(({ u, i }) => { if (chReach(S, s, i, P).includes(a)) rows.push({ n: (CARDS[u.id] || {}).name || u.id, f: chF(S, s, i, P), i }); });
  rows.sort((x, y) => y.f - x.f || x.i - y.i);
  const base = tot - rows.reduce((t, r) => t + r.f, 0);   // réserve : la charge déjà gagnée ou perdue (sorts, effets, manches passées)
  const line = (n, v, c) => `<p${c ? ` class="${c}"` : ''}><span>${n}</span><b class="${v < 0 ? 'neg' : ''}">${c === 'tot' ? chNum(v) : v < 0 ? chMinus(v) : '+' + v}</b></p>`;
  chAccPopKill(); SFX.play('click');
  const x = document.createElement('div'); x.className = 'ch-accpop s' + s;
  // v277 : la réserve est détaillée par le pouvoir qui l'a changée ; le reste (départ, bonus) reste « Réserve »
  const lg = {}; ((S.p[s].accl && S.p[s].accl[a]) || []).forEach(([id, v]) => { lg[id] = (lg[id] || 0) + v; });
  const lgl = Object.keys(lg).filter(id => lg[id]).map(id => ({ n: (CARDS[id] || {}).name || id, f: lg[id] })), rest = base - lgl.reduce((t, r) => t + r.f, 0);
  x.innerHTML = (rest ? line('Réserve', rest) : '') + lgl.map(r => line(esc(r.n), r.f)).join('') + rows.map(r => line(esc(r.n), r.f)).join('') + line('=', tot, 'tot');
  document.body.appendChild(x);
  const r = el.getBoundingClientRect(), w = x.offsetWidth, h = x.offsetHeight;
  x.style.left = Math.round(a === 0 ? Math.min(innerWidth - w - 6, r.right + 8) : Math.max(6, r.left - w - 8)) + 'px';
  x.style.top = Math.round(Math.max(6, Math.min(innerHeight - h - 6, r.top + r.height / 2 - h / 2))) + 'px';
  setTimeout(() => document.addEventListener('pointerdown', chAccPopKill, { once: true, capture: true }), 0);
};
function chAccPopKill() { document.querySelectorAll('.ch-accpop').forEach(x => x.remove()); }
ACT.chpick = el => { closeModal(); CHU.sel = +el.dataset.hi; CHU.mv = -1; chRedraw(); };
ACT.chmvpick = el => { closeModal(); CHU.mv = +el.dataset.i; CHU.sel = -1; chRedraw(); };
ACT.chtile = el => {
  const S = CH; if (!S || chNoClick()) return;
  const s = +el.dataset.s, i = +el.dataset.i, u = S.p[s].b[i];
  if (chMy(S) && CHU.sel >= 0 && chCanDrop(S, CHU.sel, s, i)) {   // v188 : un sort se pose aussi sur une case occupée, ou chez l'adversaire
    if (chCost(S, 0, S.p[0].hand[CHU.sel]) > S.p[0].nrg) { toast('Pas assez d’énergie.'); SFX.play('nope'); return; }
    CHU.pv = null; chSnap(); if (!chRec(S, 0, { k: 'play', hi: CHU.sel, t: i })) CHU.undo.pop(); SFX.play('card'); CHU.sel = -1; chRedraw(); return;
  }
  if (chMy(S) && s === 0 && !u && !chPdHero(S, 0, i) && CHU.mv >= 0) { CHU.pv = null; chSnap(); if (!chRec(S, 0, { k: 'mv', f: CHU.mv, t: i })) CHU.undo.pop(); SFX.play('click'); CHU.mv = -1; chRedraw(); return; }
  if (u || chSpls(S, s, i).length || chPdAt(S, 0, s, i).length) { chZoomUnit(s, i); return; }
  if (CHU.sel >= 0 || CHU.mv >= 0) { CHU.sel = -1; CHU.mv = -1; CHU.pv = null; chRedraw(); }
};
ACT.chend = () => { if (!chMy(CH)) return; SFX.play('click'); chDone(); };
/* Duel à deux : l'écran « passe l'appareil » cache tout jusqu'à ce que le bon joueur le touche. */
ACT.chgo = () => { CHU.pass = 0; CHU.tEnd = 0; SFX.play('click'); chRedraw(); };
ACT.dumode = el => { DU.ch = el.dataset.f === 'ch' ? 1 : 0; SFX.play('click'); draw(); };

/* ---------- Temps limité pour préparer sa manche (CH_TURN_S secondes) ---------- */
/* Le compte démarre avec ta préparation ; il s'arrête pendant les règles, le menu et la question « Quitter ? », pas pendant l'agrandissement d'une carte.
   À zéro, ta manche est prête comme si tu avais touché le chrono. Le mode auto n'a pas de limite. */
function chTimeLeft() { return CHU.tEnd ? Math.max(0, (CHU.tEnd - Date.now()) / 1000) : chTurnS(CH); }
const chAutoOn = () => !!META.chAuto && !!CHM && CHM.mode !== 'local' && !CHM.pz && !CHM.dly;   // v225 : pas de mode auto dans une énigme (v227 : ni dans le défi du jour)
/* Centre droit : le temps qu'il te reste ; le toucher termine ta préparation. Ensuite il attend l'adversaire, puis la révélation ; en mode auto : l'arrêter. */
function chTimeHTML(S) {
  if (S.over) return '';
  // v176 : un bouton large en bas à droite ; l'anneau du chrono est à sa gauche.
  if (chAutoOn() && S.ph === 'plan' && !S.done[0]) return `<button class="ch-time auto" data-act="chauto" aria-label="Arrêter le mode auto"><i class="ch-ring"><span class="ch-n">A</span></i><em>Auto<small>Toucher : arrêter</small></em></button>`;
  if (!chMy(S)) { const rv = S.ph === 'rev'; return `<span class="ch-time wait" aria-label="${rv ? 'Révélation' : 'En attente'}"><i class="ch-ring"><span class="ch-dots"><i></i><i></i><i></i></span></i><em>${rv ? 'Révélation' : S.done[0] ? 'Prêt' : 'Patience'}<small>${rv ? 'les cartes se dévoilent' : S.done[0] ? 'en attente' : 'un instant'}</small></em></span>`; }
  const s = chTimeLeft();
  // v187 : un appui long sur ce bouton lance le mode auto (un simple toucher finit toujours le tour).
  return `<button class="ch-time${s <= 10 ? ' hot' : ''}" data-act="chend"${CHM && CHM.mode !== 'local' && !CHM.pz && !CHM.dly ? ' data-lp="chauto"' : ''} style="--p:${(s / chTurnS(S)).toFixed(3)}" role="timer" aria-label="${Math.ceil(s)} secondes. Toucher pour finir ton tour, appui long pour le mode auto"><i class="ch-ring"><span class="ch-n">${CHM && CHM.pz ? '✓' : Math.ceil(s)}</span></i><em>Fin du tour<small>${S.r === CH_ROUNDS ? 'dernière manche' : 'manche ' + S.r + '/' + CH_ROUNDS}</small></em></button>`;
}
setInterval(() => {
  // Filet de sécurité : jamais de carte fantôme hors d'un glisser, ni de glisser hors de ta préparation.
  if (CUR !== 'charge' && document.querySelector('.ch-say')) chSayKill();
  { const L = document.getElementById('chfxl'); if (CUR !== 'charge' && L && L.firstChild) L.textContent = ''; }   // v180 : plus d'effets hors de la partie
  if (CHDRAG ? CUR !== 'charge' || !CH || !chMy(CH) : document.querySelector('.ch-ghost')) chDragKill();
  const M = CHM, S = CH;
  if (CUR !== 'charge' || !M || !S) { CHU.tEnd = 0; CHU.tLast = 0; return; }
  // Chien de garde : la révélation, le passage à la manche suivante et le mode auto ne restent jamais figés.
  if (CHU.busy && Date.now() - (CHU.aiT || 0) > 6000) { CHU.aiT = Date.now(); chKick(); return; }
  // L'IA pose ses cartes face cachée, une à une, pendant que tu prépares ta manche.
  if (M.mode === 'ai' && S.ph === 'plan' && !CHDRAG) { const k = chFdKey(); if (k !== CHU.fdK) { CHU.fdK = k; chRedraw(); } }
  if (!chMy(S) || chAutoOn() || CHU.cd > Date.now() || M.pz) { CHU.tEnd = 0; CHU.tLast = 0; return; }   // v191 : pas de chrono pendant le décompte (v225 : ni dans une énigme)
  const now = Date.now();
  if (!CHU.tEnd) CHU.tEnd = now + chTurnS(S) * 1000;
  if (!MODAL.hidden && !MODAL.querySelector('.chzoom') && CHU.tLast) CHU.tEnd += now - CHU.tLast;   // règles, menu ou « Quitter ? » ouverts : pause
  CHU.tLast = now;
  const el = SCREEN.querySelector('.ch-time'), s = chTimeLeft();
  if (el) { el.style.setProperty('--p', (s / chTurnS(S)).toFixed(3)); el.classList.toggle('hot', s <= 10); const b = el.querySelector('.ch-n'); if (b && b.textContent !== String(Math.ceil(s))) b.textContent = Math.ceil(s); }
  if (s > 0) return;
  chDragKill();
  if (!MODAL.hidden) closeModal();
  CHU.tEnd = 0; CHU.tLast = 0;
  toast('Temps écoulé : fin de ton tour');
  SFX.play('nope');
  chDone();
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
  if (CHM && CHM.pz) {   // v225 : le menu d'une énigme
    openModal(`<h2 class="caption">Menu</h2><div class="ch-menul">
    ${CHM.stage === 'plan' && !CH.over ? `<button class="btn" data-act="pzgo" data-k="${CHM.pz.k}">Recommencer l’énigme</button>` : ''}
    ${T.n ? `<button class="btn" data-act="chterr">${icon(T.i)} Terrain : ${esc(T.n)}</button>` : ''}
    <button class="btn danger" data-act="pzquit">Quitter l’énigme</button>
    <button class="btn primary" data-act="close">Reprendre</button></div>`, true);
    return;
  }
  openModal(`<h2 class="caption">Menu</h2><div class="ch-menul">
    ${CHM && CHM.dly ? '' : `<button class="btn" data-act="chauto">${META.chAuto ? 'Arrêter le mode auto' : 'Mode auto : l’IA joue pour toi'}</button>`}
    <button class="btn" data-act="chrules">Conseils et règles</button>
    ${T.n ? `<button class="btn" data-act="chterr">${icon(T.i)} Terrain : ${esc(T.n)}</button>` : ''}
    ${chE(CH) ? `<button class="btn" data-act="chterr">${icon(chE(CH).i)} Événement : ${esc(chE(CH).n)}</button>` : ''}
    ${chDm(CH) ? `<button class="btn" data-act="chterr">${icon(chDm(CH).i)} Défi : ${esc(chDm(CH).n)}</button>` : ''}
    <button class="btn danger" data-act="chquit">Abandonner la partie</button>
    <button class="btn primary" data-act="close">Reprendre</button></div>`, true);
};
/* v172 : l'artéfact d'un chef, dans sa bande ; le toucher le décrit. */
const chArtChip = (S, pi) => { const A = chAc(S.p[pi]), dr = A && typeof arteDrawn === 'function' && arteDrawn(A.a, A.r); return A ? `<button class="ch-art r${A.r}${dr ? ' drawn' : ''}" data-act="chart" data-s="${pi}" aria-label="Artéfact : ${esc(ARTS[A.a].n)}" title="${esc(ARTS[A.a].n)}">${dr ? artefactSVG(A.a, A.r) : icon(ARTS[A.a].icon)}</button>` : ''; };
ACT.chart = el => {
  const S = CH, s = +el.dataset.s, A = S && chAc(S.p[s]); if (!A) return;
  SFX.play('click');
  const dr = typeof arteDrawn === 'function' && arteDrawn(A.a, A.r);
  openModal(`<h2 class="caption">${dr ? '' : icon(ARTS[A.a].icon) + ' '}${esc(ARTS[A.a].n)}</h2>${dr ? `<div class="arte-big">${artefactSVG(A.a, A.r)}</div>` : ''}<p>${typeof rarStars === 'function' ? rarStars(A.r) : ''} ${RAR[A.r] ? RAR[A.r].n : ''} · artéfact ${s === 0 ? 'de ton chef' : 'du chef adverse'}</p><p class="ch-terrd">${chArtText(A.a, A.r)}</p>
    <div class="row"><button class="btn primary" data-act="close">OK</button></div>`, true);
};
ACT.chterr = () => {
  const S = CH; if (!S) return;
  const T = chT(S);
  SFX.play('click');
  const t = CH_TERR[S.terr] || T, E = chE(S);
  openModal(`<h2 class="caption">${icon(t.i || 'star')} ${esc(t.n || 'Terrain')}</h2><p class="ch-terrd">${esc(t.d || '')}</p>
    ${E ? `<h3 class="ch-evh">${icon(E.i)} Événement : ${esc(E.n)}</h3><p class="ch-terrd">${esc(E.d)}</p>` : ''}
    ${chDm(S) ? `<h3 class="ch-evh">${icon(chDm(S).i)} Défi du jour : ${esc(chDm(S).n)}</h3><p class="ch-terrd">${esc(chDm(S).d)}</p>` : ''}
    <div class="row"><button class="btn primary" data-act="close">OK</button></div>`, true);
};
/* v223 : l'événement de mi-partie s'annonce au milieu de l'écran, comme le terrain. */
/* v278 (demande de l'utilisateur) : à chaque manche, un panneau « Manche N » reste quelques secondes ; à la manche de l'événement,
   il montre l'événement et reste 2 s de plus pour qu'on lise son texte. Pendant le panneau, ni chrono, ni IA, ni mode auto. */
function chRoundBanner(S) {
  if (!S || S.over) return;
  const E = S.r === CH_EVR ? chE(S) : null, ms = 2600 + (E ? 2000 : 0), M = CHM, end = Date.now() + ms, A = CH_AMB[S.terr] || CH_AMB0;
  document.querySelectorAll('.ch-tban').forEach(x => x.remove());
  const b = document.createElement('div'); b.className = 'ch-tban rnd' + (E ? ' ev' : ''); b.setAttribute('role', 'status'); b.style.setProperty('--ac', E ? '#ff7a3d' : A.ac); b.style.animationDuration = ms + 'ms';
  b.innerHTML = `<i>${E ? icon(E.i) : `<span class="rn">${S.r}</span>`}</i><span>${E ? '<small>Événement</small>' : ''}<b>${S.r === CH_ROUNDS ? 'Dernière manche' : E ? esc(E.n) : 'Manche ' + S.r}</b>${E ? `<em>${esc(E.d)}</em>` : ''}</span>`;
  document.body.appendChild(b); if (E) { SFX.play('ult'); chAmbBurst(); }
  CHU.cd = end; if (M) M.aiT0 = end;
  setTimeout(() => { b.remove(); if (CHM !== M || CUR !== 'charge') return; if (CHU.cd === end) CHU.cd = 0; CHU.tEnd = 0; CHU.tLast = 0; if (CH && chAutoOn() && CH.ph === 'plan' && !CHU.busy) chAutoGo(); chRedraw(); }, ms);
}
function chEvBanner(S) {
  const E = chE(S); if (!E) return;
  document.querySelectorAll('.ch-tban').forEach(x => x.remove());
  const b = document.createElement('div');
  b.className = 'ch-tban ev'; b.setAttribute('role', 'status'); b.style.setProperty('--ac', '#ff7a3d');
  b.innerHTML = `<i>${icon(E.i)}</i><span><small>Événement</small><b>${esc(E.n)}</b><em>${esc(E.d)}</em></span>`;
  document.body.appendChild(b); setTimeout(() => b.remove(), 4200);
  SFX.play('ult'); chAmbBurst();
}
/* Début de partie (v191, demande de l'utilisateur) : un décompte 3, 2, 1 avec le texte du terrain. Personne ne joue pendant le décompte :
   le chrono, l'IA d'en face et le mode auto attendent la fin. Ensuite : qui commence, puis les répliques. */
const CH_CD = 3;
function chIntro(S) {
  const T = chT(S), M = CHM, A = CH_AMB[S.terr] || CH_AMB0, end = Date.now() + CH_CD * 1000 + 900;
  CHU.cd = end; if (M) M.aiT0 = end;
  document.querySelectorAll('.ch-cd, .ch-tban').forEach(x => x.remove());
  const b = document.createElement('div');
  b.className = 'ch-cd'; b.style.setProperty('--ac', A.ac);
  b.innerHTML = `<div class="ch-cdbox">${M && M.dly && chDm(S) ? `<i class="ch-cdi">${icon(chDm(S).i)}</i><small>Défi du jour</small><b>${esc(chDm(S).n)}</b><em>${esc(chDm(S).d)}</em>` : M && M.pz ? `<i class="ch-cdi">${icon('question')}</i><small>Énigme ${M.pz.k + 1}</small><b>Gagne en une manche</b><em>${esc(T.n || '')}${T.d ? ' : ' + esc(T.d) : ''}</em>` : T.n ? `<i class="ch-cdi">${icon(T.i || 'star')}</i><small>Terrain</small><b>${esc(T.n)}</b><em>${esc(T.d)}</em>` : '<small>Prépare-toi</small>'}<strong class="ch-cdn" role="status" aria-live="assertive"></strong></div>`;
  document.body.appendChild(b); chAmbBurst();
  const n = b.querySelector('.ch-cdn');
  const tick = k => {
    if (CHM !== M || CUR !== 'charge') { b.remove(); CHU.cd = 0; return; }
    n.textContent = k ? String(k) : 'Partie !'; n.className = 'ch-cdn'; void n.offsetWidth; n.classList.add(k ? 'k' : 'go');
    SFX.play(k ? 'click' : 'reveal');
    if (k) { setTimeout(() => tick(k - 1), 1000); return; }
    setTimeout(() => {
      b.classList.add('out'); setTimeout(() => b.remove(), 360);
      if (CHM !== M || CUR !== 'charge') { CHU.cd = 0; return; }
      CHU.cd = 0; CHU.tEnd = 0; CHU.tLast = 0;
      if (CH) { chStartSay(CH, 400); if (chAutoOn() && CH.ph === 'plan' && !CHU.busy) chAutoGo(); }
      chRedraw();
    }, 800);
  };
  tick(CH_CD);
}

/* ---------- Répliques des héros (v165) : en début de partie et de manche. Du texte seulement, sans effet sur le jeu.
   s : début de partie · l : il mène · b : il est mené · z : dernière manche. ---------- */
const CH_SAY = {
  foudre: { s: ['On branche tout et on fonce !', 'Accroche-toi, ça va secouer.', 'Trop lent. Déjà.'], l: ['Tu as vu passer l’éclair ? Moi non plus.', 'Encore une manche à ce rythme et c’est plié.'], b: ['Recharge en cours… et ça va faire mal.', 'Je n’ai pas encore lâché toute la tension.'], z: ['Dernière décharge. Tout ce qui reste !', 'Pleine puissance, maintenant !'] },
  acier: { s: ['On tient la ligne. Rien ne passe.', 'Boucliers levés, en avant.', 'Frappe si tu veux. On ne bougera pas.'], l: ['Pierre après pierre, le mur monte.', 'Patience. L’acier finit toujours par gagner.'], b: ['Un mur, ça se reconstruit.', 'Serrez les rangs !'], z: ['Dernier assaut. On ne recule plus !', 'Tout le poids d’un seul coup !'] },
  psy: { s: ['Je sais déjà ce que tu vas jouer.', 'Ferme les yeux. Ce sera plus doux.', 'Ton plan ? Je l’ai lu dans tes pensées.'], l: ['Tu doutes. Je l’entends d’ici.', 'Chaque coup que tu joues, je l’avais prévu.'], b: ['Un rêve peut vite tourner au cauchemar… pour toi.', 'Laisse-moi juste entrer dans ta tête.'], z: ['Réveil brutal en vue.', 'Dernière illusion. La plus belle.'] },
  brasier: { s: ['Ça va chauffer !', 'Tout finit par brûler.', 'Une étincelle suffit.'], l: ['Tu sens la chaleur monter ?', 'Il reste encore des choses à brûler.'], b: ['Les braises ne s’éteignent jamais vraiment.', 'Du feu couve sous la cendre. Attends un peu.'], z: ['On met le feu à tout !', 'Dernier brasier. Le plus grand.'] },
  givre: { s: ['Reste calme. Le froid arrive.', 'Chaque seconde te gèle un peu plus.', 'Pas de précipitation. L’hiver est patient.'], l: ['Tu ralentis. C’est normal.', 'Encore un peu de froid, et tu ne bouges plus.'], b: ['La glace craque, mais elle tient.', 'L’hiver ne se presse jamais.'], z: ['Gel total. Maintenant.', 'Le grand froid tombe ce soir.'] },
  neon: { s: ['Souris, on est en direct !', 'Tes systèmes ? Déjà piratés.', 'Ici, on joue selon mes règles.'], l: ['L’audience adore te voir perdre.', 'Tout se passe comme dans mon script.'], b: ['Petit bug. Je corrige.', 'Mise à jour en cours… préparez-vous.'], z: ['Grand final, plein écran !', 'Dernière prise. On ne coupe pas.'] },
  meute: { s: ['La meute a faim.', 'Seul, tu n’as aucune chance.', 'Hurlez, mes frères !'], l: ['Ils fatiguent. Encerclez-les.', 'On sent leur peur d’ici.'], b: ['Une meute ne lâche jamais sa proie.', 'On se regroupe. On revient.'], z: ['Tous ensemble, à l’attaque !', 'Dernière chasse. La meilleure.'] },
  celeste: { s: ['Que l’aube nous guide.', 'Nous protégerons chacun des nôtres.', 'La lumière ne recule pas.'], l: ['L’aube se lève sur nous.', 'Tenez bon, la victoire est proche.'], b: ['Même la nuit la plus longue finit un jour.', 'Relevez-vous. La lumière revient.'], z: ['Que tout s’illumine !', 'Une dernière prière, et en avant !'] },
};
const CH_SAY_TIE = ['Égalité. Plus pour longtemps.', 'Rien n’est encore joué.', 'À nous de faire la différence.'];
let chLastSay = '';
const chPickL = l => { let t = l[Math.floor(Math.random() * l.length)]; if (t === chLastSay && l.length > 1) t = l[(l.indexOf(t) + 1) % l.length]; return (chLastSay = t); };   // simple choix d'affichage : ne touche pas au tirage de la partie
/* Qui parle : le héros le plus fort de ce camp sur le terrain, sinon le chef de sa faction. */
/* Au début de partie, ton camp parle par le héros le plus fort de ta main (celle d'en face reste secrète : son chef parle). */
function chSpeaker(S, s, board) {
  const p = S.p[s]; let best = null, bf = -1;
  if (board) { const P = chPerm(S); p.b.forEach((u, j) => { if (chHero(u) && !u.tok && CARDS[u.id]) { const f = chF(S, s, j, P); if (f > bf) { bf = f; best = u; } } }); }
  else if (s === 0 && !(CHM && CHM.mode === 'local')) p.hand.forEach(id => { const d = chCard(id); if (d.hero && CARDS[id] && d.f > bf) { bf = d.f; best = { id }; } });
  const c = best && CARDS[best.id], ch = CHEFS[(FACTIONS[p.fac] || {}).chef];
  const f = c && CH_SAY[c.f] ? c.f : CH_SAY[p.fac] ? p.fac : 'foudre';
  return { n: c ? c.name : ch ? ch.n : p.name, f };
}
/* v194 (règle de l'utilisateur) : les héros ne parlent que dans les parties de l'histoire. */
const chStory = () => !!(CHM && CHM.cfg && CHM.cfg.info && CHM.cfg.info.kind === 'story');
function chSay(s, who, txt, delay) {
  const M = CHM;
  if (!chStory()) return;
  setTimeout(() => { if (CHM === M && CUR === 'charge' && CH) chSayShow(s, who, txt); }, delay || 0);
}
/* La bulle elle-même (répliques des héros, et v224 : réactions du duel en ligne). */
function chSayShow(s, who, txt) {
  {
    // v194 : chaque camp parle sous son portrait, en haut (toi à gauche, l'adversaire à droite).
    const bar = SCREEN.querySelector(s === 0 ? '.ch-pl.me' : '.ch-pl.foe'); if (!bar) return;
    const r = bar.getBoundingClientRect();
    document.querySelectorAll('.ch-say.s' + s).forEach(x => x.remove());
    const x = document.createElement('div');
    x.className = 'ch-say s' + s; x.setAttribute('role', 'status');
    x.style.setProperty('--tc', (FACTIONS[who.f] || {}).c || '#fff');
    if (s === 0) { x.style.left = Math.max(6, Math.round(r.left + 4)) + 'px'; x.style.top = Math.round(r.bottom + 8) + 'px'; }
    else { x.style.right = Math.max(6, Math.round(innerWidth - r.right + 4)) + 'px'; x.style.top = Math.round(r.bottom + 8) + 'px'; }
    x.innerHTML = `<b>${esc(who.n)}</b>« ${esc(txt)} »`;
    document.body.appendChild(x);
    setTimeout(() => x.remove(), 3600);
  }
}
const chSayKill = () => document.querySelectorAll('.ch-say').forEach(x => x.remove());
/* Début de partie : ton chef lance le duel, celui d'en face répond. */
function chStartSay(S, d) {
  if (!S) return;
  const a = chSpeaker(S, 0), b = chSpeaker(S, 1);
  chSay(0, a, chPickL(CH_SAY[a.f].s), d || 0);
  chSay(1, b, chPickL(CH_SAY[b.f].s), (d || 0) + 3700);
}
/* Début de manche : un héros réagit au score ; à la dernière manche, les deux camps parlent. */
function chRoundSay(S) {
  if (!S || S.over || S.r < 2) return;
  const a = chScore(S, 0), b = chScore(S, 1);
  if (S.r === CH_ROUNDS) { [S.first, 1 - S.first].forEach((s, k) => { const w = chSpeaker(S, s, 1); chSay(s, w, chPickL(CH_SAY[w.f].z), 600 + k * 3700); }); return; }
  if (a === b) { const s = Math.random() < 0.5 ? 0 : 1; chSay(s, chSpeaker(S, s, 1), chPickL(CH_SAY_TIE), 600); return; }
  const lead = a > b ? 0 : 1, s = Math.random() < 0.5 ? lead : 1 - lead, w = chSpeaker(S, s, 1);
  chSay(s, w, chPickL(CH_SAY[w.f][s === lead ? 'l' : 'b']), 600);
}
/* v177 : les 3 cartes les plus chères d'un deck adverse, en pastilles (fenêtres avant une partie solo). */
const soloTop = deck => [...new Set(deck || [])].filter(id => CARDS[id]).sort((a, b) => chCard(b).cost - chCard(a).cost || (chCard(b).f || 0) - (chCard(a).f || 0)).slice(0, 3)
  .map(id => `<button class="pill" data-act="topzoom" data-id="${id}" style="--tc:${(FACTIONS[CARDS[id].f] || {}).c || '#888'}" title="Voir la carte">${esc(CARDS[id].name)} · ${chCard(id).cost}</button>`).join('');
/* v216 (demande de l'utilisateur : « voir ses cartes fortes en cliquant dessus ») : la carte s'agrandit, et « Retour » rouvre la fenêtre
   de la partie telle qu'elle était. */
let TOPBACK = null;
ACT.topzoom = el => {
  const id = el.dataset.id, box = MODAL.querySelector('.mbox'); if (!CARDS[id]) return;
  if (box) TOPBACK = { html: box.innerHTML, narrow: box.classList.contains('narrow'), lock: MODAL.dataset.lock };
  SFX.play('click');
  openModal(`<div class="czoom">${cardHTML(id, { act: 'topback' })}<div class="row center"><button class="btn alt" data-act="topback">Retour</button></div></div>`, true);
  MODAL.querySelector('.mbox').classList.add('zoombox');
};
ACT.topback = () => {
  const t = TOPBACK; TOPBACK = null;
  if (!t) { closeModal(); return; }
  openModal(t.html, t.narrow); if (t.lock) MODAL.dataset.lock = t.lock;
};
/* v177 : le style de chaque faction, dit en mode Charge (plus d'ATQ, d'Armure ni de types). */
const CH_FSTYLE = {
  foudre: 'Héros Mobiles : chaque déplacement rapporte, et les accumulateurs se chargent en direct.',
  acier: 'Boucliers : tes héros en tirent leur force, qu’ils tiennent ou qu’ils cassent.',
  psy: 'Contrôle : repousser, endormir, renvoyer en main, et en profiter.',
  neon: 'Vol de charge, silence et sabotage : ce que tu voles te renforce.',
  brasier: 'Brûlure : à entretenir et à attiser, pour des héros adverses qui fondent.',
  givre: 'Gel : geler d’abord, frapper les héros gelés ensuite.',
  meute: 'Le nombre : invoqués et petits héros qui grandissent à chaque arrivée.',
  celeste: 'Soins et sorts : chaque soin, chaque sort joué renforce tes héros.',
};
for (const f in CH_FSTYLE) if (FACTIONS[f]) FACTIONS[f].d = CH_FSTYLE[f];

/* v207 — Clavier (ordinateur) : les touches 1 à 6 choisissent une carte de la main (il reste à cliquer sa case ; la même touche la repose ;
   une carte trop chère s'ouvre en grand), Espace ou Entrée finit le tour. */
document.addEventListener('keydown', e => {
  if (CUR !== 'charge' || !MODAL.hidden || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  const t = e.target, tag = t && t.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
  let el = null;
  if (/^[1-6]$/.test(e.key)) {
    const hi = +e.key - 1; el = document.querySelector(`#screen .ch-hand .card[data-hi="${hi}"]`);
    if (el && !el.classList.contains('no') && CH && chMy(CH)) { e.preventDefault(); SFX.play('click'); CHU.sel = CHU.sel === hi ? -1 : hi; CHU.mv = -1; chRedraw(); return; }
  }
  else if (e.key === ' ' || e.key === 'Enter') { if (tag === 'BUTTON' || tag === 'A') return; el = document.querySelector('#screen .ch-bot [data-act="chend"]'); }
  if (!el) return;
  e.preventDefault(); el.click();
});
