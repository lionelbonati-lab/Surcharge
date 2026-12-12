'use strict';
/* ============ Pouvoirs : Le Syndicat Néon (neon) et L’Ordre de l’Aube (celeste) ============
   Même format que powers.js (heroPower). Chargé juste après powers.js : l’ordre des fichiers fixe les identifiants des pouvoirs actifs. */
{
/* Aides locales, dans un bloc pour ne pas croiser les noms des autres fichiers. */
const nbOf = x => (x && !x.isChef ? B.p[x.own].board.filter(o => o !== x && alive(o) && adj(o, x)) : []);   // voisins d’un héros, même s’il vient de tomber
const hurtest = (i, n) => G.allies(i).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, n);   // vos héros les plus blessés
const room = i => canSum(i, 'drone') && freeCells(i).length > 1;   // les invocations automatiques laissent toujours une case libre
const drones = i => G.allies(i).filter(x => x.id === 'drone');
const bad = x => x.stun || NEG.some(s => x[s]);

/* ---------- Le Syndicat Néon ----------
   Hackers, gangs, drones et néons. Leurs pouvoirs sabotent (Amnésie, défenses arrachées), invoquent des Drones
   et frappent là où on ne les attend pas. Les héros de type Néon bondissent sur n’importe quelle case (Bond). */
heroPower('glitch', {
  pp: 'flickering like a corrupted video signal, his body breaking into cyan and pink pixels, a glitching hexagonal force field around him',
  n: 'Bug d’affichage',
  bio: 'Joueur en ligne de quatorze ans, il était connecté quand l’Onde a traversé son écran. Depuis, il saute d’une image à l’autre : on le frappe, et il n’est déjà plus vraiment là.',
  txt: (k, t) => `Arrive avec un Champ de force${t >= 3 ? ', qu’il récupère en fin de tour s’il a frappé' : ''}.${t >= 1 ? ' Frappe : la cible est Brisée (1 tour).' : ''} Dernier mot : piochez ${t >= 2 ? '2 cartes' : '1 carte'}.`,
  up: ['Ses coups Brisent la cible', 'Dernier mot : piochez 2 cartes', 'Récupère son Champ de force s’il a frappé'],
  on: {
    enter: (G, u) => G.kw(u, 's'),
    hit: (G, u, t) => { if (pwT(u) >= 1 && t && !t.isChef && alive(t)) G.weak(t, 1); },
    end: (G, u) => { if (pwT(u) >= 3 && u.att > 0 && !u.s) G.kw(u, 's'); },
    death: (G, u) => G.draw(u.own, pwT(u) >= 2 ? 2 : 1),
  },
});
heroPower('voyou', {
  pp: 'hooded dock thug cracking his knuckles, flanked by his gang in the neon-lit harbor fog, shipping containers behind',
  n: 'Loi du nombre',
  bio: 'Petit caïd des docks, il ne se bat jamais seul : depuis l’Onde, il sent sa bande autour de lui comme une meute. Même à terre, il trouve le moyen d’envoyer la note au chef d’en face.',
  txt: (k, t) => `+${t >= 1 ? 30 : 20} % de dégâts par allié collé à lui${t >= 3 ? ', sans riposte' : ''}. Dernier mot : ${k(t >= 2 ? 10 : 5)} dégâts au chef adverse.`,
  up: ['+30 % de dégâts par allié collé', 'Dernier mot : dégâts doublés', 'Ne subit plus de riposte'],
  on: {
    dmul: u => 1 + (pwT(u) >= 1 ? 0.3 : 0.2) * mates(u).length,
    norip: u => pwT(u) >= 3,
    death: (G, u) => G.hurt(G.chef(1 - u.own), G.sc(u, pwT(u) >= 2 ? 10 : 5), 'neutre'),
  },
});
heroPower('coureuse', {
  pp: 'racing past on a neon motorbike, swinging a glowing chain at an enemy, pink light trails streaking behind her',
  n: 'Rodéo néon',
  bio: 'Pilote de rodéos nocturnes sur le périphérique, elle a pris l’Onde de plein fouet à deux cents à l’heure. Elle frappe en passant et file avant qu’on comprenne d’où venait le coup.',
  txt: (k, t) => `Fonce sur n’importe quel héros adverse${t >= 3 ? ' et le frappe 2 fois' : ''}, sans riposte.${t >= 2 ? ' La cible est Brisée (1 tour).' : ''}${t >= 1 ? ' Puis elle file : Champ de force.' : ''}`,
  up: ['Repart avec un Champ de force', 'La cible est Brisée (1 tour)', 'Frappe deux fois'],
  act: {
    k: 'm', cat: 'p', c: 1, p: 9, leap: 1, norip: 1, hits: T => (T >= 3 ? 2 : 1),
    fx: (G, u, x) => { if (pwT(u) >= 2 && !x.isChef && alive(x)) G.weak(x, 1); },
    post: (G, u) => { if (pwT(u) >= 1 && alive(u) && !u.s) G.kw(u, 's'); },
    aiv: (G, u, t) => (t && !t.isChef ? effA(t) * 0.4 + (pwT(u) >= 2 && !t.weak ? tval(t) * 0.2 : 0) : 0) + (pwT(u) >= 1 && !u.s ? 6 : 0),
  },
});
heroPower('guirlande', {
  pp: 'small festive drone strung with blinking string lights, the bulbs overloading and bursting into a shower of sparks over the enemies',
  n: 'Bouquet final',
  bio: 'Drone de vitrine programmé pour clignoter à Noël, détourné par le Syndicat. Ses guirlandes sont branchées sur l’Onde : quand il tombe, tout le quartier en prend plein les yeux.',
  txt: (k, t) => `${t >= 2 ? `Fin de tour : ${k(4)} dégâts Foudre à un héros adverse au hasard. ` : ''}Dernier mot : explose, ${k(6)} dégâts Foudre aux héros adverses${t >= 1 ? ' (Brisés 1 tour)' : ''}${t >= 3 ? ' et au chef' : ''}.`,
  up: ['Les héros touchés par l’explosion sont Brisés', 'Fin de tour : une décharge au hasard', 'L’explosion touche aussi le chef'],
  on: {
    end: (G, u) => { if (pwT(u) < 2) return; const f = G.rnd(G.foes(u.own)); if (f) G.hurt(f, G.sc(u, 4), 'foudre'); },
    death: (G, u) => {
      const T = pwT(u);
      ev('txt', 'c' + u.own, 'Bouquet final !', 'sup');
      G.foes(u.own).forEach(f => { G.hurt(f, G.sc(u, 6), 'foudre'); if (T >= 1 && alive(f)) G.weak(f, 1); });
      if (T >= 3) G.hurt(G.chef(1 - u.own), G.sc(u, 6), 'foudre');
    },
  },
});
heroPower('hackeuse', {
  pp: 'hooded hacker typing on a holographic keyboard floating in the air, a swarm of hijacked delivery drones rising behind her',
  n: 'Botnet',
  bio: 'Étudiante en informatique, elle a pris l’Onde par la fibre optique. Elle pirate les drones de livraison du quartier et en fait sa petite armée.',
  txt: (k, t) => `Entrée : invoque ${t >= 3 ? '2 Drones piratés' : 'un Drone piraté'}${t >= 1 ? `, avec ${k(6)} Armure` : ''}.${t >= 2 ? ' Frappe : vos Drones gagnent +1 ATQ.' : ''}`,
  up: ['Ses Drones arrivent avec de l’Armure', 'Ses frappes améliorent vos Drones', 'Pirate deux Drones'],
  on: {
    enter: (G, u) => { const T = pwT(u); for (let j = 0; j < (T >= 3 ? 2 : 1); j++) { const d = G.sum(u.own, 'drone'); if (d && T >= 1) G.ar(d, G.sc(u, 6)); } },
    hit: (G, u) => { if (pwT(u) >= 2) drones(u.own).forEach(d => G.stat(d, 1)); },
  },
});
heroPower('receleur', {
  pp: 'opening a long coat lined with stolen gadgets and glowing contraband, holding out a gold coin with a sly grin',
  n: 'Marché noir',
  bio: 'Il revend tout ce qui tombe des camions du port, et depuis l’Onde, il en tombe beaucoup. Avec lui, la bonne affaire arrive toujours au bon moment.',
  txt: (k, t) => `Entrée : +${t >= 2 ? 2 : 1} Énergie${t >= 1 ? `, piochez ${t >= 3 ? '2 cartes' : '1 carte'}` : ''}.`,
  up: ['Piochez 1 carte', '+2 Énergie', 'Piochez 2 cartes'],
  on: { enter: (G, u) => { const T = pwT(u); G.energy(u.own, T >= 2 ? 2 : 1); if (T >= 1) G.draw(u.own, T >= 3 ? 2 : 1); } },
});
heroPower('amplificateur', {
  pp: 'DJ behind turntables on a rooftop, giant speakers pumping visible pink and cyan sound waves that energize the heroes around him',
  n: 'Le drop',
  bio: 'DJ des toits de Néo-Lutèce, il mixait sur la Grande Antenne la nuit de l’Onde. Ses basses font vibrer les os : quand le drop tombe, tout le monde frappe en rythme.',
  txt: (k, t) => `Vos héros ont +${k(2)} ATQ${t >= 1 ? `, ses voisins +${k(4)}` : ''}.${t >= 2 ? ` Fin de tour : ${t >= 3 ? '2 de vos héros au hasard sont Survoltés' : 'un de vos héros au hasard est Survolté'} (1 tour).` : ''}`,
  up: ['Ses voisins reçoivent le double', 'Fin de tour : un héros devient Survolté', 'Deux héros Survoltés'],
  on: {
    aura: (key, lv, u, src) => (key === 'atq' ? 2 + (ptier(lv) >= 1 && u && src && u !== src && !u.isChef && adj(u, src) ? 2 : 0) : 0),
    end: (G, u) => { const T = pwT(u); if (T < 2) return; shuffle(others(G, u)).slice(0, T >= 3 ? 2 : 1).forEach(m => G.up(m, 2)); },   // 2 : il tient jusqu’à la fin de votre prochain tour
  },
});
heroPower('cameleon', {
  pp: 'chameleon-like creature mid-transformation, its scales shifting colors as it takes the shape and stance of the hero it is copying',
  n: 'Mimétisme',
  bio: 'Iguane d’une animalerie du quartier Néon, changé par l’Onde en combattant de taille humaine. Il prend la couleur, la force et parfois les talents de ce qu’il observe.',
  txt: (k, t) => `Copie l’ATQ d’un autre héros si elle est plus haute${t >= 1 ? ', sa Garde, sa Double frappe, son Champ de force' : ''}${t >= 2 ? ' et son passif' : ''}.${t >= 3 ? ' Puis il est Survolté.' : ''}`,
  up: ['Copie aussi Garde, Double frappe et Champ de force', 'Copie aussi son passif', 'Il est aussi Survolté'],
  act: {
    k: 's', tg: 'unit', c: 2, tf: (u, t) => t !== u,
    fx: (G, u, t) => {
      const T = pwT(u), a = Math.max(0, t.atq - u.atq);
      ev('txt', u.uid, 'Mimétisme !', 'buff');
      if (a) G.stat(u, a);
      if (T >= 1) for (const kk of 'gds') if (t[kk] && !u[kk]) G.kw(u, kk);
      if (T >= 2 && !t.mute && (CARDS[t.id].aura || t.xa)) G.absorb(u, t, true);
      if (T >= 3) G.up(u, 2);   // la règle : un pouvoir actif remplace l’attaque, il ne la rend pas ; 2 tours pour que le Survolté serve à sa prochaine attaque (il décompte dès cette fin de tour)
    },
    aiv: (G, u, t) => {
      if (!t || t === u) return -5;
      const T = pwT(u);
      let v = Math.max(0, t.atq - u.atq) * 2.3;
      if (T >= 1) v += (t.d && !u.d ? 12 : 0) + (t.s && !u.s ? 5 : 0) + (t.g && !u.g ? 3 : 0);
      if (T >= 2 && !t.mute && (CARDS[t.id].aura || t.xa) && !u.xa) v += 8;
      return v < 6 ? v - 6 : v + (T >= 3 ? effA(u) * 1.2 : 0);
    },
  },
});
heroPower('casseur', {
  pp: 'mohawked brute smashing a crowbar through a neon shop window, glass shards and sparks exploding around him',
  n: 'Casse-vitrines',
  bio: 'Ancien videur de boîte de nuit, il a pris l’Onde en pleine bagarre de rue. Tout ce qu’il frappe se fêle, et ce qui est fêlé, il le casse.',
  txt: (k, t) => `Frappe : la cible est Brisée (${t >= 2 ? '2 tours' : '1 tour'}).${t >= 1 ? ` +${k(4)} dégâts contre les héros Brisés.` : ''} Dernier mot : ${t >= 3 ? '2 Drones arrivent' : 'un Drone arrive'}.`,
  up: ['Plus de dégâts contre les héros Brisés', 'Brisée 2 tours', 'Dernier mot : 2 Drones'],
  on: {
    dadd: (u, m, t) => (pwT(u) >= 1 && t && !t.isChef && t.weak ? G.sc(u, 4) : 0),
    hit: (G, u, t) => { if (t && !t.isChef && alive(t)) G.weak(t, pwT(u) >= 2 ? 2 : 1); },
    death: (G, u) => { for (let j = 0; j < (pwT(u) >= 3 ? 2 : 1); j++) G.sum(u.own, 'drone'); },
  },
});
heroPower('clown', {
  pp: 'sad clown with a painted tear letting go of a bunch of glowing neon balloon drones that float up into the night',
  n: 'Lâcher de ballons',
  bio: 'Clown de fête foraine au chômage depuis que l’Onde a soufflé le chapiteau. Il a remplacé ses ballons par des drones, et il pleure chacun d’eux comme un vieil ami.',
  txt: (k, t) => `Vos Drones ont +${k(t >= 3 ? 5 : 3)} ATQ.${t >= 1 ? ' Entrée : invoque un Drone.' : ''}${t >= 2 ? ' Quand l’un d’eux tombe, il gagne +2 ATQ.' : ''}`,
  up: ['Entrée : invoque un Drone', 'Chaque Drone perdu lui donne +2 ATQ', 'Drones plus forts'],
  on: {
    aura: (key, lv, u) => (key === 'atq' && u && u.id === 'drone' ? (ptier(lv) >= 3 ? 5 : 3) : 0),
    enter: (G, u) => { if (pwT(u) >= 1) G.sum(u.own, 'drone'); },
    anyDeath: (G, o, dead) => { if (pwT(o) >= 2 && dead.own === o.own && dead.id === 'drone') { ev('txt', o.uid, 'Snif…', 'buff'); G.stat(o, 2); } },
  },
});
heroPower('hacktiviste', {
  pp: 'masked hacktivist aiming a hacked tablet like a pistol, firing a stream of glowing binary code that wipes the target clean',
  n: 'Fuite de données',
  bio: 'Membre masquée d’un collectif qui publie les secrets des puissants. Depuis l’Onde, elle n’a plus besoin d’ordinateur : un regard, et vos pouvoirs fuient sur la place publique.',
  txt: (k, t) => `Tir qui efface le pouvoir de la cible (Amnésie)${t >= 2 ? ' et son Armure' : ''}.${t >= 1 ? ' Piochez 1 carte.' : ''}${t >= 3 ? ' Un voisin de la cible subit aussi Amnésie.' : ''}`,
  up: ['Piochez 1 carte', 'Efface aussi l’Armure', 'Un voisin subit aussi Amnésie'],
  act: {
    k: 'd', cat: 's', c: 2, p: 8,
    fx: (G, u, x) => {
      if (x.isChef) return;
      const T = pwT(u), n = T >= 3 ? G.rnd(nbOf(x).filter(o => !o.mute)) : null;
      if (alive(x)) { G.mute(x); if (T >= 2 && x.ar) { x.ar = 0; ev('txt', x.uid, 'Armure effacée', 'deb'); } }
      if (n) G.mute(n);
    },
    post: (G, u) => { if (pwT(u) >= 1) G.draw(u.own, 1); },
    aiv: (G, u, t) => {
      if (!t || t.isChef || t.mute) return 0;
      const c = CARDS[t.id];
      return (c.pwn ? 6 : 2) + (c.aura ? 8 : 0) + (t.g ? 3 : 0) + (t.d ? 6 : 0) + (t.s ? 4 : 0) + tval(t) * 0.2 + (pwT(u) >= 2 ? (t.ar || 0) * 0.5 : 0);
    },
  },
});
heroPower('hologramme', {
  pp: 'translucent flickering hologram projecting a decoy copy of itself made of light, scan lines running across its body',
  n: 'Leurre',
  bio: 'Ancienne publicité holographique du boulevard, il est devenu conscient la nuit de l’Onde. Il projette des leurres si réalistes qu’on ne sait jamais lequel frapper.',
  txt: (k, t) => `Entrée : projette un Drone-leurre avec Garde${t >= 1 ? ' et Champ de force' : ''}.${t >= 2 ? ' Tant qu’un Drone vous reste, il subit −40 % de dégâts.' : ''}${t >= 3 ? ' Dernier mot : un dernier leurre.' : ''}`,
  up: ['Le leurre a un Champ de force', '−40 % de dégâts tant qu’un Drone vous reste', 'Dernier mot : un dernier leurre'],
  on: {
    enter: (G, u) => { const d = G.sum(u.own, 'drone'); if (d) { G.kw(d, 'g'); if (pwT(u) >= 1) G.kw(d, 's'); } },
    dtake: x => (pwT(x) >= 2 && B.p[x.own].board.some(o => o.id === 'drone' && alive(o)) ? 0.6 : 1),
    death: (G, u) => { if (pwT(u) < 3) return; const d = G.sum(u.own, 'drone'); if (d) { G.kw(d, 'g'); G.kw(d, 's'); } },
  },
});
heroPower('pirate', {
  pp: 'pirate radio host with a headset and a jury-rigged antenna backpack, jamming the airwaves with crackling pink static aimed at incoming enemies',
  n: 'Ondes pirates',
  bio: 'Elle animait une radio pirate depuis un vieux chalutier du port. L’Onde a gonflé son émetteur : elle brouille tout ce qui entre sur sa fréquence.',
  txt: (k, t) => `Entrée : piochez 1 carte${t >= 1 ? ', copiez-en une de la main adverse' : ''}. Chaque héros adverse qui arrive est brouillé : Brisé (2 tours)${t >= 2 ? `, ${k(5)} dégâts Néon` : ''}${t >= 3 ? ', Sonné' : ''}.`,
  up: ['Copie une carte de la main adverse', 'Le nouveau venu subit des dégâts', 'Le nouveau venu est Sonné'],
  on: {
    enter: (G, u) => { G.draw(u.own, 1); if (pwT(u) >= 1) G.copyHand(u.own); },
    foeEnter: (G, o, u) => {
      const T = pwT(o);
      if (o.stun) return;   // Sonnée : son émetteur se tait
      ev('txt', o.uid, 'Brouillage !', 'buff');
      G.weak(u, 2); if (T >= 2) G.hurt(u, G.sc(o, 5), 'neon'); if (T >= 3 && alive(u)) G.stun(u);
    },
  },
});
heroPower('pyro', {
  pp: 'masked arsonist in a welding helmet hurling a glowing neon-pink molotov cocktail, flames splashing across several enemies',
  n: 'Cocktail néon',
  bio: 'Ancien artificier des feux du 14 Juillet, renvoyé pour excès d’enthousiasme. L’Onde a rendu ses cocktails fluorescents : ils brûlent rose, et longtemps.',
  txt: (k, t) => `Lance un cocktail : la cible brûle (${k(t >= 3 ? 8 : 5)} Brûlure)${t >= 1 ? ', ses voisins prennent la moitié des dégâts' : ''}${t >= 2 ? ` et ${k(3)} Brûlure` : ''}.`,
  up: ['Les voisins prennent la moitié des dégâts', 'Les voisins brûlent aussi', 'Brûlure plus forte'],
  act: {
    k: 'd', cat: 's', c: 2, p: 8,
    fx: (G, u, x, total) => {
      if (x.isChef) return;
      const T = pwT(u), nb = nbOf(x);
      if (alive(x)) G.brn(x, G.sc(u, T >= 3 ? 8 : 5));
      if (T >= 1 && total) nb.forEach(n => { G.dmg(n, Math.max(1, Math.round(total / 2))); if (T >= 2 && alive(n)) G.brn(n, G.sc(u, 3)); });
    },
    aiv: (G, u, t) => {
      if (!t || t.isChef) return 0;
      const T = pwT(u), half = moveDmg(u, MOVES[CARDS[u.id].pmv], t) * 0.4;
      return (t.brn > 4 ? 1 : G.sc(u, 5) * 0.8) + (T >= 1 ? nbOf(t).length * (half + (T >= 2 ? G.sc(u, 3) * 0.6 : 0)) : 0);
    },
  },
});
heroPower('fossoyeur', {
  pp: 'gaunt gravedigger leaning on a shovel in a neon-lit cemetery, ghostly green light rising from fresh graves into his body',
  n: 'Dernière pelletée',
  bio: 'Il creusait des tombes au cimetière de l’Est quand l’Onde a réveillé ce qu’il enterrait. Chaque héros qui tombe autour de lui lui laisse un peu de sa force.',
  txt: (k, t) => `Quand ${t >= 1 ? 'un héros (allié ou adverse)' : 'un autre de vos héros'} tombe : +2 ATQ, soin de ${k(8)} PV${t >= 3 ? `, +${k(6)} Armure` : ''}.${t >= 2 ? ' Un allié tombé revient en Drone (1 fois par tour).' : ''}`,
  up: ['Se nourrit aussi des K.O. adverses', 'Un allié tombé revient en Drone', 'Gagne aussi de l’Armure'],
  on: {
    anyDeath: (G, o, dead) => {
      const T = pwT(o), mine = dead.own === o.own;
      if (!mine && T < 1) return;
      ev('txt', o.uid, 'Une pelletée de plus', 'buff');
      G.stat(o, 2); G.heal(o, G.sc(o, 8)); if (T >= 3) G.ar(o, G.sc(o, 6));
      if (T >= 2 && mine && dead.id !== 'drone' && !o.pt) { o.pt = 1; G.sum(o.own, 'drone'); }
    },
  },
});
heroPower('sniper', {
  pp: 'sniper lying on a rooftop ledge, eye to a glowing red scope, a laser line crossing the neon city toward a distant target',
  n: 'Dans le mille',
  bio: 'Ancien champion de tir sportif, recruté par le Syndicat après l’Onde. Son œil voit la faille de chaque cible, et il ne rate jamais un héros déjà touché.',
  txt: (k, t) => `Tire sur n’importe quel héros adverse, même couvert : ×${t >= 3 ? 2 : '1,5'} s’il a perdu la moitié de ses PV${t >= 1 ? ' ou si c’est un Soutien' : ''}.${t >= 2 ? ' Un K.O. recharge le tir.' : ''}`,
  up: ['×1,5 aussi contre les Soutiens', 'Un K.O. recharge aussitôt le tir', '×2 au lieu de ×1,5'],
  on: { dmul: (u, m, t) => (m.pw && t && !t.isChef && (t.hp <= t.maxHp / 2 || (pwT(u) >= 1 && CARDS[t.id].role === 'S')) ? (pwT(u) >= 3 ? 2 : 1.5) : 1) },
  act: {
    k: 'd', cat: 'p', c: 2, p: 12, leap: 1,
    fx: (G, u, x) => { if (pwT(u) >= 2 && !x.isChef && !alive(x)) { u.cd = 0; ev('txt', u.uid, 'Rechargé !', 'buff'); } },
    aiv: (G, u, t) => (t && !t.isChef && !t.s && (t.hp <= t.maxHp / 2 || (pwT(u) >= 1 && CARDS[t.id].role === 'S')) ? 3 : 0),   // un Champ de force bloque le tir : l'attaque simple suffit à le faire sauter, le pouvoir reste chargé
  },
});
heroPower('demolisseur', {
  pp: 'hulking demolition worker in a yellow hard hat swinging a giant wrecking ball on a chain, smashing through an armored enemy',
  n: 'Boule de démolition',
  bio: 'Chef d’équipe sur les chantiers de démolition, il a pris l’Onde sous un immeuble qui tombait. Il s’est relevé avec la boule d’acier au bout du bras : aucun blindage ne lui résiste.',
  txt: (k, t) => `Arrache Garde, Armure et Champ de force à la cible, puis la frappe${t >= 1 ? ' sans riposte' : ''}.${t >= 2 ? ' Ses voisins perdent leur Armure.' : ''}${t >= 3 ? ' Cible Brisée (2 tours).' : ''}`,
  up: ['Ne subit pas de riposte', 'Les voisins de la cible perdent leur Armure', 'La cible est Brisée (2 tours)'],
  act: {
    k: 'm', cat: 'p', c: 2, p: 12, pre: 1, norip: u => pwT(u) >= 1,
    fx: (G, u, x) => { if (x.isChef) return; G.strip(x, true); if (pwT(u) >= 2) nbOf(x).forEach(n => { if (n.ar) { n.ar = 0; ev('txt', n.uid, 'Armure arrachée', 'deb'); } }); },
    post: (G, u, t) => { if (pwT(u) >= 3 && t && !t.isChef && alive(t)) G.weak(t, 2); },
    aiv: (G, u, t) => {
      if (!t || t.isChef) return -5;
      const T = pwT(u);
      return (t.ar || 0) * 0.8 + (t.s ? moveDmg(u, MOVES[CARDS[u.id].pmv], t) * 0.8 : 0) + (t.g ? 3 : 0) + (T >= 1 ? effA(t) * 0.4 : 0) + (T >= 2 ? nbOf(t).reduce((n, o) => n + (o.ar || 0) * 0.4, 0) : 0);
    },
  },
});
heroPower('essaim', {
  pp: 'hooded queen with a glowing visor raising her arms as a buzzing swarm of small pink drones pours out of a hive-like server rack behind her',
  n: 'La ruche',
  bio: 'Programmeuse d’essaims de drones pour les spectacles du Nouvel An, elle a été branchée en direct sur l’Onde. Depuis, la ruche lui obéit au doigt et à l’œil.',
  txt: (k, t) => `Fin de tour : invoque un Drone${t >= 1 ? ` avec ${k(6)} Armure` : ''}${t >= 3 ? ' et un Champ de force' : ''} (5 héros au plus).${t >= 2 ? ` Un Drone tombe : ${k(6)} dégâts Néon à un héros adverse.` : ''}`,
  up: ['Ses Drones arrivent avec de l’Armure', 'Chaque Drone tombé pique un héros adverse', 'Ses Drones arrivent avec un Champ de force'],
  on: {
    end: (G, u) => { if (!room(u.own)) return; const T = pwT(u), d = G.sum(u.own, 'drone'); if (d) { if (T >= 1) G.ar(d, G.sc(u, 6)); if (T >= 3) G.kw(d, 's'); } },
    anyDeath: (G, o, dead) => { if (pwT(o) < 2 || dead.own !== o.own || dead.id !== 'drone') return; const f = G.rnd(G.foes(o.own)); if (f) G.hurt(f, G.sc(o, 6), 'neon'); },
  },
});
heroPower('mecha', {
  pp: 'hulking security mech with a flashing yellow beacon on its head, planting its feet and raising heavy armored arms to shield the allies beside it',
  n: 'Protocole vigile',
  bio: 'Robot vigile d’un centre commercial, réactivé par l’Onde et reprogrammé par le Syndicat. Il protège ce qu’on lui confie et, même détruit, il lâche ses drones de sécurité.',
  txt: (k, t) => `Arrive avec ${k(10)} Armure.${t >= 1 ? ` Ses voisins subissent ${t >= 3 ? 35 : 20} % de dégâts en moins.` : ''}${t >= 2 ? ` Fin de tour : +${k(5)} Armure.` : ''} Dernier mot : invoque 2 Drones.`,
  up: ['Ses voisins subissent 20 % de dégâts en moins', 'Gagne de l’Armure à chaque fin de tour', 'Ses voisins subissent 35 % de dégâts en moins'],
  on: {
    enter: (G, u) => G.ar(u, G.sc(u, 10)),
    guardOf: o => (pwT(o) >= 3 ? 0.65 : pwT(o) >= 1 ? 0.8 : 1),
    end: (G, u) => { if (pwT(u) >= 2) G.ar(u, G.sc(u, 5)); },
    death: (G, u) => { G.sum(u.own, 'drone'); G.sum(u.own, 'drone'); },
  },
});
heroPower('baronr', {
  pp: 'rust-covered crime boss in a top hat raising a corroded cane, orange rust spreading over the armor of the enemy he strikes',
  n: 'Canne rouillée',
  bio: 'Le parrain des entrepôts du port, couvert de rouille depuis que l’Onde a frappé sa ferraillerie. Sa canne ronge le métal, et sa bande se déchaîne dès qu’il entre.',
  txt: (k, t) => `Entrée : vos autres héros sont Survoltés (${t >= 3 ? '2 tours' : '1 tour'})${t >= 1 ? ' ; un Drone arrive' : ''}. Canne : la cible perd son Armure et est Brisée (2 tours)${t >= 2 ? ', sans riposte' : ''}.`,
  up: ['Entrée : un Drone arrive', 'Le coup de canne ne subit pas de riposte', 'Survoltés deux tours'],
  on: { enter: (G, u) => { const T = pwT(u); others(G, u).forEach(m => G.up(m, T >= 3 ? 2 : 1)); if (T >= 1) G.sum(u.own, 'drone'); } },
  act: {
    k: 'm', cat: 'p', c: 2, p: 11, pre: 1, norip: u => pwT(u) >= 2,
    fx: (G, u, x) => { if (!x.isChef && x.ar) { x.ar = 0; ev('txt', x.uid, 'Rouillé !', 'deb'); } },
    post: (G, u, t) => { if (t && !t.isChef && alive(t)) G.weak(t, 2); },
    aiv: (G, u, t) => (t && !t.isChef ? (t.ar || 0) * 0.8 + (t.weak ? 0 : tval(t) * 0.3) + (pwT(u) >= 2 ? effA(t) * 0.4 : 0) : -5),
  },
});
heroPower('matrice', {
  pp: 'giant mainframe robot with glowing violet circuits, streams of code flowing from its core into the heroes around it, upgrading them',
  n: 'Mise à jour',
  bio: 'Le supercalculateur qui gère le réseau du Syndicat, éveillé par l’Onde. À chaque cycle, elle pousse une mise à jour à ses alliés : plus forts, plus rapides, sans bugs.',
  txt: (k, t) => `Fin de tour : vos autres héros gagnent +${k(t >= 3 ? 2 : 1)} ATQ${t >= 2 ? ' et perdent leurs statuts' : ''}.${t >= 1 ? ' Puis un Drone arrive (5 héros au plus).' : ''}`,
  up: ['Fin de tour : un Drone arrive', 'Efface aussi les statuts de vos héros', 'Mise à jour plus forte'],
  on: {
    end: (G, u) => {
      const T = pwT(u), n = G.sc(u, T >= 3 ? 2 : 1), o = others(G, u);
      if (o.length) ev('txt', u.uid, 'Mise à jour…', 'buff');
      o.forEach(x => { G.stat(x, n); if (T >= 2 && bad(x)) G.cleanse(x); });
      if (T >= 1 && room(u.own)) G.sum(u.own, 'drone');
    },
  },
});
heroPower('binaire', {
  pp: 'spectral hacker made of flowing zeros and ones, raising both hands as a cascade of glowing binary code rains down on all enemies',
  n: 'Bombe logique',
  bio: 'Personne ne sait si le Spectre Binaire a été humain un jour. Il vit dans le réseau de Néo-Lutèce depuis l’Onde et, quand il en sort, toutes les défenses tombent en panne.',
  txt: (k, t) => `Entrée : piochez 2 cartes. Tir sur tous les héros adverses${t >= 2 ? ' et le chef' : ''}. Les héros${t >= 1 ? ', sans Armure ni Champ de force,' : ''} sont Brisés (2 tours).${t >= 3 ? ' Le plus fort subit Amnésie.' : ''}`,
  up: ['Retire d’abord leur Armure et leur Champ de force', 'Touche aussi le chef adverse', 'Le plus fort subit Amnésie'],
  on: { enter: (G, u) => G.draw(u.own, 2) },
  act: {
    k: 'd', cat: 's', c: 3, p: 8, all: u => (pwT(u) >= 2 ? 2 : 1), pre: 1,
    fx: (G, u, x) => { if (pwT(u) >= 1 && !x.isChef) G.strip(x); },
    post: (G, u) => { const f = G.foes(u.own); f.forEach(x => G.weak(x, 2)); if (pwT(u) >= 3) { const s = strongest(f); if (s) G.mute(s); } },
    aiv: (G, u) => { const T = pwT(u); return G.foes(u.own).reduce((n, x) => n + (x.weak ? 0 : tval(x) * 0.25) + (T >= 1 ? (x.ar || 0) * 0.5 + (x.s ? 8 : 0) : 0), 0) + (T >= 3 ? 8 : 0); },
  },
});

/* ---------- L’Ordre de l’Aube ----------
   Anges, chevaliers et prêtres de la première lumière. Leurs pouvoirs soignent, blindent, purifient,
   et leurs rares attaques tombent du ciel. */
heroPower('novice', {
  pp: 'young acolyte in white robes kneeling in prayer, a small warm glow of dawn light rising from cupped hands toward the leader',
  n: 'Prière du matin',
  bio: 'Entrée dans l’Ordre le lendemain de l’Onde, à quinze ans, avec une lampe de poche et beaucoup de courage. Ses prières sont petites, mais elles arrivent toujours.',
  txt: (k, t) => `${t >= 1 ? `Entrée : soigne ${k(8)} PV à vos héros. ` : ''}Fin de tour : votre chef${t >= 2 ? ' et votre héros le plus blessé gagnent' : ' gagne'} ${k(t >= 3 ? 8 : 5)} PV et ${k(4)} Armure.`,
  up: ['Entrée : soigne vos héros', 'Protège aussi votre héros le plus blessé', 'Soin plus fort'],
  on: {
    enter: (G, u) => { if (pwT(u) >= 1) G.allies(u.own).forEach(a => G.heal(a, G.sc(u, 8))); },
    end: (G, u) => {
      const T = pwT(u), h = G.sc(u, T >= 3 ? 8 : 5), a = G.sc(u, 4);
      [G.chef(u.own)].concat(T >= 2 ? hurtest(u.own, 1) : []).forEach(x => { G.heal(x, h); G.ar(x, a); });
    },
  },
});
heroPower('ange', {
  pp: 'guardian angel with wide luminous blue wings folding protectively around a wounded ally, a soft hexagonal light shield forming',
  n: 'Sous mon aile',
  bio: 'Sauveteur en mer, il a plongé dans la Seine pour un enfant la nuit de l’Onde. Il en est ressorti avec des ailes : il veille sur ceux qui vacillent.',
  txt: (k, t) => `${t >= 1 ? 'Entrée : Champ de force à votre meilleur héros. ' : ''}Fin de tour : ${t >= 3 ? 'vos 2 héros les plus blessés gagnent' : 'votre héros le plus blessé gagne'} ${k(8)} Armure${t >= 2 ? ', et Champ de force un tour sur deux' : ''}.`,
  up: ['Entrée : un Champ de force pour votre meilleur héros', 'Un Champ de force un tour sur deux', 'Protège deux héros'],
  on: {
    enter: (G, u) => { if (pwT(u) < 1) return; const b = best(others(G, u).filter(x => !x.s), tval); if (b) G.kw(b, 's'); },
    end: (G, u) => {
      const T = pwT(u); u.pc = ((u.pc || 0) + 1) % 2;   // un tour sur deux
      hurtest(u.own, T >= 3 ? 2 : 1).forEach(x => { G.ar(x, G.sc(u, 8)); if (T >= 2 && !u.pc && !x.s) G.kw(x, 's'); });
    },
  },
});
heroPower('gardienlum', {
  pp: 'armored knight with a radiant visor raising a golden sun-shaped shield, incoming blows turning into rays of light that flow back to his allies',
  n: 'Bouclier solaire',
  bio: 'Vigile de nuit à la cathédrale, il gardait les vitraux quand l’Onde les a traversés. Son bouclier boit la lumière des coups et la rend en soins.',
  txt: (k, t) => `Arrive avec ${k(8)} Armure${t >= 2 ? `, +${k(4)} en fin de tour` : ''}. Chaque coup reçu soigne ${k(3)} PV à votre chef${t >= 1 ? ' et à ses voisins' : ''}${t >= 3 ? ' ; l’attaquant en mêlée est Brisé (1 tour)' : ''}.`,
  up: ['Soigne aussi ses voisins', 'Gagne de l’Armure à chaque fin de tour', 'Éblouit l’attaquant en mêlée : Brisé'],
  on: {
    enter: (G, u) => G.ar(u, G.sc(u, 8)),
    struck: (G, x, u, m) => {
      const T = pwT(x), h = G.sc(x, 3);
      G.heal(G.chef(x.own), h); if (T >= 1) mates(x).forEach(o => G.heal(o, h));
      if (T >= 3 && m.k === 'm' && alive(u)) G.weak(u, 1);
    },
    end: (G, u) => { if (pwT(u) >= 2) G.ar(u, G.sc(u, 4)); },
  },
});
heroPower('paladin', {
  pp: 'paladin woman swinging a glowing sword in a wide arc, golden healing light spilling from the blade onto her allies',
  n: 'Lame de l’aube',
  bio: 'Maîtresse d’armes dans un club d’escrime, elle a reçu l’Onde au lever du jour. Chaque coup de sa lame libère une lumière qui panse les blessures des siens.',
  txt: (k, t) => `Frappe : soigne ${k(5)} PV à votre chef${t >= 1 ? ' et à ses voisins' : ''}${t >= 2 ? `, elle gagne ${k(4)} Armure` : ''}.${t >= 3 ? ' Sans riposte.' : ''}`,
  up: ['Soigne aussi ses voisins', 'Gagne de l’Armure à chaque frappe', 'Ne subit plus de riposte'],
  on: {
    hit: (G, u) => { const T = pwT(u), h = G.sc(u, 5); G.heal(G.chef(u.own), h); if (T >= 1) mates(u).forEach(o => G.heal(o, h)); if (T >= 2) G.ar(u, G.sc(u, 4)); },
    norip: u => pwT(u) >= 3,
  },
});
heroPower('pretresse', {
  pp: 'hooded priestess raising a glowing sunburst amulet, warm dawn light falling on the wounded heroes in front of her',
  n: 'Bénédiction',
  bio: 'Sœur hospitalière depuis trente ans, elle soignait les blessés de l’Onde quand la lumière est passée par ses mains. Ceux qu’elle bénit se relèvent plus forts.',
  txt: (k, t) => `Fin de tour : soigne ${k(t >= 2 ? 9 : 6)} PV à votre chef et à vos 2 héros les plus blessés${t >= 1 ? ', bénis : +1 ATQ' : ''}.${t >= 3 ? ' Le soin en trop devient de l’Armure.' : ''}`,
  up: ['Les héros soignés sont bénis : +1 ATQ', 'Soin plus fort', 'Le soin en trop devient de l’Armure'],
  on: {
    end: (G, u) => {
      const T = pwT(u), h = G.sc(u, T >= 2 ? 9 : 6);
      [G.chef(u.own)].concat(hurtest(u.own, 2)).forEach(x => {
        const miss = x.maxHp - x.hp; G.heal(x, h); if (T >= 3 && h > miss) G.ar(x, h - miss);
        if (T >= 1 && !x.isChef && x !== u) G.stat(x, 1);
      });
    },
  },
});
heroPower('templier', {
  pp: 'templar knight driving his sword into the ground, a circle of golden consecrated light spreading under his allies and armoring them',
  n: 'Consécration',
  bio: 'Gardien de la vieille commanderie du Marais, il a prêté serment la nuit de l’Onde. Là où il plante son épée, le sol devient sacré et ses compagnons y tiennent bon.',
  txt: (k, t) => `Consacre le terrain : vos héros gagnent ${k(5)} Armure${t >= 1 ? ', lui un Champ de force' : ''}.${t >= 2 ? ' Ses voisins sont purifiés.' : ''}${t >= 3 ? ` Votre chef est soigné de ${k(12)} PV.` : ''}`,
  up: ['Il gagne un Champ de force', 'Purifie ses voisins', 'Soigne votre chef'],
  act: {
    k: 's', tg: 'none', c: 2,
    fx: (G, u) => {
      const T = pwT(u);
      ev('txt', u.uid, 'Consécration !', 'buff');
      G.allies(u.own).forEach(a => G.ar(a, G.sc(u, 5)));
      if (T >= 1 && !u.s) G.kw(u, 's');
      if (T >= 2) mates(u).filter(bad).forEach(x => G.cleanse(x));
      if (T >= 3) G.heal(G.chef(u.own), G.sc(u, 12));
    },
    aiv: (G, u) => {
      const T = pwT(u), c = G.chef(u.own);
      return G.allies(u.own).length * G.sc(u, 5) * 0.5 + (T >= 1 && !u.s ? 7 : 0) + (T >= 2 ? mates(u).filter(bad).length * 5 : 0) + (T >= 3 ? Math.min(c.maxHp - c.hp, G.sc(u, 12)) * 0.4 : 0);
    },
  },
});
heroPower('archange', {
  pp: 'archangel diving from the sky with blazing golden wings, hurling a spear of pure light straight down at an enemy',
  n: 'Lance céleste',
  bio: 'Pilote de chasse, il volait au-dessus de la ville quand l’Onde l’a frappé en plein ciel. Il a sauté de l’avion avec des ailes : sa lance tombe là où il veut, à couvert ou pas.',
  txt: (k, t) => `Une lance de lumière frappe n’importe quel héros adverse${t >= 3 ? ' 2 fois' : ''}${t >= 1 ? ', même sous Champ de force' : ''} : Brisé (1 tour).${t >= 2 ? ` Votre héros le plus blessé : +${k(8)} PV.` : ''}`,
  up: ['Traverse le Champ de force', 'Soigne votre héros le plus blessé', 'Deux lances'],
  act: {
    k: 'd', cat: 's', c: 2, p: 11, leap: 1, pre: 1, hits: T => (T >= 3 ? 2 : 1),
    fx: (G, u, x) => { if (pwT(u) >= 1 && !x.isChef && x.s) { x.s = 0; ev('txt', x.uid, 'Transpercé !', 'deb'); } },
    post: (G, u, t) => { if (t && !t.isChef && alive(t)) G.weak(t, 1); if (pwT(u) >= 2) { const h = hurtest(u.own, 1)[0]; if (h) G.heal(h, G.sc(u, 8)); } },
    aiv: (G, u, t) => (t && !t.isChef ? (t.weak ? 0 : tval(t) * 0.3) + (pwT(u) >= 1 && t.s ? moveDmg(u, MOVES[CARDS[u.id].pmv], t) * 0.8 : 0) : 0) + (pwT(u) >= 2 ? 4 : 0),
  },
});
heroPower('oracleaube', {
  pp: 'hooded oracle with glowing white eyes holding an open hand toward the sunrise, visions of the coming battle swirling in golden light',
  n: 'Prophétie',
  bio: 'Elle a rêvé de l’Onde trois nuits avant qu’elle ne tombe, et personne ne l’a crue. Désormais l’Ordre l’écoute : elle voit les coups venir et en délivre ses compagnons.',
  txt: (k, t) => `${t >= 1 ? 'Entrée : piochez 2 cartes. ' : ''}Début de tour : purifie vos héros (Sonné compris), ils gagnent ${k(4)} Armure${t >= 3 ? ', piochez 1 carte' : ''}.${t >= 2 ? ` Héros adverses : −${k(3)} ATQ.` : ''}`,
  up: ['Entrée : piochez 2 cartes', 'Les héros adverses perdent de l’ATQ', 'Piochez 1 carte de plus à chaque tour'],
  on: {
    enter: (G, u) => { if (pwT(u) >= 1) G.draw(u.own, 2); },
    start: (G, u) => {
      G.allies(u.own).forEach(x => { if (bad(x)) G.cleanse(x); G.ar(x, G.sc(u, 4)); });
      if (pwT(u) >= 3) G.draw(u.own, 1);
    },
    aura: (key, lv) => (key === 'fatq' && ptier(lv) >= 2 ? -3 : 0),
  },
});
heroPower('jugement', {
  pp: 'stern judge in golden robes raising a glowing gavel, a beam of judgment light striking down from the sky onto a powerful enemy',
  n: 'Verdict',
  bio: 'Juge au palais de l’île de la Cité, elle a reçu l’Onde en pleine audience. Sa sentence pèse plus lourd sur les plus forts, et sa lumière apaise les justes.',
  txt: (k, t) => `Frappe : soigne ${k(t >= 2 ? 7 : 4)} PV à vos héros. Verdict : tir qui ajoute la moitié de l’ATQ de la cible${t >= 1 ? ', Brisée (2 tours)' : ''}${t >= 3 ? ' et Sonnée' : ''}.`,
  up: ['Le Verdict Brise la cible (2 tours)', 'Soin plus fort', 'Le Verdict Sonne la cible'],
  on: {
    hit: (G, u) => { const h = G.sc(u, pwT(u) >= 2 ? 7 : 4); G.allies(u.own).forEach(a => G.heal(a, h)); },
    dadd: (u, m, t) => (m.pw && t && !t.isChef ? Math.round(effA(t) / 2) : 0),
  },
  act: {
    k: 'd', cat: 's', c: 2, p: 10,
    fx: (G, u, x) => { if (x.isChef || !alive(x)) return; const T = pwT(u); if (T >= 1) G.weak(x, 2); if (T >= 3) G.stun(x); },
    aiv: (G, u, t) => (t && !t.isChef ? (pwT(u) >= 1 && !t.weak ? tval(t) * 0.3 : 0) + (pwT(u) >= 3 && !t.stun ? tval(t) * 0.5 : 0) : 0),
  },
});
heroPower('seraphin', {
  pp: 'six-winged seraph hovering in a blaze of white and gold light, his wings radiating beams that guide the shots of the heroes below',
  n: 'Chœur des six ailes',
  bio: 'Chef de chœur à la cathédrale, il chantait la messe de minuit quand l’Onde a fait trembler les vitraux. Six ailes de lumière ont poussé dans son dos : son chant guide chaque tir des siens.',
  txt: (k, t) => `Vos héros ont +${k(3)} ATQ${t >= 2 ? ` et +${k(3)} DSP` : ''}.${t >= 1 ? ` Frappe : la cible est Brisée (1 tour)${t >= 3 ? `, ses voisins subissent ${k(5)} dégâts Foudre` : ''}.` : ''}`,
  up: ['Ses frappes Brisent la cible', 'Vos héros gagnent de la DSP', 'Ses frappes touchent aussi les voisins'],
  on: {
    aura: (key, lv) => (key === 'atq' ? 3 : key === 'dsp' && ptier(lv) >= 2 ? 3 : 0),
    hit: (G, u, t) => {
      const T = pwT(u);
      if (T < 1 || !t || t.isChef) return;
      const nb = nbOf(t);
      if (alive(t)) G.weak(t, 1);
      if (T >= 3) nb.forEach(n => G.hurt(n, G.sc(u, 5), 'foudre'));
    },
  },
});
heroPower('astreaube', {
  pp: 'radiant figure rising like the morning sun with a burning orange halo, golden rays healing the allies and scorching the enemies',
  n: 'Soleil levant',
  bio: 'Personne n’a vu son visage : l’Astre est apparu au-dessus de Néo-Lutèce à la première aube après l’Onde. Chaque matin, il soigne les siens et brûle ceux qui leur veulent du mal.',
  txt: (k, t) => `Fin de tour : soigne ${k(8)} PV à votre chef et à vos héros${t >= 1 ? ', le surplus devient Armure' : ''}.${t >= 2 ? ` Les héros adverses subissent ${k(5)} dégâts Foudre${t >= 3 ? ', Brisés (1 tour)' : ''}.` : ''}`,
  up: ['Le soin en trop devient de l’Armure', 'Brûle les héros adverses', 'Les héros adverses sont Brisés'],
  on: {
    end: (G, u) => {
      const T = pwT(u), h = G.sc(u, 8);
      G.allies(u.own).concat([G.chef(u.own)]).forEach(x => { const miss = x.maxHp - x.hp; G.heal(x, h); if (T >= 1 && h > miss) G.ar(x, h - miss); });
      if (T >= 2) G.foes(u.own).forEach(f => { G.hurt(f, G.sc(u, 5), 'foudre'); if (T >= 3 && alive(f)) G.weak(f, 1); });
    },
  },
});
heroPower('lumiere', {
  pp: 'crowned woman of pure light floating with open arms, an eternal golden glow pouring over her allies and wrapping newcomers in shields of light',
  n: 'Lumière éternelle',
  bio: 'Gardienne du phare de l’Ordre, elle a absorbé l’Onde tout entière pour sauver son quartier. Depuis, elle ne s’éteint plus : sa lumière porte les siens et referme leurs plaies.',
  txt: (k, t) => `Vos héros ont +${k(t >= 2 ? 5 : 3)} ATQ. Fin de tour : soigne ${k(t >= 3 ? 10 : 5)} PV à vos héros.${t >= 1 ? ' Ceux qui arrivent gagnent un Champ de force.' : ''}`,
  up: ['Vos héros qui arrivent gagnent un Champ de force', 'Vos héros gagnent plus d’ATQ', 'Soin plus fort'],
  on: {
    aura: (key, lv) => (key === 'atq' ? (ptier(lv) >= 2 ? 5 : 3) : 0),
    end: (G, u) => { const h = G.sc(u, pwT(u) >= 3 ? 10 : 5); G.allies(u.own).forEach(a => G.heal(a, h)); },
    allyEnter: (G, o, u) => { if (pwT(o) >= 1 && !u.s) G.kw(u, 's'); },
  },
});
heroPower('valkyrie', {
  pp: 'winged valkyrie swooping down from the sky with a glowing spear, gathering the light of a fallen ally in her other hand',
  n: 'Choix des braves',
  bio: 'Parachutiste, elle a sauté dans la tempête de l’Onde pour ramener ses camarades. Elle recueille la force de chaque héros qui tombe à ses côtés.',
  txt: (k, t) => `Fond sur n’importe quel héros adverse${t >= 2 ? ', sans riposte' : ''}. Un allié tombe : +${t >= 3 ? 5 : 3} ATQ et Champ de force.${t >= 1 ? ' Dernier mot : vos héros ont un Champ de force.' : ''}`,
  up: ['Dernier mot : un Champ de force pour vos héros', 'Ne subit plus de riposte', '+5 ATQ quand un allié tombe'],
  on: {
    leap: 1, norip: u => pwT(u) >= 2,
    anyDeath: (G, o, dead) => {
      if (dead.own !== o.own) return;
      ev('txt', o.uid, 'Je te porte !', 'buff');
      G.stat(o, pwT(o) >= 3 ? 5 : 3); if (!o.s) G.kw(o, 's');
    },
    death: (G, u) => { if (pwT(u) >= 1) G.allies(u.own).forEach(a => { if (!a.s) G.kw(a, 's'); }); },
  },
});
}
