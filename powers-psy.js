'use strict';
/* ============ Pouvoirs : Le Cercle Onirique (psy) et La Meute Sauvage (meute) ============
   Même format que powers.js (heroPower). Chargé juste après powers.js : l’ordre des fichiers fixe les identifiants des pouvoirs actifs. */
{   // bloc : les aides ci-dessous restent locales à ce fichier
const byStr = a => a.slice().sort((x, y) => y.atq - x.atq);                    // du plus fort au plus faible
const meuteN = u => Math.min(3, mates(u).filter(o => facOf(o) === 'meute').length);            // alliés de la Meute collés à lui
const hurtMost = (G, i) => G.allies(i).filter(a => a.hp < a.maxHp).sort((a, b) => (b.maxHp - b.hp) - (a.maxHp - a.hp))[0];
const lessAtq = (x, n) => { x.atq = Math.max(1, x.atq - n); ev('txt', x.uid, `−${n} ATQ`, 'deb'); };
const freeNeg = (x, k) => !NEG.some(s => s !== k && x[s]);                                       // aucun autre statut qui serait effacé

/* ---------- Le Cercle Onirique ----------
   Psychiques, rêveurs et illusionnistes : ils endorment, tourmentent, brisent les volontés et retournent les esprits. */
heroPower('apprentie', {
  pp: 'young telepath student touching her temple with two fingers, a pink psychic ripple reaching into the mind of an enemy, glowing eye emblem on her chest',
  n: 'Lecture à froid',
  bio: 'Lycéenne en option théâtre, elle a entendu les pensées de toute sa classe le soir de l’Onde. Elle s’entraîne encore, mais elle devine déjà où ça fait mal.',
  txt: (k, t) => `Entrée : ${t >= 2 ? 'les 2 héros adverses les plus forts sont Brisés' : 'le héros adverse le plus fort est Brisé'} (2 tours).${t >= 1 ? ' Ses tirs : +30 % contre les Brisés.' : ''}${t >= 3 ? ' Piochez 1 carte.' : ''}`,
  up: ['Ses tirs font +30 % de dégâts aux héros Brisés', 'Brise les deux héros adverses les plus forts', 'Piochez une carte à son arrivée'],
  on: {
    enter: (G, u) => { const T = pwT(u); byStr(G.foes(u.own)).slice(0, T >= 2 ? 2 : 1).forEach(x => G.weak(x, 2)); if (T >= 3) G.draw(u.own, 1); },
    dmul: (u, m, t) => (pwT(u) >= 1 && t.weak ? 1.3 : 1),
  },
});
heroPower('insomnie', {
  pp: 'pale insomniac woman with dark rings under glowing pink eyes, holding a cold coffee cup, staring at an enemy and sending a wave of sleepless nightmares',
  n: 'Nuit blanche',
  bio: 'Veilleuse de nuit dans un parking souterrain, elle n’a plus fermé l’œil depuis l’Onde. Ses nuits blanches, elle les partage : ceux qu’elle fixe ne trouvent plus le repos.',
  txt: (k, t) => `Entrée et fin de tour : ${t >= 3 ? 'les 2 héros adverses les plus forts sans statut reçoivent' : 'le héros adverse le plus fort sans statut reçoit'} ${k(t >= 2 ? 9 : 6)} Tourment.${t >= 1 ? ' Elle ne reste jamais Sonnée.' : ''}`,
  up: ['Début de tour : elle se réveille si elle est Sonnée', 'Plus de Tourment', 'Tourmente deux héros'],
  on: {
    end: (G, u) => { const T = pwT(u); byStr(G.foes(u.own).filter(x => !NEG.some(s => x[s]))).slice(0, T >= 3 ? 2 : 1).forEach(x => G.tor(x, G.sc(u, T >= 2 ? 9 : 6))); },
    enter: (G, u) => CARDS.insomnie.end(G, u),
    start: (G, u) => { if (pwT(u) >= 1 && u.stun) { u.stun = 0; ev('txt', u.uid, 'Nuit blanche !', 'buff'); } },
  },
});
heroPower('oracle', {
  pp: 'seer with a glowing third eye wide open, cards of light floating around her, pointing at a vision of the future while allies beside her glow',
  n: 'Prémonition',
  bio: 'Diseuse de bonne aventure au marché aux puces, elle trichait… jusqu’à l’Onde. Son troisième œil voit maintenant la suite du combat, et elle souffle les réponses à ses voisins.',
  txt: (k, t) => `Entrée : piochez 1 carte. Ses voisins : +${k(t >= 1 ? 5 : 3)} ATQ.${t >= 2 ? ' Début de tour : piochez 1 carte.' : ''}${t >= 3 ? ' Ses voisins sont remis d’aplomb chaque tour.' : ''}`,
  up: ['Bonus plus fort pour ses voisins', 'Piochez une carte à chaque début de tour', 'Début de tour : ses voisins perdent leurs statuts'],
  on: {
    aura: (key, lv, u, src) => (key === 'atq' && u && src && u !== src && !u.isChef && adj(u, src) ? (ptier(lv) >= 1 ? 5 : 3) : 0),
    start: (G, u) => { const T = pwT(u); if (T >= 2) G.draw(u.own, 1); if (T >= 3) mates(u).filter(x => x.stun || NEG.some(s => x[s])).forEach(x => G.cleanse(x)); },
    enter: (G, u) => G.draw(u.own, 1),
  },
});
heroPower('somnambule', {
  pp: 'sleepwalker in striped pajamas walking with eyes closed and arms stretched forward, a purple dream spiral firing from his open palm',
  n: 'Marche endormie',
  bio: 'Il s’est endormi devant la télé la nuit de l’Onde et ne s’est jamais vraiment réveillé. Il se bat les yeux fermés, et ceux qu’il frôle sentent leurs forces les quitter.',
  txt: (k, t) => `Frappe : la cible est Brisée (2 tours)${t >= 2 ? ', Sonnée si elle l’était déjà' : ''}.${t >= 1 ? ` Il gagne ${k(5)} Armure.` : ''}${t >= 3 ? ' Ses tirs : +30 % contre les Brisés.' : ''}`,
  up: ['Gagne de l’Armure à chaque frappe', 'Une cible déjà Brisée est Sonnée', '+30 % de dégâts aux héros Brisés'],
  on: {
    hit: (G, u, t) => {
      const T = pwT(u);
      if (t && !t.isChef && alive(t)) { const was = t.weak > 0; G.weak(t, 2); if (T >= 2 && was) G.stun(t); }
      if (T >= 1) G.ar(u, G.sc(u, 5));
    },
    dmul: (u, m, t) => (pwT(u) >= 3 && t.weak ? 1.3 : 1),
  },
});
heroPower('cauchemar', {
  pp: 'horned shadow creature with a wide pink grin lunging out of the dark, clawed hand grabbing an enemy, nightmare smoke swirling around them',
  n: 'Terreur nocturne',
  bio: 'Personne ne sait qui il était avant l’Onde. Il est sorti d’un placard d’enfant cette nuit-là, et ceux qu’il touche l’emportent dans leurs rêves.',
  txt: (k, t) => `Frappe : ${k(t >= 2 ? 10 : 7)} Tourment à la cible. +${t >= 1 ? 50 : 30} % contre les Tourmentés.${t >= 3 ? ` Dernier mot : ${k(8)} Tourment à tous les héros adverses.` : ''}`,
  up: ['+50 % de dégâts aux héros Tourmentés', 'Plus de Tourment', 'Dernier mot : tourmente tous les héros adverses'],
  on: {
    hit: (G, u, t) => { if (t && !t.isChef && alive(t)) G.tor(t, G.sc(u, pwT(u) >= 2 ? 10 : 7)); },
    dmul: (u, m, t) => (t.tor > 0 ? (pwT(u) >= 1 ? 1.5 : 1.3) : 1),
    death: (G, u) => { if (pwT(u) >= 3) G.foes(u.own).forEach(x => G.tor(x, G.sc(u, 8))); },
  },
});
heroPower('exorciste', {
  pp: 'exorcist in a long white coat raising a glowing purple sigil, a shadowy spirit being torn out of an enemy body by the light',
  n: 'Exorcisme',
  bio: 'Ancien prêtre devenu détective du paranormal, il a vu l’Onde posséder des quartiers entiers. Il chasse les pouvoirs comme d’autres chassaient les démons.',
  txt: (k, t) => `Tir d’Amnésie : la cible${t >= 3 ? ' et un voisin perdent pouvoir et' : ' perd son pouvoir et ses'} mots-clés.${t >= 2 ? ' La cible est Brisée (2 tours).' : ''}${t >= 1 ? ` Votre héros le plus blessé : +${k(8)} PV.` : ''}`,
  up: ['Soigne votre héros le plus blessé', 'La cible est Brisée (2 tours)', 'Frappe aussi un voisin d’Amnésie'],
  act: {
    k: 'd', cat: 's', c: 2, p: 11, pre: 1,
    fx: (G, u, x) => {
      if (x.isChef) return;
      const T = pwT(u), am = o => G.mute(o);
      am(x); if (T >= 2) G.weak(x, 2);
      if (T >= 3) { const n = G.rnd(G.near(x).filter(o => !o.mute)); if (n) am(n); }
    },
    post: (G, u) => { if (pwT(u) >= 1) { const h = hurtMost(G, u.own); if (h) G.heal(h, G.sc(u, 8)); } },
    aiv: (G, u, t) => (t && !t.isChef && !t.mute ? (CARDS[t.id].pwn ? 6 : 2) + (CARDS[t.id].aura ? 6 : 0) + (t.s ? 12 : 0) + (t.g ? 2 : 0) + (t.d ? 4 : 0) : 0),
  },
});
heroPower('marchand', {
  pp: 'hooded old sandman blowing a cloud of glowing golden sleeping sand from his palm toward the enemies, hourglass emblem on his robe',
  n: 'Poudre de sommeil',
  bio: 'Vieux bouquiniste des quais, il vendait des livres de contes. L’Onde a changé la poussière de ses étagères en sable d’or : un souffle, et les paupières tombent.',
  txt: (k, t) => `Les héros adverses qui arrivent s’endorment (Sonnés).${t >= 1 ? ' Entrée : le plus fort aussi.' : ''} Héros adverses : −${k(t >= 3 ? 4 : t >= 2 ? 3 : 2)} ATQ.`,
  up: ['Entrée : endort le héros adverse le plus fort', 'Malus plus fort', 'Malus encore plus fort'],
  on: {
    aura: (key, lv) => (key === 'fatq' ? -(ptier(lv) >= 3 ? 4 : ptier(lv) >= 2 ? 3 : 2) : 0),
    enter: (G, u) => { if (pwT(u) >= 1) { const s = byStr(G.foes(u.own))[0]; if (s) G.stun(s); } },
    foeEnter: (G, o, u) => G.stun(u),
  },
});
heroPower('mentaliste', {
  pp: 'stage mentalist in a dark suit pressing two fingers to a glowing third eye, an enemy mind cracking under a crushing purple psychic pressure',
  n: 'Effondrement',
  bio: 'Il remplissait les théâtres en devinant les codes secrets des spectateurs. Depuis l’Onde, il ne devine plus : il appuie là où l’esprit cède.',
  txt: (k, t) => `Tir : une cible Tourmentée subit ${t >= 2 ? '1,5 fois ' : ''}son Tourment d’un coup et est Sonnée${t >= 3 ? ', ses voisins Tourmentés le subissent aussi' : ''}. Sinon : ${k(t >= 1 ? 9 : 6)} Tourment.`,
  up: ['Plus de Tourment sur une cible qui n’en a pas', 'Le Tourment frappe 1,5 fois plus fort', 'Les voisins Tourmentés subissent aussi leur Tourment'],
  act: {
    k: 'd', cat: 's', c: 2, p: 9,
    fx: (G, u, x) => {
      if (x.isChef || !alive(x)) return;
      const T = pwT(u), boom = o => { if (alive(o) && o.tor > 0) { ev('txt', o.uid, 'Effondrement !', 'deb'); G.dmg(o, Math.round(o.tor * (T >= 2 ? 1.5 : 1))); } };
      if (x.tor > 0) { const nb = T >= 3 ? G.near(x) : []; boom(x); if (alive(x)) G.stun(x); nb.forEach(boom); }
      else G.tor(x, G.sc(u, T >= 1 ? 9 : 6));
    },
    aiv: (G, u, t) => {
      if (!t || t.isChef) return 0;
      const T = pwT(u);
      if (t.tor > 0) return Math.min(Math.round(t.tor * (T >= 2 ? 1.5 : 1)), t.hp + (t.ar || 0)) * 0.9 + (t.stun ? 0 : tval(t) * 0.6) + (T >= 3 ? G.near(t).filter(o => o.tor > 0).reduce((n, o) => n + Math.min(o.tor * 1.5, o.hp) * 0.8, 0) : 0);
      return freeNeg(t, 'tor') ? Math.min(G.sc(u, T >= 1 ? 9 : 6), t.hp) * 0.5 : -3;
    },
  },
});
heroPower('brumeuse', {
  pp: 'hooded woman exhaling a thick violet mist that swallows her allies, only her glowing cyan eyes visible in the fog',
  n: 'Brume',
  bio: 'Gardienne d’une écluse sur le canal, elle a respiré l’Onde comme on respire le brouillard. Là où elle souffle, on ne voit plus ses amis : seulement des ombres.',
  txt: (k, t) => `Les tirs adverses ne peuvent pas viser ses voisins. Héros adverses : −${k(t >= 2 ? 5 : 3)} ATQ.${t >= 1 ? ` Fin de tour : Champ de force à ${t >= 3 ? '2 voisins' : 'un voisin'}.` : ''}`,
  up: ['Fin de tour : un voisin gagne un Champ de force', 'Malus plus fort', 'Champ de force à deux voisins'],
  on: {
    cover: 1,
    aura: (key, lv) => (key === 'fatq' ? -(ptier(lv) >= 2 ? 5 : 3) : 0),
    end: (G, u) => { const T = pwT(u); if (T < 1) return; shuffle(mates(u).filter(o => !o.s)).slice(0, T >= 3 ? 2 : 1).forEach(n => G.kw(n, 's')); },
  },
});
heroPower('cupidon', {
  pp: 'dark cupid in black with a pink heart mask drawing a black bow, a heart-tipped arrow of pink psychic light flying toward the viewer',
  n: 'Flèche noire',
  bio: 'Ancien organisateur de rencontres arrangées, il a reçu l’Onde un soir de Saint-Valentin. Ses flèches noires ne font pas aimer : elles brisent les cœurs, et parfois retournent les camps.',
  txt: (k, t) => `Tir : la cible a le cœur Brisé (3 tours)${t >= 1 ? ` et perd ${k(3)} ATQ` : ''}.${t >= 2 ? ' Ses voisins sont Brisés (1 tour).' : ''}${t >= 3 ? ' Sous le quart de ses PV, elle passe dans votre camp.' : ''}`,
  up: ['La cible perd de l’ATQ', 'Brise aussi ses voisins', 'Une cible sous le quart de ses PV change de camp'],
  act: {
    k: 'd', cat: 's', c: 2, p: 11,
    fx: (G, u, x) => {
      if (x.isChef || !alive(x)) return;
      const T = pwT(u);
      G.weak(x, 3); if (T >= 1) lessAtq(x, G.sc(u, 3));
      if (T >= 2) G.near(x).forEach(n => G.weak(n, 1));
      if (T >= 3 && x.hp * 4 <= x.maxHp) G.steal(x, u.own);
    },
    aiv: (G, u, t) => {
      if (!t || t.isChef) return 0;
      const T = pwT(u), d = t.s ? 0 : moveDmg(u, MOVES[CARDS[u.id].pmv], t), left = t.hp - Math.max(0, d - (t.ar || 0));
      return (t.weak > 1 ? 1 : tval(t) * 0.35) - (t.tor > 0 ? 4 : 0) + (T >= 1 ? 2 : 0) + (T >= 2 ? G.near(t).filter(n => !n.weak).length * 2 : 0) + (T >= 3 && left > 0 && left * 4 <= t.maxHp ? tval(t) * 1.5 + 10 : 0);
    },
  },
});
heroPower('miroir', {
  pp: 'elegant woman in a silver mirror mask raising a shimmering hexagonal mirror, an enemy energy beam bouncing straight back at the shooter',
  n: 'Reflets',
  bio: 'Restauratrice de miroirs anciens au musée, elle est passée de l’autre côté du verre pendant l’Onde. Elle en est revenue capable de tirer un reflet de chaque héros qui lui fait face, et de le faire combattre à ses côtés.',
  txt: (k, t) => `Chaque ${t >= 1 ? 'attaque subie est renvoyée' : 'tir subi est renvoyé'} ${t >= 3 ? 'en entier' : 'à moitié'} à son auteur. Fin de tour : Champ de force${t >= 2 ? '' : ' (un tour sur deux)'}.`,
  up: ['Renvoie aussi les coups de mêlée', 'Récupère son Champ de force à chaque tour', 'Renvoie les coups en entier'],
  on: {
    struck: (G, x, u, m) => {
      const T = pwT(x);
      if (!alive(x) || !u || u.isChef || !alive(u) || !(m.k === 'd' || (T >= 1 && m.k === 'm'))) return;
      ev('txt', x.uid, 'Reflet !', 'buff');
      G.dmg(u, Math.max(1, Math.round(moveDmg(u, m, x) * (T >= 3 ? 1 : 0.5))));
    },
    end: (G, u) => { u.pc = (u.pc || 0) + 1; if ((pwT(u) >= 2 || u.pc % 2 === 0) && !u.s) G.kw(u, 's'); },
  },
});
heroPower('hypno', {
  pp: 'stage hypnotist in a top hat swinging a glowing pocket watch, a spiral of cyan light pulling an enemy hero into a trance',
  n: 'Tic-tac',
  bio: 'Hypnotiseur de music-hall, il faisait aboyer les spectateurs pour amuser la salle. L’Onde a rendu sa montre irrésistible : un tic-tac, et l’ennemi rentre chez lui, ou frappe ses amis.',
  txt: (k, t) => `Entrée : renvoie en main le héros adverse le plus cher. Fin de tour : ${t >= 1 ? 'le plus fort héros adverse' : 'un héros adverse'}, hypnotisé, frappe ${t >= 3 ? '2 voisins' : 'un voisin'}${t >= 2 ? ', puis il est Brisé' : ''}.`,
  up: ['Hypnotise le héros adverse le plus fort', 'Le héros hypnotisé est Brisé (1 tour)', 'Le héros hypnotisé frappe deux voisins'],
  on: {
    enter: (G, u) => { const x = G.foes(u.own).sort((a, b) => CARDS[b.id].cost - CARDS[a.id].cost || tval(b) - tval(a))[0]; if (x) G.bounce(x); },
    end: (G, u) => {
      const T = pwT(u), f = G.foes(u.own).filter(x => G.near(x).length && !x.stun && !x.frz);
      const x = T >= 1 ? byStr(f)[0] : G.rnd(f);
      if (!x) return;
      ev('txt', x.uid, 'Hypnotisé !', 'deb');
      shuffle(G.near(x)).slice(0, T >= 3 ? 2 : 1).forEach(v => G.dmg(v, Math.max(1, Math.round(effA(x) * defMul(x, v, mcat(MOVES[basicMove(CARDS[x.id])]))))));   // le héros hypnotisé frappe avec son attaque simple : sa catégorie
      if (T >= 2 && alive(x)) G.weak(x, 1);
    },
  },
});
heroPower('reveur', {
  pp: 'serene dreamer floating cross-legged above the ground with eyes closed, a starry dream bubble spreading sleep over the enemies and soft healing light over his allies',
  n: 'Songe partagé',
  bio: 'Il dort depuis la nuit de l’Onde, et pourtant il se bat. Son rêve déborde sur la ville : les ennemis y sombrent, ses amis y reprennent des forces.',
  txt: (k, t) => `Entrée et fin de tour : ${t >= 2 ? 'le héros adverse le plus fort' : 'un héros adverse au hasard'} s’endort (Sonné).${t >= 1 ? ` Vos héros récupèrent ${k(t >= 3 ? 9 : 5)} PV.` : ''}`,
  up: ['Vos héros récupèrent des PV', 'Endort le héros adverse le plus fort', 'Soin plus fort'],
  on: {
    enter: (G, u) => CARDS.reveur.end(G, u),
    end: (G, u) => {
      const T = pwT(u), f = G.foes(u.own).filter(x => !x.stun);
      const a = T >= 2 ? byStr(f)[0] : G.rnd(f);
      if (a) G.stun(a);
      if (T >= 1) G.allies(u.own).forEach(m => G.heal(m, G.sc(u, T >= 3 ? 9 : 5)));
    },
  },
});
heroPower('sibylle', {
  pp: 'hooded prophetess with glowing pink eyes holding up a cracked crystal sphere, omens of doom spiraling out of it toward the enemies',
  n: 'Augure funeste',
  bio: 'Présentatrice de la météo, elle a annoncé l’Onde une heure avant qu’elle tombe. Depuis, ses prédictions ne se trompent jamais : quand elle annonce votre chute, vos genoux lâchent.',
  txt: (k, t) => `Entrée : Brise tous les héros adverses (${t >= 3 ? 3 : 2} tours). Les Brisés ont −${k(t >= 1 ? 4 : 3)} ATQ et subissent ${k(t >= 2 ? 7 : 5)} dégâts Psy en fin de tour.`,
  up: ['Malus plus fort', 'Plus de dégâts en fin de tour', 'Brisés 3 tours'],
  on: {
    enter: (G, u) => G.foes(u.own).forEach(x => G.weak(x, pwT(u) >= 3 ? 3 : 2)),
    aura: (key, lv, u) => (key === 'fatq' && u && u.weak > 0 ? -(ptier(lv) >= 1 ? 4 : 3) : 0),
    end: (G, u) => G.foes(u.own).filter(x => x.weak > 0).forEach(x => G.hurt(x, G.sc(u, pwT(u) >= 2 ? 7 : 5), 'psy')),
  },
});
heroPower('morphee', {
  pp: 'lord of dreams with a crown of stars opening his arms wide, a wave of glittering sleep sand and moonlight sweeping over all enemies who collapse asleep',
  n: 'Sommeil profond',
  bio: 'On dit qu’il était anesthésiste à l’hôpital central. L’Onde l’a couronné prince des songes : quand il ouvre les bras, toute la rue s’endort debout.',
  txt: (k, t) => `Endort tous les héros adverses (Sonnés)${t >= 1 ? ` et leur inflige ${k(7)} dégâts Psy` : ''}.${t >= 2 ? ` Vos héros récupèrent ${k(10)} PV.` : ''}${t >= 3 ? ` Le chef adverse subit ${k(10)} dégâts.` : ''}`,
  up: ['Inflige des dégâts Psy aux endormis', 'Vos héros récupèrent des PV', 'Frappe aussi le chef adverse'],
  act: {
    k: 's', tg: 'none', c: 3, ok: (G, u) => G.foes(u.own).length > 0, no: 'Aucun héros adverse à endormir',
    fx: (G, u) => {
      const T = pwT(u);
      G.foes(u.own).forEach(x => { if (T >= 1) G.hurt(x, G.sc(u, 7), 'psy'); if (alive(x)) G.stun(x); });
      if (T >= 2) G.allies(u.own).forEach(a => G.heal(a, G.sc(u, 10)));
      if (T >= 3) G.hurt(G.chef(1 - u.own), G.sc(u, 10), 'psy');
    },
    aiv: (G, u) => {
      const T = pwT(u), c = G.chef(1 - u.own);
      if (T >= 3 && G.sc(u, 10) >= c.hp + c.ar) return 1000;
      return G.foes(u.own).reduce((n, x) => n + (x.stun ? 0 : tval(x) * 0.5) + (T >= 1 ? Math.min(G.sc(u, 7), x.hp + x.ar) * 0.8 : 0), 0)
        + (T >= 2 ? G.allies(u.own).reduce((n, a) => n + Math.min(a.maxHp - a.hp, G.sc(u, 10)) * 0.4, 0) : 0) + (T >= 3 ? G.sc(u, 10) * 0.8 : 0);
    },
  },
});
heroPower('neant', {
  pp: 'queen of the void with a pink crown floating in front of a swirling black abyss, enemies frozen and screaming as the darkness swallows their minds',
  n: 'Abîme',
  bio: 'Elle a regardé l’Onde droit dans les yeux, et l’Onde a cligné la première. Reine d’un royaume vide, elle y entraîne les esprits qui croisent son regard.',
  txt: (k, t) => `Entrée : Sonne tous les héros adverses, ${k(8)} Tourment à chacun${t >= 2 ? ', Amnésie au plus fort' : ''}.${t >= 1 ? ` Chaque nouvel adversaire : ${k(8)} Tourment.` : ''}${t >= 3 ? ' Dernier mot : les Sonne tous.' : ''}`,
  up: ['Chaque héros adverse qui arrive reçoit du Tourment', 'Le héros adverse le plus fort subit Amnésie', 'Dernier mot : Sonne tous les héros adverses'],
  on: {
    enter: (G, u) => {
      const f = G.foes(u.own);
      f.forEach(x => { G.stun(x); G.tor(x, G.sc(u, 8)); });
      if (pwT(u) >= 2) { const s = byStr(f.filter(x => !x.mute))[0]; if (s) G.mute(s); }
    },
    foeEnter: (G, o, u) => { if (pwT(o) >= 1) G.tor(u, G.sc(o, 8)); },
    death: (G, u) => { if (pwT(u) >= 3) G.foes(u.own).forEach(x => G.stun(x)); },
  },
});
heroPower('psyche', {
  pp: 'psychic queen with a glowing crown and third eye reaching out one hand, glowing pink threads of thought pulling an enemy hero to her side',
  n: 'Prise d’âme',
  bio: 'Neurologue spécialiste du coma, elle a plongé dans l’esprit de ses patients pendant l’Onde et n’en est jamais tout à fait ressortie. Les volontés faibles, elle les garde.',
  txt: (k, t) => `Tir psychique : si la cible reste sous ${t >= 2 ? 'la moitié' : 'le tiers'} de ses PV, elle passe dans votre camp${t >= 3 ? ` et récupère ${k(15)} PV` : ''}.${t >= 1 ? ` Sinon, elle reçoit ${k(8)} Tourment.` : ''}`,
  up: ['Une cible qui résiste reçoit du Tourment', 'Prend le contrôle sous la moitié des PV', 'Le héros pris récupère des PV'],
  act: {
    k: 'd', cat: 's', c: 2, p: 12,
    fx: (G, u, x) => {
      if (x.isChef || !alive(x)) return;
      const T = pwT(u);
      if (x.hp * (T >= 2 ? 2 : 3) <= x.maxHp) { G.steal(x, u.own); if (T >= 3 && x.own === u.own) G.heal(x, G.sc(u, 15)); }
      else if (T >= 1) G.tor(x, G.sc(u, 8));
    },
    aiv: (G, u, t) => {
      if (!t || t.isChef) return 0;
      const T = pwT(u), d = t.s ? 0 : moveDmg(u, MOVES[CARDS[u.id].pmv], t), left = t.hp - Math.max(0, d - (t.ar || 0));
      if (left > 0 && left * (T >= 2 ? 2 : 3) <= t.maxHp) return tval(t) * 1.5 + 12;
      return T >= 1 && left > 0 && freeNeg(t, 'tor') ? Math.min(G.sc(u, 8), left) * 0.4 : 0;
    },
  },
});
heroPower('tisseuse', {
  pp: 'dream weaver with a crown spinning glowing violet threads between her fingers, a vast web of nightmares stretched over the enemies who writhe in it',
  n: 'Toile de cauchemars',
  bio: 'Brodeuse dans un atelier de haute couture, elle cousait encore à l’aube quand l’Onde est passée. Elle tisse maintenant les rêves des autres, et ses mauvais rêves ne se défont pas.',
  txt: (k, t) => `Les héros adverses ont −${k(3)} ATQ${t >= 1 ? ` et −${k(3)} DSP` : ''}. Entrée et fin de tour : ${k(t >= 2 ? 8 : 5)} Tourment à chacun.${t >= 3 ? ` Fin de tour : ${k(6)} dégâts au chef adverse.` : ''}`,
  up: ['Les héros adverses perdent de la DSP', 'Plus de Tourment', 'Fin de tour : le chef adverse subit des dégâts'],
  on: {
    aura: (key, lv) => (key === 'fatq' ? -3 : key === 'fdsp' && ptier(lv) >= 1 ? -3 : 0),
    enter: (G, u) => G.foes(u.own).forEach(x => G.tor(x, G.sc(u, pwT(u) >= 2 ? 8 : 5))),
    end: (G, u) => {
      const T = pwT(u);
      G.foes(u.own).forEach(x => G.tor(x, G.sc(u, T >= 2 ? 8 : 5)));
      if (T >= 3) G.hurt(G.chef(1 - u.own), G.sc(u, 6), 'psy');
    },
  },
});

/* ---------- La Meute Sauvage ----------
   Bêtes de la ville et de la forêt : elles chassent en bande, grandissent ensemble et ne lâchent jamais une proie blessée. */
heroPower('chacal', {
  pp: 'scrawny golden jackal lunging with bared fangs at a wounded enemy, ears flat, dust kicked up behind it',
  n: 'Charognard',
  bio: 'Il rôdait autour des décharges de la petite couronne quand l’Onde a frappé. Il a gardé son flair : il sent les blessés à trois rues et ne les lâche plus.',
  txt: (k, t) => `+50 % de dégâts aux héros sous la moitié de leurs PV.${t >= 1 ? ` K.O. : il reprend ${k(8)} PV${t >= 2 ? ' et +2 ATQ' : ''}.` : ''}${t >= 3 ? ' Puis il rejoue (1 fois par tour).' : ''}`,
  up: ['Un K.O. le soigne', 'Un K.O. lui donne +2 ATQ', 'Rejoue après un K.O. (une fois par tour)'],
  on: {
    dmul: (u, m, t) => (t.hp * 2 < t.maxHp ? 1.5 : 1),
    hit: (G, u, t) => {
      const T = pwT(u);
      if (T < 1 || !t || t.isChef || t.hp > 0) return;
      G.heal(u, G.sc(u, 8)); if (T >= 2) G.stat(u, 2);
      if (T >= 3 && !u.pt) { u.pt = 1; u.att = Math.max(0, u.att - 1); ev('txt', u.uid, 'Encore !', 'buff'); }
    },
  },
});
heroPower('hyene', {
  pp: 'laughing spotted hyena with a wide manic grin snapping at an enemy, other hyena silhouettes cackling in the shadows behind her',
  n: 'Fou rire',
  bio: 'Échappée de la ménagerie du Jardin des Plantes la nuit de l’Onde, elle a appris à rire comme un humain. Plus la bande est grande, plus son rire fait peur.',
  txt: (k, t) => `Ses coups : +${t >= 2 ? 30 : 20} % par allié de la Meute collé à elle.${t >= 1 ? ' Un héros adverse tombe : +1 ATQ.' : ''}${t >= 3 ? ' Pas de riposte.' : ''}`,
  up: ['+1 ATQ quand un héros adverse tombe', '+30 % par allié de la Meute collé à elle', 'Ne subit plus de riposte'],
  on: {
    dmul: u => 1 + (pwT(u) >= 2 ? 0.3 : 0.2) * meuteN(u),
    anyDeath: (G, o, dead) => { if (pwT(o) >= 1 && dead.own !== o.own && alive(o)) G.stat(o, 1); },
    norip: u => pwT(u) >= 3,
  },
});
heroPower('louveteau', {
  pp: 'fluffy grey wolf cub howling proudly on a rock, a ghostly giant wolf silhouette glowing behind it showing what it will become',
  n: 'Grandir dans la meute',
  bio: 'Né dans un terrain vague la nuit de l’Onde, il n’a jamais connu la forêt. La meute l’a adopté : à chaque combat à ses côtés, il grandit un peu plus.',
  txt: (k, t) => `Fin de tour : s’il touche un allié de la Meute, +${t >= 1 ? 2 : 1} ATQ et +${k(4)} PV max${t >= 2 ? ' (sinon +1 ATQ)' : ''}.${t >= 3 ? ` Il gagne aussi ${k(4)} Armure.` : ''}`,
  up: ['+2 ATQ par tour avec la meute', 'Grandit même seul (+1 ATQ)', 'Gagne de l’Armure à chaque fin de tour'],
  on: {
    end: (G, u) => {
      const T = pwT(u);
      if (meuteN(u)) { G.stat(u, T >= 1 ? 2 : 1); G.hpmax(u, G.sc(u, 4)); } else if (T >= 2) G.stat(u, 1);
      if (T >= 3) G.ar(u, G.sc(u, 4));
    },
  },
});
heroPower('faucon', {
  pp: 'storm falcon diving at full speed with wings folded, crackling lightning trailing from its talons, about to strike its prey',
  n: 'Piqué',
  bio: 'Il nichait au sommet de la Grande Antenne quand l’Onde l’a frappé. Depuis, il plonge avec la foudre au bout des serres, et aucune hauteur ne protège sa proie.',
  txt: (k, t) => `Pique sur un ennemi, chef compris : ${k(t >= 2 ? 14 : 10)} dégâts Foudre${t >= 1 ? ', la cible est Brisée (1 tour)' : ''}.${t >= 3 ? ` Puis ${k(6)} à un 2e ennemi au hasard.` : ''}`,
  up: ['La cible est Brisée', 'Plus de dégâts', 'Frappe un deuxième ennemi'],
  act: {
    k: 's', tg: 'foe', c: 2,
    fx: (G, u, t) => {
      const T = pwT(u);
      G.hurt(t, G.sc(u, T >= 2 ? 14 : 10), 'foudre');
      if (T >= 1 && !t.isChef && alive(t)) G.weak(t, 1);
      if (T >= 3) { const o = G.rnd(G.foes(u.own).filter(x => x !== t).concat(t.isChef ? [] : [G.chef(1 - u.own)])); if (o) G.hurt(o, G.sc(u, 6), 'foudre'); }
    },
    aiv: (G, u, t) => {
      const T = pwT(u), d = G.sc(u, T >= 2 ? 14 : 10) * (t.isChef ? 1 : typeMult('foudre', utype(t)) * (t.weak ? BRISE_IN : 1)), hp = t.hp + t.ar;
      if (t.isChef) return d >= hp ? 1000 : d * 1.3 + (T >= 3 ? 4 : 0);
      if (t.s) return 1;
      return (d >= hp ? tval(t) + hp : Math.min(d, hp) * 0.9 + (T >= 1 && freeNeg(t, 'weak') && !t.weak ? 2 : 0)) + (T >= 3 ? 4 : 0);
    },
  },
});
heroPower('loupgris', {
  pp: 'grey wolf howling to the sky right after a bite, the howl rippling as a visible wave that makes the nearby pack bristle and glow',
  n: 'Hurlement de chasse',
  bio: 'Vieux loup des forêts de l’Est, arrivé en ville en suivant l’odeur de l’Onde. À chaque morsure, il hurle, et toute la meute sent le sang.',
  txt: (k, t) => `Frappe : il gagne +${t >= 1 ? 2 : 1} ATQ, ses voisins de la Meute +1 ATQ${t >= 2 ? ` et ${k(4)} Armure` : ''}.${t >= 3 ? ' Ils deviennent Survoltés (1 tour).' : ''}`,
  up: ['+2 ATQ pour lui à chaque frappe', 'Ses voisins de la Meute gagnent aussi de l’Armure', 'Ses voisins de la Meute deviennent Survoltés'],
  on: {
    hit: (G, u) => {
      const T = pwT(u);
      G.stat(u, T >= 1 ? 2 : 1);
      mates(u).filter(o => facOf(o) === 'meute').forEach(o => { G.stat(o, 1); if (T >= 2) G.ar(o, G.sc(u, 4)); if (T >= 3) G.up(o, 1); });
    },
  },
});
heroPower('chamane', {
  pp: 'forest shaman in a hooded cloak of leaves raising a carved wooden staff, green spirit animals of light swirling around her allies and healing them',
  n: 'Esprits de la forêt',
  bio: 'Herboriste du marché de Belleville, elle soignait les chats du quartier avec ses tisanes. L’Onde lui a ouvert l’oreille aux esprits des bêtes : la meute ne part plus sans elle.',
  txt: (k, t) => `Fin de tour : soigne ${k(t >= 1 ? 7 : 5)} PV à vos héros${t >= 3 ? ' et efface leurs statuts' : ''}. Ses voisins : +${k(t >= 2 ? 5 : 3)} ATQ.`,
  up: ['Soin plus fort', 'Ses voisins gagnent plus d’ATQ', 'Efface aussi les statuts de vos héros'],
  on: {
    end: (G, u) => { const T = pwT(u); G.allies(u.own).forEach(m => { G.heal(m, G.sc(u, T >= 1 ? 7 : 5)); if (T >= 3 && (m.stun || NEG.some(s => m[s]))) G.cleanse(m); }); },
    aura: (key, lv, u, src) => (key === 'atq' && u && src && u !== src && !u.isChef && adj(u, src) ? (ptier(lv) >= 2 ? 5 : 3) : 0),
  },
});
heroPower('ours', {
  pp: 'huge cave bear rising on its hind legs with a furious roar, swiping a massive clawed paw at an attacker, thick winter fur bristling',
  n: 'Fourrure d’hiver',
  bio: 'Il hibernait dans les catacombes sous la ville quand l’Onde l’a réveillé, de très mauvaise humeur. Sa fourrure arrête les coups, et ceux qui le frappent reçoivent la patte.',
  txt: (k, t) => `Fin de tour : +${k(t >= 3 ? 8 : 5)} PV et +${k(t >= 3 ? 6 : 3)} Armure.${t >= 1 ? ` Qui le frappe en mêlée prend ${k(6)} dégâts.` : ''}${t >= 2 ? ' Ses voisins de la Meute : −20 % de dégâts.' : ''}`,
  up: ['Coup de patte sur qui le frappe en mêlée', 'Protège ses voisins de la Meute', 'Plus de soin et d’Armure'],
  on: {
    end: (G, u) => { const T = pwT(u); G.heal(u, G.sc(u, T >= 3 ? 8 : 5)); G.ar(u, G.sc(u, T >= 3 ? 6 : 3)); },
    struck: (G, x, u, m) => { if (pwT(x) >= 1 && m.k === 'm' && alive(x) && u && !u.isChef && alive(u)) { ev('txt', x.uid, 'Coup de patte !', 'buff'); G.hurt(u, G.sc(x, 6), 'neutre'); } },
    guardOf: (o, t) => (pwT(o) >= 2 && facOf(t) === 'meute' ? 0.8 : 1),
  },
});
heroPower('alpha', {
  pp: 'black alpha wolf with a fiery red mane standing on a rooftop ledge, howling an order while the pack charges past him',
  n: 'Loi de l’alpha',
  bio: 'Il a pris la tête des chiens errants du port la nuit de l’Onde, et aucun ne l’a défié deux fois. Près de lui, la meute mord plus fort.',
  txt: (k, t) => `Vos héros ont +${k(3)} ATQ ; ses voisins, +${k(t >= 2 ? 6 : 3)} de plus.${t >= 1 ? ' Frappe : ses voisins deviennent Survoltés (1 tour).' : ''}${t >= 3 ? ' Ils gagnent aussi +1 ATQ.' : ''}`,
  up: ['Frappe : ses voisins deviennent Survoltés', 'Bonus plus fort pour ses voisins', 'Frappe : ses voisins gagnent aussi +1 ATQ'],
  on: {
    aura: (key, lv, u, src) => (key !== 'atq' ? 0 : 3 + (u && src && u !== src && !u.isChef && adj(u, src) ? (ptier(lv) >= 2 ? 6 : 3) : 0)),
    hit: (G, u) => { const T = pwT(u); if (T >= 1) mates(u).forEach(o => { G.up(o, 1); if (T >= 3) G.stat(o, 1); }); },
  },
});
heroPower('lycan', {
  pp: 'man mid-transformation into a werewolf under a full moon, shirt tearing apart, claws and fangs growing, golden eyes blazing',
  n: 'Pleine lune',
  bio: 'Videur de boîte de nuit, mordu par un chien errant la nuit de l’Onde. Depuis, il sent la lune monter en lui : quand il la laisse sortir, il ne reste plus grand-chose de l’homme.',
  txt: (k, t) => `Se transforme : +${k(5)} ATQ et ${k(15)} PV soignés${t >= 1 ? `, +${k(10)} PV max` : ''}.${t >= 2 ? ' Survolté (2 tours).' : ''}${t >= 3 ? ` Ses voisins de la Meute : +${k(3)} ATQ.` : ''}`,
  up: ['Gagne aussi des PV max', 'Devient Survolté', 'Ses voisins de la Meute gagnent de l’ATQ'],
  act: {
    k: 's', tg: 'none', c: 3,
    fx: (G, u) => {
      const T = pwT(u);
      ev('txt', u.uid, 'Pleine lune !', 'buff');
      G.stat(u, G.sc(u, 5)); if (T >= 1) G.hpmax(u, G.sc(u, 10)); G.heal(u, G.sc(u, 15));
      if (T >= 2) G.up(u, 2);
      if (T >= 3) mates(u).filter(o => facOf(o) === 'meute').forEach(o => G.stat(o, G.sc(u, 3)));
    },
    aiv: (G, u) => (G.foes(u.own).length || G.chef(1 - u.own).hp > 0 ? 10 + G.sc(u, 5) * 1.5 + Math.min(u.maxHp - u.hp, G.sc(u, 15)) * 0.5 + (u.d && !u.mute ? 8 : 0) : 0),
  },
});
heroPower('tigredents', {
  pp: 'sabre-toothed tiger leaping with jaws wide open, its huge fangs punching straight through a steel armor plate, sparks and shards flying',
  n: 'Crocs-sabres',
  bio: 'L’Onde a rendu vie à un squelette du Muséum, et il a quitté sa vitrine en rugissant. Ses crocs de trente centimètres traversent tout, blindage compris.',
  txt: (k, t) => `Ses crocs ajoutent l’Armure de la cible à ses dégâts.${t >= 1 ? ' Frappe : la cible saigne (Brisée, 1 tour).' : ''}${t >= 2 ? ` K.O. : +${k(10)} PV.` : ''}${t >= 3 ? ' Pas de riposte.' : ''}`,
  up: ['La cible est Brisée', 'Un K.O. le soigne', 'Ne subit plus de riposte'],
  on: {
    dadd: (u, m, t) => (t && !t.isChef ? t.ar || 0 : 0),
    hit: (G, u, t) => {
      const T = pwT(u);
      if (!t || t.isChef) return;
      if (T >= 1 && alive(t)) G.weak(t, 1);
      if (T >= 2 && t.hp <= 0) G.heal(u, G.sc(u, 10));
    },
    norip: u => pwT(u) >= 3,
  },
});
heroPower('mammouth', {
  pp: 'woolly mammoth trumpeting with its trunk raised, standing over smaller allies like a living wall, tusks lowered toward the enemy',
  n: 'Mémoire du troupeau',
  bio: 'L’Onde l’a tiré d’un bloc de glace dans les chambres froides des anciennes halles. Il a retrouvé un troupeau, la meute, et il n’oublie jamais un camarade tombé.',
  txt: (k, t) => `Un allié tombe : +3 ATQ et +${k(6)} Armure${t >= 3 ? `, vos autres héros +${k(6)} Armure` : ''}.${t >= 1 ? ` Entrée : vos héros +${k(8)} Armure.` : ''}${t >= 2 ? ' Ses voisins : −20 % de dégâts.' : ''}`,
  up: ['Entrée : vos héros gagnent de l’Armure', 'Ses voisins subissent 20 % de dégâts en moins', 'Un allié tombé arme aussi vos autres héros'],
  on: {
    anyDeath: (G, o, dead) => {
      if (dead.own !== o.own || !alive(o)) return;
      ev('txt', o.uid, 'Il se souvient…', 'buff'); G.stat(o, 3); G.ar(o, G.sc(o, 6));
      if (pwT(o) >= 3) others(G, o).forEach(m => G.ar(m, G.sc(o, 6)));
    },
    enter: (G, u) => { if (pwT(u) >= 1) G.allies(u.own).forEach(m => G.ar(m, G.sc(u, 8))); },
    guardOf: o => (pwT(o) >= 2 ? 0.8 : 1),
  },
});
heroPower('behemoth', {
  pp: 'colossal horned beast rearing up and slamming its front legs into the ground, a shockwave of cracked earth and ice sweeping over every enemy',
  n: 'Piétinement',
  bio: 'Il a surgi du fleuve gelé au matin de l’Onde, haut comme un immeuble. Personne ne sait d’où il vient, mais quand il retombe sur ses pattes, tout le quartier tremble.',
  txt: (k, t) => `Piétine tous les héros adverses${t >= 3 ? ' et le chef' : ''} (mêlée), sans riposte : Brisés (2 tours).${t >= 1 ? ` Il gagne ${k(12)} Armure.` : ''}${t >= 2 ? ' Le plus fort est Sonné.' : ''}`,
  up: ['Gagne de l’Armure', 'Sonne le héros adverse le plus fort', 'Piétine aussi le chef adverse'],
  act: {
    k: 'm', cat: 'p', c: 3, p: 5, all: u => (pwT(u) >= 3 ? 2 : 1), leap: 1, norip: 1,
    fx: (G, u, x) => { if (!x.isChef && alive(x)) G.weak(x, 2); },
    post: (G, u) => {
      const T = pwT(u);
      if (T >= 1 && alive(u)) G.ar(u, G.sc(u, 12));
      if (T >= 2) { const s = strongest(G.foes(u.own)); if (s) G.stun(s); }
    },
    aiv: (G, u) => G.foes(u.own).reduce((n, x) => n + (x.weak ? 0 : tval(x) * 0.25), 0) + (pwT(u) >= 2 && G.foes(u.own).length ? tval(strongest(G.foes(u.own))) * 0.5 : 0),
  },
});
heroPower('fenrir', {
  pp: 'gigantic white wolf with glowing pink eyes leaping with jaws open wide enough to swallow an enemy whole, icy lightning crackling in its fur',
  n: 'Dévoreur',
  bio: 'Les vieux récits parlaient d’un loup qui avalerait le monde. L’Onde l’a tiré de ces légendes jusque dans les rues de Néo-Lutèce : il a faim, et il commence par les plus faibles.',
  txt: (k, t) => `Bondit sur n’importe quel héros, sans riposte. Sous ${t >= 2 ? 'le tiers' : 'le quart'} de ses PV, la cible est dévorée.${t >= 1 ? ` Cible dévorée ou K.O. : Fenrir reprend ${k(15)} PV${t >= 3 ? ', puis rejoue' : ''}.` : ''}`,
  up: ['Dévorer le soigne', 'Dévore sous le tiers des PV', 'Rejoue après avoir dévoré'],
  act: {
    k: 'm', cat: 'p', c: 2, p: 12, leap: 1, norip: 1,
    fx: (G, u, x) => {
      if (x.isChef) return;
      const T = pwT(u);
      if (alive(x) && x.hp * (T >= 2 ? 3 : 4) <= x.maxHp) { ev('txt', x.uid, 'Dévoré !', 'deb'); G.kill(x); }
      if (x.hp > 0) return;
      if (T >= 1) G.heal(u, G.sc(u, 15));
      if (T >= 3 && !u.pt) { u.pt = 1; u.att = Math.max(0, u.att - 1); ev('txt', u.uid, 'Encore faim !', 'buff'); }
    },
    aiv: (G, u, t) => {
      if (!t || t.isChef) return 0;
      const T = pwT(u), d = t.s ? 0 : moveDmg(u, MOVES[CARDS[u.id].pmv], t), left = t.hp - Math.max(0, d - (t.ar || 0));
      return left > 0 && left * (T >= 2 ? 3 : 4) <= t.maxHp ? tval(t) + left + 6 : 0;
    },
  },
});
}
