'use strict';
/* ============ Pouvoirs : Le Front Polaire (givre) et Mercenaires \& gadgets (neutre) ============
   Même format que powers.js (heroPower). Chargé juste après powers.js : l’ordre des fichiers fixe les identifiants des pouvoirs actifs. */

/* ---------- Le Front Polaire ----------
   Le froid qui fige, l’Armure qui s’épaissit, la patience. Leurs pouvoirs Gèlent, profitent des héros Gelés
   (éclats, engelures, stats en baisse) et tiennent la ligne. Un seul statut négatif à la fois : le Gel remplace Brûlure, Tourment et Brisé. */
/* Voisins d’un héros, même s’il vient de tomber sous le coup (G.near ne voit que les vivants) : l’avalanche continue sur les autres. */
const pgNear = x => (alive(x) ? G.near(x) : B.grid ? B.p[x.own].board.filter(o => o !== x && alive(o) && adj(o, x)) : []);
heroPower('flocon', {
  pp: 'little girl blowing on her open palm, a swirl of glittering snowflakes flying out and freezing an enemy inside a block of ice',
  n: 'Premier flocon',
  bio: 'Petite fille du quartier des Buttes, elle a vu tomber la première neige de l’Onde en plein mois d’août. Depuis, il neige partout où elle passe, et même les plus grands se figent sur place.',
  txt: (k, t) => `Entrée : Gèle le héros adverse le plus fort (${t >= 1 ? '2 tours' : '1 tour'})${t >= 2 ? ` et lui inflige ${k(6)} dégâts Givre` : ''}.${t >= 3 ? ' Gèle aussi un autre héros au hasard.' : ''}`,
  up: ['Gel de 2 tours', 'Le héros gelé subit des dégâts Givre', 'Gèle aussi un deuxième héros'],
  on: {
    enter: (G, u) => {
      const T = pwT(u), f = G.foes(u.own), s = strongest(f);
      if (!s) return;
      G.frz(s, T >= 1 ? 2 : 1); if (T >= 2) G.hurt(s, G.sc(u, 6), 'givre');
      if (T >= 3) { const o = G.rnd(f.filter(x => x !== s && alive(x))); if (o) G.frz(o, 1); }
    },
  },
});
heroPower('lutin', {
  pp: 'mischievous ice elf with a pointed hat pulling glowing wrapped presents out of a frosty sack, snowflakes swirling around him',
  n: 'Hotte givrée',
  bio: 'Il emballait des cadeaux dans l’entrepôt frigorifique du port quand l’Onde l’a gelé sur place. Il en est ressorti petit, malin et pointu, avec une hotte qui ne se vide jamais.',
  txt: (k, t) => `Entrée : piochez ${t >= 3 ? '2 cartes' : '1 carte'}${t >= 2 ? ', +1 Énergie' : ''}${t >= 1 ? ', un héros adverse au hasard est Gelé (1 tour)' : ''}. Dernier mot : piochez 1 carte.`,
  up: ['Entrée : gèle un héros adverse au hasard', '+1 Énergie à son arrivée', 'Piochez 2 cartes à son arrivée'],
  on: {
    enter: (G, u) => {
      const T = pwT(u); G.draw(u.own, T >= 3 ? 2 : 1); if (T >= 2) G.energy(u.own, 1);
      if (T >= 1) { const f = G.rnd(G.foes(u.own)); if (f) G.frz(f, 1); }
    },
    death: (G, u) => G.draw(u.own, 1),
  },
});
heroPower('bucheron', {
  pp: 'burly lumberjack swinging a huge axe down onto an enemy trapped in ice, the ice block shattering into flying shards',
  n: 'Fendre la glace',
  bio: 'Bûcheron des forêts du Nord, il a vu l’Onde figer les arbres en statues de glace. Il a gardé sa hache, et l’habitude de fendre tout ce qui est gelé.',
  txt: (k, t) => `Coup de hache : contre un héros Gelé, ×1,5 et Armure brisée, puis il dégèle.${t >= 1 ? ` Arrive avec ${k(8)} Armure.` : ''}${t >= 2 ? ` Frappe : +${k(4)} Armure.` : ''}${t >= 3 ? ' Sans riposte.' : ''}`,
  up: ['Arrive avec de l’Armure', 'Chaque frappe lui donne de l’Armure', 'Le coup de hache ne subit pas de riposte'],
  on: {
    dmul: (u, m, t) => (m.pw && t.frz > 0 ? 1.5 : 1),
    enter: (G, u) => { if (pwT(u) >= 1) G.ar(u, G.sc(u, 8)); },
    hit: (G, u) => { if (pwT(u) >= 2) G.ar(u, G.sc(u, 4)); },
  },
  act: {
    k: 'm', c: 1, p: 10, pre: 1, norip: u => pwT(u) >= 3,
    fx: (G, u, x) => { if (!x.isChef && x.frz && x.ar) { x.ar = 0; ev('txt', x.uid, 'Armure fendue', 'deb'); } },   // avant le coup : le froid rend l’Armure cassante
    post: (G, u, t) => { if (t && !t.isChef && alive(t) && t.frz) { t.frz = 0; ev('txt', t.uid, 'Éclats de glace !', 'deb'); } },
    aiv: (G, u, t) => (t && !t.isChef && t.frz ? 4 + (t.ar || 0) * 0.8 : -4),
  },
});
heroPower('glaconfarceur', {
  pp: 'cheeky ice-cube drone tossing a snowball with a little robotic arm, a frozen splash hitting a surprised hero',
  n: 'Farce glacée',
  bio: 'Un drone de livraison de glaçons, détraqué par l’Onde. Il s’est découvert un humour de congélateur : il gèle n’importe qui, ami ou ennemi, juste pour voir sa tête.',
  txt: (k, t) => `Fin de tour : Gèle au hasard ${t >= 3 ? '2 héros adverses' : t >= 1 ? 'un héros adverse' : 'un autre héros, allié ou adverse'} (1 tour)${t >= 2 ? `, avec ${k(6)} dégâts Givre` : ''}.`,
  up: ['Ne gèle plus que des héros adverses', 'Le héros gelé subit des dégâts Givre', 'Gèle 2 héros adverses'],
  on: {
    end: (G, u) => {
      const T = pwT(u), pool = T >= 1 ? G.foes(u.own) : G.all().filter(x => x !== u);
      shuffle(pool).slice(0, T >= 3 ? 2 : 1).forEach(x => { ev('txt', u.uid, 'Surprise !', 'buff'); G.frz(x, 1); if (T >= 2) G.hurt(x, G.sc(u, 6), 'givre'); });
    },
  },
});
heroPower('lamegivre', {
  pp: 'slender swordswoman lunging with a blade of pure ice, frost spreading up the arm of her opponent',
  n: 'Morsure du froid',
  bio: 'Escrimeuse de haut niveau, elle s’entraînait dans une salle glacée quand l’Onde a changé son épée en lame de givre. Chaque touche engourdit un peu plus le bras adverse.',
  txt: (k, t) => `Frappe : la cible perd ${k(5)} Armure et ${k(2)} ATQ${t >= 1 ? ` et ${k(2)} TIR` : ''}${t >= 2 ? ', le double si elle est Gelée' : ''}.${t >= 3 ? ' Puis elle est Gelée (1 tour).' : ''}`,
  up: ['La cible perd aussi du TIR', 'Le double contre un héros Gelé', 'La cible est Gelée'],
  on: {
    hit: (G, u, t) => {
      if (!t || t.isChef || !alive(t)) return;
      const T = pwT(u), x2 = T >= 2 && t.frz ? 2 : 1, n = G.sc(u, 2) * x2, a = Math.min(t.ar || 0, G.sc(u, 5) * x2);
      t.ar -= a; t.atq = Math.max(1, t.atq - n); if (T >= 1) t.tir = Math.max(1, t.tir - n);
      ev('txt', t.uid, `${a ? `−${a} Armure ` : ''}−${n} ATQ${T >= 1 ? ` −${n} TIR` : ''}`, 'deb');
      if (T >= 3) G.frz(t, 1);
    },
  },
});
heroPower('patineuse', {
  pp: 'short-track speed skater gliding low through a tight turn, her blade carving a trail of ice that freezes the enemy she slams into',
  n: 'Glissade',
  bio: 'Patineuse de vitesse sur piste courte, elle bouclait un tour record quand l’Onde l’a traversée. Elle trace sa propre piste de glace, jusqu’au cœur des lignes adverses.',
  txt: (k, t) => `Glisse jusqu’à n’importe quel héros adverse, le frappe${t >= 3 ? ' deux fois' : ''} et le Gèle (1 tour).${t >= 1 ? ' Sans riposte.' : ''}${t >= 2 ? ' Ses voisins sont Gelés aussi.' : ''}`,
  up: ['La glissade ne subit pas de riposte', 'Gèle aussi les voisins de la cible', 'Frappe deux fois'],
  act: {
    k: 'm', c: 3, p: 6, leap: 1, norip: u => pwT(u) >= 1, hits: T => (T >= 3 ? 2 : 1),
    fx: (G, u, x) => { if (x.isChef) return; const T = pwT(u); if (alive(x)) G.frz(x, 1); if (T >= 2) pgNear(x).forEach(n => G.frz(n, 1)); },
    aiv: (G, u, t) => (t && !t.isChef ? (t.frz ? 0 : tval(t) * 0.3) + (pwT(u) >= 2 ? G.near(t).filter(n => !n.frz).length * 2 : 0) : 0),
  },
});
heroPower('sentinellegel', {
  pp: 'hooded frost sentinel standing guard behind an ice shield, an attacker freezing solid the instant his fist touches her armor',
  n: 'Givre mordant',
  bio: 'Garde-frontière dans le Grand Nord avant l’Onde, elle en a rapporté le froid. Celui qui ose la frapper sent le givre lui remonter le long du bras.',
  txt: (k, t) => `Qui la frappe en mêlée${t >= 2 ? ' ou à distance' : ''} est Gelé (1 tour)${t >= 3 ? ` et subit ${k(5)} dégâts Givre` : ''}.${t >= 1 ? ` Chaque coup subi : +${k(3)} Armure.` : ''}`,
  up: ['Chaque coup subi lui donne de l’Armure', 'Les tireurs aussi sont Gelés', 'L’attaquant subit des dégâts Givre'],
  on: {
    struck: (G, x, u, m) => {
      const T = pwT(x);
      if (T >= 1 && alive(x)) G.ar(x, G.sc(x, 3));
      if (!(m.k === 'm' || (T >= 2 && m.k === 'd')) || !alive(u)) return;
      G.frz(u, 1); if (T >= 3) G.hurt(u, G.sc(x, 5), 'givre');
    },
  },
});
heroPower('brisegivre', {
  pp: 'armored icebreaker hero with a steel prow on his chest, exhaling a freezing wind that numbs the hands of his enemies',
  n: 'Vent glacial',
  bio: 'Ancien marin d’un brise-glace, il ouvrait les chenaux gelés de la Seine pendant l’hiver de l’Onde. Le vent glacial qu’il traîne engourdit les bras de ceux qui l’approchent.',
  txt: (k, t) => `Tant qu’il est en jeu, les héros adverses ont −${k(3)} ATQ${t >= 2 ? ` et −${k(3)} TIR` : ''}.${t >= 1 ? ` Arrive avec ${k(10)} Armure.` : ''}${t >= 3 ? ` Qui le frappe en mêlée perd ${k(2)} ATQ.` : ''}`,
  up: ['Arrive avec de l’Armure', 'Les héros adverses perdent aussi du TIR', 'Qui le frappe en mêlée perd de l’ATQ'],
  on: {
    aura: (key, lv) => (key === 'fatq' || (key === 'ftir' && ptier(lv) >= 2) ? -3 : 0),
    enter: (G, u) => { if (pwT(u) >= 1) G.ar(u, G.sc(u, 10)); },
    struck: (G, x, u, m) => { if (pwT(x) >= 3 && m.k === 'm' && alive(u)) { const n = G.sc(x, 2); u.atq = Math.max(1, u.atq - n); ev('txt', u.uid, `−${n} ATQ`, 'deb'); } },
  },
});
heroPower('glacier', {
  pp: 'giant hero made of blue glacier ice, growing taller and thicker as frost crystals pile up on his shoulders, sheltering his allies',
  n: 'Glacier éternel',
  bio: 'Gardien du refuge du col des Glaces, il s’est endormi dans la tempête de l’Onde et s’est réveillé glacier. Il avance lentement, mais chaque nuit il grandit encore.',
  txt: (k, t) => `Fin de tour : +${k(4)} PV max${t >= 1 ? ` et +${k(3)} Armure` : ''}.${t >= 2 ? ` Ses voisins gagnent ${k(3)} Armure.` : ''}${t >= 3 ? ' Dernier mot : Gèle tous les héros adverses (1 tour).' : ''}`,
  up: ['Gagne aussi de l’Armure', 'Ses voisins gagnent de l’Armure', 'Dernier mot : gèle tous les héros adverses'],
  on: {
    end: (G, u) => { const T = pwT(u); G.hpmax(u, G.sc(u, 4)); if (T >= 1) G.ar(u, G.sc(u, 3)); if (T >= 2) mates(u).forEach(o => G.ar(o, G.sc(u, 3))); },
    death: (G, u) => { if (pwT(u) >= 3) G.foes(u.own).forEach(f => G.frz(f, 1)); },
  },
});
heroPower('coeurgivre', {
  pp: 'pale singer blowing a kiss that turns into a stream of frost, heart-shaped ice crystals freezing her target',
  n: 'Baiser glacé',
  bio: 'Chanteuse de cabaret aux Nuits Blanches, elle a reçu l’Onde en plein refrain. Son baiser est devenu un souffle polaire : ceux qu’elle embrasse restent figés, le cœur pris dans la glace.',
  txt: (k, t) => `Tir qui Gèle la cible (2 tours)${t >= 1 ? ' et ses voisins (1 tour)' : ''}. ${t >= 2 ? 'La cible est aussi Sonnée.' : 'Déjà Gelée, elle est Sonnée.'}${t >= 3 ? ' Deux tirs.' : ''}`,
  up: ['Gèle aussi les voisins', 'La cible est toujours Sonnée', 'Deux tirs'],
  act: {
    k: 'd', c: 2, p: 10, pre: 1, hits: T => (T >= 3 ? 2 : 1),
    fx: (G, u, x) => {
      if (x.isChef) return;
      const T = pwT(u);
      if (x.frz || T >= 2) G.stun(x);
      G.frz(x, 2); if (T >= 1) G.near(x).forEach(n => G.frz(n, 1));
    },
    aiv: (G, u, t) => (t && !t.isChef ? ((t.frz || pwT(u) >= 2) && !t.stun ? tval(t) * 0.6 : tval(t) * 0.25) + (pwT(u) >= 1 ? G.near(t).filter(n => !n.frz).length * 2 : 0) : -3),
  },
});
heroPower('cryo', {
  pp: 'hooded cryomancer woman casting a freezing mist from her hands, frostbite crystals creeping over the frozen enemies',
  n: 'Engelures',
  bio: 'Chercheuse au laboratoire de cryogénie de l’université, elle étudiait le froid extrême quand l’Onde l’a frappée. Elle sait exactement combien de temps un corps tient dans la glace.',
  txt: (k, t) => `Fin de tour : chaque héros adverse Gelé subit ${k(t >= 3 ? 7 : 4)} dégâts Givre.${t >= 2 ? ' Puis elle Gèle un héros adverse au hasard.' : ''}${t >= 1 ? ' Ses tirs Gèlent la cible (1 tour).' : ''}`,
  up: ['Ses tirs Gèlent la cible', 'Gèle un héros adverse à chaque fin de tour', 'Engelures plus fortes'],
  on: {
    end: (G, u) => {
      const T = pwT(u), f = G.foes(u.own).filter(x => x.frz > 0);
      if (f.length) ev('txt', u.uid, 'Engelures !', 'buff');
      f.forEach(x => G.hurt(x, G.sc(u, T >= 3 ? 7 : 4), 'givre'));
      if (T >= 2) { const o = G.rnd(G.foes(u.own).filter(x => !x.frz)); if (o) G.frz(o, 1); }
    },
    hit: (G, u, t) => { if (pwT(u) >= 1 && t && !t.isChef && alive(t)) G.frz(t, 1); },
  },
});
heroPower('dameblanche', {
  pp: 'ghostly white lady appearing out of a snowstorm in front of a startled hero, her icy hand freezing him in place',
  n: 'Apparition',
  bio: 'On raconte qu’elle hante les routes enneigées autour de Néo-Lutèce depuis la nuit de l’Onde. Ceux qui la croisent restent figés sur place, incapables de faire un pas de plus.',
  txt: (k, t) => `Le premier héros adverse arrivant chaque tour est Gelé (1 tour)${t >= 1 ? ` et subit ${k(5)} dégâts Givre` : ''}${t >= 3 ? ', puis Sonné' : ''}.${t >= 2 ? ' Entrée : Gèle tous les héros adverses (1 tour).' : ''}`,
  up: ['Le premier venu subit des dégâts Givre', 'Entrée : gèle tous les héros adverses', 'Le premier venu est aussi Sonné'],
  on: {
    foeEnter: (G, o, u) => {
      const T = pwT(o); if (o.pt) return; o.pt = 1;   // un seul par tour (pt : remis à zéro chaque tour)
      ev('txt', o.uid, 'Apparition !', 'buff');
      G.frz(u, 1); if (T >= 1) G.hurt(u, G.sc(o, 5), 'givre'); if (T >= 3 && alive(u)) G.stun(u);
    },
    enter: (G, u) => { if (pwT(u) >= 2) G.foes(u.own).forEach(f => G.frz(f, 1)); },
  },
});
heroPower('yeti', {
  pp: 'huge white yeti slamming both fists into the snowy ground, an avalanche of snow and ice burying the enemies in front of him',
  n: 'Avalanche',
  bio: 'Le gardien des pistes de ski abandonnées, retourné à l’état sauvage après l’Onde. Quand il frappe le sol, c’est toute la montagne qui descend avec lui.',
  txt: (k, t) => `Frappe${t >= 3 ? ' deux fois' : ''} la cible et la Gèle (1 tour) : ses voisins prennent la moitié des dégâts${t >= 2 ? ' et sont Gelés aussi' : ''}.${t >= 1 ? ` Arrive avec ${k(10)} Armure.` : ''}`,
  up: ['Arrive avec de l’Armure', 'Gèle aussi les voisins de la cible', 'Frappe deux fois'],
  on: { enter: (G, u) => { if (pwT(u) >= 1) G.ar(u, G.sc(u, 10)); } },
  act: {
    k: 'm', c: 2, p: 9, spl: 0.5, hits: T => (T >= 3 ? 2 : 1),   // spl : les voisins prennent la moitié (éclats du moteur)
    fx: (G, u, x) => { if (x.isChef) return; [x].concat(pwT(u) >= 2 ? pgNear(x) : []).forEach(o => { if (alive(o)) G.frz(o, 1); }); },
    aiv: (G, u, t) => (t && !t.isChef ? (pwT(u) >= 2 ? G.near(t).filter(n => !n.frz).length * 2 : 0) + (t.frz ? 0 : 3) : -3),
  },
});
heroPower('iceberg', {
  pp: 'colossal iceberg robot rising from dark water, most of its massive icy body hidden below the surface, allies sheltered behind its frozen hull',
  n: 'Partie immergée',
  bio: 'Une plateforme de glace qui dérivait dans le port, éveillée par l’Onde en machine colossale. On n’en voit que le sommet : le reste, immense, encaisse sous la surface tout ce qu’on lui envoie.',
  txt: (k, t) => `Tant qu’il a de l’Armure, il subit ${t >= 2 ? 50 : 40} % de dégâts en moins. Entrée : vos héros gagnent ${k(t >= 3 ? 12 : 8)} Armure.${t >= 1 ? ` Fin de tour : +${k(4)} Armure.` : ''}`,
  up: ['Gagne de l’Armure à chaque fin de tour', '50 % de dégâts en moins', 'Plus d’Armure à son arrivée'],
  on: {
    dtake: x => ((x.ar || 0) > 0 ? (pwT(x) >= 2 ? 0.5 : 0.6) : 1),
    enter: (G, u) => G.allies(u.own).forEach(a => G.ar(a, G.sc(u, pwT(u) >= 3 ? 12 : 8))),
    end: (G, u) => { if (pwT(u) >= 1) G.ar(u, G.sc(u, 4)); },
  },
});
heroPower('sorciereneige', {
  pp: 'snow witch raising a staff of ice, an endless snowstorm swirling around her, enemies trapped in frost',
  n: 'Hiver sans fin',
  bio: 'Herboriste d’un vieux quartier, elle soignait les gens avec des tisanes avant l’Onde. Depuis, ses sortilèges font tomber une neige qui ne fond jamais : l’hiver qu’elle invoque ne finit pas.',
  txt: (k, t) => `Fin de tour : les héros adverses Gelés le restent un tour de plus, et ${t >= 2 ? '2 autres sont Gelés' : 'un autre est Gelé'} au hasard.${t >= 1 ? ` Soigne ${k(5)} PV à vos héros${t >= 3 ? ` et ${k(8)} à votre chef` : ''}.` : ''}`,
  up: ['Soigne vos héros à chaque fin de tour', 'Gèle 2 nouveaux héros', 'Soigne aussi votre chef'],
  on: {
    end: (G, u) => {
      const T = pwT(u), f = G.foes(u.own);
      f.filter(x => x.frz > 0).forEach(x => { x.frz = Math.min(9, x.frz + 1); ev('txt', x.uid, 'Toujours Gelé', 'deb'); });
      shuffle(f.filter(x => !x.frz)).slice(0, T >= 2 ? 2 : 1).forEach(x => G.frz(x, 1));
      if (T >= 1) G.allies(u.own).forEach(a => G.heal(a, G.sc(u, 5)));
      if (T >= 3) G.heal(G.chef(u.own), G.sc(u, 8));
    },
  },
});
heroPower('reineglace', {
  pp: 'ice queen seated on a throne of ice raising her scepter, frozen enemies kneeling and drained of strength before her',
  n: 'Cour de glace',
  bio: 'Ancienne directrice de la patinoire du Palais des Glaces, elle y règne en reine depuis l’Onde. Devant son trône, les héros figés par le froid perdent toute leur force.',
  txt: (k, t) => `Entrée : Gèle tous les héros adverses (1 tour). Les héros adverses Gelés ont −${k(t >= 1 ? 6 : 4)} ATQ et −${k(t >= 1 ? 6 : 4)} TIR${t >= 2 ? `, les autres −${k(2)}` : ''}.${t >= 3 ? ' Fin de tour : Gèle le plus fort.' : ''}`,
  up: ['Les héros Gelés perdent plus', 'Les autres héros adverses perdent aussi des stats', 'Fin de tour : gèle le héros adverse le plus fort'],
  on: {
    aura: (key, lv, u) => { if (key !== 'fatq' && key !== 'ftir') return 0; const T = ptier(lv); return u && u.frz > 0 ? -(T >= 1 ? 6 : 4) : T >= 2 ? -2 : 0; },
    enter: (G, u) => G.foes(u.own).forEach(f => G.frz(f, 1)),
    end: (G, u) => { if (pwT(u) >= 3) { const s = strongest(G.foes(u.own)); if (s) G.frz(s, 1); } },
  },
});
heroPower('reinehiver', {
  pp: 'winter queen in a flowing blue cape lifting her arms, a crown of ice glowing on her head, a blizzard freezing the whole battlefield',
  n: 'Couronne d’hiver',
  bio: 'Météorologue en mission au pôle, elle a vu l’Onde geler l’océan d’un seul coup. Revenue avec l’hiver pour couronne, elle change la saison partout où elle entre.',
  txt: (k, t) => `Entrée : Gèle tous les héros adverses (2 tours)${t >= 3 ? ' et les Sonne' : ''}.${t >= 1 ? ` Vos héros ont +${k(3)} ATQ et +${k(3)} TIR.` : ''}${t >= 2 ? ` Fin de tour : ils gagnent ${k(4)} Armure.` : ''}`,
  up: ['Vos héros gagnent +ATQ et +TIR', 'Vos héros gagnent de l’Armure à chaque fin de tour', 'Entrée : sonne aussi tous les héros adverses'],
  on: {
    aura: (key, lv) => ((key === 'atq' || key === 'tir') && ptier(lv) >= 1 ? 3 : 0),
    enter: (G, u) => { const T = pwT(u); G.foes(u.own).forEach(f => { G.frz(f, 2); if (T >= 3) G.stun(f); }); },
    end: (G, u) => { if (pwT(u) >= 2) G.allies(u.own).forEach(a => G.ar(a, G.sc(u, 4))); },
  },
});
heroPower('hiverneur', {
  pp: 'lord of winter floating in a raging blizzard, sweeping one arm to send a wall of snow and ice across all his enemies',
  n: 'Blizzard',
  bio: 'Il était le roi des chambres froides de Néo-Lutèce, riche à millions. L’Onde lui a donné l’hiver lui-même : il ne règne plus sur des entrepôts, mais sur des tempêtes.',
  txt: (k, t) => `Tir sur tous les héros adverses${t >= 2 ? ' et le chef' : ''}, qui sont Gelés (${t >= 3 ? '2 tours' : '1 tour'}).${t >= 1 ? ' ×1,5 contre ceux déjà Gelés.' : ''} Ses autres tirs Gèlent aussi.`,
  up: ['×1,5 contre les héros déjà Gelés', 'Frappe aussi le chef adverse', 'Gel de 2 tours'],
  on: {
    dmul: (u, m, t) => (m.pw && pwT(u) >= 1 && t.frz > 0 ? 1.5 : 1),
    hit: (G, u, t) => { if (t && !t.isChef && alive(t)) G.frz(t, 1); },
  },
  act: {
    k: 'd', c: 3, p: 6, all: u => (pwT(u) >= 2 ? 2 : 1),
    fx: (G, u, x) => { if (!x.isChef && alive(x)) G.frz(x, pwT(u) >= 3 ? 2 : 1); },
    aiv: (G, u) => G.foes(u.own).filter(f => !f.frz).length * 3,
  },
});
heroPower('permafrost', {
  pp: 'giant armored warlord of eternal frost planting his gauntlet into the ground, the whole battlefield freezing over in a spreading sheet of ice',
  n: 'Sol éternel',
  bio: 'Géologue enseveli sous la toundra, il est remonté à la surface la nuit de l’Onde, vêtu d’une armure de glace millénaire. Partout où il pose le pied, le sol ne dégèle plus.',
  txt: (k, t) => `Fin de tour : Gèle ${t >= 3 ? 'tous les héros adverses' : 'le héros adverse le plus fort'} (1 tour).${t >= 1 ? ` Votre chef gagne ${k(6)} Armure.` : ''}${t >= 2 ? ' Les héros Gelés font moitié moins de dégâts contre lui.' : ''}`,
  up: ['Votre chef gagne de l’Armure', 'Les héros Gelés lui font moitié moins de dégâts', 'Gèle tous les héros adverses'],
  on: {
    end: (G, u) => { const T = pwT(u), f = G.foes(u.own); (T >= 3 ? f : [strongest(f)].filter(Boolean)).forEach(x => G.frz(x, 1)); if (T >= 1) G.ar(G.chef(u.own), G.sc(u, 6)); },
    dtake: (x, m, u) => (pwT(x) >= 2 && u && u.frz > 0 ? 0.5 : 1),
  },
});
heroPower('zeroabs', {
  pp: 'pale figure at the center of a perfect sphere of absolute cold, everything around frozen still, enemies shattering like glass',
  n: 'Froid absolu',
  bio: 'Physicienne au grand laboratoire souterrain, elle voulait atteindre le zéro absolu le soir même de l’Onde. Elle y est arrivée, et elle l’emporte partout : là où elle passe, même le temps gèle.',
  txt: (k, t) => `Tir sur tous les ennemis, chef compris : les héros sont Gelés (${t >= 1 ? '2 tours' : '1 tour'}).${t >= 2 ? ` Déjà Gelé et sous ${k(15)} PV, un héros vole en éclats.` : ''}${t >= 3 ? ` Vos héros : +${k(8)} Armure.` : ''}`,
  up: ['Gel de 2 tours', 'Les héros déjà Gelés et affaiblis volent en éclats', 'Vos héros gagnent de l’Armure'],
  act: {
    k: 'd', c: 3, p: 6, all: () => 2,
    fx: (G, u, x) => {
      if (x.isChef || !alive(x)) return;
      const T = pwT(u);
      if (T >= 2 && x.frz > 0 && x.hp <= G.sc(u, 15)) { ev('txt', x.uid, 'Vole en éclats !', 'sup'); G.kill(x); return; }
      G.frz(x, T >= 1 ? 2 : 1);
    },
    post: (G, u) => { if (pwT(u) >= 3) G.allies(u.own).forEach(a => G.ar(a, G.sc(u, 8))); },
    aiv: (G, u) => G.foes(u.own).filter(f => !f.frz).length * 3 + (pwT(u) >= 2 ? G.foes(u.own).filter(f => f.frz && f.hp <= G.sc(u, 15) * 1.6).length * 6 : 0),
  },
});

/* ---------- Mercenaires & gadgets (jouables dans tous les decks) ----------
   Soldats de fortune, chasseurs de primes, robots et créatures de labo : chacun vend un savoir-faire précis
   (évacuer, brouiller, posséder, voler, exécuter) qui s’ajoute à n’importe quelle faction. */
heroPower('brouilleur', {
  pp: 'small hovering jammer drone with tall antennas emitting distorted radio waves, static glitches scrambling the hero it targets',
  n: 'Brouillage',
  bio: 'Un drone espion de la préfecture, perdu pendant l’Onde et revendu au marché noir. Il émet un grésillement qui fait oublier à n’importe quel héros ce qu’il sait faire.',
  txt: (k, t) => `Amnésie sur un héros adverse : il perd son pouvoir et ses mots-clés${t >= 1 ? ', puis son Armure' : ''}.${t >= 2 ? ' Il est Brisé (1 tour).' : ''}${t >= 3 ? ' Un voisin subit aussi Amnésie.' : ''}`,
  up: ['Retire aussi l’Armure', 'La cible est Brisée', 'Brouille aussi un voisin'],
  act: {
    k: 's', tg: 'foeUnit', c: 3, tf: (u, t) => !t.mute,
    fx: (G, u, t) => {
      const T = pwT(u);
      G.mute(t); if (T >= 1 && t.ar) { t.ar = 0; ev('txt', t.uid, 'Armure brouillée', 'deb'); } if (T >= 2) G.weak(t, 1);
      if (T >= 3) { const n = G.rnd(G.near(t).filter(x => !x.mute)); if (n) G.mute(n); }
    },
    aiv: (G, u, t) => (t && !t.mute ? (CARDS[t.id].pwn || CARDS[t.id].aura ? tval(t) * 0.6 : tval(t) * 0.2) + (t.g || t.s || t.d ? 4 : 0) + (pwT(u) >= 1 ? (t.ar || 0) * 0.5 : 0) : -5),
  },
});
heroPower('medecin', {
  pp: 'army field doctor in a white coat carrying a wounded hero on his shoulder out of the battle, medical bag in his other hand',
  n: 'Évacuation',
  bio: 'Ancien médecin militaire, il a passé la nuit de l’Onde à sortir des blessés des décombres. Il n’a jamais laissé personne sur le terrain, et il ne compte pas commencer.',
  txt: (k, t) => `Un autre de vos héros qui tombe est évacué : sa carte revient en main (${t >= 2 ? '2 fois' : '1 fois'} par combat${t >= 3 ? ', +1 Énergie' : ''}).${t >= 1 ? ` Fin de tour : soigne ${k(6)} PV au plus blessé.` : ''}`,
  up: ['Soigne votre héros le plus blessé à chaque fin de tour', 'Deux évacuations par combat', '+1 Énergie à chaque évacuation'],
  on: {
    anyDeath: (G, o, dead) => {
      if (dead.own !== o.own || dead === o || CARDS[dead.id].rar === 'T') return;
      const T = pwT(o), s = B.p[o.own];
      if ((o.pc || 0) >= (T >= 2 ? 2 : 1) || s.hand.length >= HAND_MAX) return;
      o.pc = (o.pc || 0) + 1; s.hand.push(dead.id); ev('txt', o.uid, 'Évacué !', 'buff');
      if (T >= 3) G.energy(o.own, 1);
    },
    end: (G, u) => {
      if (pwT(u) < 1) return;
      const m = G.allies(u.own).filter(x => x.hp < x.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (m) G.heal(m, G.sc(u, 6));
    },
  },
});
heroPower('robomedic', {
  pp: 'small white medical robot with a red cross hovering beside a fighting hero, spraying a glowing healing mist on him mid-punch',
  n: 'Assistance',
  bio: 'Un robot infirmier de l’hôpital central, resté branché sur le réseau pendant l’Onde. Il ne quitte plus les héros d’une semelle : chaque fois qu’ils se battent, il les répare en direct.',
  txt: (k, t) => `Quand un de vos héros attaque, il le soigne de ${k(3)} PV${t >= 1 ? ' et efface ses statuts' : ''}${t >= 2 ? `, +${k(3)} Armure` : ''}.${t >= 3 ? ` Fin de tour : soigne ${k(6)} PV à votre chef.` : ''}`,
  up: ['Efface aussi les statuts', 'Donne aussi de l’Armure', 'Soigne votre chef à chaque fin de tour'],
  on: {
    allyMv: (G, x, u) => {
      if (!alive(x) || x === u || !alive(u)) return;
      const T = pwT(x);
      G.heal(u, G.sc(x, 3)); if (T >= 1 && NEG.some(s => u[s])) G.cleanse(u); if (T >= 2) G.ar(u, G.sc(x, 3));
    },
    end: (G, u) => { if (pwT(u) >= 3) G.heal(G.chef(u.own), G.sc(u, 6)); },
  },
});
heroPower('chasseurprime', {
  pp: 'bounty hunter in a wide-brimmed hat aiming a long rifle, a wanted poster pinned to his belt, crosshair on a wounded target',
  n: 'Flair du chasseur',
  bio: 'Ancien gendarme devenu chasseur de primes après l’Onde, il suit les héros blessés à la trace. Il est payé au K.O., et il ne rate jamais une prime.',
  txt: (k, t) => `+${t >= 3 ? 100 : 50} % de dégâts contre un héros à moins de la moitié de ses PV.${t >= 1 ? ` K.O. : piochez 1 carte${t >= 2 ? ', +1 Énergie' : ''}.` : ''}`,
  up: ['Chaque K.O. : piochez 1 carte', 'Chaque K.O. : +1 Énergie', '+100 % contre les héros blessés'],
  on: {
    dmul: (u, m, t) => (t.hp < t.maxHp / 2 ? (pwT(u) >= 3 ? 2 : 1.5) : 1),
    hit: (G, u, t) => { const T = pwT(u); if (T >= 1 && t && !t.isChef && t.hp <= 0) { ev('txt', u.uid, 'Prime !', 'buff'); G.draw(u.own, 1); if (T >= 2) G.energy(u.own, 1); } },
  },
});
heroPower('kamikaze', {
  pp: 'masked demolition expert pulling the pin on the glowing bomb strapped to his chest, a huge fiery blast about to burst out',
  n: 'Détonateur',
  bio: 'Artificier de chantier, il est devenu une bombe vivante le soir de l’Onde. Il garde son calme en toutes circonstances : il sait que tôt ou tard, il emportera tout le monde avec lui.',
  txt: (k, t) => `Dernier mot : ${k(t >= 3 ? 12 : 8)} dégâts à tous les héros adverses${t >= 1 ? `, ${k(6)} au chef adverse` : ''}.${t >= 2 ? ' Arrive avec Garde, pour attirer les coups.' : ''}`,
  up: ['Touche aussi le chef adverse', 'Arrive avec Garde', 'Explosion plus forte'],
  on: {
    death: (G, u) => {
      const T = pwT(u);
      ev('txt', u.uid, 'BOUM !', 'sup');
      G.foes(u.own).forEach(f => G.hurt(f, G.sc(u, T >= 3 ? 12 : 8), 'neutre'));
      if (T >= 1) G.hurt(G.chef(1 - u.own), G.sc(u, 6), 'neutre');
    },
    enter: (G, u) => { if (pwT(u) >= 2) G.kw(u, 'g'); },
  },
});
heroPower('mercenaire', {
  pp: 'masked mercenary in tactical gear smiling behind his visor as a bullet bounces off his hexagonal personal force field',
  n: 'Prime de risque',
  bio: 'Soldat de fortune venu d’on ne sait où, il vend ses services au plus offrant depuis l’Onde. Son générateur de champ de force est son bien le plus précieux, et chaque coup qu’il arrête augmente son tarif.',
  txt: (k, t) => `Quand son Champ de force bloque un coup : +${k(4)} ATQ.${t >= 1 ? ` Frappe : +${k(4)} Armure.` : ''}${t >= 2 ? ' K.O. : il récupère son Champ de force.' : ''}${t >= 3 ? ' Double frappe.' : ''}`,
  up: ['Chaque frappe lui donne de l’Armure', 'Récupère son Champ de force après un K.O.', 'Double frappe'],
  on: {
    blocked: (G, t) => G.stat(t, G.sc(t, 4), 0),
    hit: (G, u, t) => { const T = pwT(u); if (T >= 1) G.ar(u, G.sc(u, 4)); if (T >= 2 && t && !t.isChef && t.hp <= 0 && !u.s) G.kw(u, 's'); },
    enter: (G, u) => { if (pwT(u) >= 3) G.kw(u, 'd'); },
  },
});
heroPower('ombre', {
  pp: 'hooded assassin stepping out of the shadows behind a frozen enemy, dagger raised, her body half dissolved into darkness',
  n: 'Fondu au noir', pcl: () => 'Invisible',
  bio: 'Personne ne connaît son vrai nom. Depuis l’Onde, elle peut se fondre dans n’importe quelle ombre, et elle attend toujours que sa cible ne puisse plus se défendre.',
  txt: (k, t) => `+${t >= 3 ? 80 : 40} % de dégâts contre un héros Sonné ou Gelé.${t >= 1 ? ' Sans riposte.' : ''}${t >= 2 ? ' K.O. : elle disparaît, invulnérable jusqu’à votre prochain tour.' : ''}`,
  up: ['Ne subit pas de riposte', 'Après un K.O., elle devient invulnérable un tour', '+80 % contre les héros Sonnés ou Gelés'],
  on: {
    dmul: (u, m, t) => (t.stun || t.frz > 0 ? (pwT(u) >= 3 ? 1.8 : 1.4) : 1),
    norip: u => pwT(u) >= 1,
    hit: (G, u, t) => { if (pwT(u) >= 2 && t && !t.isChef && t.hp <= 0 && alive(u)) { u.pc = 1; ev('txt', u.uid, 'Disparue !', 'blk'); } },
    inv: u => (u.pc || 0) > 0,
    start: (G, u) => { if (u.pc) { u.pc = 0; ev('txt', u.uid, 'Réapparaît', 'buff'); } },
  },
});
heroPower('spectre', {
  pp: 'translucent ghostly figure diving into the body of an enemy hero, the possessed hero eyes glowing cyan as he turns around',
  n: 'Possession',
  bio: 'Un cascadeur disparu pendant l’Onde, revenu sous forme de spectre. Il traverse les murs, les armures… et les corps : celui qu’il possède se bat désormais pour lui.',
  txt: (k, t) => `${t >= 2 ? 'Deux fois' : 'Une fois'} par combat : possède un héros adverse de coût ${t >= 3 ? 3 : 2} ou moins, qui passe dans votre camp${t >= 1 ? '' : ' avec moitié moins de PV'}.`,
  up: ['Le héros possédé garde tous ses PV', 'Deux possessions par combat', 'Possède des héros de coût 3'],
  act: {
    k: 's', tg: 'foeUnit', c: 3, tf: (u, t) => CARDS[t.id].cost <= (pwT(u) >= 3 ? 3 : 2),
    ok: (G, u) => (u.pc || 0) < (pwT(u) >= 2 ? 2 : 1), no: 'Plus de possession possible',
    fx: (G, u, t) => { ev('txt', u.uid, 'Possession !', 'buff'); u.pc = (u.pc || 0) + 1; if (pwT(u) < 1) t.hp = Math.ceil(t.hp / 2); G.steal(t, u.own); },
    aiv: (G, u, t) => (t ? tval(t) * 1.2 + 8 : -5),
  },
});
heroPower('tacticien', {
  pp: 'calm strategist in a dark hat pointing at a holographic battle map, a red target marker locked on the weak point of an enemy',
  n: 'Point faible',
  bio: 'Ancien champion d’échecs, il a lu l’Onde comme une partie. Il repère le point faible de chaque adversaire et le montre du doigt à toute l’équipe.',
  txt: (k, t) => `Fin de tour : Brise ${t >= 2 ? 'les 2 héros adverses les plus dangereux' : 'le héros adverse le plus dangereux'} (2 tours)${t >= 3 ? ', puis piochez 1 carte' : ''}.${t >= 1 ? ` Vos héros ont +${k(2)} ATQ et +${k(2)} TIR.` : ''}`,
  up: ['Vos héros gagnent +ATQ et +TIR', 'Brise 2 héros', 'Piochez 1 carte à chaque fin de tour'],
  on: {
    aura: (key, lv) => ((key === 'atq' || key === 'tir') && ptier(lv) >= 1 ? 2 : 0),
    end: (G, u) => {
      const T = pwT(u), f = G.foes(u.own).filter(x => !NEG.some(s => s !== 'weak' && x[s])).sort((a, b) => tval(b) - tval(a));
      f.slice(0, T >= 2 ? 2 : 1).forEach(x => G.weak(x, 2));
      if (T >= 3) G.draw(u.own, 1);
    },
  },
});
heroPower('voleuse', {
  pp: 'masked thief woman reaching out her open hand, a glowing ghostly wisp of power being pulled out of an enemy into her palm',
  n: 'Main leste',
  bio: 'Cambrioleuse de haut vol, elle a reçu l’Onde dans le coffre d’une banque. Elle ne vole plus des bijoux mais des forces : un geste, et ce qui était à vous est à elle.',
  txt: (k, t) => `Tir qui vole ${k(3)} ATQ et ${k(3)} TIR à la cible${t >= 1 ? ', puis son Armure' : ''}${t >= 2 ? ' et ses mots-clés (Garde, Champ de force…)' : ''}.${t >= 3 ? ' Deux tirs.' : ''}`,
  up: ['Vole aussi l’Armure', 'Vole aussi les mots-clés', 'Deux tirs'],
  act: {
    k: 'd', c: 2, p: 8, hits: T => (T >= 3 ? 2 : 1),
    fx: (G, u, x) => {
      if (x.isChef || !alive(x) || !alive(u)) return;
      const T = pwT(u), n = G.sc(u, 3);
      x.atq = Math.max(1, x.atq - n); x.tir = Math.max(1, x.tir - n); ev('txt', x.uid, `−${n} ATQ −${n} TIR`, 'deb'); G.stat(u, n, n);
      if (T >= 1 && x.ar > 0) { const a = x.ar; x.ar = 0; G.ar(u, a); }
      if (T >= 2) for (const kk of ['g', 's', 'd', 'c']) if (x[kk]) { x[kk] = 0; G.kw(u, kk); }
    },
    aiv: (G, u, t) => (t && !t.isChef ? 6 + (pwT(u) >= 1 ? (t.ar || 0) * 0.5 : 0) + (pwT(u) >= 2 ? (t.g ? 4 : 0) + (t.s ? 6 : 0) + (t.d ? 5 : 0) : 0) : -3),
  },
});
heroPower('chasseuse', {
  pp: 'female bounty hunter with a wide hat and a scar on her cheek, aiming a scoped long rifle, a glowing red crosshair locked on her target',
  n: 'Contrat',
  bio: 'La meilleure chasseuse de primes de la ville, et la plus chère. Depuis l’Onde, elle ne rate jamais : quand elle accepte un contrat, la cible ne voit pas la fin de la semaine.',
  txt: (k, t) => `Tir de précision${t >= 2 ? ' qui ignore le Champ de force' : ''} : une cible laissée sous ${t >= 3 ? 40 : 25} % de ses PV est éliminée.${t >= 1 ? ' K.O. : +1 Énergie.' : ''}`,
  up: ['Chaque K.O. rapporte 1 Énergie', 'Ignore le Champ de force', 'Élimine sous 40 % des PV'],
  act: {
    k: 'd', c: 2, p: 12, pre: 1,
    fx: (G, u, x) => { if (!x.isChef && pwT(u) >= 2 && x.s) { x.s = 0; ev('txt', x.uid, 'Champ percé', 'deb'); } },
    post: (G, u, t) => {
      if (!t || t.isChef) return;
      const T = pwT(u);
      if (alive(t) && t.hp <= t.maxHp * (T >= 3 ? 0.4 : 0.25)) { ev('txt', t.uid, 'Contrat rempli', 'sup'); G.kill(t); }
      if (T >= 1 && t.hp <= 0) G.energy(u.own, 1);
    },
    aiv: (G, u, t) => {
      if (!t || t.isChef) return -3;
      const T = pwT(u);
      if (t.s && T < 2) return -6;
      const d = moveDmg(u, MOVES[CARDS[u.id].pmv], t), rem = t.hp - Math.max(0, d - (t.ar || 0));
      return (rem > 0 && rem <= t.maxHp * (T >= 3 ? 0.4 : 0.25) ? tval(t) + 4 : 0) + (T >= 2 && t.s ? 6 : 0);
    },
  },
});
heroPower('chimere', {
  pp: 'monstrous green lab chimera in mid-mutation, new spikes and armored plates bursting out of its body, broken test tubes all around',
  n: 'Mutation',
  bio: 'Échappée d’un laboratoire de génétique la nuit de l’Onde, elle n’a jamais fini de muter. Chaque soir, son corps essaie quelque chose de nouveau.',
  txt: (k, t) => `Fin de tour : mute au hasard${t >= 2 ? ' (2 fois)' : ''} : +${k(3)} ATQ, +${k(10)} PV max, +${k(8)} Armure ou Champ de force.${t >= 1 ? ` Frappe : soigne ${k(6)} PV.` : ''}${t >= 3 ? ' Double frappe.' : ''}`,
  up: ['Ses frappes la soignent', 'Deux mutations par tour', 'Double frappe'],
  on: {
    end: (G, u) => {
      const T = pwT(u);
      for (let j = 0; j < (T >= 2 ? 2 : 1) && alive(u); j++) {
        const r = R(4);
        if (r === 0) G.stat(u, G.sc(u, 3), 0); else if (r === 1) G.hpmax(u, G.sc(u, 10)); else if (r === 2 || u.s) G.ar(u, G.sc(u, 8)); else G.kw(u, 's');
      }
    },
    hit: (G, u) => { if (pwT(u) >= 1) G.heal(u, G.sc(u, 6)); },
    enter: (G, u) => { if (pwT(u) >= 3) G.kw(u, 'd'); },
  },
});
heroPower('colosse', {
  pp: 'mohawked fairground strongman slamming an opponent arm down in an arm-wrestling match, the wooden table cracking under the force',
  n: 'Bras de fer',
  bio: 'L’homme le plus fort de la fête foraine, champion de bras de fer depuis vingt ans. L’Onde l’a rendu colossal : il défie tous les héros, et il gagne presque toujours.',
  txt: (k, t) => `Bras de fer : s’il a plus d’ATQ que la cible, elle est Sonnée${t >= 3 ? ` et il gagne +${k(3)} ATQ` : ` ; sinon il gagne +${k(3)} ATQ`}.${t >= 1 ? ` Puis +${k(8)} Armure.` : ''}${t >= 2 ? ' Sans riposte.' : ''}`,
  up: ['Gagne de l’Armure après le bras de fer', 'Ne subit pas de riposte', 'Gagne de l’ATQ à chaque bras de fer'],
  act: {
    k: 'm', c: 2, p: 10, norip: u => pwT(u) >= 2,
    fx: (G, u, x) => {
      if (x.isChef || !alive(x) || !alive(u)) return;
      const T = pwT(u), win = effA(u) > effA(x);
      if (win) G.stun(x);
      if (!win || T >= 3) G.stat(u, G.sc(u, 3), 0);
    },
    post: (G, u) => { if (pwT(u) >= 1 && alive(u)) G.ar(u, G.sc(u, 8)); },
    aiv: (G, u, t) => (t && !t.isChef ? (effA(u) > effA(t) && !t.stun ? tval(t) * 0.6 : 3) : -3),
  },
});
heroPower('eternite', {
  pp: 'radiant celestial guardian in white and gold armor raising both arms, shimmering bubbles of frozen time forming around each of her allies',
  n: 'Bulle éternelle',
  bio: 'Elle se réveille à chaque grande catastrophe depuis le début des temps, et l’Onde l’a tirée de son sommeil. Ses bulles arrêtent le temps autour de ceux qu’elle protège.',
  txt: (k, t) => `Vos héros sont mis dans des bulles hors du temps : chacun gagne un Champ de force${t >= 1 ? ` et ${k(10)} Armure` : ''}${t >= 2 ? `, et ${k(12)} PV` : ''}.${t >= 3 ? ` Votre chef : +${k(20)} PV.` : ''}`,
  up: ['Vos héros gagnent aussi de l’Armure', 'Vos héros sont soignés', 'Soigne aussi votre chef'],
  act: {
    k: 's', tg: 'none', c: 3,
    fx: (G, u) => {
      const T = pwT(u);
      ev('txt', u.uid, 'Temps suspendu', 'blk');
      G.allies(u.own).forEach(a => { if (!a.s) G.kw(a, 's'); if (T >= 1) G.ar(a, G.sc(u, 10)); if (T >= 2) G.heal(a, G.sc(u, 12)); });
      if (T >= 3) G.heal(G.chef(u.own), G.sc(u, 20));
    },
    aiv: (G, u) => (G.foes(u.own).length ? G.allies(u.own).filter(a => !a.s).length * 7 + (pwT(u) >= 1 ? G.allies(u.own).length * 3 : 0) - 6 : -5),
  },
});
heroPower('firmament', {
  pp: 'cosmic hero with a cape full of stars raising one hand to the night sky, a rain of shooting stars falling onto his enemies',
  n: 'Pluie d’étoiles',
  bio: 'Astronaute en orbite la nuit de l’Onde, il a vu la vague traverser la Terre depuis l’espace. Il est redescendu avec un morceau de ciel sur les épaules, et les étoiles tombent quand il le demande.',
  txt: (k, t) => `Entrée : ${k(12)} dégâts Foudre à tous les ennemis, chef compris. Fin de tour : ${t >= 3 ? 3 : t >= 1 ? 2 : 1} étoile${t >= 1 ? 's' : ''} filante${t >= 1 ? 's' : ''} (${k(8)} dégâts à un ennemi au hasard${t >= 2 ? `, ${k(5)} PV à un blessé` : ''}).`,
  up: ['2 étoiles filantes par tour', 'Chaque étoile soigne aussi votre héros le plus blessé', '3 étoiles filantes par tour'],
  on: {
    enter: (G, u) => G.enemies(u.own).forEach(e => G.hurt(e, G.sc(u, 12), 'foudre')),
    end: (G, u) => {
      const T = pwT(u);
      for (let j = 0; j < (T >= 3 ? 3 : T >= 1 ? 2 : 1); j++) {
        const e = G.rnd(G.enemies(u.own).filter(x => x.isChef || alive(x)));
        if (e) G.hurt(e, G.sc(u, 8), 'foudre');
        if (T >= 2) { const a = G.allies(u.own).filter(x => x.hp < x.maxHp).sort((p, q) => p.hp / p.maxHp - q.hp / q.maxHp)[0]; if (a) G.heal(a, G.sc(u, 5)); }
      }
    },
  },
});
heroPower('origine', {
  pp: 'luminous woman floating at the heart of a glowing shockwave, rings of energy rippling out from her chest and lighting up her allies',
  n: 'Source de l’Onde',
  bio: 'Personne ne sait d’où elle vient : on dit qu’elle se tenait au centre quand l’Onde est partie. Chaque pouvoir de Néo-Lutèce est un écho du sien, et tous brillent plus fort près d’elle.',
  txt: (k, t) => `Vos héros ont +${k(4)} ATQ et +${k(4)} TIR${t >= 1 ? `, les héros adverses −${k(2)} ATQ et −${k(2)} TIR` : ''}.${t >= 2 ? ' Début de tour : +1 Énergie.' : ''}${t >= 3 ? ' Fin de tour : +20 % de Surcharge.' : ''}`,
  up: ['Les héros adverses perdent aussi des stats', '+1 Énergie au début de chacun de vos tours', 'Remplit votre Surcharge à chaque fin de tour'],
  on: {
    aura: (key, lv) => (key === 'atq' || key === 'tir' ? 4 : (key === 'fatq' || key === 'ftir') && ptier(lv) >= 1 ? -2 : 0),
    start: (G, u) => { if (pwT(u) >= 2) G.energy(u.own, 1); },
    end: (G, u) => { if (pwT(u) >= 3) { if (B.p[u.own].sg < SURGE_MAX) ev('txt', 'c' + u.own, '+20 % Surcharge', 'sup'); charge(u.own, 20); } },
  },
});
