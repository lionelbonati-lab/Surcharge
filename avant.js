'use strict';
/* Relecture v232 (demande de l'utilisateur : « en biffant l'ancien texte que je vois le changement ») : l'état v231 des 52 cartes
   qui reçoivent un pouvoir unique, et du Louveteau (sa portée change). La page de la collection (cartes.html) le montre barré sous chaque carte modifiée.
   n ancien nom (s'il a changé) · c ancien coût · f ancienne force · r ancienne portée · t ancien texte.
   Fichier de relecture seulement : le jeu ne le charge pas. À retirer une fois les pouvoirs validés. */
const AVANT = {
  // Les Survoltés
  voltige: { c: 3, f: 6, r: 1, t: '<b>Mobile</b>. <b>Déplacement</b> : gagne +2 force.' },
  foudroyeur: { c: 4, f: 5, r: 2, t: '<b>Arrivée</b> : −2 force aux héros adverses de la ligne en face.' },
  arc: { c: 2, t: '−3 force au héros visé.' },
  paratonnerre: { c: 3, f: 8, r: 1, t: '<b>Garde</b>.' },
  farceuse: { c: 2, f: 3, r: 1, t: '<b>Arrivée</b> : repousse le héros en face loin des accumulateurs.' },
  flash: { c: 5, f: 7, r: 1, t: '<b>Mobile</b>. <b>Arrivée</b> : −1 force à tous les héros adverses.' },
  orage: { c: 4, t: 'Vide 5 charge de l’accumulateur adverse.' },
  // La Garde d'Acier
  recrue: { c: 1, f: 3, r: 1, t: '<b>Bouclier</b>, <b>Inébranlable</b>.' },
  bouclier: { c: 3, f: 6, r: 1, t: '<b>Garde</b>, <b>Bouclier</b>, <b>Inébranlable</b>.' },
  plastron: { c: 1, t: 'Donne Bouclier à tes héros.' },
  bonhomme: { c: 2, f: 6, r: 1, t: '<b>Inébranlable</b>.' },
  armurier: { c: 2, f: 3, r: 2, t: '<b>Arrivée</b> : pioche un sort de ton deck.' },
  bastion: { c: 6, f: 11, r: 1, t: '<b>Mobile</b>, <b>Bouclier</b>. <b>Arrivée</b> : donne Bouclier à ses voisins.' },
  blindage: { c: 2, t: 'Donne Bouclier à tes héros, puis +2 force.' },
  aimantation: { c: 1, t: 'Repousse le héros visé loin des accumulateurs.' },
  // Le Cercle Onirique
  marchand: { c: 3, f: 3, r: 2, t: '<b>Arrivée</b> : gèle le héros en face et ses voisins.' },
  migraine: { c: 1, t: '−2 force au héros visé.' },
  brumeuse: { c: 4, f: 6, r: 2, t: '<b>Arrivée</b> : donne Bouclier à tes autres héros.' },
  // Les Incendiaires
  solaris: { c: 6, f: 10, r: 2, t: '<b>Arrivée</b> : brûle tous les héros adverses.' },
  cocktail: { c: 2, t: 'Brûle le héros visé 2 fois.' },
  cracheur: { c: 2, f: 4, r: 1, t: '<b>Arrivée</b> : brûle le héros en face 2 fois.' },
  napalm: { c: 3, t: 'Brûle les héros adverses de la ligne visée.' },
  magma: { n: 'Golem de Magma', c: 6, f: 12, r: 1, t: '<b>Inébranlable</b>. <b>Arrivée</b> : brûle le héros en face 2 fois.' },
  // Le Front Polaire
  glacier: { c: 3, f: 5, r: 1, t: '<b>Inébranlable</b>. <b>Arrivée</b> : gèle le héros en face.' },
  cryo: { c: 4, f: 7, r: 2, t: '<b>Arrivée</b> : gèle les héros adverses de la ligne en face.' },
  grele: { c: 2, t: '−1 force à 3 héros adverses au hasard.' },
  congel: { c: 1, t: 'Gèle le héros visé pendant 2 manches.' },
  lutin: { c: 1, f: 2, r: 2, t: '<b>Arrivée</b> : pioche un sort de ton deck.' },
  blizzard: { c: 3, t: '−3 force aux héros adverses gelés.' },
  // Le Syndicat Néon
  mecha: { c: 5, f: 10, r: 1, t: '<b>Garde</b>, <b>Bouclier</b>.' },
  potdevin: { c: 0, t: '+2 énergie à la prochaine manche.' },
  hologramme: { c: 3, f: 2, r: 2, t: '<b>Garde</b>, <b>Bouclier</b>.' },
  amplificateur: { c: 3, f: 1, r: 2, t: '<b>Arrivée</b> : double la force de son voisin le plus fort.' },
  surtension: { c: 2, t: 'Vole 2 charge à l’accumulateur adverse.' },
  piratage: { c: 3, t: 'Prend le héros visé s’il a 3 force ou moins.' },
  // La Meute Sauvage
  chamane: { c: 3, f: 4, r: 2, t: '<b>Arrivée</b> : invoque 2 Louveteaux.' },
  tigredents: { c: 5, f: 8, r: 1, t: '<b>Arrivée</b> : détruit le héros en face s’il a 5 force ou moins.' },
  odeursang: { c: 1, t: '+2 force à ton héros visé.' },
  louveteau: { c: 1, f: 2, r: 1, t: '<b>Fin de manche</b> : gagne +1 force s’il a un voisin.' },   // seule sa portée change
  // L'Ordre de l'Aube
  lumiere: { c: 6, f: 10, r: 2, t: '<b>Permanent</b> : +1 force à tes autres héros.' },
  sanctuaire: { c: 4, t: 'Donne Bouclier à tes héros.' },
  jugement: { c: 5, f: 5, r: 2, t: '<b>Arrivée</b> : détruit le héros adverse le plus fort.' },
  templier: { c: 3, f: 5, r: 1, t: '<b>Bouclier</b>. <b>Permanent</b> : +1 force à ses voisins.' },
  valkyrie: { c: 6, f: 9, r: 1, t: '<b>Arrivée</b> : ramène en jeu ton dernier héros détruit.' },
  // Mercenaires et gadgets
  chimere: { c: 3, f: 4, r: 1, t: '<b>Sort joué</b> : gagne +2 force.' },
  spectre: { c: 4, f: 2, r: 1, t: '<b>Arrivée</b> : prend le héros en face s’il a 4 force ou moins.' },
  fumigene: { c: 2, t: 'Gèle le héros visé.' },
  bombefrag: { c: 4, t: '−3 force aux héros adverses.' },
  robomedic: { c: 2, f: 2, r: 2, t: '<b>Permanent</b> : +1 force à ses voisins.' },
  katana: { c: 2, t: '+4 force à ton héros visé.' },
  bouclierplasma: { c: 3, t: 'Donne Bouclier à tes héros, puis +2 force.' },
  brouilleur: { c: 2, f: 2, r: 2, t: '<b>Arrivée</b> : réduit au silence le héros en face.' },
  chasseurprime: { c: 3, f: 4, r: 2, t: '<b>Arrivée</b> : −3 force au héros adverse le plus fort.' },
};
