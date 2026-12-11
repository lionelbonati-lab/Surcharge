'use strict';
/* ============ Illustrations des héros ============
   Quand un héros a une vraie illustration, elle remplace son dessin vectoriel partout dans le jeu.
   Pour en ajouter une :
     1. Mets l'image dans le dossier illus/ (format portrait 4:5, par exemple 800 × 1000, tête dans le tiers du haut).
     2. Ajoute une ligne ici : identifiant du héros → nom du fichier.
   La page prompts.html donne l'identifiant, le nom de fichier attendu et le prompt de chaque héros. */
const ILLUS = {
  atlas: 'atlas.jpg?3',
  solaris: 'solaris.jpg',
  recrue: 'recrue.jpg',
  vaillant: 'vaillant.jpg',
  medic: 'medic.jpg',
  matrice: 'matrice.jpg',
};

/* Variantes dessinées (finition rare) : illus/<id>-variante.jpg. Sans image, la Variante recolore l’illustration normale. */
const ILLUS_ALT = {
  atlas: 'atlas-variante.jpg',
};

/* Héros détourés, sans fond (illus/<id>-detoure.png, et <id>-variante-detoure.png pour une variante).
   Sur les cartes, ils remplacent l'illustration : la carte dessine elle-même le fond de rareté, et le héros peut vraiment sortir du cadre.
   Clé : identifiant du héros, ou identifiant + '-variante'. */
const ILLUS_CUT = {
  // héros Foudre et Acier générés (style de la maison)
  titan: 'titan-detoure.png', tonnerre: 'tonnerre-detoure.png', zenith: 'zenith-detoure.png', apex: 'apex-detoure.png',
  tempete: 'tempete-detoure.png', recordwoman: 'recordwoman-detoure.png', forteresse: 'forteresse-detoure.png', flash: 'flash-detoure.png',
  bastion: 'bastion-detoure.png', magnetar: 'magnetar-detoure.png', aurore: 'aurore-detoure.png', bonhomme: 'bonhomme-detoure.png',
  coach: 'coach-detoure.png', paratonnerre: 'paratonnerre-detoure.png', farceuse: 'farceuse-detoure.png', generatrice: 'generatrice-detoure.png',
  commandant: 'commandant-detoure.png', arcvolt: 'arcvolt-detoure.png',
  atlas: 'atlas-detoure.png', 'atlas-variante': 'atlas-variante-detoure.png',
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
};

/* Fonds de carte par rareté (illus/fond-*.jpg), posés derrière les héros détourés. Clés : X, M, L, E, R, C. */
const ILLUS_FOND = {
  X: 'fond-celeste.jpg', M: 'fond-mythique.jpg', L: 'fond-legendaire.jpg', E: 'fond-epique.jpg', R: 'fond-rare.jpg', C: 'fond-commun.jpg',
};

/* Images d’objets d’équipement (illus/items/<id>.png, fond transparent). Sans image, l’objet garde son icône. */
const ILLUS_ITEM = {
};

/* Personnages non-héros : chefs de faction et méchants (illus/chef-<clé>.png, fond transparent). Clé : celle de CHEFS. */
const ILLUS_CHEF = {
  fulgur: 'chef-fulgur.png', rempart: 'chef-rempart.png', onirys: 'chef-onirys.png', reine: 'chef-reine.png',
  cendra: 'chef-cendra.png', boreal: 'chef-boreal.png', croc: 'chef-croc.png', aurore: 'chef-aurore.png',
};
