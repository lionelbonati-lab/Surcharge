'use strict';
/* ============ Illustrations des héros ============
   Quand un héros a une vraie illustration, elle remplace son dessin vectoriel partout dans le jeu.
   Pour en ajouter une :
     1. Mets l'image dans le dossier illus/ (format portrait 4:5, par exemple 800 × 1000, tête dans le tiers du haut).
     2. Ajoute une ligne ici : identifiant du héros → nom du fichier.
   La page prompts.html donne l'identifiant, le nom de fichier attendu et le prompt de chaque héros. */
const ILLUS = {
  // v200 : vide : tous les héros ont leur image détourée (ILLUS_CUT). Une image avec fond passait devant le détouré en partie.
};

/* Variantes dessinées (finition rare) : illus/<id>-variante.jpg. Sans image, la Variante recolore l’illustration normale. */
const ILLUS_ALT = {
};

/* Héros détourés, sans fond (illus/<id>-detoure.png, et <id>-variante-detoure.png pour une variante).
   Sur les cartes, ils remplacent l'illustration : la carte dessine elle-même le fond de rareté, et le héros peut vraiment sortir du cadre.
   Clé : identifiant du héros, ou identifiant + '-variante'. */
const ILLUS_CUT = {
  // v258 : Vestale, Polarité, Siphonneuse, Sangsue (planches de l'utilisateur)
  vestale: 'vestale-detoure.png', 'vestale-variante': 'vestale-variante-detoure.png', polarite: 'polarite-detoure.png', 'polarite-variante': 'polarite-variante-detoure.png',
  siphon: 'siphon-detoure.png', 'siphon-variante': 'siphon-variante-detoure.png', sangsue: 'sangsue-detoure.png', 'sangsue-variante': 'sangsue-variante-detoure.png',
  // v257 : Père Noël et son Cadeau (planche de l'utilisateur)
  perenoel: 'perenoel-detoure.png', 'perenoel-variante': 'perenoel-variante-detoure.png', cadeau: 'cadeau-detoure.png', 'cadeau-variante': 'cadeau-variante-detoure.png',
  // héros Foudre et Acier générés (style de la maison)
  titan: 'titan-detoure.png', tonnerre: 'tonnerre-detoure.png', zenith: 'zenith-detoure.png', apex: 'apex-detoure.png',
  tempete: 'tempete-detoure.png', recordwoman: 'recordwoman-detoure.png', forteresse: 'forteresse-detoure.png', flash: 'flash-detoure.png',
  bastion: 'bastion-detoure.png', magnetar: 'magnetar-detoure.png', aurore: 'aurore-detoure.png', bonhomme: 'bonhomme-detoure.png',
  coach: 'coach-detoure.png', paratonnerre: 'paratonnerre-detoure.png', farceuse: 'farceuse-detoure.png', generatrice: 'generatrice-detoure.png',
  'farceuse-variante': 'farceuse-variante-detoure.png', 'aurore-variante': 'aurore-variante-detoure.png', 'paratonnerre-variante': 'paratonnerre-variante-detoure.png', 'generatrice-variante': 'generatrice-variante-detoure.png',   // v247 : planche de variantes 1
  'arcvolt-variante': 'arcvolt-variante-detoure.png', 'foudroyeur-variante': 'foudroyeur-variante-detoure.png', 'coursier-variante': 'coursier-variante-detoure.png', 'fusible-variante': 'fusible-variante-detoure.png', 'etincelante-variante': 'etincelante-variante-detoure.png', 'voltige-variante': 'voltige-variante-detoure.png', 'permafrost-variante': 'permafrost-variante-detoure.png', 'coeurgivre-variante': 'coeurgivre-variante-detoure.png', 'sorciereneige-variante': 'sorciereneige-variante-detoure.png', 'patineuse-variante': 'patineuse-variante-detoure.png', 'glaconfarceur-variante': 'glaconfarceur-variante-detoure.png', 'cryo-variante': 'cryo-variante-detoure.png',   // v248 : planches de variantes 2, 3 et 4
  'iceberg-variante': 'iceberg-variante-detoure.png', 'flocon-variante': 'flocon-variante-detoure.png', 'bucheron-variante': 'bucheron-variante-detoure.png', 'glacier-variante': 'glacier-variante-detoure.png', 'fenrir-variante': 'fenrir-variante-detoure.png', 'tigredents-variante': 'tigredents-variante-detoure.png', 'lycan-variante': 'lycan-variante-detoure.png', 'chamane-variante': 'chamane-variante-detoure.png', 'baronr-variante': 'baronr-variante-detoure.png', 'matrice-variante': 'matrice-variante-detoure.png', 'fossoyeur-variante': 'fossoyeur-variante-detoure.png', 'essaim-variante': 'essaim-variante-detoure.png',   // v249 : Front Polaire, Meute Sauvage, Syndicat Néon
  'demolisseur-variante': 'demolisseur-variante-detoure.png', 'pyro-variante': 'pyro-variante-detoure.png', 'clown-variante': 'clown-variante-detoure.png', 'sniper-variante': 'sniper-variante-detoure.png', 'mecha-variante': 'mecha-variante-detoure.png', 'voyou-variante': 'voyou-variante-detoure.png', 'hackeuse-variante': 'hackeuse-variante-detoure.png', 'casseur-variante': 'casseur-variante-detoure.png', 'cupidon-variante': 'cupidon-variante-detoure.png', 'insomnie-variante': 'insomnie-variante-detoure.png', 'cauchemar-variante': 'cauchemar-variante-detoure.png', 'exorciste-variante': 'exorciste-variante-detoure.png', 'mentaliste-variante': 'mentaliste-variante-detoure.png', 'miroir-variante': 'miroir-variante-detoure.png', 'hypno-variante': 'hypno-variante-detoure.png', 'apprentie-variante': 'apprentie-variante-detoure.png', 'oracle-variante': 'oracle-variante-detoure.png', 'somnambule-variante': 'somnambule-variante-detoure.png', 'marchand-variante': 'marchand-variante-detoure.png',   // v250 : Syndicat Néon et Cercle Onirique
  commandant: 'commandant-detoure.png', 'commandant-variante': 'commandant-variante-detoure.png', arcvolt: 'arcvolt-detoure.png',
  atlas: 'atlas-detoure.png', 'atlas-variante': 'atlas-variante-detoure.png',
  // planche n° 1 (2 héros, version normale et variante sur la même image)
  morphee: 'morphee-detoure.png', 'morphee-variante': 'morphee-variante-detoure.png', receleur: 'receleur-detoure.png', 'receleur-variante': 'receleur-variante-detoure.png',
  // planche n° 2
  recrue: 'recrue-detoure.png', 'recrue-variante': 'recrue-variante-detoure.png', mammouth: 'mammouth-detoure.png', 'mammouth-variante': 'mammouth-variante-detoure.png', glitch: 'glitch-detoure.png', 'glitch-variante': 'glitch-variante-detoure.png',
  // planche n° 3
  louveteau: 'louveteau-detoure.png', 'louveteau-variante': 'louveteau-variante-detoure.png', loupgris: 'loupgris-detoure.png', 'loupgris-variante': 'loupgris-variante-detoure.png', ours: 'ours-detoure.png', 'ours-variante': 'ours-variante-detoure.png',
  // planche n° 4
  sentinellegel: 'sentinellegel-detoure.png', 'sentinellegel-variante': 'sentinellegel-variante-detoure.png', coureuse: 'coureuse-detoure.png', 'coureuse-variante': 'coureuse-variante-detoure.png', lamegivre: 'lamegivre-detoure.png', 'lamegivre-variante': 'lamegivre-variante-detoure.png',
  // planche n° 5
  hologramme: 'hologramme-detoure.png', 'hologramme-variante': 'hologramme-variante-detoure.png', yeti: 'yeti-detoure.png', 'yeti-variante': 'yeti-variante-detoure.png', amplificateur: 'amplificateur-detoure.png', 'amplificateur-variante': 'amplificateur-variante-detoure.png',
  // planche n° 6
  brisegivre: 'brisegivre-detoure.png', 'brisegivre-variante': 'brisegivre-variante-detoure.png', cameleon: 'cameleon-detoure.png', 'cameleon-variante': 'cameleon-variante-detoure.png', faucon: 'faucon-detoure.png', 'faucon-variante': 'faucon-variante-detoure.png',
  // planche n° 7
  alpha: 'alpha-detoure.png', 'alpha-variante': 'alpha-variante-detoure.png', pirate: 'pirate-detoure.png', 'pirate-variante': 'pirate-variante-detoure.png', hacktiviste: 'hacktiviste-detoure.png', 'hacktiviste-variante': 'hacktiviste-variante-detoure.png',
  // planche n° 8
  guirlande: 'guirlande-detoure.png', 'guirlande-variante': 'guirlande-variante-detoure.png', lutin: 'lutin-detoure.png', 'lutin-variante': 'lutin-variante-detoure.png', salamandre: 'salamandre-detoure.png', 'salamandre-variante': 'salamandre-variante-detoure.png',
  // planche n° 9
  cracheur: 'cracheur-detoure.png', 'cracheur-variante': 'cracheur-variante-detoure.png', hyene: 'hyene-detoure.png', 'hyene-variante': 'hyene-variante-detoure.png', ange: 'ange-detoure.png', 'ange-variante': 'ange-variante-detoure.png',
  // planche n° 10
  pyromane: 'pyromane-detoure.png', 'pyromane-variante': 'pyromane-variante-detoure.png', chacal: 'chacal-detoure.png', 'chacal-variante': 'chacal-variante-detoure.png', chimere: 'chimere-detoure.png', 'chimere-variante': 'chimere-variante-detoure.png',
  // planche n° 11
  kamikaze: 'kamikaze-detoure.png', 'kamikaze-variante': 'kamikaze-variante-detoure.png', colosse: 'colosse-detoure.png', 'colosse-variante': 'colosse-variante-detoure.png', feudejoie: 'feudejoie-detoure.png', 'feudejoie-variante': 'feudejoie-variante-detoure.png',
  // planche n° 12
  ombre: 'ombre-detoure.png', 'ombre-variante': 'ombre-variante-detoure.png', templier: 'templier-detoure.png', 'templier-variante': 'templier-variante-detoure.png', chasseurprime: 'chasseurprime-detoure.png', 'chasseurprime-variante': 'chasseurprime-variante-detoure.png',
  // planche n° 13
  spectre: 'spectre-detoure.png', 'spectre-variante': 'spectre-variante-detoure.png', voleuse: 'voleuse-detoure.png', 'voleuse-variante': 'voleuse-variante-detoure.png', golem: 'golem-detoure.png', 'golem-variante': 'golem-variante-detoure.png',
  // planche n° 14
  dameblanche: 'dameblanche-detoure.png', 'dameblanche-variante': 'dameblanche-variante-detoure.png', brumeuse: 'brumeuse-detoure.png', 'brumeuse-variante': 'brumeuse-variante-detoure.png', reineglace: 'reineglace-detoure.png', 'reineglace-variante': 'reineglace-variante-detoure.png',
  medic: 'medic-detoure.png',
  origine: 'origine-detoure.png', 'origine-variante': 'origine-variante-detoure.png',
  firmament: 'firmament-detoure.png', 'firmament-variante': 'firmament-variante-detoure.png',
  eternite: 'eternite-detoure.png', 'eternite-variante': 'eternite-variante-detoure.png',
  airain: 'airain-detoure.png', 'airain-variante': 'airain-variante-detoure.png',
  coursier: 'coursier-detoure.png', etincelle: 'etincelle-detoure.png', voltige: 'voltige-detoure.png',
  ohm: 'ohm-detoure.png', dynamo: 'dynamo-detoure.png', foudroyeur: 'foudroyeur-detoure.png',
  mercenaire: 'mercenaire-detoure.png', forgeron: 'forgeron-detoure.png', bouclier: 'bouclier-detoure.png',
  sentinelle: 'sentinelle-detoure.png', enclume: 'enclume-detoure.png', apprentie: 'apprentie-detoure.png',
  oracle: 'oracle-detoure.png', marchand: 'marchand-detoure.png', cauchemar: 'cauchemar-detoure.png',
  miroir: 'miroir-detoure.png', insomnie: 'insomnie-detoure.png', medecin: 'medecin-detoure.png', robomedic: 'robomedic-detoure.png',
  // Foudre et Acier complétés, puis Psy, Mercenaires et Incendiaires des decks de départ
  fusible: 'fusible-detoure.png', tempestaire: 'tempestaire-detoure.png', etincelante: 'etincelante-detoure.png',
  armurier: 'armurier-detoure.png', riveteuse: 'riveteuse-detoure.png', ferrailleur: 'ferrailleur-detoure.png',
  soudeuse: 'soudeuse-detoure.png', blindor: 'blindor-detoure.png', 'blindor-variante': 'blindor-variante-detoure.png',
  exorciste: 'exorciste-detoure.png', mentaliste: 'mentaliste-detoure.png', hypno: 'hypno-detoure.png', somnambule: 'somnambule-detoure.png',
  chasseuse: 'chasseuse-detoure.png', brouilleur: 'brouilleur-detoure.png',
  allumette: 'allumette-detoure.png', cracheuse: 'cracheuse-detoure.png', brasero: 'brasero-detoure.png',
  boxeur: 'boxeur-detoure.png', flambeur: 'flambeur-detoure.png', artificiere: 'artificiere-detoure.png',
  // decks de départ Néon, Givre et Céleste, plus la Chamane des Bois (compte Higgsfield n° 2)
  voyou: 'voyou-detoure.png', hackeuse: 'hackeuse-detoure.png', casseur: 'casseur-detoure.png', pyro: 'pyro-detoure.png',
  mecha: 'mecha-detoure.png', sniper: 'sniper-detoure.png', essaim: 'essaim-detoure.png',
  flocon: 'flocon-detoure.png', bucheron: 'bucheron-detoure.png', glacier: 'glacier-detoure.png', patineuse: 'patineuse-detoure.png',
  cryo: 'cryo-detoure.png', iceberg: 'iceberg-detoure.png',
  novice: 'novice-detoure.png', gardienlum: 'gardienlum-detoure.png', paladin: 'paladin-detoure.png', archange: 'archange-detoure.png',
  pretresse: 'pretresse-detoure.png', seraphin: 'seraphin-detoure.png', chamane: 'chamane-detoure.png',
  // v155 : compte Higgsfield n° 3, planches de 4 ou 6 cases (héros et variante dessinés ensemble)
  ouvrefaille: 'ouvrefaille-detoure.png',
  fossoyeur: 'fossoyeur-detoure.png',
  baronr: 'baronr-detoure.png',
  cendre: 'cendre-detoure.png',
  permafrost: 'permafrost-detoure.png',
  sorciereneige: 'sorciereneige-detoure.png',
  ameardente: 'ameardente-detoure.png',
  tigredents: 'tigredents-detoure.png',
  fenrir: 'fenrir-detoure.png',
  magma: 'magma-detoure.png',
  lycan: 'lycan-detoure.png',
  cupidon: 'cupidon-detoure.png',
  demolisseur: 'demolisseur-detoure.png',
  coeurgivre: 'coeurgivre-detoure.png',
  tacticien: 'tacticien-detoure.png',
  clown: 'clown-detoure.png', jongleur: 'jongleur-detoure.png', 'jongleur-variante': 'jongleur-variante-detoure.png',
  fondeuse: 'fondeuse-detoure.png',
  flammejumelle: 'flammejumelle-detoure.png',
  glaconfarceur: 'glaconfarceur-detoure.png',
  petard: 'petard-detoure.png',
  neant: 'neant-detoure.png', 'neant-variante': 'neant-variante-detoure.png',
  volcanis: 'volcanis-detoure.png', 'volcanis-variante': 'volcanis-variante-detoure.png',
  zeroabs: 'zeroabs-detoure.png', 'zeroabs-variante': 'zeroabs-variante-detoure.png',
  binaire: 'binaire-detoure.png', 'binaire-variante': 'binaire-variante-detoure.png',
  behemoth: 'behemoth-detoure.png', 'behemoth-variante': 'behemoth-variante-detoure.png',
  astreaube: 'astreaube-detoure.png', 'astreaube-variante': 'astreaube-variante-detoure.png',
  lumiere: 'lumiere-detoure.png', 'lumiere-variante': 'lumiere-variante-detoure.png',
  reveur: 'reveur-detoure.png', 'reveur-variante': 'reveur-variante-detoure.png',
  supernova: 'supernova-detoure.png', 'supernova-variante': 'supernova-variante-detoure.png',
  reinehiver: 'reinehiver-detoure.png', 'reinehiver-variante': 'reinehiver-variante-detoure.png',
  psyche: 'psyche-detoure.png', 'psyche-variante': 'psyche-variante-detoure.png',
  phenix: 'phenix-detoure.png', 'phenix-variante': 'phenix-variante-detoure.png',
  tisseuse: 'tisseuse-detoure.png', 'tisseuse-variante': 'tisseuse-variante-detoure.png',
  hiverneur: 'hiverneur-detoure.png', 'hiverneur-variante': 'hiverneur-variante-detoure.png',
  valkyrie: 'valkyrie-detoure.png', 'valkyrie-variante': 'valkyrie-variante-detoure.png',
  oracleaube: 'oracleaube-detoure.png', 'oracleaube-variante': 'oracleaube-variante-detoure.png',
  jugement: 'jugement-detoure.png', 'jugement-variante': 'jugement-variante-detoure.png',
  sibylle: 'sibylle-detoure.png', 'sibylle-variante': 'sibylle-variante-detoure.png',
  // v200 : planches de l'utilisateur (héros 1 et 2, variantes 1)
  poisson: 'poisson-detoure.png', vaillant: 'vaillant-detoure.png', solaris: 'solaris-detoure.png', braise: 'braise-detoure.png',
  matrice: 'matrice-detoure.png', drone: 'drone-detoure.png',
  'tacticien-variante': 'tacticien-variante-detoure.png', 'ouvrefaille-variante': 'ouvrefaille-variante-detoure.png',
  'chasseuse-variante': 'chasseuse-variante-detoure.png', 'brouilleur-variante': 'brouilleur-variante-detoure.png',
  'titan-variante': 'titan-variante-detoure.png', 'forteresse-variante': 'forteresse-variante-detoure.png', 'bastion-variante': 'bastion-variante-detoure.png', 'medic-variante': 'medic-variante-detoure.png',
  // v207 : 8 nouvelles variantes dessinées
  'medecin-variante': 'medecin-variante-detoure.png', 'robomedic-variante': 'robomedic-variante-detoure.png', 'mercenaire-variante': 'mercenaire-variante-detoure.png', 'vaillant-variante': 'vaillant-variante-detoure.png',
  'bonhomme-variante': 'bonhomme-variante-detoure.png', 'enclume-variante': 'enclume-variante-detoure.png', 'coach-variante': 'coach-variante-detoure.png', 'sentinelle-variante': 'sentinelle-variante-detoure.png',
  // v236 : 36 variantes dessinées par l'utilisateur (planches de 4, déjà transparentes)
  'forgeron-variante': 'forgeron-variante-detoure.png', 'armurier-variante': 'armurier-variante-detoure.png', 'riveteuse-variante': 'riveteuse-variante-detoure.png', 'ferrailleur-variante': 'ferrailleur-variante-detoure.png', 'soudeuse-variante': 'soudeuse-variante-detoure.png', 'bouclier-variante': 'bouclier-variante-detoure.png', 'solaris-variante': 'solaris-variante-detoure.png', 'cendre-variante': 'cendre-variante-detoure.png', 'ameardente-variante': 'ameardente-variante-detoure.png', 'magma-variante': 'magma-variante-detoure.png', 'boxeur-variante': 'boxeur-variante-detoure.png', 'flammejumelle-variante': 'flammejumelle-variante-detoure.png', 'flambeur-variante': 'flambeur-variante-detoure.png', 'fondeuse-variante': 'fondeuse-variante-detoure.png', 'artificiere-variante': 'artificiere-variante-detoure.png', 'allumette-variante': 'allumette-variante-detoure.png', 'cracheuse-variante': 'cracheuse-variante-detoure.png', 'petard-variante': 'petard-variante-detoure.png', 'brasero-variante': 'brasero-variante-detoure.png', 'seraphin-variante': 'seraphin-variante-detoure.png', 'pretresse-variante': 'pretresse-variante-detoure.png', 'archange-variante': 'archange-variante-detoure.png', 'novice-variante': 'novice-variante-detoure.png', 'gardienlum-variante': 'gardienlum-variante-detoure.png', 'paladin-variante': 'paladin-variante-detoure.png', 'tonnerre-variante': 'tonnerre-variante-detoure.png', 'zenith-variante': 'zenith-variante-detoure.png', 'apex-variante': 'apex-variante-detoure.png', 'recordwoman-variante': 'recordwoman-variante-detoure.png', 'tempete-variante': 'tempete-variante-detoure.png', 'flash-variante': 'flash-variante-detoure.png', 'magnetar-variante': 'magnetar-variante-detoure.png', 'tempestaire-variante': 'tempestaire-variante-detoure.png', 'ohm-variante': 'ohm-variante-detoure.png', 'etincelle-variante': 'etincelle-variante-detoure.png', 'dynamo-variante': 'dynamo-variante-detoure.png',
};

/* Fonds de carte par rareté (illus/fond-*.jpg), posés derrière les héros détourés. Clés : X, M, L, E, R, C. */
const ILLUS_FOND = {
  X: 'fond-celeste.jpg', M: 'fond-mythique.jpg', L: 'fond-legendaire.jpg', E: 'fond-epique.jpg', R: 'fond-rare.jpg', C: 'fond-commun.jpg',
};

/* Position de la tête dans chaque image détourée : [x, y] en fraction de l'image, puis l'échelle de l'image dans la carte.
   La carte pose ce point sur le centre des rayons du fond de rareté, pour que tous les héros soient cadrés pareil. */
const ILLUS_HEAD = {
  /* v255 (l'utilisateur : « certaines variantes sont mal centrées ») : repères des variantes qui n'en avaient pas, calculés à partir du repère
     de l'image normale et de l'écart entre les deux silhouettes. Clown Triste et Armurier : cadrage plus large, pour voir les ballons, le bouclier et les plaques. */
  vestale: [0.540, 0.340, 1.20], 'vestale-variante': [0.540, 0.340, 1.20], polarite: [0.500, 0.190, 1.60], 'polarite-variante': [0.500, 0.190, 1.60],   // v258
  siphon: [0.500, 0.180, 1.70], 'siphon-variante': [0.500, 0.180, 1.70], sangsue: [0.460, 0.150, 1.60], 'sangsue-variante': [0.460, 0.150, 1.60],
  perenoel: [0.520, 0.230, 1.45], 'perenoel-variante': [0.520, 0.225, 1.45], cadeau: [0.500, 0.470, 1.15], 'cadeau-variante': [0.500, 0.470, 1.15],   // v257
  jongleur: [0.480, 0.240, 1.30], 'jongleur-variante': [0.476, 0.240, 1.30],   clown: [0.580, 0.220, 1.30], 'clown-variante': [0.522, 0.218, 1.30], armurier: [0.500, 0.220, 1.25], 'armurier-variante': [0.500, 0.220, 1.25],
  'farceuse-variante': [0.545, 0.098, 1.71], 'aurore-variante': [0.528, 0.094, 1.71], 'paratonnerre-variante': [0.580, 0.200, 1.85], 'generatrice-variante': [0.475, 0.160, 1.85], 'arcvolt-variante': [0.581, 0.160, 1.53],
  'foudroyeur-variante': [0.523, 0.147, 1.60], 'coursier-variante': [0.572, 0.141, 1.65], 'fusible-variante': [0.496, 0.104, 1.55], 'etincelante-variante': [0.547, 0.132, 1.85], 'voltige-variante': [0.593, 0.193, 1.54],
  'permafrost-variante': [0.514, 0.344, 1.35], 'coeurgivre-variante': [0.481, 0.146, 1.75], 'sorciereneige-variante': [0.517, 0.250, 1.75], 'patineuse-variante': [0.719, 0.267, 1.53],
  'glaconfarceur-variante': [0.583, 0.522, 1.30], 'cryo-variante': [0.522, 0.102, 1.71], 'iceberg-variante': [0.478, 0.216, 1.65], 'flocon-variante': [0.535, 0.115, 1.71], 'bucheron-variante': [0.520, 0.272, 1.72],
  'glacier-variante': [0.524, 0.079, 1.80], 'fenrir-variante': [0.295, 0.523, 1.35], 'tigredents-variante': [0.341, 0.530, 1.35], 'lycan-variante': [0.509, 0.190, 1.55], 'chamane-variante': [0.537, 0.184, 1.55],
  'baronr-variante': [0.529, 0.276, 1.75], 'matrice-variante': [0.497, 0.130, 1.60], 'fossoyeur-variante': [0.525, 0.125, 1.75], 'essaim-variante': [0.507, 0.167, 1.68], 'demolisseur-variante': [0.486, 0.128, 1.55],
  'pyro-variante': [0.520, 0.132, 1.53], 'sniper-variante': [0.334, 0.174, 1.53], 'mecha-variante': [0.487, 0.094, 1.60], 'voyou-variante': [0.500, 0.104, 1.71],
  'hackeuse-variante': [0.505, 0.082, 1.88], 'casseur-variante': [0.541, 0.185, 1.85], 'cupidon-variante': [0.493, 0.221, 1.75], 'insomnie-variante': [0.562, 0.102, 1.71], 'cauchemar-variante': [0.582, 0.160, 1.80],
  'exorciste-variante': [0.537, 0.148, 1.85], 'mentaliste-variante': [0.524, 0.146, 1.76], 'miroir-variante': [0.542, 0.138, 1.85], 'hypno-variante': [0.540, 0.121, 1.69], 'apprentie-variante': [0.516, 0.107, 1.71],
  'oracle-variante': [0.547, 0.125, 1.88], 'somnambule-variante': [0.509, 0.102, 1.53], 'marchand-variante': [0.554, 0.099, 1.58], 'forgeron-variante': [0.577, 0.139, 1.71],
  'riveteuse-variante': [0.452, 0.120, 1.71], 'ferrailleur-variante': [0.508, 0.117, 1.61], 'soudeuse-variante': [0.475, 0.126, 1.85], 'bouclier-variante': [0.502, 0.092, 1.69], 'solaris-variante': [0.498, 0.134, 1.75],
  'cendre-variante': [0.510, 0.127, 1.75], 'ameardente-variante': [0.500, 0.174, 1.75], 'magma-variante': [0.493, 0.153, 1.35], 'boxeur-variante': [0.569, 0.210, 1.65], 'flammejumelle-variante': [0.475, 0.256, 1.60],
  'flambeur-variante': [0.529, 0.110, 1.74], 'fondeuse-variante': [0.464, 0.228, 1.75], 'artificiere-variante': [0.521, 0.250, 1.97], 'allumette-variante': [0.493, 0.169, 1.53], 'cracheuse-variante': [0.605, 0.227, 1.71],
  'petard-variante': [0.601, 0.219, 1.75], 'brasero-variante': [0.503, 0.096, 1.69], 'seraphin-variante': [0.506, 0.203, 1.85], 'pretresse-variante': [0.522, 0.167, 2.00], 'archange-variante': [0.533, 0.260, 1.85],
  'novice-variante': [0.514, 0.104, 1.53], 'gardienlum-variante': [0.516, 0.107, 1.85], 'paladin-variante': [0.474, 0.170, 1.53], 'tonnerre-variante': [0.499, 0.203, 1.83], 'zenith-variante': [0.499, 0.132, 1.95],
  'apex-variante': [0.706, 0.235, 1.90], 'recordwoman-variante': [0.596, 0.190, 1.61], 'tempete-variante': [0.583, 0.188, 1.53], 'flash-variante': [0.536, 0.222, 1.65], 'magnetar-variante': [0.523, 0.123, 1.85],
  'tempestaire-variante': [0.536, 0.122, 1.53], 'ohm-variante': [0.607, 0.193, 1.53], 'etincelle-variante': [0.556, 0.110, 1.79], 'dynamo-variante': [0.527, 0.114, 1.64],
  dameblanche: [0.510, 0.167, 1.75], 'dameblanche-variante': [0.512, 0.162, 1.75], brumeuse: [0.517, 0.188, 1.75], 'brumeuse-variante': [0.517, 0.178, 1.75], reineglace: [0.494, 0.180, 1.75], 'reineglace-variante': [0.494, 0.174, 1.75],
  spectre: [0.487, 0.135, 1.65], 'spectre-variante': [0.481, 0.150, 1.65], voleuse: [0.527, 0.180, 1.75], 'voleuse-variante': [0.512, 0.176, 1.75], golem: [0.506, 0.194, 1.35], 'golem-variante': [0.500, 0.196, 1.35],
  kamikaze: [0.506, 0.160, 1.75], 'kamikaze-variante': [0.506, 0.153, 1.75], colosse: [0.531, 0.135, 1.55], 'colosse-variante': [0.535, 0.132, 1.55], feudejoie: [0.531, 0.262, 1.75], 'feudejoie-variante': [0.531, 0.256, 1.75],
  ombre: [0.510, 0.176, 1.75], 'ombre-variante': [0.510, 0.180, 1.75], templier: [0.490, 0.146, 1.55], 'templier-variante': [0.490, 0.152, 1.55], chasseurprime: [0.510, 0.172, 1.75], 'chasseurprime-variante': [0.510, 0.172, 1.75],
  pyromane: [0.510, 0.132, 1.75], 'pyromane-variante': [0.510, 0.132, 1.75], chacal: [0.735, 0.370, 1.35], 'chacal-variante': [0.735, 0.370, 1.35], chimere: [0.730, 0.375, 1.30], 'chimere-variante': [0.730, 0.375, 1.30],
  cracheur: [0.515, 0.146, 1.80], 'cracheur-variante': [0.515, 0.146, 1.80], hyene: [0.740, 0.375, 1.35], 'hyene-variante': [0.740, 0.370, 1.35], ange: [0.494, 0.172, 1.75], 'ange-variante': [0.494, 0.166, 1.75],
  alpha: [0.620, 0.370, 1.35], 'alpha-variante': [0.620, 0.370, 1.35], pirate: [0.483, 0.145, 1.82], 'pirate-variante': [0.481, 0.145, 1.82], hacktiviste: [0.505, 0.140, 1.75], 'hacktiviste-variante': [0.505, 0.140, 1.75],
  guirlande: [0.480, 0.470, 1.20], 'guirlande-variante': [0.480, 0.470, 1.20], lutin: [0.510, 0.220, 1.75], 'lutin-variante': [0.510, 0.220, 1.75], salamandre: [0.390, 0.470, 1.30], 'salamandre-variante': [0.390, 0.470, 1.30],
  brisegivre: [0.510, 0.158, 1.78], 'brisegivre-variante': [0.510, 0.158, 1.78], cameleon: [0.390, 0.360, 1.45], 'cameleon-variante': [0.390, 0.350, 1.45], faucon: [0.470, 0.440, 1.30], 'faucon-variante': [0.470, 0.430, 1.30],
  hologramme: [0.550, 0.140, 1.96], 'hologramme-variante': [0.554, 0.135, 1.96], yeti: [0.497, 0.240, 1.50], 'yeti-variante': [0.497, 0.245, 1.50], amplificateur: [0.448, 0.180, 1.90], 'amplificateur-variante': [0.448, 0.175, 1.90],
  louveteau: [0.640, 0.450, 1.50], 'louveteau-variante': [0.650, 0.440, 1.50], loupgris: [0.660, 0.400, 1.35], 'loupgris-variante': [0.660, 0.390, 1.35], ours: [0.620, 0.400, 1.30], 'ours-variante': [0.620, 0.390, 1.30],
  sentinellegel: [0.482, 0.160, 1.75], 'sentinellegel-variante': [0.480, 0.158, 1.75], coureuse: [0.505, 0.170, 1.96], 'coureuse-variante': [0.505, 0.163, 1.96], lamegivre: [0.558, 0.190, 1.96], 'lamegivre-variante': [0.558, 0.188, 1.96],
  recrue: [0.560, 0.165, 1.72], 'recrue-variante': [0.560, 0.148, 1.72], mammouth: [0.600, 0.300, 1.40], 'mammouth-variante': [0.590, 0.296, 1.40], glitch: [0.420, 0.155, 1.96], 'glitch-variante': [0.415, 0.135, 1.96],
  morphee: [0.498, 0.145, 2.02], 'morphee-variante': [0.503, 0.146, 2.02], receleur: [0.494, 0.165, 1.96], 'receleur-variante': [0.494, 0.165, 1.96],
  airain: [0.495, 0.080, 1.76], 'airain-variante': [0.494, 0.071, 1.74], allumette: [0.493, 0.169, 1.53], apex: [0.730, 0.235, 1.90],
  apprentie: [0.511, 0.123, 1.71], archange: [0.530, 0.260, 1.85], arcvolt: [0.520, 0.129, 1.53],
  artificiere: [0.524, 0.250, 1.97], atlas: [0.493, 0.076, 1.65], 'atlas-variante': [0.492, 0.075, 1.74], aurore: [0.518, 0.101, 1.71],
  bastion: [0.529, 0.241, 1.65], blindor: [0.500, 0.140, 1.64], 'blindor-variante': [0.500, 0.140, 1.64], bonhomme: [0.500, 0.100, 1.69], bouclier: [0.502, 0.092, 1.69],
  boxeur: [0.568, 0.210, 1.65], brasero: [0.503, 0.096, 1.69], brouilleur: [0.500, 0.446, 1.20], bucheron: [0.520, 0.263, 1.72],
  casseur: [0.539, 0.160, 1.85], cauchemar: [0.577, 0.185, 1.80], chamane: [0.533, 0.174, 1.55], chasseuse: [0.460, 0.140, 1.53],
  coach: [0.532, 0.120, 1.76], commandant: [0.480, 0.230, 1.85], 'commandant-variante': [0.480, 0.230, 1.85], coursier: [0.584, 0.166, 1.65], cracheuse: [0.604, 0.227, 1.71],
  cryo: [0.520, 0.112, 1.71], dynamo: [0.524, 0.114, 1.64], enclume: [0.589, 0.132, 1.85], essaim: [0.499, 0.174, 1.68],
  eternite: [0.490, 0.091, 1.60], 'eternite-variante': [0.490, 0.090, 1.53], etincelante: [0.500, 0.138, 1.85], etincelle: [0.518, 0.117, 1.79],
  exorciste: [0.514, 0.142, 1.85], farceuse: [0.509, 0.101, 1.71], ferrailleur: [0.508, 0.117, 1.61], firmament: [0.525, 0.102, 1.65],
  'firmament-variante': [0.524, 0.100, 1.61], flambeur: [0.529, 0.122, 1.74], flash: [0.527, 0.222, 1.65], flocon: [0.510, 0.137, 1.71],
  forgeron: [0.574, 0.139, 1.71], forteresse: [0.500, 0.095, 1.65], foudroyeur: [0.510, 0.128, 1.60], fusible: [0.493, 0.126, 1.55],
  gardienlum: [0.518, 0.107, 1.85], generatrice: [0.470, 0.148, 1.85], glacier: [0.520, 0.095, 1.80], hackeuse: [0.502, 0.114, 1.88],
  hypno: [0.528, 0.118, 1.69], iceberg: [0.478, 0.178, 1.65], insomnie: [0.515, 0.118, 1.71], magnetar: [0.521, 0.123, 1.85],
  marchand: [0.526, 0.112, 1.58], mecha: [0.493, 0.097, 1.60], medecin: [0.530, 0.137, 1.85], medic: [0.532, 0.085, 1.71],
  mentaliste: [0.510, 0.140, 1.76], mercenaire: [0.550, 0.215, 1.53], miroir: [0.493, 0.144, 1.85], novice: [0.514, 0.104, 1.53],
  ohm: [0.600, 0.190, 1.53], oracle: [0.522, 0.122, 1.88], origine: [0.503, 0.116, 1.53], 'origine-variante': [0.503, 0.116, 1.53],
  paladin: [0.473, 0.170, 1.53], paratonnerre: [0.528, 0.169, 1.85], patineuse: [0.700, 0.207, 1.53], pretresse: [0.522, 0.170, 2.00],
  pyro: [0.515, 0.142, 1.53], recordwoman: [0.600, 0.190, 1.61], riveteuse: [0.450, 0.120, 1.71], robomedic: [0.500, 0.260, 1.50],
  sentinelle: [0.499, 0.102, 1.68], seraphin: [0.506, 0.200, 1.85], sniper: [0.369, 0.170, 1.53], somnambule: [0.492, 0.127, 1.53],
  soudeuse: [0.476, 0.126, 1.85], tempestaire: [0.532, 0.122, 1.53], tempete: [0.580, 0.185, 1.53], titan: [0.542, 0.179, 1.85],
  tonnerre: [0.499, 0.203, 1.83], voltige: [0.590, 0.190, 1.54], voyou: [0.500, 0.101, 1.71], zenith: [0.499, 0.132, 1.95],
  // v200 : nouvelles images seulement (les cartes déjà validées ne bougent pas)
  vaillant: [0.380, 0.320, 1.65], solaris: [0.498, 0.125, 1.75], matrice: [0.492, 0.130, 1.60],
  poisson: [0.570, 0.370, 1.35], braise: [0.300, 0.570, 1.35], drone: [0.480, 0.700, 1.45],
  // v204 : nouvelles variantes, réglées comme leur héros normal (même pose)
  'titan-variante': [0.539, 0.176, 1.85], 'forteresse-variante': [0.500, 0.089, 1.65], 'bastion-variante': [0.502, 0.276, 1.65], 'medic-variante': [0.543, 0.101, 1.71],
  'chasseuse-variante': [0.474, 0.101, 1.53], 'brouilleur-variante': [0.470, 0.457, 1.20],
  // v206 (demande de l'utilisateur : Ouvre-Faille trop basse sur sa carte)
  ouvrefaille: [0.505, 0.158, 1.65], 'ouvrefaille-variante': [0.495, 0.170, 1.65],
  // v207 : 8 nouvelles variantes dessinées (même pose que la version normale, la tête suit le nouveau cadrage)
  'medecin-variante': [0.595, 0.133, 1.86], 'robomedic-variante': [0.510, 0.372, 1.35], 'mercenaire-variante': [0.551, 0.218, 1.50], 'vaillant-variante': [0.379, 0.320, 1.65],
  'bonhomme-variante': [0.490, 0.100, 1.70], 'enclume-variante': [0.588, 0.144, 1.85], 'coach-variante': [0.557, 0.111, 1.75], 'sentinelle-variante': [0.549, 0.100, 1.69],
  // v210 : repères des 56 images qui n'en avaient pas (demande de l'utilisateur : « plusieurs héros sont mal centrés »).
  // Sans repère, la carte posait l'image au milieu sans viser la tête. Point visé : entre les yeux (le museau pour les bêtes).
  ameardente: [0.503, 0.174, 1.75], astreaube: [0.500, 0.185, 1.75], 'astreaube-variante': [0.500, 0.185, 1.75], baronr: [0.523, 0.257, 1.75], behemoth: [0.290, 0.420, 1.35], 'behemoth-variante': [0.350, 0.440, 1.35],
  binaire: [0.500, 0.183, 1.75], 'binaire-variante': [0.500, 0.185, 1.75], cendre: [0.510, 0.127, 1.75], coeurgivre: [0.503, 0.161, 1.75], cupidon: [0.487, 0.227, 1.75],
  demolisseur: [0.500, 0.156, 1.55], fenrir: [0.305, 0.435, 1.35], flammejumelle: [0.476, 0.256, 1.60], fondeuse: [0.463, 0.227, 1.75], fossoyeur: [0.510, 0.125, 1.75], glaconfarceur: [0.598, 0.415, 1.30],
  hiverneur: [0.538, 0.152, 1.75], 'hiverneur-variante': [0.538, 0.147, 1.75], jugement: [0.497, 0.213, 1.75], 'jugement-variante': [0.490, 0.210, 1.75], lumiere: [0.500, 0.157, 1.75], 'lumiere-variante': [0.500, 0.161, 1.75],
  lycan: [0.518, 0.195, 1.55], magma: [0.495, 0.158, 1.35], neant: [0.500, 0.202, 1.75], 'neant-variante': [0.500, 0.190, 1.75], oracleaube: [0.553, 0.196, 1.75], 'oracleaube-variante': [0.559, 0.180, 1.75],
  permafrost: [0.506, 0.307, 1.35], petard: [0.599, 0.219, 1.75], phenix: [0.500, 0.203, 1.75], 'phenix-variante': [0.500, 0.203, 1.75], psyche: [0.505, 0.217, 1.75], 'psyche-variante': [0.505, 0.219, 1.75],
  reinehiver: [0.500, 0.222, 1.75], 'reinehiver-variante': [0.500, 0.225, 1.75], reveur: [0.500, 0.245, 1.75], 'reveur-variante': [0.500, 0.245, 1.75], sibylle: [0.515, 0.198, 1.75], 'sibylle-variante': [0.515, 0.195, 1.75],
  sorciereneige: [0.527, 0.238, 1.75], supernova: [0.505, 0.185, 1.75], 'supernova-variante': [0.500, 0.185, 1.75], tacticien: [0.490, 0.152, 1.75], 'tacticien-variante': [0.433, 0.152, 1.75], tigredents: [0.355, 0.442, 1.35],
  tisseuse: [0.523, 0.187, 1.75], 'tisseuse-variante': [0.535, 0.187, 1.75], valkyrie: [0.490, 0.208, 1.75], 'valkyrie-variante': [0.493, 0.208, 1.75], volcanis: [0.500, 0.187, 1.75], 'volcanis-variante': [0.500, 0.181, 1.75],
  zeroabs: [0.511, 0.187, 1.75], 'zeroabs-variante': [0.498, 0.187, 1.75],
};

/* Images d’objets d’équipement (illus/items/<id>.png, fond transparent). Sans image, l’objet garde son icône. */
/* v194 : implants de la patrouille de nuit dessinés (illus/implants/implant-<id>.png) ; sans image, leur dessin vectoriel. */
const ILLUS_IMP = {
  reacteur: 'implant-reacteur.png', batterie: 'implant-batterie.png', turbo: 'implant-turbo.png', blindage: 'implant-blindage.png',
  adrenaline: 'implant-adrenaline.png', nanobots: 'implant-nanobots.png', tourelle: 'implant-tourelle.png', egide: 'implant-egide.png',
  sacoche: 'implant-sacoche.png', escorte: 'implant-escorte.png', braise: 'implant-braise.png', noyau: 'implant-noyau.png',
  champ: 'implant-champ.png', fureur: 'implant-fureur.png', sangfroid: 'implant-sangfroid.png', aimant: 'implant-aimant.png',
};
/* v197 : artéfacts des chefs dessinés : type → raretés dessinées (bande illus/artefacts/<type>.png : C R E L M X). */
const ILLUS_ARTE = {
  couronne: 'CRELMX', egide: 'CRELMX', amulette: 'CRELMX', grimoire: 'CRELMX', orbe: 'CRELMX',
  cape: 'CRELMX', etendard: 'CRELMX', gantelet: 'CRELMX', sablier: 'CRELMX',
};
const ILLUS_ITEM = {
  sceptre: 'sceptre.png', armurefeu: 'armurefeu.png', capsule: 'capsule.png', diademe: 'diademe.png',   // v194 : les 4 Mythiques
  ailes: 'ailes.png', amulgarde: 'amulgarde.png', armure: 'armure.png', aureole: 'aureole.png', bague: 'bague.png',
  balistique: 'balistique.png', bandeau: 'bandeau.png', bastion: 'bastion.png', batterie: 'batterie.png',
  blindage: 'blindage.png', bobine: 'bobine.png', boisson: 'boisson.png', bottes: 'bottes.png',
  bottesonde: 'bottesonde.png', bouclierp: 'bouclierp.png', bracelets: 'bracelets.png', canon: 'canon.png',
  cape: 'cape.png', carapace: 'carapace.png', casque: 'casque.png', casqueradar: 'casqueradar.png',
  ceinture: 'ceinture.png', chaine: 'chaine.png', chevilles: 'chevilles.png', citadelle: 'citadelle.png',
  cocon: 'cocon.png', coeur: 'coeur.png', combinaison: 'combinaison.png', comete: 'comete.png', couronne: 'couronne.png',
  couronnetoile: 'couronnetoile.png', cristal: 'cristal.png', cuirasse: 'cuirasse.png', egide: 'egide.png',
  elixir: 'elixir.png', embleme: 'embleme.png', etoile: 'etoile.png', exo: 'exo.png', foulees: 'foulees.png',
  gants: 'gants.png', generateur: 'generateur.png', gilet: 'gilet.png', griffes: 'griffes.png', heaume: 'heaume.png',
  injecteur: 'injecteur.png', jambieres: 'jambieres.png', lame: 'lame.png', larme: 'larme.png', lentille: 'lentille.png',
  lotus: 'lotus.png', lunette: 'lunette.png', lunettes: 'lunettes.png', marteau: 'marteau.png', masque: 'masque.png',
  medaillon: 'medaillon.png', noyau: 'noyau.png', patins: 'patins.png', pendentif: 'pendentif.png', photon: 'photon.png',
  plaques: 'plaques.png', plasma: 'plasma.png', poingacier: 'poingacier.png', prisme: 'prisme.png', radio: 'radio.png',
  reacteurs: 'reacteurs.png', ressorts: 'ressorts.png', sabres: 'sabres.png', seisme: 'seisme.png', soleil: 'soleil.png',
  supernova: 'supernova.png', talisman: 'talisman.png', trousse: 'trousse.png', turbine: 'turbine.png',
  viseur: 'viseur.png',
};
/* PLANCHES (v198) — générée : images regroupées en planches illus/sheets/<planche>.png, cases de 192 px.
   ILLUS_SHEET[« dossier/fichier »] = [planche, case] ; ILLUS_SHEET_N[planche] = [colonnes, lignes]. Une image absente d'ici est chargée seule (illus/<dossier>/<fichier>). */
const ILLUS_SHEET = {
  'items/bandeau.png': ['items-C', 0], 'items/boisson.png': ['items-C', 1], 'items/bottes.png': ['items-C', 2], 'items/bouclierp.png': ['items-C', 3], 'items/casque.png': ['items-C', 4], 'items/ceinture.png': ['items-C', 5], 'items/gants.png': ['items-C', 6], 'items/gilet.png': ['items-C', 7], 'items/jambieres.png': ['items-C', 8], 'items/lunette.png': ['items-C', 9], 'items/pendentif.png': ['items-C', 10], 'items/radio.png': ['items-C', 11], 'items/trousse.png': ['items-C', 12],
  'items/armure.png': ['items-R', 0], 'items/bague.png': ['items-R', 1], 'items/batterie.png': ['items-R', 2], 'items/cape.png': ['items-R', 3], 'items/injecteur.png': ['items-R', 4], 'items/lame.png': ['items-R', 5], 'items/lentille.png': ['items-R', 6], 'items/lunettes.png': ['items-R', 7], 'items/masque.png': ['items-R', 8], 'items/plaques.png': ['items-R', 9], 'items/poingacier.png': ['items-R', 10], 'items/ressorts.png': ['items-R', 11], 'items/viseur.png': ['items-R', 12],
  'items/balistique.png': ['items-E', 0], 'items/blindage.png': ['items-E', 1], 'items/bobine.png': ['items-E', 2], 'items/coeur.png': ['items-E', 3], 'items/cristal.png': ['items-E', 4], 'items/embleme.png': ['items-E', 5], 'items/exo.png': ['items-E', 6], 'items/generateur.png': ['items-E', 7], 'items/griffes.png': ['items-E', 8], 'items/heaume.png': ['items-E', 9], 'items/medaillon.png': ['items-E', 10], 'items/patins.png': ['items-E', 11], 'items/reacteurs.png': ['items-E', 12],
  'items/amulgarde.png': ['items-L', 0], 'items/bastion.png': ['items-L', 1], 'items/bracelets.png': ['items-L', 2], 'items/canon.png': ['items-L', 3], 'items/casqueradar.png': ['items-L', 4], 'items/chevilles.png': ['items-L', 5], 'items/combinaison.png': ['items-L', 6], 'items/couronne.png': ['items-L', 7], 'items/egide.png': ['items-L', 8], 'items/elixir.png': ['items-L', 9], 'items/noyau.png': ['items-L', 10], 'items/photon.png': ['items-L', 11], 'items/seisme.png': ['items-L', 12],
  'items/armurefeu.png': ['items-M', 0], 'items/bottesonde.png': ['items-M', 1], 'items/capsule.png': ['items-M', 2], 'items/carapace.png': ['items-M', 3], 'items/chaine.png': ['items-M', 4], 'items/cuirasse.png': ['items-M', 5], 'items/diademe.png': ['items-M', 6], 'items/lotus.png': ['items-M', 7], 'items/marteau.png': ['items-M', 8], 'items/plasma.png': ['items-M', 9], 'items/sabres.png': ['items-M', 10], 'items/sceptre.png': ['items-M', 11], 'items/turbine.png': ['items-M', 12],
  'items/ailes.png': ['items-X', 0], 'items/aureole.png': ['items-X', 1], 'items/citadelle.png': ['items-X', 2], 'items/cocon.png': ['items-X', 3], 'items/comete.png': ['items-X', 4], 'items/couronnetoile.png': ['items-X', 5], 'items/etoile.png': ['items-X', 6], 'items/foulees.png': ['items-X', 7], 'items/larme.png': ['items-X', 8], 'items/prisme.png': ['items-X', 9], 'items/soleil.png': ['items-X', 10], 'items/supernova.png': ['items-X', 11], 'items/talisman.png': ['items-X', 12],
  'implants/implant-adrenaline.png': ['implants', 0], 'implants/implant-aimant.png': ['implants', 1], 'implants/implant-batterie.png': ['implants', 2], 'implants/implant-blindage.png': ['implants', 3], 'implants/implant-braise.png': ['implants', 4], 'implants/implant-champ.png': ['implants', 5], 'implants/implant-egide.png': ['implants', 6], 'implants/implant-escorte.png': ['implants', 7], 'implants/implant-fureur.png': ['implants', 8], 'implants/implant-nanobots.png': ['implants', 9], 'implants/implant-noyau.png': ['implants', 10], 'implants/implant-reacteur.png': ['implants', 11], 'implants/implant-sacoche.png': ['implants', 12], 'implants/implant-sangfroid.png': ['implants', 13], 'implants/implant-tourelle.png': ['implants', 14], 'implants/implant-turbo.png': ['implants', 15],
};
const ILLUS_SHEET_N = { 'items-C': [4, 4], 'items-R': [4, 4], 'items-E': [4, 4], 'items-L': [4, 4], 'items-M': [4, 4], 'items-X': [4, 4], 'implants': [4, 4] };
/* PLANCHES:FIN */

/* Cartes objets (sorts) illustrées : illus/sort-<id>.jpg (400 px de large, environ 5:4), en fond de la fenêtre de la carte.
   Sans image, la carte garde la grande icône de l'objet. */
const ILLUS_SORT = [
  'arc', 'bobine', 'orage', 'chaineeclair', 'survolt', 'giboulee', 'surtension', 'potdevin',
  'contrebande', 'virus', 'piratage', 'leurre', 'plastron', 'rivets', 'blindage', 'aimantation',
  'migraine', 'emprise', 'amnesie', 'poissonavril', 'labyrinthe', 'cauchemareveille', 'troumemoire', 'fumigene',
  'cocktail', 'essence', 'firestorm', 'feubrousse', 'lanceflammes', 'napalm', 'pluiecendres', 'grenade',
  'grele', 'congel', 'igloo', 'banquise', 'verglas', 'eredeglace', 'blizzard', 'morsurefroid',
  'pistage', 'appelmeute', 'hurlelune', 'odeursang', 'eaubenite', 'sanctuaire', 'aube', 'gracedivine',
  'serum', 'remontant', 'kitsurvie', 'adrenaline', 'gants', 'lunette', 'gilet', 'katana',
  'blaster', 'bouclierplasma', 'generateur', 'champneutre', 'grappin', 'reacteur', 'omega', 'frappeorbitale',
  'bombefrag', 'ondechoc',
  'marteau', 'clous', 'gantelet', 'chalumeau',   // v252 : armes de l'Armurier (le Grappin avait déjà la sienne, refaite)
  'ballonpetard', 'ballongivre', 'ballonpile', 'ballongonfle', 'balloncalin', 'ballonbrise',   // v252 : ballons du Clown Triste
];
/* v251 (demande de l'utilisateur) : les ballons du Clown Triste et les armes de l'Armurier ont une image normale et une variante.
   Une carte variante pose ses variantes : si ton Clown (ou ton Armurier) est en variante, ses ballons (ses armes) prennent
   illus/sort-<id>-variante.jpg. ILLUS_SORT_V : celles dont l'image variante est arrivée. */
const ILLUS_SORT_BY = { ballonpetard: 'clown', ballongivre: 'clown', ballonpile: 'clown', ballongonfle: 'clown', balloncalin: 'clown', ballonbrise: 'clown',
  marteau: 'armurier', clous: 'armurier', grappin: 'armurier', gantelet: 'armurier', chalumeau: 'armurier' };
const ILLUS_SORT_V = ['marteau', 'clous', 'grappin', 'gantelet', 'chalumeau', 'ballonpetard', 'ballongivre', 'ballonpile', 'ballongonfle', 'balloncalin', 'ballonbrise'];
const sortImg = id => {
  if (!ILLUS_SORT.includes(id)) return '';
  const by = ILLUS_SORT_BY[id], v = by && ILLUS_SORT_V.includes(id) && typeof altOf === 'function' && altOf(by) >= 0;
  return `illus/sort-${id}${v ? '-variante' : ''}.jpg`;
};

/* Personnages non-héros : chefs de faction et méchants (illus/chef-<clé>.png, fond transparent). Clé : celle de CHEFS. */
const ILLUS_CHEF = {
  pyro: 'chef-pyro.png', mechav: 'chef-mechav.png', baron: 'chef-baron.png', merc: 'chef-merc.png',   // v194
  fulgur: 'chef-fulgur.png', rempart: 'chef-rempart.png', onirys: 'chef-onirys.png', reine: 'chef-reine.png',
  cendra: 'chef-cendra.png', boreal: 'chef-boreal.png', croc: 'chef-croc.png', aurore: 'chef-aurore.png',
  casseur: 'chef-casseur.png',
  'v_architecte': 'chef-v_architecte.png', 'v_archiviste': 'chef-v_archiviste.png', 'v_colosse': 'chef-v_colosse.png',
  'v_contremaitre': 'chef-v_contremaitre.png', 'v_corsaire': 'chef-v_corsaire.png',
  'v_croquemitaine': 'chef-v_croquemitaine.png', 'v_echo': 'chef-v_echo.png', 'v_echo1': 'chef-v_echo1.png',
  'v_entropie2': 'chef-v_entropie2.png', 'v_forgeur': 'chef-v_forgeur.png', 'v_gardienne': 'chef-v_gardienne.png',
  'v_jumeaux': 'chef-v_jumeaux.png', 'v_miroir': 'chef-v_miroir.png', 'v_onde': 'chef-v_onde.png',
  'v_phare': 'chef-v_phare.png', 'v_poupee': 'chef-v_poupee.png', 'v_refleta': 'chef-v_refleta.png',
  'v_refletc': 'chef-v_refletc.png', 'v_refletf': 'chef-v_refletf.png',
  'v_reine-cauchemar': 'chef-v_reine-cauchemar.png', 'v_sentinelleonde': 'chef-v_sentinelleonde.png',
  'v_sirene': 'chef-v_sirene.png', 'v_titanonde': 'chef-v_titanonde.png', 'v_traqueuse': 'chef-v_traqueuse.png',
  // v207 : les 34 nouveaux chefs et méchants
  syncope: 'chef-syncope.png', jumelles: 'chef-jumelles.png', soldat: 'chef-soldat.png',
 entropie: 'chef-entropie.png', frimas: 'chef-frimas.png',
  duo: 'chef-duo.png', champion: 'chef-champion.png', marionnette: 'chef-marionnette.png',
  forge: 'chef-forge.png', omega: 'chef-omega.png', 'v_braconnier': 'chef-v_braconnier.png', 'v_louvegarou': 'chef-v_louvegarou.png',
  'v_druidesse': 'chef-v_druidesse.png', 'v_roicrocs': 'chef-v_roicrocs.png', 'v_inquisiteur': 'chef-v_inquisiteur.png', 'v_harpie': 'chef-v_harpie.png',
  'v_golemnuage': 'chef-v_golemnuage.png', 'v_archonte': 'chef-v_archonte.png', 'v_ratking': 'chef-v_ratking.png', 'v_toxine': 'chef-v_toxine.png',
  'v_egoutier': 'chef-v_egoutier.png', 'v_hydre': 'chef-v_hydre.png', 'v_cosmonaute': 'chef-v_cosmonaute.png', 'v_ia': 'chef-v_ia.png',
  'v_xeno': 'chef-v_xeno.png', 'v_amiral': 'chef-v_amiral.png', 'v_nomade': 'chef-v_nomade.png', 'v_scorpion': 'chef-v_scorpion.png',
  'v_mirage': 'chef-v_mirage.png', 'v_pharaon': 'chef-v_pharaon.png', 'v_gardiennuit': 'chef-v_gardiennuit.png', 'v_momie': 'chef-v_momie.png',
  'v_tableau': 'chef-v_tableau.png', 'v_conservateur': 'chef-v_conservateur.png',
  // v211 : les 4 chefs retenus en v207 (cagoule noire à oreilles), têtes redessinées
  executeur: 'chef-executeur.png', spectrec: 'chef-spectrec.png', fournaise: 'chef-fournaise.png', hiver: 'chef-hiver.png',
};
/* v207 — Portrait rond d'un chef dont la tête n'est pas en haut au milieu de son image (créatures, robots) :
   [x de la tête, y de la tête (fractions de l'image), largeur de l'image en % du portrait]. Sans entrée : le cadrage habituel. */
const ILLUS_CHEF_AV = {
  'v_louvegarou': [0.31, 0.57, 230], 'v_xeno': [0.30, 0.60, 190], 'v_scorpion': [0.49, 0.66, 230], 'v_ia': [0.49, 0.22, 290],
  'v_hydre': [0.47, 0.245, 270], 'v_golemnuage': [0.52, 0.16, 290], forge: [0.49, 0.17, 290], entropie: [0.47, 0.20, 290],
};
