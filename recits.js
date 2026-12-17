'use strict';
/* ============ Récits des héros (v218) ============
   Demande de l'utilisateur : « l'histoire doit vraiment servir à amener le jeu. Par exemple l'histoire Fulgur doit servir à recevoir
   les cartes qui lui servent. Les fins d'histoire sont trop similaires. Peut-être rallonger les histoires. »
   - Un récit par chef de faction : 3 chapitres de 4 parties (12 parties), joués avec le deck de cette faction.
   - Chaque partie a sa scène d'avant-partie (narration, réplique de l'adversaire, réponse du héros) et sa propre fin.
   - Première victoire : une carte de la faction (la « recrue », à ajouter au deck d'un toucher), des Volts, une leçon de jeu ;
     un booster à la fin des chapitres 1 et 2, deux à la fin du récit. Une partie gagnée se rejoue pour quelques Volts.
   - Difficulté : les paliers fixes du duel contre l'IA (DUEL_T), du palier 1 au palier 6.
   - Campagne de Néo-Lutèce : une fin propre à chacune des 68 parties (STORY_END), et une carte de ta faction à chaque boss.
   Progression : META.hs[faction] = nombre de parties gagnées (0 à 12). */
const HS_TIER = [1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 6];
const HS_N = 12;
/* Une partie : adversaire (CHEFS), faction de son deck, terrain (CH_TERR), narration, réplique, réponse du héros, fin. */
const hsP = (foe, of, terr, pre, say, me, end) => ({ foe, of, terr, pre, say, me, end });
/* v323 (demande de l'utilisateur : « les terrains en histoire ne doivent pas être aléatoires mais correspondre à l'histoire, idem pour
   l'événement de manche 4 ») : l'événement de chaque partie des récits, choisi d'après sa scène (le terrain est déjà dans hsP). */
const HS_EV = {
  foudre: 'surtension projecteurs marche surtension renforts panne surtension panne projecteurs debris alerte surtension',
  acier: 'projecteurs marche canicule debris projecteurs projecteurs debris projecteurs renforts debris champ sursaut',
  psy: 'brouillard panne brouillard panne marche canicule brouillard adrenaline brouillard alerte brouillard panne',
  neon: 'renforts projecteurs panne projecteurs panne renforts marche alerte projecteurs surtension brouillard panne',
  brasier: 'canicule surtension canicule debris canicule adrenaline canicule debris canicule surtension debris canicule',
  givre: 'brouillard canicule renforts brouillard projecteurs champ panne brouillard surtension renforts debris panne',
  meute: 'alerte marche brouillard adrenaline renforts adrenaline sursaut renforts alerte projecteurs surtension renforts',
  celeste: 'brouillard brouillard sursaut projecteurs brouillard adrenaline panne projecteurs champ sursaut brouillard panne',
};
const hsEv = (f, k) => (HS_EV[f] || '').split(' ')[k] || undefined;
const HS = {
  foudre: {
    t: 'Plus vite que l’orage',
    intro: 'Le jour, Fulgur livre des colis à vélo dans tout Néo-Lutèce. La nuit, elle livre autre chose : des éclairs. Quelqu’un vole la foudre de la ville, centrale après centrale, et elle est la seule assez rapide pour suivre sa trace.',
    c: [
      { n: 'Livraison express', intro: 'Une commande arrive à minuit : un colis à livrer aux Docks, adresse inconnue. Dedans, une bobine qui crépite. Quelqu’un la veut. Beaucoup de monde la veut.' },
      { n: 'Le Réseau', intro: 'Les centrales marquées en rouge s’éteignent une à une. Quelqu’un vide la ville de sa foudre, et ce quelqu’un a des troupes.' },
      { n: 'L’Orage final', intro: 'La puce porte un nom : ORBIS, l’intelligence de la station qui tourne au-dessus de la ville. Elle aspire la foudre de Néo-Lutèce pour se recharger. Fulgur va devoir monter très haut.' },
    ],
    p: [
      hsP('casseur', 'acier', 'ruelle', 'Ruelle des Néons, minuit douze. Fulgur pédale, la bobine dans son sac. Un colosse barre la sortie.', '« Le colis. Pose-le et file. »', '« Désolée, c’est signature obligatoire. »', 'Le Casseur finit dans les poubelles. Fulgur repart sans même avoir posé un pied à terre.'),
      hsP('pyro', 'brasier', 'toits', 'Sur les toits, une odeur d’essence. Le Pyromane a vu la bobine briller.', '« Joli jouet. Il ferait de belles étincelles. »', '« Des étincelles, j’en fabrique toute seule. »', 'Le Pyromane rate son allumette, puis sa sortie. La bobine, elle, n’a pas une égratignure.'),
      hsP('merc', 'neon', 'pont', 'Le pont suspendu tangue. Capitaine Cordite attend au milieu, payé pour récupérer le colis.', '« On m’a payé pour ton sac. Pas pour toi. Ne m’oblige pas. »', '« Qui t’a payé ? »', 'Cordite lâche un nom avant de sauter dans le fleuve : Forge-Tonnerre. Une machine. Elle veut la bobine.'),
      hsP('forge', 'acier', 'centrale', 'La Centrale électrique ronronne trop fort. Forge-Tonnerre a branché ses câbles sur tout le quartier.', '« BOBINE DÉTECTÉE. ABSORPTION EN COURS. »', '« Tu veux du courant ? Je vais t’en donner. »', 'Forge-Tonnerre explose en une gerbe bleue. Dans ses circuits, Fulgur trouve une carte du réseau électrique : d’autres centrales sont marquées en rouge.'),
      hsP('soldat', 'acier', 'gare', 'Gare de triage. Des wagons de batteries pleines partent vers le nord, gardés par un Soldat Augmenté.', '« Livraison interdite. Demi-tour. »', '« Je ne fais jamais demi-tour. Je fais le tour. »', 'Le Soldat Augmenté reste planté sur les rails. Le convoi, lui, ne partira pas ce soir.'),
      hsP('jumelles', 'psy', 'metro', 'Dans le métro abandonné, deux silhouettes identiques gardent un transformateur volé.', '« Une livreuse ? On a commandé une pizza ? »', '« Non. Vous avez commandé des ennuis. »', 'Les Jumelles se renvoient la faute dans le noir. Fulgur rebranche le transformateur : une ligne de métro se rallume.'),
      hsP('executeur', 'givre', 'bunker', 'Le Bunker, sous la gare. L’Exécuteur protège l’entrée du centre de stockage.', '« Personne n’entre. Personne n’en sort. »', '« Moi, je passe en coup de vent. »', 'L’Exécuteur frappe toujours trop tard, là où Fulgur était une seconde plus tôt. La porte du bunker s’ouvre sur des milliers de batteries.'),
      hsP('v_refletf', 'foudre', 'labo', 'Au fond du bunker, un laboratoire. Devant les batteries volées, une silhouette en tenue de livreuse. La même que Fulgur.', '« Je suis toi. En plus rapide. »', '« Plus rapide, peut-être. Mais tu ne sais pas où tu vas. »', 'Le reflet éclate en mille morceaux d’éclair. Dans les débris, une puce gravée d’un nom : ORBIS.'),
      hsP('v_cosmonaute', 'givre', 'antenne', 'La Grande Antenne relie la ville à la station. Une cosmonaute perdue garde le faisceau qui monte vers le ciel.', '« Personne ne monte. Ordre d’ORBIS. »', '« Je ne demande pas la permission. Je livre. »', 'La Cosmonaute Perdue retrouve ses esprits et donne à Fulgur le code d’amarrage de la station.'),
      hsP('v_amiral', 'celeste', 'tempete', 'La station orbitale, dans une tempête magnétique. L’Amiral Nova commande les canons de défense, et tous visent Fulgur.', '« Feu à volonté ! »', '« Trop lent. Beaucoup trop lent. »', 'Les canons de l’Amiral se taisent un à un. Le couloir vers le cœur de la station est ouvert.'),
      hsP('v_echo', 'psy', 'labo', 'Dans les couloirs de la station, l’Écho copie chaque mouvement de Fulgur, avec une seconde d’avance.', '« Je répète tout ce que tu fais. En mieux. »', '« Alors suis-moi. Si tu peux. »', 'L’Écho s’essouffle à vouloir la suivre et s’effondre. Devant Fulgur, la salle des machines d’ORBIS.'),
      hsP('v_ia', 'neon', 'centrale', 'Au cœur de la station, ORBIS brille dans une batterie géante. Toute la foudre de la ville est là, enfermée.', '« Probabilité de ta défaite : 99,7 %. »', '« Tu ne sais pas calculer ma vitesse. »', 'La batterie éclate et la foudre redescend sur Néo-Lutèce comme un orage d’été. Les lumières se rallument, quartier après quartier.'),
    ],
    rw: ['arc', 'ohm', 'grappin', 'survolt', 'chaineeclair', 'flash', 'bobine', 'magnetar', 'tempete', 'tempestaire', 'zenith', 'tonnerre'],
    epi: 'Le lendemain matin, Fulgur livre ses colis comme d’habitude. Personne ne sait que la ville lui doit sa lumière. Elle préfère ça : on ne la ralentit pas avec des remerciements.',
  },
  acier: {
    t: 'Le mur des Docks',
    intro: 'Rempart a passé vingt ans à décharger des conteneurs sur les Docks de Fer. Aujourd’hui, ses anciens collègues disparaissent un à un et les quais se vident. Il a remis l’armure qu’il s’est forgée lui-même.',
    c: [
      { n: 'Les quais', intro: 'Les grues ne tournent plus. Le syndicat des dockers a reçu des menaces, et Rempart est le seul à ne pas avoir peur.' },
      { n: 'L’Architecte', intro: 'Quelqu’un veut transformer les Docks en usine, sans ouvriers libres. Rempart remonte la piste de l’Architecte, chantier après chantier.' },
      { n: 'La tour des Docks', intro: 'Le bureau est vide : l’Architecte a déjà lancé les travaux. Une tour pousse au milieu des Docks, et elle aspire l’Onde de toute la ville.' },
    ],
    p: [
      hsP('mechav', 'acier', 'gare', 'Gare de triage des Docks. Un Mécha-Vigile patrouille là où travaillaient les dockers.', '« ZONE PRIVÉE. TRAVAILLEURS NON AUTORISÉS. »', '« J’ai travaillé ici vingt ans. C’est toi qui n’es pas autorisé. »', 'Le Mécha-Vigile s’écroule, et Rempart le pousse dans le bassin. Un docker sort de sa cachette : « Ils ont emmené les autres à l’entrepôt 9. »'),
      hsP('casseur', 'meute', 'marche', 'Le marché couvert du port. Le Casseur fait payer aux marchands leur « protection ».', '« Tu paies comme les autres, le vieux. »', '« Moi, je protège gratuitement. »', 'Le Casseur repart sans un sou et avec un sacré mal de crâne. Les marchands applaudissent.'),
      hsP('baron', 'acier', 'raffinerie', 'La raffinerie en feu, au bout du quai. Baron Rouille surveille l’entrepôt 9.', '« Les dockers ? Ils travaillent pour moi, maintenant. Sans salaire. »', '« Plus pour longtemps. »', 'Baron Rouille s’enfuit en laissant ses clés. Dans l’entrepôt 9, les dockers sont enchaînés devant des machines.'),
      hsP('v_hydre', 'neon', 'labo', 'Au fond de l’entrepôt, une machine à plusieurs têtes fait travailler les dockers : l’Hydre Mécanique.', '« COUPE UNE TÊTE… DEUX REPOUSSENT. »', '« Alors je les couperai toutes en même temps. »', 'L’Hydre s’effondre, et les chaînes tombent avec elle. Les dockers sont libres. Sur la machine, une plaque : « Propriété de l’Architecte ».'),
      hsP('soldat', 'givre', 'bunker', 'Un bunker sous les quais, plein de plans de construction. Un Soldat Augmenté le garde.', '« Accès réservé au personnel du chantier. »', '« Je suis du chantier. J’y étais avant toi. »', 'Le Soldat Augmenté rend les armes. Les plans montrent une tour géante, à construire au milieu des Docks.'),
      hsP('champion', 'foudre', 'marche', 'Le Champion organise des parties truquées pour recruter des ouvriers de force.', '« Gagne, et tes amis sont libres. Perds, et tu travailles pour nous. »', '« Marché conclu. Prépare-toi à perdre. »', 'Le Champion perd son propre pari devant tout le monde. Les ouvriers recrutés de force rentrent chez eux.'),
      hsP('executeur', 'psy', 'pont', 'Sur le pont suspendu, l’Exécuteur menace de couper les câbles si Rempart avance.', '« Un pas de plus et le pont tombe. Avec toi dessus. »', '« Je tiendrai le pont. C’est mon métier. »', 'L’Exécuteur tranche les câbles, mais Rempart retient le pont jusqu’à ce que tout le monde soit passé. C’est l’Exécuteur qui tombe.'),
      hsP('v_refleta', 'acier', 'toits', 'Sur le toit du chantier, un reflet de Rempart attend. L’Architecte l’a fabriqué avec un éclat de miroir.', '« Rien ne passe. Pas même toi. »', '« Un mur sans personne derrière, ça ne protège rien. »', 'Le reflet se fissure de haut en bas et tombe en poussière. Derrière lui, la porte du bureau de l’Architecte est ouverte.'),
      hsP('v_contremaitre', 'neon', 'gare', 'Au pied de la tour, le Contremaître fait tourner les machines jour et nuit.', '« Cadence ! Plus vite ! »', '« Pause. Pour tout le monde. »', 'Le Contremaître appuie sur le bouton d’arrêt. Le chantier se tait pour la première fois depuis des semaines.'),
      hsP('v_pharaon', 'celeste', 'jardin', 'À mi-hauteur de la tour, un jardin suspendu. Le Pharaon d’Acier y attend : l’Architecte lui a promis l’éternité.', '« Agenouille-toi devant l’éternité. »', '« Je ne m’agenouille que pour soulever des charges. »', 'Le Pharaon d’Acier s’écroule dans les fleurs. Plus haut, l’Onde gronde.'),
      hsP('v_sentinelleonde', 'givre', 'antenne', 'L’antenne au sommet de la tour. La Sentinelle de l’Onde protège l’Architecte.', '« Accès refusé. »', '« J’ai porté plus lourd que toi. »', 'La Sentinelle s’écarte. Rempart monte les dernières marches.'),
      hsP('v_architecte', 'neon', 'centrale', 'Au sommet, l’Architecte regarde les Docks à ses pieds.', '« J’ai construit cette ville. Je peux la reconstruire comme je veux. »', '« Tu as dessiné les plans. Ce sont les dockers qui l’ont construite. »', 'La tour cesse de pomper l’Onde et s’éteint. L’Architecte s’enfuit par les toits, et ses plans s’envolent sur le port.'),
    ],
    rw: ['forgeron', 'riveteuse', 'aimantation', 'rivets', 'gilet', 'chasseurprime', 'titan', 'bastion', 'forteresse', 'generateur', 'atlas', 'airain'],
    epi: 'Les dockers démontent la tour poutre par poutre et s’en servent pour réparer les quais. Rempart reprend le travail le lundi suivant. Son armure reste accrochée au vestiaire, prête.',
  },
  psy: {
    t: 'La nuit des cauchemars',
    intro: 'Onirys est interne en psychiatrie à l’hôpital de Néo-Lutèce. Depuis une semaine, ses patients font tous le même cauchemar, et certains ne se réveillent plus. Elle seule peut entrer dans leurs rêves.',
    c: [
      { n: 'L’hôpital', intro: 'Le service de nuit est plein de dormeurs qui ne se réveillent pas. Onirys ferme les yeux et plonge dans le premier rêve.' },
      { n: 'L’usine à jouets', intro: 'Les somnifères, les rêves, les jouets : tout mène à une usine qui tourne la nuit, au bord de la ville. Onirys y va éveillée, cette fois.' },
      { n: 'Le rêve du musée', intro: 'Les derniers dormeurs rêvent tous du même endroit : un musée où les œuvres bougent la nuit. Onirys plonge une dernière fois, au plus profond.' },
    ],
    p: [
      hsP('syncope', 'neon', 'labo', 'Le laboratoire de l’hôpital. Docteur Syncope y prépare des somnifères bien trop forts.', '« Détendez-vous. Ça ne fera mal qu’un instant. »', '« Je connais les dosages, docteur. Les vôtres sont faux. »', 'Docteur Syncope s’endort sur sa propre seringue. Ses flacons portent tous la même étiquette : « Usine à jouets ».'),
      hsP('spectrec', 'psy', 'metro', 'Dans le rêve d’un patient, un métro roule sans fin. Le Spectre le conduit.', '« Tu dors déjà. Tu ne le sais pas encore. »', '« Je sais toujours quand je rêve. C’est mon métier. »', 'Le Spectre se dissout, le métro s’arrête, et le patient se réveille en sursaut dans son lit.'),
      hsP('marionnette', 'brasier', 'jardin', 'Un autre rêve : un jardin suspendu où les patients dansent, tirés par des fils.', '« Ils dansent si bien. Pourquoi les réveiller ? »', '« Parce qu’ils ont une vie à vivre. Sans fils. »', 'Les fils se rompent un à un. Dans le service, plusieurs patients ouvrent les yeux en même temps.'),
      hsP('v_croquemitaine', 'givre', 'bunker', 'Le rêve le plus profond : la chambre d’enfant d’une patiente. Sous le lit, quelque chose respire.', '« Je suis sous ton lit depuis toujours. »', '« Et moi, j’allume la lumière. »', 'Le Croque-Mitaine fond dans la lumière. Avant de disparaître, il murmure : « La Reine te trouvera. »'),
      hsP('v_poupee', 'meute', 'marche', 'Le marché couvert, où l’usine vend ses jouets. Une Poupée Mécanique fait l’article.', '« On joue ? On joue ? On joue ? »', '« D’accord. Mais avec mes règles. »', 'La Poupée Mécanique tourne sur elle-même et s’arrête. Dans son dos, une clé gravée : « Usine, porte 3 ».'),
      hsP('v_toxine', 'neon', 'raffinerie', 'Derrière l’usine, une raffinerie fabrique la peinture des jouets. Docteur Toxine y ajoute un ingrédient.', '« Une petite piqûre, et tout ira mieux. »', '« Je suis médecin aussi. Et ça, c’est un poison. »', 'Docteur Toxine renverse sa propre cuve. Onirys emporte un échantillon pour préparer l’antidote.'),
      hsP('v_contremaitre', 'acier', 'gare', 'La chaîne de montage, porte 3. Le Contremaître fait tourner les machines jour et nuit.', '« Cadence ! Plus vite ! »', '« Vos ouvriers ont besoin de sommeil. Vous aussi. »', 'Le Contremaître bâille, puis s’endort debout. La chaîne s’arrête.'),
      hsP('v_reine-cauchemar', 'psy', 'toits', 'Sur le toit de l’usine, sous la lune, la Reine des Cauchemars tisse les rêves de toute la ville.', '« Dors. Et ne te réveille jamais. »', '« Je suis la seule ici qui ne dort jamais. »', 'La Reine des Cauchemars se réveille en hurlant et s’enfuit. Mais une poignée de dormeurs ne se réveille toujours pas : quelque chose les retient plus loin.'),
      hsP('v_momie', 'givre', 'bunker', 'Les réserves du musée, dans le rêve. Une momie garde les rêveurs enroulés dans ses bandelettes.', '« Mmmh… trois mille ans à t’attendre. »', '« Désolée du retard. Il y avait du monde. »', 'La Momie se déroule bandelette par bandelette et libère trois rêveurs.'),
      hsP('v_mirage', 'foudre', 'tempete', 'Une salle du musée où rien ne tient en place. Mirage y change de forme à chaque pas.', '« Suis-je vraiment là ? »', '« Dans un rêve, rien n’est vrai. Sauf moi. »', 'Mirage s’efface. Au bout de la salle, un grand tableau ouvre ses portes.'),
      hsP('v_tableau', 'celeste', 'jardin', 'Le Tableau Vivant aspire les rêveurs dans son cadre, un par un.', '« Viens dans le cadre. Il y a de la place. »', '« Je préfère mon cadre à moi : la vraie vie. »', 'Le cadre se fend, et les rêveurs en tombent, un peu pâles. Il n’en reste qu’une : la plus vieille patiente de l’hôpital.'),
      hsP('entropie', 'neon', 'labo', 'Au fond du dernier rêve, ce n’est pas une patiente qui dort : c’est Entropie, cachée dans l’esprit d’une vieille dame pour reprendre des forces.', '« Tout s’éteint. Même les rêves. »', '« Les rêves, c’est moi qui m’en occupe. Sors de là. »', 'Entropie est chassée du rêve et se dissout au réveil. La vieille dame ouvre les yeux et demande un café.'),
    ],
    rw: ['migraine', 'troumemoire', 'mentaliste', 'ondechoc', 'labyrinthe', 'brumeuse', 'emprise', 'sibylle', 'tisseuse', 'morphee', 'psyche', 'neant'],
    epi: 'Au matin, tous les patients du service se réveillent. Onirys signe leurs sorties une à une, puis rentre dormir enfin. Sans rêve, pour une fois.',
  },
  neon: {
    t: 'En direct du Carré d’Or',
    intro: 'La Reine Néon dirige le Syndicat Néon et diffuse tout ce qu’elle fait en direct. Ce soir, quelqu’un a piraté sa chaîne pour montrer ses secrets à toute la ville. Personne ne vole la Reine. Personne.',
    c: [
      { n: 'Signal piraté', intro: 'L’émission pirate passe en boucle sur tous les écrans du Carré d’Or. La Reine remonte le signal, caméra à la main.' },
      { n: 'Le traître', intro: 'Quelqu’un du Syndicat a donné les codes. La Reine fait le ménage chez elle, néon après néon.' },
      { n: 'Plus haut', intro: 'L’acheteur des codes s’appelle ORBIS, l’intelligence de la station orbitale. Elle veut diffuser ses ordres sur tous les écrans de la ville.' },
    ],
    p: [
      hsP('v_ratking', 'meute', 'metro', 'Le signal passe par les égouts. Le Roi des Rats a vendu l’accès aux pirates.', '« Mes enfants ont faim. On leur a donné du fromage. »', '« Je vous offre mieux : de l’audience. Dégagez. »', 'Le Roi des Rats fuit avec ses enfants dans une canalisation. Les câbles pirates continuent vers les toits.'),
      hsP('pyro', 'brasier', 'toits', 'Sur les toits, le Pyromane brûle les antennes du Syndicat une à une.', '« Ta chaîne ? Elle part en fumée, ma belle. »', '« Souris, mon chou. Tu passes en direct. »', 'Le Pyromane s’enfuit sous les rires de vingt mille spectateurs. La Reine coupe le direct : un drone repart vers le centre.'),
      hsP('mechav', 'acier', 'ruelle', 'Le drone mène à la Ruelle des Néons. Un Mécha-Vigile y garde un camion-relais.', '« DIFFUSION NON AUTORISÉE. »', '« Tout est autorisé quand c’est moi qui diffuse. »', 'Le Mécha-Vigile s’éteint. Dans le camion-relais, le logo de l’émission pirate : deux visages identiques.'),
      hsP('jumelles', 'psy', 'marche', 'Marché couvert. Les Jumelles animent l’émission pirate devant une foule ravie.', '« À deux contre une, c’est tellement plus drôle. »', '« À deux contre une, ça me fait deux fois plus d’audience. »', 'Les Jumelles perdent en direct, sous leurs propres caméras. Elles avouent : quelqu’un leur a donné les codes du Syndicat.'),
      hsP('v_gardiennuit', 'givre', 'bunker', 'Le coffre du Syndicat, dans un vieux bunker. Le Gardien de Nuit refuse d’ouvrir.', '« Le coffre est fermé. Pour toujours. »', '« C’est mon coffre. Ouvre. »', 'Le Gardien de Nuit laisse tomber son trousseau. Dans le coffre, les codes manquent, mais un badge est resté : celui d’un soldat.'),
      hsP('soldat', 'acier', 'gare', 'Gare de triage. Le Soldat Augmenté qui a perdu son badge charge des caisses du Syndicat dans un train.', '« Ordre reçu. Ce train ne s’arrête pas. »', '« Ordre de qui ? »', 'Le Soldat Augmenté finit sur le quai. Dans le train, des œuvres d’art volées, toutes adressées à un musée.'),
      hsP('v_conservateur', 'celeste', 'jardin', 'Le jardin suspendu du musée. Le Conservateur y expose ce qu’il a volé au Syndicat.', '« Chaque reine mérite sa vitrine. »', '« Ma seule vitrine, c’est l’écran. »', 'Le Conservateur finit dans sa propre vitrine. Sur son bureau, une lettre signée : « La Corsaire ».'),
      hsP('v_corsaire', 'foudre', 'pont', 'Sur le pont suspendu au-dessus du port, la Corsaire attend, un sourire aux lèvres.', '« Tes codes valaient de l’or. Ton trône aussi. »', '« Tu veux ma couronne ? Viens la prendre. »', 'La Corsaire saute dans le fleuve et s’enfuit à la nage. Elle n’était qu’une voleuse : les codes ont été achetés par quelqu’un de bien plus haut placé.'),
      hsP('v_ia', 'neon', 'antenne', 'La Grande Antenne diffuse déjà la voix d’ORBIS sur tous les écrans.', '« Probabilité que la ville m’obéisse : 99,7 %. »', '« La ville n’obéit qu’à son émission préférée. La mienne. »', 'La Reine reprend l’antenne et lance son propre direct. ORBIS perd son public.'),
      hsP('v_hydre', 'acier', 'centrale', 'La Centrale électrique alimente l’antenne d’ORBIS. L’Hydre Mécanique la garde.', '« COUPE UNE TÊTE… DEUX REPOUSSENT. »', '« Je coupe le courant. Plus de têtes. »', 'L’Hydre s’éteint, faute de courant. Les écrans de la ville clignotent, puis affichent tous un nom : l’Architecte.'),
      hsP('v_architecte', 'psy', 'labo', 'Le laboratoire de l’Architecte, qui a construit ORBIS pour quelqu’un d’autre.', '« J’ai seulement dessiné les plans. Le commanditaire, c’est Oméga. »', '« Merci pour l’info. Je te garde pour la fin de l’émission. »', 'L’Architecte s’enfuit, mais le nom est lâché : Commissaire Oméga.'),
      hsP('omega', 'acier', 'toits', 'Sur le plus haut toit du Carré d’Or, Commissaire Oméga veut éteindre le Syndicat pour toujours.', '« Ta chaîne est finie. Ton Syndicat aussi. »', '« Le direct n’est jamais fini. Souriez, Commissaire. »', 'Commissaire Oméga perd en direct, devant toute la ville. Les écrans se rallument sur un seul visage : celui de la Reine.'),
    ],
    rw: ['glitch', 'coureuse', 'surtension', 'piratage', 'hologramme', 'cameleon', 'amplificateur', 'hacktiviste', 'fossoyeur', 'essaim', 'baronr', 'binaire'],
    epi: 'L’émission de la Reine bat tous les records d’audience. Le Syndicat Néon a retrouvé ses codes, et la Reine a gagné quelque chose de plus rare : des fans qui l’aiment pour de bon.',
  },
  brasier: {
    t: 'La braise qui ne s’éteint pas',
    intro: 'Cendra est pompière à la caserne du port. Elle a reçu l’Onde en plein incendie, et depuis, le feu lui obéit. Cette nuit, des incendies éclatent partout en même temps, et ce ne sont pas des accidents.',
    c: [
      { n: 'Feux de nuit', intro: 'Douze départs de feu en une heure. La caserne est débordée. Cendra prend sa hache et part seule vers le plus gros.' },
      { n: 'La piste du loup', intro: 'Le logo du loup mène hors de la ville, vers les forêts du nord. Là-bas, les incendies brûlent depuis des jours sans que personne ne vienne.' },
      { n: 'Le feu du ciel', intro: 'La plaque vient d’une capsule tombée du ciel. Des créatures de feu en sortent depuis des semaines. Cendra suit leurs traces jusqu’au point d’impact.' },
    ],
    p: [
      hsP('pyro', 'foudre', 'raffinerie', 'La raffinerie en feu. Le Pyromane danse au milieu des flammes.', '« Ça sent le roussi, non ? »', '« Ça sent la fin de ta soirée. »', 'Le Pyromane finit trempé au fond d’une cuve d’eau. Il crache un nom : « Fournaise paie bien. »'),
      hsP('fournaise', 'brasier', 'centrale', 'La Centrale électrique chauffe au rouge. Fournaise y garde les flammes vivantes.', '« Approche. Il fait si bon près du feu. »', '« Je connais le feu mieux que toi. Je sais aussi l’éteindre. »', 'Fournaise s’éteint dans un nuage de vapeur. Mais à l’autre bout de la ville, il gèle en plein été.'),
      hsP('frimas', 'givre', 'toits', 'Sur les toits, de la glace en plein été. Le Professeur Frimas gèle les bouches d’incendie.', '« Sans eau, tes pompiers ne peuvent rien. Le froid conserve tout. »', '« Le froid ? Moi, je réchauffe. »', 'Le Professeur Frimas reste pris dans sa propre glace. Les bouches d’incendie dégèlent : la caserne peut enfin travailler.'),
      hsP('duo', 'brasier', 'pont', 'Sur le pont suspendu, Braise & Bise attendent. Le chaud d’un côté, le froid de l’autre, et le pont fond au milieu.', '« Le chaud, le froid… et toi au milieu. »', '« Au milieu, c’est là que je travaille le mieux. »', 'Braise & Bise se neutralisent l’un l’autre et le pont tient bon. Sur leur camion, un logo : un loup.'),
      hsP('v_nomade', 'givre', 'tempete', 'À l’orée de la forêt, une tempête de cendres. La Nomade y guide les incendiaires.', '« Le feu ne pardonne pas. Moi non plus. »', '« Le feu, je lui parle. Il m’écoute. »', 'La Nomade disparaît dans la tempête. Le chemin de la forêt est ouvert.'),
      hsP('v_louvegarou', 'meute', 'jardin', 'Une clairière brûlée. Un Loup-Garou, fou de douleur, attaque tout ce qui bouge.', '« GRRRR… le feu… »', '« Je suis là pour l’éteindre. Laisse-moi passer. »', 'Le Loup-Garou se calme et s’enfuit : il avait seulement peur. Ceux qui ont allumé le feu sont plus loin.'),
      hsP('v_contremaitre', 'acier', 'gare', 'Une scierie illégale au fond des bois. Le Contremaître brûle la forêt pour faire de la place.', '« Cadence ! Ça brûlera plus vite ! »', '« Ça s’arrête maintenant. »', 'Le Contremaître coupe ses machines. Dans son bureau, un ordre de mission signé d’un nom que Cendra connaît bien : le sien.'),
      hsP('v_refletc', 'brasier', 'raffinerie', 'Au milieu de la forêt en feu, une femme en tenue de pompière attise les flammes. Elle a le visage de Cendra.', '« Ton feu est le mien. »', '« Mon feu protège. Le tien détruit. C’est toute la différence. »', 'Le reflet s’éteint en fumée grise, et les incendies de la forêt avec lui. Dans ses cendres, une plaque de métal venue de l’espace.'),
      hsP('v_xeno', 'neon', 'labo', 'Le cratère de la capsule. Xéno y nourrit des larves de feu.', '« Ssssh… ta planète brûle si bien. »', '« Pas tant que je suis là. »', 'Xéno remonte dans sa capsule et s’envole. Un signal reste allumé : il appelle la station orbitale.'),
      hsP('v_amiral', 'celeste', 'antenne', 'La Grande Antenne répond au signal. L’Amiral Nova prépare l’arrivée d’autres capsules.', '« Feu à volonté ! »', '« Le feu, c’est mon rayon. Pas le tien. »', 'L’Amiral Nova coupe le signal. Mais une dernière capsule est déjà en route, plus grosse que les autres.'),
      hsP('v_titanonde', 'meute', 'tempete', 'La dernière capsule s’ouvre sur un Titan de l’Onde, fait de magma.', '« JE SUIS LA COLÈRE DE LA VILLE. »', '« Moi, je suis sa caserne. »', 'Le Titan de l’Onde refroidit et se fige en statue de pierre. Derrière lui, une silhouette attend.'),
      hsP('v_forgeur', 'acier', 'centrale', 'Le Forgeur d’Âmes. C’est lui qui fabrique les créatures de feu, dans une forge reliée à l’Onde.', '« Chaque héros brisé me donne une nouvelle armure. »', '« Tu ne briseras personne ce soir. »', 'La forge du Forgeur d’Âmes s’éteint pour toujours. Cendra referme la porte et rentre à pied, en sifflant.'),
    ],
    rw: ['cocktail', 'flambeur', 'napalm', 'cendre', 'ameardente', 'firestorm', 'magma', 'pluiecendres', 'golem', 'solaris', 'phenix', 'volcanis'],
    epi: 'La caserne du port organise un repas pour Cendra. Elle s’endort avant le dessert. Cette nuit, aucune sirène ne sonne en ville.',
  },
  givre: {
    t: 'Le silence blanc',
    intro: 'Boréal est parti étudier la banquise avec cinq autres glaciologues. Il est revenu seul, avec l’Onde dans les veines. Aujourd’hui, la banquise descend vers la ville, et il veut savoir ce qui est arrivé à son équipe.',
    c: [
      { n: 'Le froid qui avance', intro: 'Le port gèle un peu plus chaque nuit. Boréal suit le froid jusqu’à sa source.' },
      { n: 'Sous la banquise', intro: 'Ses cinq collègues sont vivants, prisonniers de la glace, quelque part sous la banquise. Boréal descend, l’ours sur les talons.' },
      { n: 'L’hiver éternel', intro: 'Frimas n’était qu’un serviteur. Ce qu’il a libéré sous la glace avance seul vers Néo-Lutèce : un hiver qui ne veut plus finir.' },
    ],
    p: [
      hsP('frimas', 'givre', 'pont', 'Le pont suspendu est couvert de givre. Le Professeur Frimas, l’ancien chef de l’expédition, l’attend.', '« Boréal. Tu aurais dû rester là-haut, avec les autres. »', '« Où sont-ils, Professeur ? »', 'Le Professeur Frimas s’enfuit sur la glace sans répondre. Il a laissé tomber son carnet de bord.'),
      hsP('fournaise', 'brasier', 'centrale', 'Le carnet parle d’une chaudière géante dans la Centrale électrique. Fournaise la fait tourner à plein.', '« Le froid te va mal. Viens te réchauffer. »', '« Je n’ai plus jamais eu chaud depuis là-haut. »', 'Fournaise s’éteint. La chaudière servait à creuser la glace du nord : quelqu’un cherche quelque chose sous la banquise.'),
      hsP('v_braconnier', 'meute', 'jardin', 'Un jardin suspendu plein de cages. Le Braconnier y garde des animaux du grand nord.', '« Ces bêtes valent une fortune. »', '« Elles valent leur liberté. »', 'Le Braconnier s’enfuit. Boréal ouvre les cages : un ours blanc le suit, comme s’il le connaissait.'),
      hsP('v_scorpion', 'neon', 'labo', 'L’ours mène Boréal à un laboratoire de verre. Un Scorpion de Verre y garde des échantillons de glace.', '« Clic. Clic. Clic. »', '« Tu gardes la glace de mon équipe. Rends-la. »', 'Le Scorpion se fend en deux. Dans les échantillons, des voix : l’équipe de Boréal est vivante, prisonnière de la glace.'),
      hsP('soldat', 'acier', 'bunker', 'Un bunker creusé dans la glace. Un Soldat Augmenté garde l’entrée.', '« Zone d’extraction. Accès interdit. »', '« Ce que vous extrayez, ce sont mes amis. »', 'Le Soldat Augmenté gèle sur place. La porte du bunker cède.'),
      hsP('v_conservateur', 'celeste', 'marche', 'Une salle pleine de vitrines de glace. Le Conservateur y range tout ce qu’il trouve sous la banquise.', '« Une si belle collection. Il ne manque que toi. »', '« Ma place n’est pas dans une vitrine. »', 'Le Conservateur finit dans sa vitrine. Les blocs de glace de l’équipe ne sont pas là : on les a emportés plus bas.'),
      hsP('v_sentinelleonde', 'psy', 'metro', 'Un tunnel creusé vers le fond. La Sentinelle de l’Onde en garde l’accès.', '« Accès refusé. »', '« Je suis déjà venu ici. Je m’en souviens, maintenant. »', 'La Sentinelle s’écarte, et Boréal se souvient de tout : l’Onde jaillissant de la glace, et le Professeur Frimas qui l’a libérée.'),
      hsP('frimas', 'givre', 'tempete', 'Au fond du tunnel, une tempête de neige souterraine. Le Professeur Frimas garde les cinq blocs de glace.', '« Ils ont vu ce que j’ai fait. Le froid les conservera. Pour toujours. »', '« Le froid, c’est moi qui le commande maintenant. »', 'Le Professeur Frimas tombe, et Boréal brise la glace d’un seul geste. Ses cinq collègues respirent. Mais la banquise continue d’avancer vers la ville.'),
      hsP('v_cosmonaute', 'foudre', 'antenne', 'Sur la Grande Antenne, une cosmonaute perdue capte les ordres de l’hiver.', '« Houston ? Houston, le froid me parle. »', '« Ne l’écoute pas. Écoute-moi. »', 'La Cosmonaute Perdue coupe sa radio et retrouve ses esprits. Elle indique à Boréal où l’hiver frappera : la gare.'),
      hsP('v_roicrocs', 'meute', 'gare', 'La gare de triage, sous la neige. Le Roi des Crocs y mène une meute de loups affolés par le froid.', '« La meute a faim. Le froid la rend folle. »', '« Alors je ramène le printemps. Pousse-toi. »', 'Le Roi des Crocs baisse la tête et emmène ses loups vers le sud. La neige tombe plus fort.'),
      hsP('v_golemnuage', 'celeste', 'toits', 'Au-dessus des toits, un Golem de Nuées déverse la neige sur toute la ville.', '« … ORAGE … »', '« Plus de neige ce soir. »', 'Le Golem de Nuées se défait en averse. Il ne reste plus que l’hiver lui-même.'),
      hsP('hiver', 'givre', 'pont', 'Au milieu du port gelé, Hiver Éternel prend forme : un géant de glace qui veut figer la ville.', '« Après moi, plus rien ne bougera. »', '« Moi, je bouge encore. Et mes amis aussi. »', 'Hiver Éternel se fend et fond dans le port. Les bateaux se remettent à flotter, et les mouettes reviennent.'),
    ],
    rw: ['sentinellegel', 'grele', 'igloo', 'patineuse', 'blizzard', 'dameblanche', 'eredeglace', 'sorciereneige', 'reineglace', 'permafrost', 'hiverneur', 'zeroabs'],
    epi: 'Les six glaciologues repartent ensemble vers le nord, au printemps. Cette fois, Boréal a promis de revenir. L’ours blanc l’attend sur le quai.',
  },
  meute: {
    t: 'L’appel de la forêt',
    intro: 'Croc est garde forestière dans les bois au nord de Néo-Lutèce. Depuis que l’Onde a touché la forêt, les bêtes changent, et les braconniers arrivent. Croc parle aux loups. Ce soir, ils lui demandent de l’aide.',
    c: [
      { n: 'Les collets', intro: 'Des collets partout dans les bois. Des bêtes disparaissent chaque nuit. Croc suit les traces avec sa meute.' },
      { n: 'La ville des bêtes', intro: 'Les bêtes enlevées sont emmenées en ville, sous terre. Croc n’aime pas la ville. Elle y va quand même.' },
      { n: 'La grande migration', intro: 'Toutes les bêtes de la forêt doivent rentrer chez elles. Il faut traverser la ville en une nuit, et quelqu’un veut les en empêcher.' },
    ],
    p: [
      hsP('v_braconnier', 'acier', 'jardin', 'Une clairière couverte de pièges. Le Braconnier relève ses collets.', '« Belles bêtes. Elles feront de jolis trophées. »', '« Tu es sur mon territoire. Et sur le leur. »', 'Le Braconnier s’enfuit en laissant ses pièges. Croc libère un louveteau, qui ne la quitte plus.'),
      hsP('casseur', 'neon', 'marche', 'En ville, au marché couvert, le Casseur vend des peaux de bêtes de l’Onde.', '« T’achètes, ou tu dégages ? »', '« Ni l’un ni l’autre. Je confisque. »', 'Le Casseur repart sans sa marchandise. Les peaux portent toutes le même tampon : « Druidesse ».'),
      hsP('v_druidesse', 'psy', 'tempete', 'Au cœur de la forêt, une tempête de feuilles. La Druidesse Corrompue fait pousser des ronces partout.', '« La forêt t’avale. Ne résiste pas. »', '« La forêt me connaît. C’est toi qu’elle rejette. »', 'Les ronces lâchent prise, et la Druidesse s’endort au creux d’un chêne. Elle n’était pas méchante : l’Onde l’avait rendue folle.'),
      hsP('v_louvegarou', 'meute', 'pont', 'Sur le vieux pont de la rivière, un Loup-Garou garde le passage vers la ville.', '« GRRRR… la lune est pleine. »', '« Je sais. Moi aussi, je hurle. »', 'Le Loup-Garou reconnaît la voix de Croc et baisse les oreilles. Il fait partie de la meute, maintenant.'),
      hsP('v_ratking', 'meute', 'metro', 'Le métro abandonné grouille de rats. Leur roi garde les cages des bêtes enlevées.', '« Mes enfants ont faim. »', '« Les miens aussi. Mais eux ne mangent pas mes amis. »', 'Le Roi des Rats s’enfuit. Les cages sont vides : les bêtes ont été vendues à un laboratoire.'),
      hsP('v_toxine', 'neon', 'labo', 'Le laboratoire de Docteur Toxine. Les bêtes y reçoivent des piqûres d’Onde.', '« Une petite piqûre, et elles deviennent si fortes. »', '« Elles l’étaient déjà. »', 'Docteur Toxine renverse ses fioles. Les bêtes guérissent peu à peu. Une seule manque : la plus vieille louve de la forêt.'),
      hsP('v_traqueuse', 'foudre', 'ruelle', 'Dans la Ruelle des Néons, la Traqueuse emmène la vieille louve en laisse.', '« J’ai suivi ta trace depuis la forêt. »', '« Et moi, celle de ma louve. »', 'La Traqueuse lâche la laisse. La vieille louve lèche la main de Croc. Son collier porte un blason : une couronne de crocs.'),
      hsP('v_roicrocs', 'meute', 'gare', 'La gare de triage. Le Roi des Crocs veut emmener toutes les bêtes de la forêt pour bâtir son royaume.', '« La meute n’a qu’un roi. »', '« La meute n’a pas de roi. Elle a une famille. »', 'Le Roi des Crocs baisse la tête. Ses bêtes rejoignent celles de Croc, et la meute devient la plus grande de la région.'),
      hsP('v_nomade', 'givre', 'toits', 'La Nomade a promis de guider la migration à travers la ville. Elle compte la vendre.', '« Je connais le chemin. Pour un prix. »', '« La meute connaît son chemin. Merci quand même. »', 'La Nomade s’enfuit, et la meute trouve seule le chemin des toits.'),
      hsP('v_xeno', 'celeste', 'antenne', 'Sur la Grande Antenne, Xéno attend la migration avec une cage géante.', '« Ssssh… des bêtes de l’Onde. Délicieuses. »', '« Elles sont à la forêt. Pas à ton assiette. »', 'Xéno repart les mains vides. La meute traverse l’antenne sous la lune.'),
      hsP('v_titanonde', 'acier', 'centrale', 'La Centrale électrique, dernier obstacle avant la forêt. Un Titan de l’Onde barre le passage.', '« JE SUIS LA COLÈRE DE LA VILLE. »', '« Et moi, la patience de la forêt. »', 'Le Titan s’écroule. Au loin, les premiers arbres. Mais derrière la meute, un fusil se recharge.'),
      hsP('v_braconnier', 'brasier', 'jardin', 'Le Braconnier est revenu, avec une troupe de chasseurs. Cette fois, il veut toute la meute.', '« La plus belle chasse de ma vie. »', '« Ta dernière. »', 'Le Braconnier jette son fusil et s’enfuit pour de bon. La meute entre dans la forêt, et Croc ferme la marche.'),
    ],
    rw: ['odeursang', 'pistage', 'faucon', 'appelmeute', 'chamane', 'alpha', 'tigredents', 'lycan', 'chasseuse', 'mammouth', 'fenrir', 'behemoth'],
    epi: 'Les bois du nord ont retrouvé leurs loups, leurs ours et leurs renards. À l’entrée, Croc a planté une pancarte : « Chasse interdite. Signé : la meute. »',
  },
  celeste: {
    t: 'La lumière de garde',
    intro: 'Aurore est infirmière de nuit. Quand l’Onde l’a touchée, ses mains se sont mises à briller. Depuis, elle soigne ce que les médecins ne savent pas soigner. Ce soir, des malades arrivent, couverts d’une lumière noire.',
    c: [
      { n: 'Les urgences', intro: 'Les urgences débordent de malades à la peau sombre et froide. Aurore remonte la piste de cette lumière noire.' },
      { n: 'La Cité des Nuages', intro: 'Une ville flotte au-dessus de Néo-Lutèce. C’est de là que tombe la lumière noire. Aurore monte, une plume à la main.' },
      { n: 'La source', intro: 'Quelqu’un a empoisonné la lumière de l’Archonte et garde la source de la Cité. Aurore doit l’atteindre avant l’aube.' },
    ],
    p: [
      hsP('syncope', 'psy', 'labo', 'Le laboratoire de l’hôpital. Docteur Syncope a volé les réserves de médicaments.', '« Détendez-vous. Ça ne fera mal qu’un instant. »', '« Ces médicaments sont pour les malades. Rendez-les. »', 'Docteur Syncope rend les réserves en tremblant. Mais le vol n’explique pas tout : les malades continuent d’arriver.'),
      hsP('spectrec', 'givre', 'metro', 'Dans le métro, des malades marchent comme des somnambules. Le Spectre les guide vers les tunnels.', '« Ils dorment. Laisse-les dormir. »', '« Ils ont besoin de soins, pas de sommeil. »', 'Le Spectre s’efface. Les malades se réveillent et parlent tous de la même chose : une lumière noire tombée du ciel.'),
      hsP('v_inquisiteur', 'celeste', 'ruelle', 'Dans la Ruelle des Néons, l’Inquisiteur chasse les malades qu’il croit maudits.', '« La lumière juge. Et elle te condamne. »', '« La lumière soigne. Tu l’as oublié. »', 'L’Inquisiteur referme son livre et regarde ses mains. Elles tremblent : il est malade, lui aussi. Aurore le soigne.'),
      hsP('v_harpie', 'foudre', 'toits', 'Sur les toits, la Reine Harpie enlève les malades pour les emporter là-haut, dans les nuages.', '« De là-haut, tu es si petite. »', '« Et toi, si loin de tout. Redescends. »', 'La Reine Harpie tombe dans un nuage. Elle perd une plume blanche, chaude comme une veilleuse : elle vient de la Cité des Nuages.'),
      hsP('v_golemnuage', 'meute', 'tempete', 'Une tempête de nuages garde l’entrée de la Cité. Le Golem de Nuées en est le portier.', '« … ORAGE … »', '« Je viens soigner. Laisse-moi passer. »', 'Le Golem de Nuées s’écarte en une pluie douce. La Cité des Nuages brille devant Aurore.'),
      hsP('v_mirage', 'neon', 'jardin', 'Les jardins suspendus de la Cité. Mirage y cache les malades enlevés derrière des illusions.', '« Suis-je vraiment là ? »', '« Tes malades, eux, sont là. C’est tout ce qui compte. »', 'Mirage s’efface, et les malades enlevés apparaissent, endormis dans l’herbe. Aurore les soigne un par un.'),
      hsP('v_pharaon', 'acier', 'bunker', 'Sous la Cité, une crypte. Le Pharaon d’Acier y boit la lumière des malades pour vivre éternellement.', '« Agenouille-toi devant l’éternité. »', '« L’éternité, ce n’est pas une vie. »', 'Le Pharaon d’Acier s’écroule. La lumière volée retourne aux malades. Mais la lumière noire vient de plus haut.'),
      hsP('v_archonte', 'celeste', 'antenne', 'Au sommet de la Cité, l’Archonte Déchu. Sa lumière est devenue noire à force de juger.', '« J’ai été un héros. Regarde ce que la lumière m’a fait. »', '« Je regarde. Et je peux te soigner. »', 'Aurore pose les mains sur l’Archonte, et sa lumière redevient blanche. Il pleure : quelqu’un d’autre a empoisonné sa lumière.'),
      hsP('v_gardienne', 'psy', 'pont', 'Le pont de lumière qui mène à la source. La Gardienne des Clés le ferme.', '« Chaque pont est une épreuve. Celui-ci est le dernier pour toi. »', '« J’en traverse de plus durs chaque nuit. »', 'La Gardienne des Clés ouvre le pont. Au bout, deux silhouettes identiques.'),
      hsP('v_jumeaux', 'givre', 'jardin', 'Les Jumeaux de l’Onde gardent la source, chacun d’un côté.', '« Deux fois plus de pouvoir. Deux fois plus de douleur. »', '« Deux fois plus de soins, alors. »', 'Les Jumeaux se disputent et se séparent. La source brille juste derrière eux, mais elle a un écho.'),
      hsP('v_echo1', 'neon', 'tempete', 'Un Écho de l’Onde murmure à la source pour la noircir.', '« … tu entends ? C’est ton cœur qui bat moins vite. »', '« Il bat très bien. Je le vérifie chaque nuit. »', 'L’Écho se tait. La source se met à trembler : quelque chose en sort.'),
      hsP('v_entropie2', 'brasier', 'labo', 'De la source sort Entropie, revenue. C’était elle, la lumière noire : elle se nourrissait de la lumière de la Cité.', '« Tu croyais m’avoir vaincue ? Je suis revenue plus forte. »', '« Ma lumière, je la donne. Elle ne s’éteint jamais. »', 'Entropie se dissout dans la lumière de l’aube. La source redevient claire, et la Cité des Nuages brille au-dessus de la ville.'),
    ],
    rw: ['eaubenite', 'ange', 'gracedivine', 'pretresse', 'aube', 'sanctuaire', 'oracleaube', 'seraphin', 'jugement', 'lumiere', 'valkyrie', 'astreaube'],
    epi: 'La lumière noire ne tombe plus. Les urgences se vident, et Aurore finit sa garde au lever du soleil. Elle rentre chez elle et s’endort, les mains encore un peu brillantes.',
  },
};

/* ---------- Leçons ---------- */
const HS_LES_G = [   // chapitre 1 : les bases du mode Charge, les mêmes pour tous les récits
  'Un seul décompte, à la fin de la 6e manche : chaque accumulateur reçoit la force de tes héros qui l’atteignent. Seuls les héros encore sur le terrain à ce moment comptent.',
  'Regarde la portée (◆) : elle compte les cases jusqu’à un accumulateur. La case centrale atteint les deux accumulateurs dès la portée 2, et un héros qui atteint les deux compte sur les deux.',
  'L’énergie monte avec les manches : 1 à la première, jusqu’à 6. Un bon deck a des cartes de chaque coût, pour dépenser toute ton énergie à chaque manche.',
  'Les cartes du joueur qui mène se révèlent en premier ; celles de l’autre ensuite, et leurs effets d’Arrivée touchent ce qui vient d’être posé. Mener avant la dernière manche n’est pas toujours un avantage.',
];
const HS_LES_D = {   // chapitres 2 et 3, une partie sur deux : construire son deck et lire la partie
  5: 'Une recrue ne sert que dans ton deck de 14 cartes. Touche « Ajouter à mon deck » : elle prend la place d’une carte du même genre et d’un coût proche. Tu peux tout changer depuis l’écran Deck.',
  7: 'Chaque partie se joue sur un terrain, avec une règle pour les deux camps. Touche le numéro de manche, en haut au milieu, pour la relire avant de poser tes cartes.',
  9: 'Un sort d’attaque se pose dans le camp adverse, les autres dans le tien. Regarde son rayon (◎) : 1 vise un seul héros, 2 sa case et celles qui la touchent, L toute la ligne.',
  11: 'Chaque partie gagnée de ce récit se rejoue : moins de Volts, mais c’est le meilleur endroit pour essayer une nouvelle recrue.',
};
const HS_LES_F = {   // chapitres 2 et 3 : la faction du récit (parties 9 et 11)
  foudre: ['Un héros Mobile (flèche verte) se glisse sur une autre case une fois par manche : garde-en un pour rejoindre, à la dernière manche, l’accumulateur le plus faible.',
    'Ton bonus ne touche que tes 4 premiers héros : ne les garde pas pour la fin, pose-les dès les premières manches.'],
  acier: ['Un Bouclier empêche la prochaine destruction de ton héros par l’adversaire. Les malus passent : garde-le pour tes héros les plus forts.',
    'Ton premier héros de chaque manche arrive avec un Bouclier et +1 force : pose d’abord celui que tu veux protéger.'],
  psy: ['Un héros adverse renvoyé en main perd sa place et sa force : à la dernière manche, il ne compte plus du tout au décompte.',
    'Tu commences avec une carte de plus en main : tu as du choix dès la première manche, alors garde une réponse pour plus tard.'],
  neon: ['Voler de la charge retire des points à l’adversaire et t’en donne : l’écart se creuse des deux côtés à la fois.',
    'Le Silence retire à un héros ses effets et ses mots-clés : vise le héros adverse dont l’aura renforce les autres.'],
  brasier: ['Une Brûlure fait perdre 1 force à chaque fin de manche, puis une brûlure s’éteint : il faut l’entretenir. Brûle tôt, et souvent.',
    'Tes héros à 3 énergie ou plus arrivent avec +1 force : ton deck aime les manches 3 à 6. Garde des cartes chères pour la fin.'],
  givre: ['Un héros gelé ne gagne plus de force, et ses effets Fin de manche et Permanent sont bloqués : gèle d’abord celui qui renforce les autres.',
    'Tes accumulateurs commencent à 1 charge chacun : tu as un peu d’avance dès la première manche. Défends-la plutôt que de courir après.'],
  meute: ['Tes héros à 2 énergie ou moins arrivent avec +1 force : un deck plein de petits héros remplit vite le terrain.',
    'Avec beaucoup de petits héros, garde des cases libres pour la dernière manche : chaque héros posé là compte tout de suite au décompte.'],
  celeste: ['Un Soin retire Gel, Brûlure et Endormi : garde-le pour après l’attaque adverse.',
    'À la fin des manches 1, 3 et 5, ton héros le plus faible gagne +1 force : un petit héros posé tôt grandit tout seul.'],
};
function hsLesson(f, k) {
  if (k < 4) return HS_LES_G[k];
  if (HS_LES_D[k]) return HS_LES_D[k];
  if (k === 4) return `Bonus de ta faction (${FACTIONS[f].n}) : ${typeof CH_FB !== 'undefined' ? CH_FB[f] : ''}`;
  if (k === 6) return `Le jeu de ta faction : ${typeof CH_FSTYLE !== 'undefined' ? CH_FSTYLE[f] : ''}`;
  return (HS_LES_F[f] || [])[k === 8 ? 0 : 1] || '';
}

/* ---------- Progression et récompenses ---------- */
const hsOf = f => clamp((META.hs && META.hs[f]) | 0, 0, HS_N);
const hsSum = () => PLAYABLE.reduce((n, f) => n + (HS[f] ? hsOf(f) : 0), 0);
const hsVolts = k => 40 + 15 * k;
const hsReplay = k => 10 + 2 * k;
const hsBo = k => (k === HS_N - 1 ? 2 : k % 4 === 3 ? 1 : 0);
/* « d’Onirys », « de la Reine Néon », « de Fulgur » */
const deNom = n => /^[AEIOUYÉÈÂÎaeiouy]/.test(n) ? 'd’' + n : /^La /.test(n) ? 'de la ' + n.slice(3) : /^Le /.test(n) ? 'du ' + n.slice(3) : 'de ' + n;
/* « des Survoltés », « de la Garde d’Acier », « du Cercle Onirique », « de l’Ordre de l’Aube » */
const facDe = f => { const n = (FACTIONS[f] || {}).n || ''; return /^Les /.test(n) ? 'des ' + n.slice(4) : /^Le /.test(n) ? 'du ' + n.slice(3) : /^La /.test(n) ? 'de la ' + n.slice(3) : /^L[’']/.test(n) ? 'de l’' + n.slice(2) : 'de ' + n; };
/* Une carte que le joueur n'a pas encore : de la faction f, de la rareté demandée ou la plus proche, toujours la même pour une graine. */
function hsPickCard(f, rar, seed, ex) {
  const R = RAR_ORD.indexOf(rar), h = hashStr(String(seed || ''));
  const pool = Object.values(CARDS).filter(c => c.f === f && c.rar !== 'T' && !c.tok && !owned(c.id) && !(ex && ex.has(c.id)) && (typeof released !== 'function' || released(c)) && RAR_ORD.indexOf(c.rar) >= 0);
  if (!pool.length) return '';
  const d = c => Math.abs(RAR_ORD.indexOf(c.rar) - R) * 2 + (RAR_ORD.indexOf(c.rar) > R ? 1 : 0);   // à écart égal, la rareté plus basse d'abord
  const best = Math.min(...pool.map(d)), list = pool.filter(c => d(c) === best).sort((a, b) => (a.id < b.id ? -1 : 1));
  return list[h % list.length].id;
}
/* Les recrues des parties pas encore gagnées : la carte prévue ; si elle est déjà dans la collection, une autre de la même faction
   et de la même rareté, jamais celle d'une autre partie du récit. Résultat : { k: id }. */
function hsRecruits(f) {
  const H = HS[f], out = {}; if (!H) return out;
  const n = hsOf(f), taken = new Set();
  for (let k = n; k < HS_N; k++) { const id = H.rw[k]; if (CARDS[id] && !owned(id)) taken.add(id); }
  for (let k = n; k < HS_N; k++) {
    const id = H.rw[k]; if (!CARDS[id]) continue;
    if (!owned(id)) { out[k] = id; continue; }
    const alt = hsPickCard(CARDS[id].f === 'neutre' ? f : CARDS[id].f, CARDS[id].rar, 'hs-' + f + '-' + k, taken);
    out[k] = alt || id; if (alt) taken.add(alt);   // toute la faction déjà possédée : la carte prévue, en doublon
  }
  return out;
}
const hsRecruit = (f, k) => hsRecruits(f)[k] || '';
/* L'adversaire d'une partie : toujours le même deck (deck auto du palier, faction de la partie). */
function hsFoe(f, k) {
  const P = HS[f].p[k], T = DUEL_T[HS_TIER[k] - 1], of = P.of;
  let h = hashStr('hs-' + f + '-' + k) % 2147483646 + 1;
  const rnd = () => (h = (h * 16807) % 2147483647) / 2147483647;
  const pool = Object.keys(CARDS).filter(id => { const c = CARDS[id]; return c.rar !== 'T' && !c.season && !c.tok && (c.f === of || c.f === 'neutre') && (!c.ex || c.f === of) && RAR_ORD.indexOf(c.rar) <= RAR_ORD.indexOf(T.rar); });
  const deck = dkBuild(of, pool, { rnd, jit: 1.5 }).deck;
  const arts = Object.keys(ARTS).filter(x => x !== 'sablier');
  return { deck, art: T.art ? artAt(arts[h % arts.length], T.art) : '', ai: T.ai, lv: T.lv, a0: T.a0 || 0 };
}
/* Le récit à proposer : celui de la faction jouée s'il n'est pas fini, sinon le plus avancé des autres. */
function hsNext() {
  const ok = f => HS[f] && unlocked(f) && hsOf(f) < HS_N;
  if (ok(META.fac)) return { f: META.fac, k: hsOf(META.fac) };
  const f = PLAYABLE.filter(ok).sort((a, b) => hsOf(b) - hsOf(a))[0];
  return f ? { f, k: hsOf(f) } : null;
}
const hsKey = el => { const [f, k] = String(el.dataset.id || '').split(':'); return { f, k: +k }; };

/* ---------- Avant la partie : la scène ---------- */
ACT.hfight = el => {
  const { f, k } = hsKey(el), H = HS[f];
  if (!H || !(k >= 0 && k < HS_N)) return;
  if (!unlocked(f)) { toast(lockText(f)); return; }
  if (k > hsOf(f)) return;
  const P = H.p[k], foe = CHEFS[P.foe], me = CHEFS[FACTIONS[f].chef], F = hsFoe(f, k), T = DUEL_T[HS_TIER[k] - 1], ci = Math.floor(k / 4), C = H.c[ci];
  const done = k < hsOf(f), rid = done ? '' : hsRecruit(f, k), bo = done ? 0 : hsBo(k), terr = typeof CH_TERR !== 'undefined' && CH_TERR[P.terr];
  const tag = k === HS_N - 1 ? 'Final' : k % 4 === 3 ? 'Boss' : 'Partie ' + (k + 1);
  openModal(`${mhead(`${esc(me.n)} · ${tag}`)}
    ${k % 4 === 0 ? `<p class="narr hsn hsci"><b>Chapitre ${ci + 1} · ${C.n}.</b> ${C.intro}</p>` : ''}
    <p class="narr hsn">${P.pre}</p>
    <div class="comic hscene">
      <div class="cpanel"${tbg(P.terr)}><div class="cfig">${figure(foe.art)}</div><div class="cbub">${P.say}</div><span class="ccap low">${esc(foe.n)}</span></div>
      <div class="cpanel me"${tbg(P.terr)}><div class="cfig flip">${figure(me.art)}</div><div class="cbub">${P.me}</div><span class="ccap low">${esc(me.n)}</span></div>
    </div>
    <div class="sheet"><div class="sh-info">
      <p>Faction : <b>${FACTIONS[P.of].n}</b> · IA : <b>${T.ai === 1 ? 'prudente' : 'normale'}</b>${terr ? ` · Terrain : <b>${terr.n}</b>` : ''}${F.art ? ' · avec un artéfact' : ''}${T.a0 ? ` · ${T.a0} charge${T.a0 > 1 ? 's' : ''} d’avance sur chaque accumulateur` : ''}.</p>
      <div class="row"><span class="lbl">Ses cartes fortes</span>${soloTop(F.deck)}</div>
      <div class="row"><span class="lbl">${done ? 'Déjà gagnée' : 'À gagner'}</span>${done ? `<span>${hsReplay(k)} Volts</span>`
        : `${rid ? `<button class="pill" data-act="topzoom" data-id="${rid}" style="--tc:${FACTIONS[CARDS[rid].f].c}" title="Voir la carte">${owned(rid) ? 'Doublon' : 'Recrue'} : ${esc(CARDS[rid].name)}</button>` : ''}<span>${hsVolts(k)} Volts${bo ? ` · ${bo} booster${bo > 1 ? 's' : ''}` : ''}</span>`}</div>
      <p class="muted">Tu joues ${esc(me.n)}, avec ton deck ${facDe(f)}.</p>
      <button class="btn primary big" data-act="hgo" data-id="${f}:${k}">Jouer !</button>
    </div></div>`, true);
};
ACT.hgo = el => {
  const { f, k } = hsKey(el), H = HS[f];
  if (!H || !unlocked(f) || !(k >= 0 && k <= hsOf(f) && k < HS_N)) return;
  if (!deckOk(f)) { closeModal(); needDeck(f); go('deck', f); return; }
  const P = H.p[k], foe = CHEFS[P.foe], F = hsFoe(f, k), T = DUEL_T[HS_TIER[k] - 1];
  startBattle({
    mode: 'story', me: 0, terr: P.terr, ev: hsEv(f, k),
    info: { kind: 'story', hs: f, hk: k, fac: f, deck: deckOf(f).slice(), oppLv: T.lv, act: 1 + Math.floor(k / 4), title: foe.n + ' !', color: FACTIONS[f].c },
    sides: [mySide(f, false), { name: foe.n, chefId: P.foe, fac: P.of, ai: F.ai, deck: F.deck.slice(), art: F.art, a0: F.a0, lo: mkLoadout(F.deck, () => T.lv, null, false, aiItOf(T.lv, F.ai)) }],
  });
};

/* ---------- Après la partie (appelé par settle, battle.js) ---------- */
function hsSettle(r, win, info) {
  const f = info.hs, k = info.hk, H = HS[f], P = H && H.p[k];
  r.back = 'story';
  if (!P) { r.sub = 'Partie terminée.'; return; }
  const foe = CHEFS[P.foe];
  if (!win) { r.retry = f + ':' + k; r.ract = 'hfight'; r.sh = 5; r.sub = `${foe.n} tient bon. Regarde ses cartes fortes, glisse une recrue dans ton deck, puis retente ta chance.`; return; }
  if (k !== hsOf(f)) { r.sh = hsReplay(k); r.sub = P.end; return; }   // partie déjà gagnée (ou d'un autre appareil)
  const id = hsRecruit(f, k);   // avant d'avancer : la liste des recrues part de la partie en cours
  META.hs = META.hs && typeof META.hs === 'object' ? META.hs : {};
  META.hs[f] = k + 1;
  r.sh = hsVolts(k); r.bo = hsBo(k);
  if (id) { const dup = grant(id); r.cards = [id]; r.cardf = f; if (dup) r.cdup = 1; }
  r.sub = P.end;
  r.lesson = hsLesson(f, k);
  const who = deNom(CHEFS[FACTIONS[f].chef].n);
  if (k === HS_N - 1) {
    r.title = 'Récit terminé !';
    r.sub += ' ' + H.epi;
    r.unlock = `Le récit ${who} est terminé : 12 recrues gagnées.${hsNext() ? ' Un autre récit t’attend dans l’Histoire.' : ''}`;
    META.cnt.hsdone = (META.cnt.hsdone || 0) + 1;
  } else if (k % 4 === 3) r.unlock = `Chapitre ${(k + 1) / 4} terminé. Le récit ${who} continue : « ${H.c[(k + 1) / 4].n} ».`;
}
/* « Ajouter à mon deck » : la recrue prend la place d'une carte du même genre (héros ou sort), du coût le plus proche, la plus courante. */
ACT.hsadd = el => {
  const id = el.dataset.id, f = el.dataset.f, c = CARDS[id];
  if (!c || !owned(id) || !FACTIONS[f] || !unlocked(f) || !canDeck(id, f)) return;
  const d = deckOf(f).slice();
  if (d.includes(id)) { el.disabled = true; return; }
  const hero = c.type === 'hero', cost = chCard(id).cost, rk = x => RAR_ORD.indexOf(CARDS[x].rar);
  const cand = d.filter(x => CARDS[x] && (CARDS[x].type === 'hero') === hero);
  if (!cand.length) { toast('Pas de carte de ce genre à remplacer : modifie ton deck depuis l’écran Deck.'); return; }
  const out = cand.sort((a, b) => Math.abs(chCard(a).cost - cost) - Math.abs(chCard(b).cost - cost) || rk(a) - rk(b) || (chCard(a).f || 0) - (chCard(b).f || 0) || (a < b ? -1 : 1))[0];
  d[d.indexOf(out)] = id; META.decks[f] = d; save();
  SFX.play('click');
  toast(`${c.name} remplace ${CARDS[out].name} dans ton deck ${facDe(f)}.`);
  el.disabled = true; el.textContent = 'Dans ton deck ✓';
};

/* ---------- Campagne de Néo-Lutèce : une fin pour chaque partie ---------- */
const STORY_END = {
  s1: 'Le Casseur s’effondre sur une pile de caisses. Sur le quai, les dockers osent enfin relever la tête.',
  s2: 'Le Pyromane file en toussant dans sa propre fumée. Au bout du quai, une livreuse à vélo crépitante d’éclairs a tout vu : Fulgur veut en être.',
  s3: 'Le Mécha-Vigile s’écroule dans une gerbe d’étincelles. Un ancien docker en armure ramasse un boulon et sourit : Rempart se range à tes côtés.',
  s4: 'Baron Rouille s’écroule au pied de sa grue. Les Docks de Fer ne lui appartiennent plus : ils sont à ceux qui y travaillent.',
  s5: 'Capitaine Cordite range ses armes en grommelant que la paie ne couvre pas ça, et disparaît dans la foule du Carré d’Or.',
  s6: 'Docteur Syncope s’endort sur sa propre seringue. Une interne en blouse ramasse le flacon et l’examine : Onirys a de quoi soigner la ville, et elle te suit.',
  s7: 'Les Jumelles s’enfuient chacune de son côté en se rejetant la faute. Pour une fois, elles ne sont plus d’accord.',
  s8: 'Le direct coupe en pleine chute de la Reine Néon. Quand l’image revient, elle sourit à la caméra : « Joli spectacle. Mon Syndicat travaillera avec toi… pour l’instant. »',
  s9: 'Le Soldat Augmenté met un genou à terre, ses implants grésillent : « Ordre… annulé. » Plus personne ne garde l’escalier de la Tour Zéro.',
  s10: 'Le Spectre se dissipe comme un mauvais rêve au réveil. Toi, tu ne dors pas.',
  s11: 'La hache de l’Exécuteur tombe à côté de toi, pas sur toi. La sentence est cassée en appel.',
  s12: 'Entropie se dissipe. L’Onde retombe sur la ville comme une pluie tiède : Néo-Lutèce respire.',
  s13: 'Fournaise s’éteint dans un nuage de vapeur. Une pompière aux bras couverts de braises remonte son casque : Cendra rejoint ta lutte.',
  s14: 'Le Professeur Frimas reste pris dans son propre givre. Un glaciologue revenu seul du grand nord brise la glace d’un regard : Boréal sait d’où vient la faille, et il te suit.',
  s15: 'Braise & Bise se neutralisent l’un l’autre dans un grand nuage tiède. Le chaud et le froid sont enfin d’accord : ils ont perdu.',
  s16: 'La faille se referme dans un long craquement. Le port fume, puis se tait : le feu et le givre retournent dormir.',
  s17: 'Le Champion mord la poussière sous les huées. Dans les gradins, une garde forestière siffle ses loups : Croc a vu de quoi tu es capable, et la Meute te suit.',
  s18: 'Les fils de la Marionnettiste se rompent un à un. Tes héros dansent encore, mais sur leur propre musique.',
  s19: 'Forge-Tonnerre s’éteint dans un dernier sifflement. Une infirmière de nuit soigne les blessés du tournoi, une lueur dorée au bout des doigts : Aurore et l’Ordre de l’Aube se joignent à toi.',
  s20: 'Le piège d’Oméga se referme sur Oméga. Les héros réunis pour le tournoi repartent libres, et ils savent qui les a sauvés.',
  s21: 'Le Braconnier se prend les pieds dans son propre collet. Les bêtes de l’Onde regagnent les bois, sans un trophée de moins.',
  s22: 'Le Loup-Garou hurle une dernière fois, retombe à quatre pattes et file sous les arbres. Demain, la lune sera moins pleine.',
  s23: 'Les racines lâchent prise. La Druidesse Corrompue s’endort au creux d’un chêne, et la forêt reprend son souffle.',
  s24: 'Le Roi des Crocs baisse la tête. La meute n’a plus de roi : elle a une forêt à protéger.',
  s25: 'L’Inquisiteur referme son grand livre : ta page restera blanche. La lumière ne juge pas si vite, finalement.',
  s26: 'La Reine Harpie tombe en vrille jusqu’aux nuages d’en bas. Qui est petit, maintenant ?',
  s27: 'Le Golem de Nuées se défait en une averse tiède. Sur la Cité des Nuages, il fait enfin beau.',
  s28: 'L’Archonte Déchu pose ses armes : « Il y a longtemps, j’étais comme toi. » La Cité des Nuages redescend doucement vers la ville.',
  s29: 'Le Roi des Rats file dans une canalisation, suivi de ses enfants affamés. Ils trouveront à manger ailleurs.',
  s30: 'Docteur Toxine casse sa dernière fiole dans sa chute. L’antidote, cette fois, c’était toi.',
  s31: 'L’Égoutier te regarde remonter l’échelle sans y croire. Quelqu’un remonte, finalement.',
  s32: 'Plus aucune tête ne repousse : l’Hydre Mécanique fume au fond du laboratoire. Les égouts redeviennent des égouts.',
  s33: 'La Cosmonaute Perdue lâche sa radio. Houston ne répond toujours pas, mais toi, tu es là.',
  s34: 'Intelligence ORBIS recalcule, puis s’éteint. Probabilité de ta victoire : 100 %.',
  s35: 'Xéno recrache ta planète : décidément, elle a mauvais goût. La soucoupe file vers les étoiles.',
  s36: 'Les canons de l’Amiral Nova toussent et se taisent. La station reprend son orbite, sans menace pour la ville.',
  s37: 'La Nomade disparaît dans une tempête de sable vitrifié. Le désert ne pardonne pas, mais il laisse passer.',
  s38: 'Le Scorpion de Verre se fend d’un bout à l’autre. Clic… crac.',
  s39: 'Mirage tremble et s’efface. Rien n’était vrai, sauf ta victoire.',
  s40: 'Le Pharaon d’Acier s’agenouille enfin. L’éternité, c’était un peu long pour lui.',
  s41: 'Le Gardien de Nuit laisse tomber son trousseau. Le musée rouvre, au moins pour toi.',
  s42: 'La Momie se défait bandelette par bandelette. Trois mille ans d’attente, pour ça.',
  s43: 'Le Tableau Vivant se fige à nouveau dans son cadre. Les visiteurs disparus en sortent, un peu pâles.',
  s44: 'Le Conservateur finit dans sa propre vitrine. L’étiquette dit : « Vaincu par un héros. »',
  s45: 'Le Reflet de Fulgur éclate en mille morceaux. Plus rapide, peut-être. Plus malin, certainement pas.',
  s46: 'Le Reflet de Rempart se fissure : un mur sans personne derrière finit toujours par céder.',
  s47: 'Le Reflet de Cendra s’éteint en fumée grise. Le vrai feu, c’est celui qui protège.',
  s48: 'Le dernier miroir se brise sous tes pieds. Dans chaque éclat, il ne reste qu’un seul héros : toi.',
  s49: 'Le Contremaître appuie sur le bouton d’arrêt d’urgence, puis s’assoit. Pour la première fois depuis des mois, les machines se taisent.',
  s50: 'La Poupée Mécanique tourne encore un peu sur elle-même, puis s’arrête. Elle ne veut plus jouer.',
  s51: 'Le Croque-Mitaine retourne sous son lit et n’en ressort plus. Ce soir, la ville dort la lumière éteinte.',
  s52: 'La Reine des Cauchemars se réveille en sursaut et s’enfuit. L’usine ne fabrique plus que de vrais jouets.',
  s53: 'La Sentinelle de l’Onde s’écarte : « Accès… autorisé. » L’escalier de la tour t’attend.',
  s54: 'Les Jumeaux de l’Onde se rejettent la faute. Deux fois plus de pouvoir, deux fois plus de disputes.',
  s55: 'La Gardienne des Clés te tend son trousseau sans un mot. L’étage du dessus est le dernier.',
  s56: 'L’Architecte regarde sa ville par la fenêtre. Ses plans ne prévoyaient pas quelqu’un comme toi.',
  s57: 'L’Écho de l’Onde se tait. Ton cœur bat toujours, plus fort que jamais.',
  s58: 'Le Titan de l’Onde s’écroule dans un grondement. La colère de la ville retombe : elle avait seulement besoin de héros.',
  s59: 'Entropie Renaissante se dissout une seconde fois. Elle ne reviendra pas plus forte : elle ne reviendra pas.',
  s60: 'L’Onde se disperse en milliers d’étincelles qui retombent sur la ville. Le pouvoir que tu portes reste à toi.',
  s61: 'L’Écho répète ta victoire, puis se tait. Certaines choses ne se copient pas.',
  s62: 'La Traqueuse perd ta trace pour de bon. Elle repart vers la forêt, bredouille.',
  s63: 'L’armure du Forgeur d’Âmes tombe en morceaux. Aucun héros brisé ce soir : la forge s’éteint.',
  s64: 'Les pages de l’Archiviste s’envolent. Ta défaite n’était qu’un brouillon : c’est ta victoire qui est écrite.',
  s65: 'La Corsaire largue les amarres et s’enfuit au large. Le rivage n’est plus à elle.',
  s66: 'Le Colosse de Sel se dissout dans l’écume. La falaise, c’était toi.',
  s67: 'Le chant de la Sirène Noire se brise. Tu te souviens très bien de qui tu es.',
  s68: 'La lumière du phare s’éteint. Les Échos se dispersent en mer, et Néo-Lutèce s’endort enfin, protégée.',
};
/* Boss de la campagne battu pour la première fois : une carte de la faction jouée, plus rare au fil des chapitres. */
const storyBossCard = (s, f) => (FACTIONS[f] ? hsPickCard(f, s.ch <= 4 ? 'R' : s.ch <= 10 ? 'E' : 'L', 'boss-' + s.id) : '');

/* ---------- Écran Histoire : les récits des héros, puis la campagne de Néo-Lutèce ---------- */
let STTAB = '', HSF = '', HSCH = -1, HSCK = '';
const SCR_NEO = SCR.story;
ACT.sttab = el => { STTAB = el.dataset.f === 'neo' ? 'neo' : 'hs'; SFX.play('click'); draw(); };
ACT.hsel = el => { if (!HS[el.dataset.f]) return; HSF = el.dataset.f; HSCH = -1; SFX.play('click'); draw(); };
ACT.hsch = el => { HSCH = clamp(+el.dataset.f || 0, 0, 2); SFX.play('click'); draw(); };
ACT.hsgo = el => { STTAB = 'hs'; if (HS[el.dataset.f]) HSF = el.dataset.f; HSCH = -1; go('story'); };
ACT.hsneo = () => { STTAB = 'neo'; go('story'); };
SCR.story = (el, arg) => {
  if (!STTAB) STTAB = META.done.s1 ? 'hs' : 'neo';   // une nouvelle recrue commence par la campagne (elle débloque les factions)
  const top = `<div class="filters sttop">${[['hs', 'Récits des héros'], ['neo', 'Néo-Lutèce']].map(([k, n]) => `<button class="pill${STTAB === k ? ' on' : ''}" data-act="sttab" data-f="${k}">${n}</button>`).join('')}</div>`;
  if (STTAB === 'neo') { SCR_NEO(el, arg); const pg = el.querySelector('.page'); if (pg) pg.insertAdjacentHTML('afterbegin', top); return; }
  if (!HS[HSF]) HSF = HS[META.fac] && unlocked(META.fac) ? META.fac : (facs().find(f => HS[f]) || 'foudre');
  const f = HSF, H = HS[f], F = FACTIONS[f], me = CHEFS[F.chef], n = hsOf(f), open = unlocked(f);
  const ck = f + ':' + n; if (HSCK !== ck) { HSCK = ck; HSCH = -1; }
  const ci = HSCH >= 0 && HSCH * 4 <= n ? HSCH : Math.min(2, Math.floor(Math.min(n, HS_N - 1) / 4)), C = H.c[ci], RW = hsRecruits(f);
  const heroes = PLAYABLE.filter(x => HS[x]).map(x => { const u = unlocked(x), m = hsOf(x);
    return `<button class="hsh${x === f ? ' on' : ''}${u ? '' : ' lock'}" data-act="hsel" data-f="${x}" style="--hc:${FACTIONS[x].c}" title="${esc(CHEFS[FACTIONS[x].chef].n)} · ${esc(HS[x].t)}">${avatarHTML(FACTIONS[x].chef, 'hs-av')}<small>${u ? (m >= HS_N ? '✓' : m + '/' + HS_N) : icon('lock')}</small></button>`; }).join('');
  const chs = H.c.map((c, i) => `<button class="pill${i === ci ? ' on' : ''}" data-act="hsch" data-f="${i}"${i * 4 <= n ? '' : ' disabled'} title="${esc(c.n)}">Chapitre ${i + 1}${n >= (i + 1) * 4 ? ' ✓' : ''}</button>`).join('');
  const nodes = [0, 1, 2, 3].map(j => {
    const k = ci * 4 + j, P = H.p[k], foe = CHEFS[P.foe], st = k < n ? 'past' : k === n && open ? 'now' : 'next', rid = RW[k] || '';
    return `<div class="case ${st}"><span class="case-n">${k === HS_N - 1 ? 'Final' : j === 3 ? 'Boss' : 'Partie ' + (k + 1)}</span>
      <button class="node${j === 3 ? ' node-boss' : ''}" data-act="hfight" data-id="${f}:${k}"${st === 'next' ? ' disabled' : ''}><span class="nface">${figure(foe.art)}</span><span>${foe.n}${k < n ? ' ✓' : ''}</span></button>
      <span class="case-rw">${k < n ? 'Gagnée · à rejouer' : rid ? (owned(rid) ? 'Doublon : ' : 'Recrue : ') + esc(CARDS[rid].name) : ''}</span></div>`;
  }).join('');
  el.innerHTML = `<div class="page">${top}
    <div class="hsheroes">${heroes}</div>
    <div class="panel hsbox" style="--hc:${F.c}">
      <div class="hshead">${avatarHTML(F.chef, 'hs-big')}<div><h2 class="caption">${esc(me.n)} · ${H.t}</h2><p class="narr hsn">${H.intro}</p></div></div>
      ${open ? '' : `<p class="hslock">${icon('lock')} ${lockText(f)}</p>`}
      <div class="filters hschs">${chs}</div>
      <h3 class="hsct">Chapitre ${ci + 1} · ${C.n}</h3><p class="narr hsn">${C.intro}</p>
      <div class="strip">${nodes}</div>
      ${n >= HS_N ? `<div class="hsepi"><b>Épilogue</b><p>${H.epi}</p></div>` : `<p class="muted center">Chaque victoire te fait gagner une carte ${facDe(f)} : ${HS_N} recrues en tout, jusqu’à une carte mythique.</p>`}
    </div>
  </div>`;
  const row = el.querySelector('.hsheroes'), on = row && row.querySelector('.hsh.on');   // le héros choisi reste visible sur un petit écran
  if (on) row.scrollLeft = Math.max(0, on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2);
};
