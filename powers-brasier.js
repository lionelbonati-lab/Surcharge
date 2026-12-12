'use strict';
/* ============ Pouvoirs : Les Incendiaires (brasier) ============
   Même format que powers.js (heroPower). Chargé juste après powers.js : l’ordre des fichiers fixe les identifiants des pouvoirs actifs. */

/* La Brûlure ignore l’Armure et baisse d’un tiers à chaque fin de tour du héros qui brûle. Les Incendiaires l’allument,
   l’attisent, la propagent, la font exploser… et certains en vivent. */
const brasierBrnV = (G, u, n, t) => (t && !t.isChef ? Math.min(G.sc(u, n) * 1.6, t.hp) * 0.8 - (NEG.some(s => s !== 'brn' && t[s]) ? 4 : 0) : 0);   // valeur d’une Brûlure pour l’IA

heroPower('allumette', {
  pp: 'striking a giant match against her palm, a burst of flame flaring up as she lunges forward with a burning fist',
  n: 'Feu de paille',
  bio: 'Lou vendait des boîtes d’allumettes à la sortie du métro quand l’Onde l’a frôlée. Elle s’enflamme vite, frappe vite, et même quand elle s’éteint, elle laisse une étincelle derrière elle.',
  txt: (k, t) => `Frappe : ${k(4)} Brûlure à la cible.${t >= 2 ? ' +50 % de dégâts contre un héros qui brûle.' : ''}${t >= 1 ? ` Dernier mot : ${k(6)} Brûlure à ${t >= 3 ? 'tous les héros adverses' : 'un héros adverse au hasard'}.` : ''}`,
  up: ['Dernier mot : enflamme un héros adverse', '+50 % de dégâts contre un héros qui brûle', 'Son dernier mot enflamme tous les héros adverses'],
  on: {
    hit: (G, u, t) => { if (t && !t.isChef && alive(t)) G.brn(t, G.sc(u, 4)); },
    dmul: (u, m, t) => (pwT(u) >= 2 && t.brn > 0 ? 1.5 : 1),
    death: (G, u) => {
      const T = pwT(u), f = G.foes(u.own);
      if (T >= 1) (T >= 3 ? f : [G.rnd(f)]).forEach(x => { if (x) G.brn(x, G.sc(u, 6)); });
    },
  },
});
heroPower('boxeur', {
  pp: 'throwing a blazing uppercut, his flaming glove lifting an opponent off the ground, embers spraying everywhere',
  n: 'Uppercut ardent',
  bio: 'Champion amateur du quartier des Forges, il a encaissé l’Onde au dixième round et ne s’est jamais refroidi. Ses gants fument, et un adversaire qui brûle ne voit jamais venir l’uppercut.',
  txt: (k, t) => `Uppercut (mêlée) : ${t >= 2 ? 'la cible est Sonnée' : 'si la cible brûle, elle est Sonnée'}.${t >= 3 ? ' Sans riposte.' : ''}${t >= 1 ? ' Entrée : il est Survolté (2 tours).' : ''}`,
  up: ['Entrée : il est Survolté (2 tours)', 'La cible est Sonnée même si elle ne brûle pas', 'Ne subit pas de riposte'],
  on: { enter: (G, u) => { if (pwT(u) >= 1) G.up(u, 3); } },
  act: {
    k: 'm', cat: 'p', c: 2, p: 10, norip: u => pwT(u) >= 3,
    fx: (G, u, x) => { if (!x.isChef && alive(x) && (pwT(u) >= 2 || x.brn > 0)) G.stun(x); },
    aiv: (G, u, t) => (t && !t.isChef && !t.stun && (pwT(u) >= 2 || t.brn > 0) ? tval(t) * 0.6 : 0),
  },
});
heroPower('cracheur', {
  pp: 'spitting a huge roaring jet of fire from his mouth over a raised torch, the flames spreading over several enemies',
  n: 'Souffle de dragon',
  bio: 'Cracheur de feu des terrasses de la place du Marché, il avalait du pétrole pour trois pièces. Depuis l’Onde, son souffle ne s’arrête plus à sa cible : il lèche tout ce qui se tient à côté.',
  txt: (k, t) => `Frappe : ${k(t >= 2 ? 6 : 4)} Brûlure à la cible, et ses voisins prennent ${k(t >= 3 ? 8 : t >= 1 ? 6 : 4)} dégâts.${t >= 3 ? ' Sans riposte.' : ''}`,
  up: ['Plus de dégâts aux voisins', 'La cible brûle plus fort', 'Plus de dégâts aux voisins, sans riposte'],
  on: {
    norip: u => pwT(u) >= 3,
    hit: (G, u, t) => {
      if (!t || t.isChef) return;
      const T = pwT(u), nb = G.near(t);   // cible tombée : plus de voisins (G.near ne voit que les vivants)
      nb.forEach(n => G.hurt(n, G.sc(u, T >= 3 ? 8 : T >= 1 ? 6 : 4), 'neutre'));
      if (alive(t)) G.brn(t, G.sc(u, T >= 2 ? 6 : 4));
    },
  },
});
heroPower('cracheuse', {
  pp: 'blowing a long cone of flame from her lips across a torch, the fire jet striking a distant target and splashing around it',
  n: 'Jet de flammes',
  bio: 'Artiste de rue, elle crachait le feu devant l’Opéra pour les touristes. L’Onde a changé son essence en napalm : son jet porte à trente mètres et colle à la peau.',
  txt: (k, t) => `Tir : la cible prend ${k(t >= 1 ? 10 : 8)} Brûlure${t >= 2 ? `, ses voisins ${k(5)}` : ''}.${t >= 3 ? ' Si elle brûlait déjà, sa Brûlure double d’abord.' : ''}`,
  up: ['La cible brûle plus fort', 'Les voisins de la cible brûlent aussi', 'Double d’abord la Brûlure de la cible'],
  act: {
    k: 'd', cat: 's', c: 1, p: 7, pre: 1,
    fx: (G, u, x) => {
      if (x.isChef) return;
      const T = pwT(u);
      if (T >= 3 && x.brn > 0) x.brn *= 2;
      G.brn(x, G.sc(u, T >= 1 ? 10 : 8));
      if (T >= 2) G.near(x).forEach(n => G.brn(n, G.sc(u, 5)));
    },
    aiv: (G, u, t) => (t && !t.isChef ? brasierBrnV(G, u, pwT(u) >= 1 ? 10 : 8, t) + (pwT(u) >= 3 ? Math.min(t.brn || 0, t.hp) * 0.8 : 0) + (pwT(u) >= 2 ? G.near(t).length * 3 : 0) : -3),
  },
});
heroPower('flammejumelle', {
  pp: 'twin sisters back to back, one crumbling into embers while the other bursts into flame and charges forward',
  n: 'L’autre flamme', pcl: () => 'Jumelle',
  bio: 'Jade et Lina sont nées à la même minute, et l’Onde les a allumées ensemble. Quand l’une s’éteint, l’autre s’embrase et reprend le combat là où sa sœur l’a laissé.',
  txt: (k, t) => `Dernier mot : sa jumelle entre en jeu (une fois) avec ${t >= 3 ? 'tous ses' : 'la moitié de ses'} PV${t >= 1 ? ' et Célérité' : ''}.${t >= 2 ? ` Et ${k(8)} dégâts Brasier au chef adverse.` : ''}`,
  up: ['Sa jumelle arrive avec Célérité', 'Inflige aussi des dégâts au chef adverse', 'Sa jumelle arrive avec tous ses PV'],
  on: {
    death: (G, u) => {
      const T = pwT(u);
      if (T >= 2) G.hurt(G.chef(1 - u.own), G.sc(u, 8), 'brasier');
      if (u.pc) return;   // la jumelle ne rappelle personne
      const s = G.sum(u.own, 'flammejumelle');
      if (!s) return;
      s.pc = 1; ev('txt', s.uid, 'À moi, sœurette !', 'buff');
      if (T < 3) s.hp = Math.max(1, Math.round(s.maxHp / 2));
      if (T >= 1) G.kw(s, 'c');
    },
  },
});
heroPower('petard', {
  pp: 'lighting the short fuse sticking out of his own chest, sparks fizzing, a huge fiery explosion starting to burst out of him',
  n: 'Mèche courte',
  bio: 'On l’appelle Pétard Mouillé depuis qu’il a raté sa toute première explosion, le soir de l’Onde. Il ne l’a plus jamais ratée : quand il tombe, ou quand il allume sa mèche, tout saute autour de lui.',
  txt: (k, t) => `Allume sa mèche (ou tombe) : il explose, ${k(t >= 2 ? 10 : 7)} dégâts et ${k(t >= 3 ? 6 : 3)} Brûlure à tous les héros adverses${t >= 1 ? `, ${k(t >= 2 ? 10 : 7)} au chef` : ''}.`,
  up: ['Touche aussi le chef adverse', 'Explosion plus forte', 'Les héros touchés brûlent plus fort'],
  on: {
    death: (G, u) => {
      const T = pwT(u), d = G.sc(u, T >= 2 ? 10 : 7);
      G.foes(u.own).forEach(f => { G.hurt(f, d, 'neutre'); if (alive(f)) G.brn(f, G.sc(u, T >= 3 ? 6 : 3)); });
      if (T >= 1) G.hurt(G.chef(1 - u.own), d, 'neutre');
    },
  },
  act: {
    k: 's', tg: 'none', c: 1, ok: (G, u) => G.foes(u.own).length > 0, no: 'Aucun héros adverse à faire sauter',
    fx: (G, u) => { ev('txt', u.uid, 'Mèche allumée !', 'deb'); u.hp = 0; },   // le K.O. déclenche l’explosion (Dernier mot)
    aiv: (G, u) => {
      const T = pwT(u), d = G.sc(u, T >= 2 ? 10 : 7), c = G.chef(1 - u.own);
      let v = T >= 1 ? d * 0.6 + (d >= c.hp + c.ar ? 1000 : 0) : 0;
      for (const f of G.foes(u.own)) { const n = d * (f.weak ? BRISE_IN : 1); v += f.s ? 4 : Math.min(n, f.hp + f.ar) * 0.9 + (n >= f.hp + f.ar ? tval(f) + 4 : 4); }
      return v - tval(u) * (u.hp / u.maxHp) - 4;
    },
  },
});
heroPower('pyromane', {
  pp: 'fanning roaring flames with both hands, eyes wide with fascination, the fires on his enemies growing taller',
  n: 'Attiser',
  bio: 'Il a toujours aimé regarder le feu, un peu trop. L’Onde lui a donné le pouvoir de souffler sur les braises : là où quelque chose brûle déjà, il fait monter les flammes.',
  txt: (k, t) => `Frappe : ${k(t >= 3 ? 7 : 4)} Brûlure. Fin de tour : chaque héros adverse qui brûle prend +${k(t >= 2 ? 6 : 4)} Brûlure.${t >= 1 ? ` Dernier mot : ${k(4)} Brûlure à tous les héros adverses.` : ''}`,
  up: ['Dernier mot : enflamme tous les héros adverses', 'Attise plus fort', 'Ses frappes brûlent plus fort'],
  on: {
    hit: (G, u, t) => { if (t && !t.isChef && alive(t)) G.brn(t, G.sc(u, pwT(u) >= 3 ? 7 : 4)); },
    end: (G, u) => {
      const f = G.foes(u.own).filter(x => x.brn > 0);
      if (f.length) { ev('txt', u.uid, 'Attise !', 'buff'); f.forEach(x => G.brn(x, G.sc(u, pwT(u) >= 2 ? 6 : 4))); }
    },
    death: (G, u) => { if (pwT(u) >= 1) G.foes(u.own).forEach(f => G.brn(f, G.sc(u, 4))); },
  },
});
heroPower('salamandre', {
  pp: 'giant fire salamander coiled in a pool of flames, its glowing scales flaring and scorching an attacker who touches it',
  n: 'Peau de feu',
  bio: 'Une salamandre du Jardin des Plantes, tombée dans un brasier la nuit de l’Onde, en est ressortie grande comme un homme. Sa peau brûle : on ne la touche qu’une fois, et le feu des autres la nourrit.',
  txt: (k, t) => `Qui la frappe en mêlée prend ${k(t >= 3 ? 12 : t >= 2 ? 9 : 6)} dégâts. Frappe : ${k(3)} Brûlure.${t >= 1 ? ` Fin de tour : se soigne de ${k(3)} PV par héros adverse qui brûle.` : ''}${t >= 3 ? ' Sans riposte.' : ''}`,
  up: ['Se soigne grâce aux héros adverses qui brûlent', 'Sa peau brûle plus fort', 'Peau brûlante, sans riposte'],
  on: {
    norip: u => pwT(u) >= 3,
    hit: (G, u, t) => { if (t && !t.isChef && alive(t)) G.brn(t, G.sc(u, 3)); },
    struck: (G, x, u, m) => { if (m.k !== 'm' || !alive(u)) return; ev('txt', x.uid, 'Peau de feu !', 'buff'); G.hurt(u, G.sc(x, pwT(x) >= 3 ? 12 : pwT(x) >= 2 ? 9 : 6), 'neutre'); },
    end: (G, u) => { const n = pwT(u) >= 1 ? G.foes(u.own).filter(x => x.brn > 0).length : 0; if (n) G.heal(u, n * G.sc(u, 3)); },
  },
});
heroPower('brasero', {
  pp: 'standing guard as a living iron fire basket, flames roaring from the grate in his chest, allies warming up behind him',
  n: 'Coin du feu',
  bio: 'Gardien de nuit d’un chantier, il se réchauffait près d’un brasero quand l’Onde a frappé. Il est devenu le brasero : ses amis se serrent contre lui, et ceux qui le touchent s’y brûlent les doigts.',
  txt: (k, t) => `Qui le frappe en mêlée${t >= 3 ? ' ou à distance' : ''} prend ${k(5)} Brûlure. Fin de tour : ${t >= 2 ? 'lui et ses voisins gagnent' : 'ses voisins gagnent'} ${k(t >= 1 ? 6 : 4)} Armure.`,
  up: ['Plus d’Armure pour ses voisins', 'Il gagne aussi de l’Armure', 'Brûle aussi les tireurs'],
  on: {
    struck: (G, x, u, m) => { if (!(m.k === 'm' || (pwT(x) >= 3 && m.k === 'd')) || !alive(u)) return; ev('txt', x.uid, 'Ça brûle !', 'buff'); G.brn(u, G.sc(x, 5)); },
    end: (G, u) => { const T = pwT(u), n = G.sc(u, T >= 1 ? 6 : 4); mates(u).forEach(o => G.ar(o, n)); if (T >= 2) G.ar(u, n); },
  },
});
heroPower('feudejoie', {
  pp: 'dancing around a huge joyful bonfire with arms raised, warm golden sparks swirling up and healing the heroes around her',
  n: 'Ronde autour du feu',
  bio: 'Animatrice de colonie de vacances, elle faisait chanter les enfants autour du feu de camp. Depuis l’Onde, sa flamme referme les plaies et réchauffe le cœur de ceux qui dansent avec elle.',
  txt: (k, t) => `Vos héros ont +${k(t >= 2 ? 4 : 2)} ATQ. Fin de tour : soigne ${k(t >= 3 ? 8 : 5)} PV à vos héros${t >= 1 ? ' et les libère de Brisé, Gelé et Tourment' : ''}.`,
  up: ['Libère vos héros de Brisé, Gelé et Tourment', 'Bonus d’ATQ plus fort', 'Soigne davantage'],
  on: {
    aura: (key, lv, u) => (key === 'atq' && u && !u.isChef ? (ptier(lv) >= 2 ? 4 : 2) : 0),
    end: (G, u) => {
      const T = pwT(u);
      G.allies(u.own).forEach(a => {
        G.heal(a, G.sc(u, T >= 3 ? 8 : 5));
        if (T >= 1 && (a.weak || a.vuln || a.frz || a.tor)) { a.weak = a.vuln = a.frz = a.tor = 0; ev('txt', a.uid, 'Réchauffé !', 'buff'); }
      });
    },
  },
});
heroPower('flambeur', {
  pp: 'flipping a burning gold coin into the air with his thumb, his other fist wrapped in flames and ready to strike',
  n: 'Quitte ou double',
  bio: 'Joueur de poker des tripots du port, il a tout misé la nuit de l’Onde, et il a gagné le feu. Avant chaque coup, il lance sa pièce : pile ou face, quelqu’un va brûler.',
  txt: (k, t) => `Mêlée, puis ${t >= 3 ? 'pile et face' : 'pile ou face'} : pile, il frappe une 2e fois ; face, la cible prend ${k(8)} Brûlure.${t >= 1 ? ' Sans riposte.' : ''}${t >= 2 ? ' K.O. : +1 Énergie.' : ''}`,
  up: ['Ne subit pas de riposte', '+1 Énergie s’il met K.O.', 'Pile et face à chaque coup'],
  act: {
    k: 'm', cat: 'p', c: 2, p: 10, norip: u => pwT(u) >= 1,
    fx: (G, u, x, total) => {
      const T = pwT(u), pile = T >= 3 || R(2) === 0, face = T >= 3 || !pile;
      ev('txt', u.uid, T >= 3 ? 'Pile et face !' : pile ? 'Pile !' : 'Face !', 'buff');
      if (pile && total > 0 && (x.isChef || alive(x))) G.dmg(x, total);
      if (face && !x.isChef && alive(x)) G.brn(x, G.sc(u, 8));
    },
    post: (G, u, t) => { if (pwT(u) >= 2 && t && !t.isChef && t.hp <= 0) G.energy(u.own, 1); },
    aiv: (G, u, t) => {
      if (!t) return 0;
      const T = pwT(u), d = moveDmg(u, MOVES[CARDS[u.id].pmv], t), w = T >= 3 ? 1 : 0.5;
      return t.isChef ? d * 0.8 * w : t.s ? 0 : Math.max(0, Math.min(d, t.hp + t.ar - d)) * 0.9 * w + brasierBrnV(G, u, 8, t) * w;
    },
  },
});
heroPower('fondeuse', {
  pp: 'pouring a ladle of glowing molten metal onto an armored enemy, steel plates melting and dripping like wax',
  n: 'Coulée de fonte',
  bio: 'Fondeuse à la dernière aciérie de la ville, elle coulait des poutres quand l’Onde a fait bouillir le creuset. Elle fait fondre les armures, et le métal en fusion colle à la peau de ceux qui les portaient.',
  txt: (k, t) => `Mêlée : ${k(4)} Brûlure. Fond jusqu’à ${k(t >= 1 ? 14 : 8)} Armure de la cible${t >= 2 ? ' et son Champ de force' : ''} ; elle gagne cette Armure, +${k(6)}.${t >= 3 ? ' Sans riposte.' : ''}`,
  up: ['Fait fondre plus d’Armure', 'Fait aussi fondre le Champ de force', 'Ne subit pas de riposte'],
  act: {
    k: 'm', cat: 'p', c: 2, p: 10, pre: 1, norip: u => pwT(u) >= 3,
    fx: (G, u, x) => {   // le chef aussi peut perdre son Armure (il ne brûle pas)
      const T = pwT(u), f = Math.min(x.ar || 0, G.sc(u, T >= 1 ? 14 : 8));
      if (T >= 2 && x.s) { x.s = 0; ev('txt', x.uid, 'Champ fondu', 'deb'); }
      if (f) { x.ar -= f; ev('txt', x.uid, 'Armure fondue', 'deb'); }
      G.brn(x, G.sc(u, 4));
      G.ar(u, f + G.sc(u, 6));
    },
    aiv: (G, u, t) => (t ? Math.min(t.ar || 0, G.sc(u, pwT(u) >= 1 ? 14 : 8)) * 1.2 + brasierBrnV(G, u, 4, t) + G.sc(u, 6) * 0.4 + (pwT(u) >= 2 && t.s ? 10 : 0) : 0),
  },
});
heroPower('artificiere', {
  pp: 'launching a barrage of firework rockets from a launcher on her shoulder, huge colorful explosions bursting over the enemies',
  n: 'Bouquet final',
  bio: 'Artificière du feu d’artifice de juillet, elle allumait le bouquet final quand l’Onde a tout fait partir d’un coup. Elle a gardé le goût du spectacle : ce qui brûle déjà, elle le fait exploser.',
  txt: (k, t) => `Entrée : ${k(4)} Brûlure aux héros adverses. Tir à éclats : la Brûlure de la cible${t >= 3 ? ' et des voisins' : ''} explose (×${t >= 2 ? 3 : 2}), puis ${k(t >= 1 ? 5 : 3)} Brûlure aux héros touchés.`,
  up: ['Rallume plus fort les héros touchés', 'Détonation ×3', 'Les voisins détonent aussi'],
  on: { enter: (G, u) => G.foes(u.own).forEach(f => G.brn(f, G.sc(u, 4))) },
  act: {
    k: 'd', cat: 's', c: 2, p: 9, spl: 0.5, pre: 1,
    fx: (G, u, x) => {
      if (x.isChef) return;
      const T = pwT(u), nb = G.near(x), m = T >= 2 ? 3 : 2;
      [x].concat(T >= 3 ? nb : []).forEach(o => { if (o.brn > 0 && alive(o)) { const d = o.brn * m; o.brn = 0; ev('txt', o.uid, 'Détonation !', 'deb'); G.lose(o, d); } });
      [x].concat(nb).forEach(o => { if (alive(o)) G.brn(o, G.sc(u, T >= 1 ? 5 : 3)); });
    },
    aiv: (G, u, t) => {
      if (!t || t.isChef) return 0;
      const T = pwT(u), m = T >= 2 ? 3 : 2, det = o => (o.brn > 0 ? Math.min(o.brn * m, o.hp) * 0.9 - o.brn * 1.2 + (o.brn * m >= o.hp ? tval(o) : 0) : 0);
      return det(t) + (T >= 3 ? G.near(t).reduce((n, o) => n + det(o), 0) : 0) + (1 + G.near(t).length) * G.sc(u, T >= 1 ? 5 : 3) * 0.6;
    },
  },
});
heroPower('cendre', {
  pp: 'crumbling into glowing ashes while small fiery creatures rise from the embers at her feet',
  n: 'Cendres vives',
  bio: 'On l’a trouvée assise dans les cendres d’un entrepôt brûlé, le lendemain de l’Onde, sans un souvenir. Elle ne meurt jamais vraiment : chaque fois qu’elle s’effondre, des braises s’en échappent.',
  txt: (k, t) => `Frappe : ${k(5)} Brûlure. Dernier mot : renaît en ${t >= 1 ? '2 Braises' : 'Braise'} avec Célérité${t >= 2 ? `, +${k(4)} ATQ` : ''}${t >= 3 ? ', Survoltées (2 tours)' : ''}.`,
  up: ['Renaît en deux Braises', 'Ses Braises sont plus fortes', 'Ses Braises arrivent Survoltées'],
  on: {
    hit: (G, u, t) => { if (t && !t.isChef && alive(t)) G.brn(t, G.sc(u, 5)); },
    death: (G, u) => {
      const T = pwT(u);
      for (let j = 0; j < (T >= 1 ? 2 : 1); j++) {
        const b = G.sum(u.own, 'braise');
        if (!b) break;
        G.kw(b, 'c');
        if (T >= 2) G.stat(b, G.sc(u, 4));
        if (T >= 3) G.up(b, 2);
      }
    },
  },
});
heroPower('ameardente', {
  pp: 'standing tall with a heart of fire blazing through her chest, flames rising from the allies around her like torches',
  n: 'Cœur ardent',
  bio: 'Pompière volontaire, elle est retournée cinq fois dans l’immeuble en feu la nuit de l’Onde. Le feu ne l’a pas brûlée : il est entré en elle, et il réchauffe le courage de tous les Incendiaires.',
  txt: (k, t) => `Vos héros Brasier ont +${k(t >= 2 ? 6 : 4)} ATQ.${t >= 1 ? ` Frappe : ${k(5)} Brûlure.` : ''}${t >= 3 ? ` Les héros adverses qui brûlent ont −${k(3)} ATQ.` : ''}`,
  up: ['Ses frappes brûlent', 'Bonus plus fort', 'Les héros adverses qui brûlent sont affaiblis'],
  on: {
    aura: (key, lv, u) => {
      if (!u || u.isChef || !CARDS[u.id]) return 0;
      const T = ptier(lv);
      if (key === 'atq') return CARDS[u.id].ty === 'brasier' ? (T >= 2 ? 6 : 4) : 0;
      if (key === 'fatq' && T >= 3) return u.brn > 0 ? -3 : 0;
      return 0;
    },
    hit: (G, u, t) => { if (pwT(u) >= 1 && t && !t.isChef && alive(t)) G.brn(t, G.sc(u, 5)); },
  },
});
heroPower('golem', {
  pp: 'colossal magma golem pounding the ground, rivers of lava pouring from its cracked body toward the enemies',
  n: 'Cœur de magma',
  bio: 'Une coulée de lave sortie des catacombes la nuit de l’Onde, qui a pris forme et a choisi son camp. Il garde la ligne, et sa chaleur ronge sans répit tous ceux qui lui font face.',
  txt: (k, t) => `Fin de tour : ${k(t >= 3 ? 6 : 4)} dégâts Brasier à tous ${t >= 3 ? 'les ennemis' : 'les héros adverses'}${t >= 2 ? `, et il gagne ${k(8)} Armure` : ''}.${t >= 1 ? ` Qui le frappe en mêlée prend ${k(6)} dégâts Brasier.` : ''}`,
  up: ['Qui le frappe en mêlée se brûle', 'Il gagne de l’Armure à chaque fin de tour', 'Plus de dégâts, chef adverse compris'],
  on: {
    end: (G, u) => { const T = pwT(u); G.foes(u.own).concat(T >= 3 ? [G.chef(1 - u.own)] : []).forEach(f => G.hurt(f, G.sc(u, T >= 3 ? 6 : 4), 'brasier')); if (T >= 2) G.ar(u, G.sc(u, 8)); },
    struck: (G, x, u, m) => { if (pwT(x) >= 1 && m.k === 'm' && alive(u)) { ev('txt', x.uid, 'Lave !', 'buff'); G.hurt(u, G.sc(x, 6), 'brasier'); } },
  },
});
heroPower('magma', {
  pp: 'mechanical magma golem slamming its fists together, its lava body cooling into a thick black basalt shell with glowing red cracks',
  n: 'Basalte', pcl: () => 'Basalte',
  bio: 'Une foreuse géothermique tombée dans la chambre de magma sous Néo-Lutèce, ressortie vivante après l’Onde. Quand la menace monte, sa lave durcit en basalte : plus rien ne passe, et qui insiste se brûle.',
  txt: (k, t) => `Jusqu’à votre prochain tour, sa lave durcit : −${t >= 3 ? 50 : 30} % de dégâts d’attaque, et qui le frappe en mêlée prend ${k(6)} Brûlure.${t >= 1 ? ` +${k(10)} Armure${t >= 2 ? `, ses voisins ${k(8)}` : ''}.` : ''}`,
  up: ['Il gagne de l’Armure', 'Ses voisins gagnent de l’Armure', '−50 % de dégâts d’attaque'],
  on: {
    dtake: x => (x.pc > 0 ? (pwT(x) >= 3 ? 0.5 : 0.7) : 1),
    struck: (G, x, u, m) => { if (x.pc > 0 && m.k === 'm' && alive(u)) G.brn(u, G.sc(x, 6)); },
    start: (G, u) => { if (u.pc > 1) u.pc--; else if (u.pc) { u.pc = 0; ev('txt', u.uid, 'La lave refond', 'buff'); } },   // Simultané : le basalte tient toute la manche suivante
  },
  act: {
    k: 's', tg: 'none', c: 2, ok: (G, u) => !u.pc, no: 'Déjà en basalte',
    fx: (G, u) => { const T = pwT(u); u.pc = B.sim ? 2 : 1; ev('txt', u.uid, 'Basalte !', 'blk'); if (T >= 1) G.ar(u, G.sc(u, 10)); if (T >= 2) mates(u).forEach(o => G.ar(o, G.sc(u, 8))); },
    aiv: (G, u) => { const T = pwT(u), f = G.foes(u.own).length; return f ? 3 + f * 3 + (u.hp < u.maxHp * 0.6 ? 6 : 0) + (T >= 1 ? 5 : 0) + (T >= 2 ? mates(u).length * 4 : 0) : -5; },
  },
});
heroPower('phenix', {
  pp: 'rising from a pillar of fire with huge burning wings spread wide, a shockwave of flames bursting outward from his body',
  n: 'Renaissance',
  bio: 'On raconte qu’il a brûlé avec le vieil Opéra la nuit de l’Onde, et qu’il s’est relevé des cendres avant l’aube. Abattez-le : il revient, et le ciel s’embrase avec lui.',
  txt: (k, t) => `Mis K.O., renaît de ses cendres ${t >= 3 ? '(2 fois)' : '(1 fois)'} avec la moitié de ses PV : ${k(10)} dégâts Brasier${t >= 1 ? ` et ${k(5)} Brûlure` : ''} à tous ${t >= 2 ? 'les ennemis' : 'les héros adverses'}.`,
  up: ['Son retour enflamme les héros adverses', 'Son retour frappe aussi le chef adverse', 'Renaît deux fois'],
  on: {
    save: (G, u) => {
      const T = pwT(u);
      if ((u.pc || 0) >= (T >= 3 ? 2 : 1)) return false;
      u.pc = (u.pc || 0) + 1; u.hp = Math.max(1, Math.round(u.maxHp / 2));
      u.stun = u.tor = u.weak = u.vuln = u.brn = u.frz = 0;
      ev('txt', u.uid, 'Renaissance !', 'sup');
      const d = G.sc(u, 10);
      G.foes(u.own).forEach(f => { G.hurt(f, d, 'brasier'); if (T >= 1 && alive(f)) G.brn(f, G.sc(u, 5)); });
      if (T >= 2) G.hurt(G.chef(1 - u.own), d, 'brasier');
      return true;
    },
  },
});
heroPower('solaris', {
  pp: 'hovering under a blazing sun crown with arms spread, scorching sunlight pouring down and making every fire on the battlefield flare up',
  n: 'Canicule',
  bio: 'Pilote de voilier solaire, Solarys a regardé le soleil en face au moment de l’Onde. Elle porte depuis une couronne de midi : sous son regard, ce qui brûle brûle deux fois.',
  txt: (k, t) => `Fin de tour : chaque héros adverse qui brûle subit ${t >= 3 ? 'sa Brûlure sans qu’elle baisse' : 'aussitôt sa Brûlure (sans qu’elle baisse)'}${t >= 3 ? ` ; le chef adverse, ${k(6)} dégâts` : ''}.${t >= 1 ? ` Entrée : ${k(5)} Brûlure${t >= 2 ? ` et ${k(8)} dégâts` : ''} aux héros adverses.` : ''}`,
  up: ['Entrée : enflamme tous les héros adverses', 'Entrée : leur inflige aussi des dégâts', 'Le soleil frappe aussi le chef adverse'],
  on: {
    enter: (G, u) => { const T = pwT(u); if (T >= 1) G.foes(u.own).forEach(f => { if (T >= 2) G.hurt(f, G.sc(u, 8), 'brasier'); if (alive(f)) G.brn(f, G.sc(u, 5)); }); },
    end: (G, u) => {
      G.foes(u.own).filter(f => f.brn > 0).forEach(f => { ev('txt', f.uid, 'Canicule !', 'deb'); G.lose(f, f.brn); });
      if (pwT(u) >= 3) G.hurt(G.chef(1 - u.own), G.sc(u, 6), 'brasier');
    },
  },
});
heroPower('supernova', {
  pp: 'exploding like a dying star, a blinding sphere of white and orange fire expanding from her body in every direction',
  n: 'Étoile instable',
  bio: 'Astrophysicienne, elle observait l’agonie d’une étoile quand l’Onde l’a traversée. Elle en a hérité la fin : une explosion si forte qu’au début, elle ne faisait pas le tri entre amis et ennemis.',
  txt: (k, t) => `Entrée et Dernier mot : explose, ${k(8)} dégâts Brasier${t >= 3 ? ` et ${k(5)} Brûlure` : ''} à tous les héros adverses${t >= 2 ? ' et au chef' : ''}${t >= 1 ? '' : `, ${k(4)} à vos autres héros`}.`,
  up: ['Épargne vos héros', 'Touche aussi le chef adverse', 'Les héros adverses brûlent'],
  on: {
    enter: (G, u) => brasierNova(G, u),
    death: (G, u) => brasierNova(G, u),
  },
});
function brasierNova(G, u) {
  const T = pwT(u), d = G.sc(u, 8);
  ev('txt', 'c' + u.own, 'Supernova !', 'sup');
  G.foes(u.own).forEach(f => { G.hurt(f, d, 'brasier'); if (T >= 3 && alive(f)) G.brn(f, G.sc(u, 5)); });
  if (T >= 2) G.hurt(G.chef(1 - u.own), d, 'brasier');
  if (T < 1) G.allies(u.own).forEach(a => { if (a !== u) G.hurt(a, G.sc(u, 4), 'brasier'); });
}
heroPower('volcanis', {
  pp: 'raising both fists as a volcano erupts behind him, a rain of lava bombs and burning rocks crashing down on the enemies',
  n: 'Éruption',
  bio: 'Vulcanologue tombé dans le cratère qu’il étudiait, il est ressorti de la lave le jour même de l’Onde. Il porte un volcan dans la poitrine : quand il gronde, la ville entière tremble.',
  txt: (k, t) => `Pluie de lave sur tous les héros adverses (tir)${t >= 3 ? ', deux fois' : ''} : ${k(t >= 2 ? 7 : 4)} Brûlure à chaque héros touché.${t >= 1 ? ' Le chef adverse prend la moitié des dégâts.' : ''}`,
  up: ['Le chef adverse prend la moitié des dégâts', 'Brûle plus fort', 'La lave tombe deux fois'],
  act: {
    k: 'd', cat: 's', c: 3, p: 7, all: () => 1, hits: T => (T >= 3 ? 2 : 1),
    fx: (G, u, x) => { if (x.isChef) u.pt = 9; else if (alive(x)) G.brn(x, G.sc(u, pwT(u) >= 2 ? 7 : 4)); },   // pt = 9 : le chef a déjà pris la pluie en plein (terrain vide)
    post: (G, u) => {
      const T = pwT(u);
      if (T >= 1 && u.pt !== 9) for (let j = 0; j < (T >= 3 ? 2 : 1); j++) G.dmg(G.chef(1 - u.own), Math.max(1, Math.round(moveDmg(u, MOVES[CARDS[u.id].pmv], G.chef(1 - u.own)) / 2)));
      if (u.pt === 9) u.pt = 0;
    },
    aiv: (G, u) => {
      const T = pwT(u), c = G.chef(1 - u.own), d = T >= 1 && G.foes(u.own).length ? Math.round(moveDmg(u, MOVES[CARDS[u.id].pmv], G.chef(1 - u.own)) / 2) * (T >= 3 ? 2 : 1) : 0;
      return G.foes(u.own).reduce((n, f) => n + brasierBrnV(G, u, T >= 2 ? 7 : 4, f) * 0.7, 0) + d * 0.8 + (d && d >= c.hp + c.ar ? 1000 : 0);
    },
  },
});
