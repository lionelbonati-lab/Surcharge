'use strict';
/* ============ Pouvoirs des héros : une histoire, une attaque simple, un pouvoir unique ============
   Chaque héros converti garde une attaque simple gratuite (mêlée ou distance selon son rôle) et reçoit un pouvoir
   qui remplace son ancien talent et ses listes d'attaques :
   - actif (act) : gratuit (l'Énergie sert à poser les cartes), il prend l'action du héros à la place de son attaque,
     puis se recharge : act.c = nombre de tours de recharge (1 à 3 selon sa force), converti en MOVES.cd ;
   - un Soutien (rôle S) n'a ni attaque ni pouvoir actif : son pouvoir agit seul (aura, end, start…) ;
   - passif (on) : des déclencheurs (enter, hit, end, death, struck = quand il est attaqué, rod, leap, norip, dmul).
   Le pouvoir s'améliore aux niveaux 10, 25 et 50 (paliers 1 à 3, voir ptier) : txt(k, t) décrit le pouvoir au palier t,
   up liste ce que chaque palier ajoute. u.pc est un compteur propre au pouvoir (Charges, tours d'Orage), u.pt un compteur
   remis à zéro à chaque tour. */
const PW_CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
let pwN = 0;
function heroPower(id, o) {
  const c = CARDS[id];
  if (!c) return;
  for (const k of ['enter', 'hit', 'end', 'death', 'aura', 'mate', 'target', 'ai', 'an', 'aiok', 'ls']) delete c[k];   // l'ancien talent disparaît
  Object.assign(c, o.on || {});
  if (o.kw !== undefined) c.kw = o.kw;
  Object.assign(c, { bio: o.bio, pwn: o.n, pwu: o.up, pcl: o.pcl || '', pp: o.pp || '', eUp: o.eUp || 0, eDn: o.eDn || 0, text: (k, t) => o.txt(k, t || 0) + (o.eUp ? ' Votre Énergie max : +1.' : '') + (o.eDn ? ' Énergie max adverse : −1.' : '') });   // pp : la pose de l'illustration, le héros en train d'utiliser son pouvoir
  if (o.act) {
    const mid = 'PQRSTUVWXY'[Math.floor(pwN / 62)] + PW_CH[pwN % 62]; pwN++;   // identifiant de 2 caractères, comme les autres attaques
    MOVES[mid] = Object.assign({ id: mid, n: o.n, t: c.ty, k: 's', pw: 1 }, o.act, { c: 0, cd: o.act.cd || o.act.c || 1, p: Math.round((o.act.p || 0) * 1.5), txt: (k, t) => o.txt(k, t || 0) });   // gratuit : l’Énergie sert à poser les cartes ; cd = tours de recharge
    c.pmv = mid;
  }
}
const pwT = u => ptier(u.lv);
const desarme = (x, n) => { x.atq = Math.max(1, x.atq - n); ev('txt', x.uid, `−${n} ATQ`, 'deb'); };

/* ---------- Les Survoltés (faction pilote) ---------- */
heroPower('coursier', {
  pp: 'sprinting toward the viewer at blinding speed, motion-blur streaks and lightning afterimages trailing behind her',
  n: 'Délit de fuite',
  bio: 'Zoé livrait des pizzas à vélo dans Néo-Lutèce quand l’Onde l’a traversée en plein sprint. Depuis, son cœur bat à deux cents : elle livre avant qu’on ait commandé, et personne ne la rattrape.',
  txt: (k, t) => `Ne subit jamais de riposte.${t >= 1 ? ` Rejoue après un K.O. (${t >= 3 ? '2 fois' : '1 fois'} par tour).` : ''}${t >= 2 ? ' Arrive avec un Champ de force.' : ''}`,
  up: ['Rejoue après un K.O. (une fois par tour)', 'Arrive avec un Champ de force', 'Rejoue jusqu’à deux fois par tour'],
  on: {
    norip: () => 1,
    hit: (G, u, t) => { const T = pwT(u); if (T >= 1 && t && !t.isChef && t.hp <= 0 && (u.pt || 0) < (T >= 3 ? 2 : 1)) { u.pt = (u.pt || 0) + 1; u.att = Math.max(0, u.att - 1); ev('txt', u.uid, 'Encore !', 'buff'); } },
    enter: (G, u) => { if (pwT(u) >= 2) G.kw(u, 's'); },
  },
});
heroPower('etincelle', {
  pp: 'firing a crackling short-circuit bolt from her fingertips, sparks bursting where it hits',
  n: 'Court-circuit',
  bio: 'Lycéenne de Néo-Lutèce, elle grille tout ce qu’elle touche : téléphones, feux rouges, alarmes. Elle a appris à viser, et à couper le courant des costumes blindés.',
  txt: (k, t) => `Tir qui retire d’abord l’Armure${t >= 1 ? ', la Garde' : ''} et le Champ de force de la cible${t >= 2 ? ' et de ses voisins' : ''}.${t >= 3 ? ' La cible subit Amnésie.' : ''}`,
  up: ['Fait aussi sauter la Garde', 'Coupe aussi les défenses des voisins', 'Amnésie : la cible perd son pouvoir'],
  act: {
    k: 'd', cat: 's', c: 1, p: 9, pre: 1,
    fx: (G, u, x) => {
      const T = pwT(u);
      if (x.isChef) { if (x.ar) { x.ar = 0; ev('txt', x.uid, 'Défenses brisées', 'deb'); } return; }
      G.strip(x, T >= 1); if (T >= 2) G.near(x).forEach(n => G.strip(n, true)); if (T >= 3) G.mute(x);
    },
    aiv: (G, u, t) => (t ? (t.ar || 0) * 0.8 + (t.s ? 10 : 0) + (pwT(u) >= 1 && t.g ? 3 : 0) : 0),
  },
});
heroPower('voltige', {
  pp: 'leaping high in a parkour somersault over the viewer, lightning crackling from his feet',
  n: 'Saut de toit',
  bio: 'Ancien acrobate de cirque passé au parkour. L’Onde a branché ses réflexes sur du 220 volts : il saute de toit en toit et retombe toujours là où on ne l’attend pas.',
  txt: (k, t) => `Sa mêlée bondit sur n’importe quel héros adverse, Garde ou pas.${t >= 1 ? ' Sans riposte.' : ''}${t >= 2 ? ' +50 % contre Tireurs et Soutiens.' : ''}${t >= 3 ? ' Rebondit sur un 2e héros (½ dégâts).' : ''}`,
  up: ['Ne subit plus de riposte', '+50 % de dégâts contre Tireurs et Soutiens', 'Rebondit sur un deuxième héros'],
  on: {
    leap: 1, norip: u => pwT(u) >= 1,
    dmul: (u, m, t) => (pwT(u) >= 2 && CARDS[t.id] && 'TS'.includes(CARDS[t.id].role) ? 1.5 : 1),
    hit: (G, u, t) => {
      if (pwT(u) < 3 || !t || t.isChef) return;
      const o = G.rnd(G.foes(u.own).filter(x => x !== t));
      if (o) { ev('txt', u.uid, 'Rebond !', 'buff'); G.dmg(o, Math.max(1, Math.round(moveDmg(u, MOVES[basicMove(CARDS[u.id])], o) / 2))); }
    },
  },
});
heroPower('dynamo', {
  pp: 'his armor glowing with stored charge, battery gauges lit up on his chest, unleashing a huge blast of electricity from both hands',
  n: 'Accumulateur', pcl: 'Charges',
  bio: 'Ingénieur à la centrale du port, il était dans la salle des turbines quand l’Onde a frappé. Son armure lui sert de batterie : il accumule, encore et encore, puis il relâche tout d’un coup.',
  txt: (k, t) => `Fin de tour : +${t >= 3 ? '2 Charges' : '1 Charge'} (${t >= 1 ? 4 : 3} au plus). Libère ses Charges sur un ennemi, chef compris : ${k(7)} dégâts Foudre par Charge${t >= 2 ? ', moitié aux voisins' : ''}.`,
  up: ['4 Charges au plus', 'Les voisins de la cible subissent la moitié', '2 Charges par tour'],
  on: { end: (G, u) => { const T = pwT(u), mx = T >= 1 ? 4 : 3; if ((u.pc || 0) < mx) { u.pc = Math.min(mx, (u.pc || 0) + (T >= 3 ? 2 : 1)); ev('txt', u.uid, 'Charge ' + u.pc, 'buff'); } } },
  act: {
    k: 's', tg: 'foe', c: 1, ok: (G, u) => (u.pc || 0) > 0, no: 'Aucune Charge : il en gagne à chaque fin de tour',
    fx: (G, u, t) => { const d = G.sc(u, 7 * (u.pc || 0)); u.pc = 0; if (pwT(u) >= 2 && !t.isChef) G.zone(t, d, 'foudre', 0.5); else G.hurt(t, d, 'foudre'); },
    aiv: (G, u, t) => {
      const n = u.pc || 0, d = G.sc(u, 7 * n), full = n >= (pwT(u) >= 1 ? 4 : 3), hp = t.hp + t.ar;
      if (t.isChef) return d >= hp ? 1000 : full ? d * 0.6 : -3;
      return d >= hp && !t.s ? tval(t) + hp : full ? Math.min(d, hp) * 0.9 : -3;
    },
  },
});
heroPower('foudroyeur', {
  pp: 'firing a high-voltage lightning discharge from one hand, crackling cables of electricity around his arm',
  n: 'Haute Tension',
  bio: 'Monteur de lignes haute tension, il est tombé d’un pylône la nuit de l’Onde et s’est relevé en crépitant. Ce qu’il touche ne bouge plus pendant un moment.',
  txt: (k, t) => `Tir qui Sonne la cible${t >= 1 ? ' et la Brise (1 tour)' : ''}.${t >= 2 ? ` Ses voisins subissent ${k(6)} dégâts Foudre${t >= 3 ? ', l’un d’eux est Sonné' : ''}.` : ''}`,
  up: ['La cible est aussi Brisée (1 tour)', 'Les voisins subissent des dégâts', 'Sonne aussi un voisin'],
  act: {
    k: 'd', cat: 's', c: 2, p: 10, pre: 1,
    fx: (G, u, x) => {
      if (x.isChef) return;
      const T = pwT(u), nb = G.near(x);
      G.stun(x); if (T >= 1) G.weak(x, 1);
      if (T >= 2) nb.forEach(n => G.hurt(n, G.sc(u, 6), 'foudre'));
      if (T >= 3) { const n = G.rnd(nb.filter(alive)); if (n) G.stun(n); }
    },
    aiv: (G, u, t) => (t && !t.isChef && !t.stun ? tval(t) * 0.6 : 0),
  },
});
heroPower('ohm', {
  pp: 'blocking a hit with crossed forearms, the impact turning into glowing energy absorbed by her body',
  n: 'Loi d’Ohm',
  bio: 'Professeure de physique, elle explique la loi d’Ohm à ses élèves… et à ses adversaires. Chaque coup qu’elle encaisse devient de la résistance, puis de la puissance.',
  txt: (k, t) => `Attaquée et debout : +${t >= 2 ? 2 : 1} ATQ${t >= 1 ? `, +${k(3)} Armure` : ''}.${t >= 3 ? ' Riposte aussi aux tirs.' : ''}`,
  up: ['Gagne aussi de l’Armure', '+2 ATQ par attaque subie', 'Riposte aussi aux tirs'],
  on: {
    struck: (G, x, u, m) => {
      if (!alive(x)) return;
      const T = pwT(x), n = T >= 2 ? 2 : 1;
      G.stat(x, n); if (T >= 1) G.ar(x, G.sc(x, 3));
      if (T >= 3 && m.k === 'd' && alive(u)) { ev('txt', u.uid, 'Riposte !', 'deb'); G.dmg(u, Math.max(1, Math.round(effA(x) * RIPOSTE.p * defMul(x, u, 'p')))); }   // riposte : physique
    },
  },
});
heroPower('tempete', {
  pp: 'charging forward and pointing ahead, shouting the order to attack, storm clouds and lightning behind him',
  n: 'Ordre de charge',
  bio: 'Ancien capitaine des pompiers, il a sorti cent personnes des tours en feu pendant l’Onde. Les Survoltés le suivent sans discuter : quand il charge, tout le monde charge.',
  txt: (k, t) => `Entrée : vos autres héros gagnent Célérité${t >= 3 ? ` et +${k(8)} Armure` : ''}${t >= 1 ? ', Survoltés (1 tour)' : ''}.${t >= 2 ? ` Il gagne +${k(2)} ATQ par allié.` : ''}`,
  up: ['Ses alliés deviennent Survoltés', '+ATQ pour chaque allié présent', 'Ses alliés gagnent de l’Armure'],
  on: {
    enter: (G, u) => {
      const T = pwT(u), o = others(G, u);
      o.forEach(m => { G.kw(m, 'c'); if (T >= 1) G.up(m, 1); if (T >= 3) G.ar(m, G.sc(u, 8)); });
      if (T >= 2 && o.length) G.stat(u, G.sc(u, 2) * o.length);
    },
  },
});
heroPower('zenith', {
  pp: 'floating with arms spread wide, a blinding beam of noon sunlight and lightning radiating from her hands and eyes',
  n: 'Plein midi',
  bio: 'Astronome à l’Observatoire, elle regardait le soleil quand l’Onde est tombée du ciel. Elle en a gardé un éclat dans les yeux : à midi pile, sa lumière aveugle même les plus braves.',
  txt: (k, t) => `Tir : la cible et ses voisins sont Brisés (${t >= 3 ? 3 : 2} tours)${t >= 3 ? ', la cible est Sonnée' : ''}.${t >= 1 ? ` Soigne ${k(6)} PV à vos héros.` : ''}${t >= 2 ? ' Touche aussi le chef (½).' : ''}`,
  up: ['Soigne vos héros', 'Touche aussi le chef adverse', 'Brisés 3 tours et la cible est Sonnée'],
  act: {
    k: 'd', cat: 's', c: 2, p: 12, pre: 1,
    fx: (G, u, x) => { if (x.isChef) return; const T = pwT(u); [x].concat(G.near(x)).forEach(n => G.weak(n, T >= 3 ? 3 : 2)); if (T >= 3) G.stun(x); },
    post: (G, u, t) => {
      const T = pwT(u);
      if (T >= 1) G.allies(u.own).forEach(a => G.heal(a, G.sc(u, 6)));
      if (T >= 2 && t && !t.isChef) G.dmg(G.chef(1 - u.own), Math.max(1, Math.round(moveDmg(u, MOVES[CARDS[u.id].pmv], G.chef(1 - u.own)) / 2)));
    },
    aiv: (G, u, t) => (t && !t.isChef ? (t.weak ? 1 : tval(t) * 0.3) + G.near(t).length * 3 : 0),
  },
});
heroPower('aurore', {
  pp: 'arms open, a warm dawn light and lightning glowing around her, rays of light shooting outward',
  n: 'Premier rayon',
  bio: 'Infirmière de nuit, elle finissait sa garde au lever du jour quand l’Onde l’a touchée. Sa lumière brûle ceux qui menacent les siens et réchauffe ceux qu’elle protège.',
  txt: (k, t) => `Entrée : ${k(5)} dégâts Foudre à tous les héros adverses${t >= 2 ? ', Brisés (1 tour)' : ''}${t >= 3 ? ', et au chef' : ''}.${t >= 1 ? ` Soigne ${k(5)} PV à vos héros.` : ''}`,
  up: ['Soigne vos héros', 'Les héros adverses sont Brisés', 'Touche aussi le chef adverse'],
  on: {
    enter: (G, u) => {
      const T = pwT(u), d = G.sc(u, 5);
      G.foes(u.own).forEach(f => { G.hurt(f, d, 'foudre'); if (T >= 2) G.weak(f, 1); });
      if (T >= 3) G.hurt(G.chef(1 - u.own), d, 'foudre');
      if (T >= 1) G.allies(u.own).forEach(a => G.heal(a, d));
    },
  },
});
heroPower('recordwoman', {
  pp: 'bursting through a finish-line tape in a sprinting stride, lightning trails at her heels',
  n: 'Record du monde',
  bio: 'Sprinteuse, elle courait la finale du 100 mètres le soir de l’Onde. Elle a franchi la ligne en quatre secondes. Depuis, elle bat un record à chaque course.',
  txt: (k, t) => `Frappe : piochez 1 carte${t >= 1 ? ', +1 ATQ' : ''}.${t >= 2 ? ' K.O. : +1 Énergie.' : ''}${t >= 3 ? ' Double frappe.' : ''}`,
  up: ['+1 ATQ à chaque frappe', '+1 Énergie par K.O.', 'Double frappe'],
  on: {
    hit: (G, u, t) => { const T = pwT(u); G.draw(u.own, 1); if (T >= 1) G.stat(u, 1); if (T >= 2 && t && !t.isChef && t.hp <= 0) G.energy(u.own, 1); },
    enter: (G, u) => { if (pwT(u) >= 3) G.kw(u, 'd'); },
  },
});
heroPower('fusible', {
  pp: 'about to blow up, his whole body overloaded with crackling electricity, a burnt-out fuse symbol glowing on his chest',
  n: 'Ça va péter',
  bio: 'Le petit dernier de la bande, toujours à deux doigts de péter un câble. Quand il est à bout, il saute comme un fusible… et on le réarme.',
  txt: (k, t) => `Dernier mot : ${k(10)} dégâts Foudre à ${t >= 2 ? '2 héros adverses' : 'un héros adverse'} au hasard${t >= 1 ? `, ${k(4)} au chef` : ''}.${t >= 3 ? ' Puis il revient en main.' : ''}`,
  up: ['Touche aussi le chef adverse', 'Touche 2 héros adverses', 'Revient dans votre main'],
  on: {
    death: (G, u) => {
      const T = pwT(u), f = G.foes(u.own).slice();
      for (let j = 0; j < (T >= 2 ? 2 : 1) && f.length; j++) G.hurt(f.splice(R(f.length), 1)[0], G.sc(u, 10), 'foudre');
      if (T >= 1) G.hurt(G.chef(1 - u.own), G.sc(u, 4), 'foudre');
      if (T >= 3) { const s = B.p[u.own]; if (s.hand.length < HAND_MAX) { s.hand.push(u.id); ev('txt', 'c' + u.own, 'Fusible réarmé !', 'buff'); } }
    },
  },
});
heroPower('paratonnerre', {
  pp: 'standing tall like a lightning rod, one arm raised to the sky, every lightning bolt drawn into his raised hand',
  n: 'Attire-foudre',
  bio: 'Gardien de nuit de la plus haute tour du quartier d’affaires, il a pris la foudre à la place des autres. Depuis, toute l’électricité du coin le cherche, et lui la laisse venir.',
  txt: (k, t) => `Les attaques Foudre adverses le visent en premier. Chacune remplit votre Surcharge de ${t >= 3 ? 25 : 15} %${t >= 3 ? ` et il renvoie ${k(6)} dégâts` : ''}.${t >= 1 ? ' Moitié des dégâts Foudre.' : ''}${t >= 2 ? ' Vos attaques Foudre : +5 % de Surcharge.' : ''}`,
  up: ['Mis à la terre : il ne prend que la moitié des dégâts Foudre', 'Chaque attaque Foudre de votre équipe remplit aussi votre Surcharge (+5 %)', 'Chaque éclair attiré : +25 % de Surcharge, et il le renvoie'],
  on: {
    rod: 1,
    dtake: (x, m) => (m.t === 'foudre' && pwT(x) >= 1 ? 0.5 : 1),
    struck: (G, x, u, m) => {
      if (m.t !== 'foudre') return;
      const T = pwT(x), n = T >= 3 ? 25 : 15;
      if (B.p[x.own].sg < SURGE_MAX) ev('txt', 'c' + x.own, `+${n} % Surcharge`, 'sup');
      charge(x.own, n);
      if (T >= 3 && alive(u)) G.hurt(u, G.sc(x, 6), 'foudre');
    },
    allyMv: (G, x, u, m) => { if (m.t === 'foudre' && pwT(x) >= 2 && alive(x)) charge(x.own, 5); },
  },
});
heroPower('farceuse', {
  pp: 'grinning prankster offering a handshake with an electric joy buzzer in her palm, sparks jumping from it',
  n: 'Poignée à ressort',
  bio: 'Streameuse et reine des blagues, elle a reçu l’Onde en plein direct. Son vibreur de poignée de main envoie maintenant de vraies décharges, et ses farces visent toujours le chef.',
  txt: (k, t) => `Frappe : ${k(t >= 3 ? 6 : 3)} dégâts au chef adverse${t >= 1 ? ', la cible est Brisée (1 tour)' : ''}.${t >= 2 ? ' Copie une carte de la main adverse (1 fois par tour).' : ''}`,
  up: ['La cible est Brisée (1 tour)', 'Copie une carte de la main adverse', 'Double les dégâts au chef'],
  on: {
    hit: (G, u, t) => {
      const T = pwT(u);
      G.hurt(G.chef(1 - u.own), G.sc(u, T >= 3 ? 6 : 3), 'neutre');
      if (T >= 1 && t && !t.isChef && alive(t)) G.weak(t, 1);
      if (T >= 2 && !u.pt) { u.pt = 1; G.copyHand(u.own); }
    },
  },
});
heroPower('apex', {
  pp: 'running so fast he breaks the sound barrier, a white sonic-boom cone around his body, several afterimages behind him',
  n: 'Mur du son',
  bio: 'Le premier homme à avoir couru plus vite que l’Onde. Il dit avoir vu le monde s’arrêter. Quand il passe le mur du son, tout le terrain encaisse en même temps.',
  txt: (k, t) => `Frappe ${t >= 3 ? '2 fois ' : ''}tous les héros adverses${t >= 2 ? ' et le chef' : ''} (mêlée), sans riposte.${t >= 1 ? ` Puis +${k(10)} Armure.` : ''}`,
  up: ['Gagne de l’Armure après son passage', 'Frappe aussi le chef adverse', 'Deux passages'],
  act: {
    k: 'm', cat: 'p', c: 3, p: 9, all: u => (pwT(u) >= 2 ? 2 : 1), leap: 1, norip: 1, hits: T => (T >= 3 ? 2 : 1),
    post: (G, u) => { if (pwT(u) >= 1 && alive(u)) G.ar(u, G.sc(u, 10)); },
  },
});
heroPower('flash', {
  pp: 'throwing a flurry of punches so fast his fists blur into a red streak of many fists',
  n: 'Tornade rouge', kw: 'c',
  bio: 'Ancien pilote pour la pègre, il s’est racheté une conduite… mais pas une vitesse. Ses poings partent si vite qu’on ne voit qu’une traînée rouge.',
  txt: (k, t) => `Rafale de ${t >= 3 ? 5 : t >= 1 ? 4 : 3} coups sur un héros (mêlée)${t >= 2 ? ', sans riposte' : ''}.`,
  up: ['4 coups', 'Pas de riposte', '5 coups'],
  act: { k: 'm', cat: 'p', c: 2, p: 6, hits: T => 3 + (T >= 1 ? 1 : 0) + (T >= 3 ? 1 : 0), norip: u => pwT(u) >= 2 },
});
heroPower('generatrice', {
  eUp: 1,   // tant qu'elle est en jeu : votre Énergie max +1
  pp: 'holding glowing power cables plugged into her own chest, sending crackling energy out to her allies',
  n: 'Branchement',
  bio: 'Adolescente du dernier étage d’une cité sans ascenseur, elle a avalé l’Onde et alimente tout l’immeuble. En combat, elle branche ses amis sur sa propre batterie.',
  txt: (k, t) => `${t >= 2 ? 'Ses voisins et vos héros Foudre' : 'Ses voisins'} sont branchés sur sa batterie : +${k(4)} ATQ.${t >= 1 ? ' Fin de tour : +10 % de Surcharge.' : ''}${t >= 3 ? ' Début de tour : purifie vos héros (Sonné compris).' : ''}`,
  up: ['Remplit votre Surcharge à chaque fin de tour', 'Branche aussi tous vos héros Foudre', 'Réveille vos héros Sonnés et efface leurs statuts'],
  on: {
    aura: (key, lv, u, src) => (key === 'atq' && u && src && u !== src && !u.isChef && (adj(u, src) || (ptier(lv) >= 2 && CARDS[u.id].ty === 'foudre')) ? 4 : 0),
    end: (G, u) => { if (pwT(u) >= 1) { if (B.p[u.own].sg < SURGE_MAX) ev('txt', 'c' + u.own, '+10 % Surcharge', 'sup'); charge(u.own, 10); } },
    start: (G, u) => { if (pwT(u) >= 3) G.allies(u.own).filter(x => x.stun || NEG.some(s => x[s])).forEach(x => { x.stun = 0; G.cleanse(x); ev('txt', x.uid, 'Rebranché !', 'buff'); }); },
  },
});
heroPower('arcvolt', {
  pp: 'wearing a welding visor, an electric arc leaping from his welding-torch hand and jumping from target to target',
  n: 'Arc de soudure',
  bio: 'Soudeur aux chantiers navals, il manie l’arc électrique comme d’autres le pinceau. Son arc ne s’arrête jamais au premier contact.',
  txt: (k, t) => `Frappe : l’arc saute sur ${t >= 3 ? '3 autres héros adverses' : t >= 1 ? '2 autres héros adverses' : 'un autre héros adverse'}, ${k(4)} dégâts Foudre${t >= 2 ? ', Brisés (1 tour)' : ''}.${t >= 3 ? ` Et ${k(4)} au chef.` : ''}`,
  up: ['Saute sur 2 héros', 'Les héros touchés sont Brisés', 'Saute sur 3 héros et sur le chef'],
  on: {
    hit: (G, u, t) => {
      const T = pwT(u);
      shuffle(G.foes(u.own).filter(x => x !== t)).slice(0, T >= 3 ? 3 : T >= 1 ? 2 : 1).forEach(x => { G.hurt(x, G.sc(u, 4), 'foudre'); if (T >= 2) G.weak(x, 1); });
      if (T >= 3) G.hurt(G.chef(1 - u.own), G.sc(u, 4), 'foudre');
    },
  },
});
heroPower('tempestaire', {
  pp: 'raising one hand, a small swirling thundercloud above her palm with little lightning bolts striking from it',
  n: 'Orage', pcl: 'Orage',
  bio: 'Au Moyen Âge, on appelait « tempestaires » ceux qui commandaient aux orages. Elle est météorologue, et l’Onde lui a donné raison : quand elle lève la main, le ciel gronde.',
  txt: (k, t) => `Orage de ${t >= 1 ? 3 : 2} tours : en fin de tour, la foudre frappe ${t >= 2 ? 3 : 2} héros adverses au hasard (${k(7)} dégâts)${t >= 3 ? ' et le chef' : ''}.`,
  up: ['L’orage dure 3 tours', 'Frappe 3 héros', 'Frappe aussi le chef adverse'],
  on: {
    end: (G, u) => {
      if (!(u.pc > 0)) return;
      const T = pwT(u); u.pc--;
      ev('txt', u.uid, 'Orage !', 'buff');
      shuffle(G.foes(u.own)).slice(0, T >= 2 ? 3 : 2).forEach(x => G.hurt(x, G.sc(u, 7), 'foudre'));
      if (T >= 3) G.hurt(G.chef(1 - u.own), G.sc(u, 7), 'foudre');
    },
  },
  act: {
    k: 's', tg: 'none', c: 2, ok: (G, u) => !(u.pc > 0), no: 'Un orage gronde déjà',
    fx: (G, u) => { u.pc = pwT(u) >= 1 ? 3 : 2; ev('txt', u.uid, 'Le ciel gronde…', 'buff'); },
    aiv: (G, u) => { const T = pwT(u), n = Math.min(G.foes(u.own).length, T >= 2 ? 3 : 2); return (n * G.sc(u, 7) + (T >= 3 ? G.sc(u, 7) * 0.6 : 0)) * (T >= 1 ? 3 : 2) * 0.8; },
  },
});
heroPower('etincelante', {
  pp: 'spinning on one skate like a figure skater, a crackling aura of static electricity around her, hair standing on end',
  n: 'Électricité statique',
  bio: 'Patineuse artistique, elle s’est chargée d’électricité statique à force de tourner sur la glace. Qui la touche s’en souvient.',
  txt: (k, t) => `${t >= 1 ? `Entrée : ${k(4)} dégâts Foudre à un héros adverse au hasard. ` : ''}Qui la frappe en mêlée${t >= 3 ? ' ou à distance' : ''} prend ${k(5)} dégâts Foudre${t >= 2 ? ' et est Brisé (1 tour)' : ''}.`,
  up: ['Entrée : une décharge au hasard', 'L’attaquant est Brisé', 'Les tireurs aussi reçoivent la décharge'],
  on: {
    struck: (G, x, u, m) => {
      const T = pwT(x);
      if (!(m.k === 'm' || (T >= 3 && m.k === 'd')) || !alive(u)) return;
      ev('txt', x.uid, 'Décharge !', 'buff'); G.hurt(u, G.sc(x, 5), 'foudre'); if (T >= 2) G.weak(u, 1);
    },
    enter: (G, u) => { if (pwT(u) < 1) return; const t = G.rnd(G.foes(u.own)); if (t) G.hurt(t, G.sc(u, 4), 'foudre'); },
  },
});
heroPower('magnetar', {
  eDn: 1,   // tant qu'il est en jeu : Énergie max adverse −1
  pp: 'hands raised, a powerful magnetic field pulling metal weapons and armor plates through the air toward him, glowing field lines',
  n: 'Polarité',
  bio: 'Physicien des étoiles mortes, il a reçu l’Onde dans un accélérateur de particules. Il aimante les armes, les armures… et les mauvaises intentions.',
  txt: (k, t) => `Tant qu’il est en jeu, les héros adverses ont −${k(t >= 2 ? 5 : 3)} ATQ.${t >= 1 ? ` Fin de tour : arrache ${k(6)} Armure au plus blindé, pour votre chef.` : ''}${t >= 3 ? ' Brise aussi le plus fort (1 tour).' : ''}`,
  up: ['Arrache de l’Armure pour votre chef', 'Désarme plus fort', 'Brise le héros adverse le plus fort'],
  on: {
    aura: (key, lv) => (key === 'fatq' ? -(ptier(lv) >= 2 ? 5 : 3) : 0),
    end: (G, u) => {
      const T = pwT(u), f = G.foes(u.own);
      if (!f.length) return;
      if (T >= 1) { const t = f.slice().sort((a, b) => (b.ar || 0) - (a.ar || 0))[0], a = Math.min(t.ar || 0, G.sc(u, 6)); if (a > 0) { t.ar -= a; ev('txt', t.uid, 'Armure arrachée', 'deb'); G.ar(G.chef(u.own), a); } }
      if (T >= 3) G.weak(f.slice().sort((a, b) => tval(b) - tval(a))[0], 1);
    },
  },
});
heroPower('tonnerre', {
  pp: 'floating high above the viewer, both arms raised to call down a gigantic lightning strike from the sky, cape flowing',
  n: 'Jugement',
  bio: 'Le premier à avoir reçu l’Onde, au sommet de la Grande Antenne. Il s’est proclamé seigneur des orages et, pour l’instant, personne n’a osé le contredire.',
  txt: (k, t) => `La foudre tombe ${t >= 3 ? '2 fois ' : ''}sur tous les ennemis, chef compris (tir) ; vos héros sont Survoltés (1 tour).${t >= 1 ? ' Le plus fort est Sonné.' : ''}${t >= 2 ? ' +1 Énergie par K.O.' : ''}`,
  up: ['Sonne le héros adverse le plus fort', '+1 Énergie par K.O.', 'La foudre tombe deux fois'],
  act: {
    k: 'd', cat: 's', c: 3, p: 7, all: () => 2, hits: T => (T >= 3 ? 2 : 1),
    post: (G, u) => {
      const T = pwT(u), i = u.own;
      G.allies(i).forEach(a => G.up(a, 1));
      if (T >= 1) { const s = strongest(G.foes(i)); if (s) G.stun(s); }
      if (T >= 2) { const n = B.p[1 - i].board.filter(x => x.hp <= 0 && !x.gone).length; if (n) G.energy(i, n); }
    },
    aiv: (G, u) => G.allies(u.own).filter(a => a !== u && canAct(a)).length * 4,
  },
});

/* ---------- La Garde d’Acier ----------
   Ceux qui tiennent la ligne : ouvriers, gardiens, machines. Leurs pouvoirs protègent les autres (interposition, remparts,
   porteur), réparent, forgent et encaissent. */
heroPower('recrue', {
  pp: 'young rookie in oversized dented armor taking a hit on his crossed forearms without stepping back, sparks bouncing off the steel',
  n: 'Tête de mule',
  bio: 'Théo s’est engagé dans la Garde le lendemain de l’Onde, avec une armure deux tailles trop grande. Il tombe souvent, mais il se relève toujours, et chaque coup le rend plus dur.',
  txt: (k, t) => `Chaque attaque qu’il encaisse sans tomber : +${k(3)} Armure${t >= 1 ? ', +1 ATQ' : ''}.${t >= 2 ? ` Arrive avec ${k(8)} Armure.` : ''}${t >= 3 ? ` S’il tombe, ses voisins gagnent ${k(10)} Armure.` : ''}`,
  up: ['Chaque coup encaissé lui donne aussi +1 ATQ', 'Arrive avec de l’Armure', 'S’il tombe, ses voisins gagnent de l’Armure'],
  on: {
    struck: (G, x) => { if (!alive(x)) return; G.ar(x, G.sc(x, 3)); if (pwT(x) >= 1) G.stat(x, 1); },
    enter: (G, u) => { if (pwT(u) >= 2) G.ar(u, G.sc(u, 8)); },
    death: (G, u) => { if (pwT(u) >= 3) mates(u).forEach(o => G.ar(o, G.sc(u, 10))); },
  },
});
heroPower('forgeron', {
  pp: 'hammering a glowing weapon on an anvil, lightning crackling along her hammer, sparks flying everywhere',
  n: 'Trempe',
  bio: 'Forgeronne aux Halles de fer, elle battait le métal quand l’Onde a frappé son marteau. Depuis, ce qu’elle forge garde un peu de foudre : une arme trempée par elle frappe bien plus fort.',
  txt: (k, t) => `Forge l’arme d’un allié (ou la sienne) : +${k(3)} ATQ pour le combat${t >= 1 ? `, +${k(6)} Armure` : ''}.${t >= 2 ? ' Il devient Survolté (1 tour).' : ''}${t >= 3 ? ' Il gagne Double frappe.' : ''}`,
  up: ['L’allié gagne aussi de l’Armure', 'L’allié devient Survolté', 'L’allié gagne Double frappe'],
  act: {
    k: 's', tg: 'allyUnit', c: 1,
    fx: (G, u, t) => { const T = pwT(u), n = G.sc(u, 3); G.stat(t, n); if (T >= 1) G.ar(t, G.sc(u, 6)); if (T >= 2) G.up(t, 1); if (T >= 3) G.kw(t, 'd'); },
    aiv: (G, u, t) => (t ? (canAct(t) ? 9 : 4) + G.sc(u, 3) * 0.8 + (pwT(u) >= 3 && !t.d ? 8 : 0) : 0),
  },
});
heroPower('medic', {
  pp: 'kneeling beside an injured hero, her glowing purple hands closing the wound, field medic bag at her side',
  n: 'Triage',
  bio: 'Urgentiste de nuit à l’hôpital central de Néo-Lutèce, elle a reçu l’Onde en pleine garde. Ses mains apaisent la douleur et remettent les têtes d’aplomb : elle suit la Garde sur chaque front.',
  txt: (k, t) => `Fin de tour : soigne ${k(6)} PV à ${t >= 2 ? 'vos 2 héros les plus blessés' : 'votre héros le plus blessé'}${t >= 1 ? ' et lui retire ses statuts' : ''}.${t >= 3 ? ' Le soin en trop devient de l’Armure.' : ''}`,
  up: ['Retire aussi les statuts', 'Soigne 2 héros', 'Le soin en trop devient de l’Armure'],
  on: {
    end: (G, u) => {
      const T = pwT(u), h = G.sc(u, 6);
      const l = G.allies(u.own).filter(x => x.hp < x.maxHp || (T >= 1 && (x.stun || NEG.some(s => x[s])))).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, T >= 2 ? 2 : 1);
      l.forEach(x => { const miss = x.maxHp - x.hp; G.heal(x, h); if (T >= 1 && (x.stun || NEG.some(s => x[s]))) G.cleanse(x); if (T >= 3 && h > miss) G.ar(x, h - miss); });
    },
  },
});
heroPower('bonhomme', {
  pp: 'cast-iron giant with a glowing furnace heart in his chest, steel plates thickening on his body, steam rising',
  n: 'Cœur de fonte',
  bio: 'Une statue de fonte du square des Forges, réveillée par l’Onde. Son cœur est un fourneau : plus le combat dure, plus il se blinde, et plus ses coups pèsent.',
  txt: (k, t) => `Fin de tour : +${k(t >= 1 ? 6 : 4)} Armure. Ses coups ajoutent ${t >= 2 ? 'toute' : 'la moitié de'} son Armure aux dégâts${t >= 3 ? ' et Brisent la cible (1 tour)' : ''}.`,
  up: ['Plus d’Armure à chaque fin de tour', 'Ajoute toute son Armure aux dégâts', 'Ses coups Brisent la cible'],
  on: {
    end: (G, u) => G.ar(u, G.sc(u, pwT(u) >= 1 ? 6 : 4)),
    dadd: u => Math.round((u.ar || 0) * (pwT(u) >= 2 ? 1 : 0.5)),   // compté dans les dégâts du coup, avant la riposte
    hit: (G, u, t) => { if (pwT(u) >= 3 && t && !t.isChef && alive(t)) G.weak(t, 1); },
  },
});
heroPower('armurier', {
  pp: 'handing a big shield and armor plates to an ally, racks of gear and weapons in the armory behind him',
  n: 'Commande spéciale',
  bio: 'Il tient l’armurerie de la Garde dans un ancien dépôt du métro. Il connaît chaque pièce par cœur et trouve toujours le bon équipement pour celui qui monte en première ligne.',
  txt: (k, t) => `Fin de tour : équipe ${t >= 3 ? 'vos 2 autres héros les moins protégés' : 'votre autre héros le moins protégé'} : +${k(6)} Armure${t >= 1 ? ' et Garde' : ''}${t >= 2 ? ', Champ de force' : ''}.`,
  up: ['Il lui donne aussi Garde', 'Il lui donne aussi un Champ de force', 'Équipe deux héros'],
  on: {
    end: (G, u) => {
      const T = pwT(u), prot = x => (x.ar || 0) + (x.s ? 20 : 0);
      G.allies(u.own).filter(x => x !== u).sort((a, b) => prot(a) - prot(b) || a.hp - b.hp).slice(0, T >= 3 ? 2 : 1)
        .forEach(x => { G.ar(x, G.sc(u, 6)); if (T >= 1) G.kw(x, 'g'); if (T >= 2) G.kw(x, 's'); });
    },
  },
});
heroPower('riveteuse', {
  pp: 'firing a rivet gun with both hands, sleeves rolled up, red-hot rivets punching straight through a steel plate',
  n: 'Perce-blindage',
  bio: 'Ouvrière au chantier naval, manches relevées et pistolet à rivets au poing. L’Onde a rendu ses rivets brûlants : ils traversent les blindages comme du carton.',
  txt: (k, t) => `Tir de rivets qui ignore l’Armure${t >= 1 ? ' et le Champ de force' : ''}.${t >= 2 ? ` La cible, clouée, perd ${k(3)} ATQ.` : ''}${t >= 3 ? ' Deux rivets par tir.' : ''}`,
  up: ['Ignore aussi le Champ de force', 'La cible perd de l’ATQ', 'Tire deux rivets'],
  act: {
    k: 'd', cat: 'p', c: 1, p: 8, pre: 1, hits: T => (T >= 3 ? 2 : 1),
    fx: (G, u, x) => {   // l’Armure et le Champ de force sont mis de côté le temps du tir
      if (x.isChef || x._ar !== undefined) return;
      x._ar = x.ar || 0; x.ar = 0; x._s = pwT(u) >= 1 ? x.s || 0 : 0; if (x._s) x.s = 0;
      if (x._ar || x._s) ev('txt', x.uid, 'Blindage percé', 'deb');
    },
    post: (G, u, t) => {
      if (!t || t.isChef || t._ar === undefined) return;
      t.ar += t._ar; if (t._s) t.s = 1; delete t._ar; delete t._s;
      if (pwT(u) >= 2 && alive(t)) G.stat(t, -G.sc(u, 3));
    },
    aiv: (G, u, t) => (t && !t.isChef ? (t.ar || 0) * 0.8 + (pwT(u) >= 1 && t.s ? 10 : 0) : 0),
  },
});
heroPower('ferrailleur', {
  pp: 'pulling scrap metal from a wreck, twisted pieces of metal flying toward him and snapping onto his body as armor',
  n: 'Récup',
  bio: 'Roi de la casse du port fluvial, il récupère tout. Depuis l’Onde, le métal des héros tombés vient se coller à lui : chaque K.O. sur le terrain le rend plus solide.',
  txt: (k, t) => `Quand un héros tombe (ami ou ennemi) : +${k(4)} Armure, +1 ATQ${t >= 1 ? `, +${k(4)} PV` : ''}.${t >= 2 ? ` Votre chef : +${k(4)} Armure.` : ''}${t >= 3 ? ' +1 Énergie (1 fois par tour).' : ''}`,
  up: ['Se soigne aussi', 'Votre chef gagne de l’Armure', '+1 Énergie, une fois par tour'],
  on: {
    anyDeath: (G, o) => {
      const T = pwT(o);
      ev('txt', o.uid, 'Récup !', 'buff'); G.ar(o, G.sc(o, 4)); G.stat(o, 1);
      if (T >= 1) G.heal(o, G.sc(o, 4));
      if (T >= 2) G.ar(G.chef(o.own), G.sc(o, 4));
      if (T >= 3 && B.turn === o.own && !o.pt) { o.pt = 1; G.energy(o.own, 1); }
    },
  },
});
heroPower('soudeuse', {
  pp: 'welding visor down, welding a glowing seam on the armor of an ally, bright blue sparks raining down',
  n: 'Point de soudure',
  bio: 'Soudeuse sur les grands chantiers de la ville, elle répare les ponts comme les armures. Un point de soudure de sa part, et un héros repart comme neuf.',
  txt: (k, t) => `Fin de tour : ressoude ses voisins : +${k(6)} PV et +${k(t >= 2 ? 6 : 3)} Armure${t >= 1 ? ', statuts effacés' : ''}${t >= 3 ? `, +${k(4)} PV max` : ''}.`,
  up: ['Efface aussi leurs statuts', 'Plus d’Armure', 'Ses voisins gagnent des PV max'],
  on: {
    end: (G, u) => {
      const T = pwT(u);
      mates(u).forEach(x => { if (T >= 3) G.hpmax(x, G.sc(u, 4)); G.heal(x, G.sc(u, 6)); G.ar(x, G.sc(u, T >= 2 ? 6 : 3)); if (T >= 1 && NEG.some(s => x[s])) G.cleanse(x); });
    },
  },
});
heroPower('bouclier', {
  pp: 'raising a huge round steel shield to cover the heroes behind him, bullets and energy blasts bouncing off it',
  n: 'Bouclier levé',
  bio: 'Ancien policier anti-émeute devenu le rempart de la Garde. Son grand bouclier rond, chargé par l’Onde, ne laisse rien passer : derrière lui, ses compagnons ne craignent pas les tirs.',
  txt: (k, t) => `Les tirs adverses ne peuvent pas viser ses voisins.${t >= 1 ? ' −25 % de dégâts à distance.' : ''}${t >= 2 ? ` Chaque tir subi : +${k(4)} Armure.` : ''}${t >= 3 ? ` Renvoie ${k(6)} dégâts au tireur.` : ''}`,
  up: ['−25 % de dégâts à distance', 'Chaque tir lui donne de l’Armure', 'Renvoie des dégâts au tireur'],
  on: {
    cover: 1,
    dtake: (x, m) => (m.k === 'd' && pwT(x) >= 1 ? 0.75 : 1),
    struck: (G, x, u, m) => { if (m.k !== 'd') return; const T = pwT(x); if (T >= 2 && alive(x)) G.ar(x, G.sc(x, 4)); if (T >= 3 && alive(u)) G.hurt(u, G.sc(x, 6), 'acier'); },
  },
});
heroPower('enclume', {
  pp: 'dropping a giant anvil from above onto an enemy, pink neon glow, impact cracks spreading on the ground',
  n: 'Chute d’enclume',
  bio: 'Ancien catcheur des nuits du quartier Néon, il frappe comme une enclume qui tombe du dixième étage. Personne ne voit le coup venir : il arrive toujours d’en haut.',
  txt: (k, t) => `Une enclume tombe sur n’importe quel héros adverse : il est Brisé (2 tours).${t >= 1 ? ' ×1,5 contre les Gardes.' : ''}${t >= 2 ? ' Voisins : moitié des dégâts.' : ''}${t >= 3 ? ' Cible Sonnée.' : ''}`,
  up: ['×1,5 contre les Gardes', 'Les voisins prennent la moitié des dégâts', 'La cible est Sonnée'],
  on: { dmul: (u, m, t) => (m.pw && pwT(u) >= 1 && t.g ? 1.5 : 1) },
  act: {
    k: 'd', cat: 'p', c: 2, p: 6, leap: 1,   // seul tir d’un Cogneur : il frappe désormais avec l’ATQ (11), plus forte que son ancien TIR (6) ; puissance 11 → 6 pour garder les mêmes dégâts
    fx: (G, u, x, total) => {
      if (x.isChef) return;
      const T = pwT(u), nb = G.near(x);
      if (alive(x)) G.weak(x, 2);
      if (T >= 2 && total) nb.forEach(n => G.dmg(n, Math.max(1, Math.round(total / 2))));
      if (T >= 3 && alive(x)) G.stun(x);
    },
    aiv: (G, u, t) => (t && !t.isChef ? (t.weak ? 0 : tval(t) * 0.35) + (pwT(u) >= 1 && t.g ? 5 : 0) + (pwT(u) >= 3 && !t.stun ? tval(t) * 0.5 : 0) : -5),
  },
});
heroPower('coach', {
  pp: 'shouting encouragement with a whistle in his mouth and a clipboard in one hand, the other arm pointing forward',
  n: 'Échauffement',
  bio: 'Entraîneur du club de rugby du quartier, il a gardé son sifflet et sa voix de stade. Chaque nouveau qui entre sur le terrain repart gonflé à bloc.',
  txt: (k, t) => `Vos héros qui arrivent gagnent +${k(2)} ATQ${t >= 1 ? `, +${k(5)} Armure` : ''}.${t >= 2 ? ' Ceux de 3 Énergie ou moins ont Célérité.' : ''}${t >= 3 ? ' Ils sont Survoltés (1 tour).' : ''}`,
  up: ['Ils arrivent aussi avec de l’Armure', 'Célérité pour les héros de 3 Énergie ou moins', 'Ils arrivent Survoltés'],
  on: {
    allyEnter: (G, o, u) => {
      const T = pwT(o), n = G.sc(o, 2);
      G.stat(u, n); if (T >= 1) G.ar(u, G.sc(o, 5)); if (T >= 2 && CARDS[u.id].cost <= 3) G.kw(u, 'c'); if (T >= 3) G.up(u, 1);
    },
  },
});
heroPower('sentinelle', {
  pp: 'robot sentinel on guard, shoulder cannon locked on a target with a red targeting laser, scanning visor glowing',
  n: 'Tir de veille',
  bio: 'Robot de surveillance de la préfecture, reprogrammée par la Garde après l’Onde. Elle ne dort jamais : tout ennemi qui pose le pied sur le terrain se fait aligner.',
  txt: (k, t) => `Quand un héros adverse arrive, elle lui tire dessus${t >= 3 ? ' deux fois' : ''} : ${k(t >= 2 ? 11 : 7)} dégâts Acier${t >= 1 ? ', il est Brisé (1 tour)' : ''}.`,
  up: ['Le nouveau venu est Brisé', 'Plus de dégâts', 'Elle tire deux fois'],
  on: {
    foeEnter: (G, o, u) => {
      const T = pwT(o);
      if (o.stun || o.frz) return;   // Sonnée ou Gelée : elle ne voit rien venir
      ev('txt', o.uid, 'Tir de veille !', 'buff');
      for (let j = 0; j < (T >= 3 ? 2 : 1) && alive(u); j++) G.hurt(u, G.sc(o, T >= 2 ? 11 : 7), 'acier');
      if (T >= 1 && alive(u)) G.weak(u, 1);
    },
  },
});
heroPower('commandant', {
  pp: 'commanding officer raising a steel baton high and shouting orders',
  n: 'En formation',
  bio: 'Chef des opérations de la Garde d’Acier, il a organisé la défense de la ville pendant la nuit de l’Onde. Sous ses ordres, chaque héros frappe plus fort.',
  txt: (k, t) => `Tant qu’il est en jeu, vos héros ont +${k(t >= 2 ? 5 : 3)} ATQ${t >= 1 ? ` et +${k(3)} DÉF` : ''}.${t >= 3 ? ` Les héros adverses ont −${k(3)} ATQ.` : ''}`,
  up: ['Vos héros gagnent de la DÉF', 'Bonus d’ATQ plus fort', 'Les héros adverses perdent de l’ATQ'],
  on: {
    aura: (key, lv) => { const T = ptier(lv), b = T >= 2 ? 5 : 3; return key === 'atq' ? b : key === 'def' && T >= 1 ? 3 : key === 'fatq' && T >= 3 ? -3 : 0; },
  },
});
heroPower('blindor', {
  pp: 'in heavy tank-like armor, reactive armor plates bursting outward from his chest to stop an incoming impact, chunks of metal flying',
  n: 'Plaques réactives',
  bio: 'Prototype de char humanoïde abandonné dans un hangar, réactivé par l’Onde. Ses plaques réactives explosent au contact : aucun coup ne passe vraiment.',
  txt: (k, t) => `Un coup ne peut pas lui infliger plus de ${k(t >= 2 ? 10 : 14)} dégâts.${t >= 1 ? ` Chaque attaque subie : +${k(4)} Armure.` : ''}${t >= 3 ? ` Fin de tour : se soigne de ${k(8)} PV.` : ''}`,
  up: ['Chaque attaque lui donne de l’Armure', 'Plafond de dégâts plus bas', 'Se soigne à chaque fin de tour'],
  on: {
    dcap: t => G.sc(t, pwT(t) >= 2 ? 10 : 14),
    struck: (G, x) => { if (pwT(x) >= 1 && alive(x)) G.ar(x, G.sc(x, 4)); },
    end: (G, u) => { if (pwT(u) >= 3) G.heal(u, G.sc(u, 8)); },
  },
});
heroPower('vaillant', {
  pp: 'battered and down on one knee but rising again, cracked red and white armor, a glowing heart emblem blazing on the chest',
  n: 'Jamais à terre',
  bio: 'Il porte une armure rouge et blanche et un cœur qui refuse de s’arrêter. Il a tenu seul un pont pendant toute la nuit de l’Onde : à terre dix fois, debout onze.',
  txt: (k, t) => `${t >= 3 ? 'Les deux premières fois' : 'La première fois'} qu’il devrait tomber, il reste debout à 1 PV avec ${k(10)} Armure.${t >= 1 ? ` Votre chef est soigné de ${k(15)} PV.` : ''}${t >= 2 ? ` Vos autres héros gagnent ${k(8)} Armure.` : ''}`,
  up: ['Soigne aussi votre chef', 'Vos autres héros gagnent de l’Armure', 'Se relève deux fois'],
  on: {
    save: (G, u) => {
      const T = pwT(u);
      if ((u.pc || 0) >= (T >= 3 ? 2 : 1)) return false;
      u.pc = (u.pc || 0) + 1; u.hp = 1; ev('txt', u.uid, 'Jamais à terre !', 'sup');
      G.ar(u, G.sc(u, 10));
      if (T >= 1) G.heal(G.chef(u.own), G.sc(u, 15));
      if (T >= 2) others(G, u).forEach(m => G.ar(m, G.sc(u, 8)));
      return true;
    },
  },
});
heroPower('titan', {
  pp: 'chrome robot titan holding up a glowing hexagonal force field, pink neon reflections on the polished chrome',
  n: 'Bouclier chromé',
  bio: 'Robot de démonstration du grand salon Néon, gardé par la Garde après l’Onde. Son châssis chromé renvoie la lumière, et son champ de force hexagonal se recharge sans cesse.',
  txt: (k, t) => `Fin de tour : récupère son Champ de force${t >= 1 ? '' : ' (un tour sur deux)'}${t >= 2 ? ', et en donne un à un voisin' : ''}.${t >= 3 ? ` Quand il bloque un coup, ses voisins gagnent ${k(8)} Armure.` : ''}`,
  up: ['Récupère son Champ de force à chaque tour', 'Protège aussi un voisin', 'Chaque coup bloqué arme ses voisins'],
  on: {
    end: (G, u) => {
      const T = pwT(u); u.pc = (u.pc || 0) + 1;
      if (T >= 1 || u.pc % 2 === 0) { if (!u.s) G.kw(u, 's'); if (T >= 2) { const n = G.rnd(mates(u).filter(o => !o.s)); if (n) G.kw(n, 's'); } }
    },
    blocked: (G, t) => { if (pwT(t) >= 3) mates(t).forEach(o => G.ar(o, G.sc(t, 8))); },
  },
});
heroPower('forteresse', {
  pp: 'massive living fortress, stone and steel ramparts rising from his back and shoulders, standing like a wall',
  n: 'Remparts',
  bio: 'Maçon pris dans l’effondrement d’un immeuble pendant l’Onde, il s’est relevé fait de pierre et d’acier. Ses voisins s’abritent derrière lui comme derrière un mur d’enceinte.',
  txt: (k, t) => `Ses voisins subissent ${t >= 3 ? 50 : t >= 1 ? 35 : 25} % de dégâts d’attaque en moins.${t >= 2 ? ` Fin de tour : ses voisins gagnent ${k(5)} Armure.` : ''}`,
  up: ['35 % de dégâts en moins', 'Ses voisins gagnent de l’Armure', '50 % de dégâts en moins'],
  on: {
    guardOf: o => 1 - (pwT(o) >= 3 ? 0.5 : pwT(o) >= 1 ? 0.35 : 0.25),
    end: (G, u) => { if (pwT(u) >= 2) mates(u).forEach(o => G.ar(o, G.sc(u, 5))); },
  },
});
heroPower('bastion', {
  pp: 'armored hero charging head down like a battering ram, steel ram horns on his helmet, dust and debris trailing behind',
  n: 'Bélier',
  bio: 'Ancien pilier de mêlée du rugby, transformé en char vivant par l’Onde. Il fonce tête baissée comme un bélier blindé : là où il passe, les lignes adverses s’ouvrent.',
  txt: (k, t) => `Fonce sur n’importe quel héros adverse, Garde ou pas, et le repousse.${t >= 1 ? ' Sans riposte.' : ''}${t >= 2 ? ' La cible est Sonnée.' : ''}${t >= 3 ? ' Ses voisins prennent la moitié.' : ''}`,
  up: ['Ne subit pas de riposte', 'La cible est Sonnée', 'Les voisins prennent la moitié des dégâts'],
  act: {
    k: 'm', cat: 'p', c: 2, p: 12, leap: 1, norip: u => pwT(u) >= 1,
    fx: (G, u, x, total) => {
      if (x.isChef) return;
      const T = pwT(u);
      if (T >= 2 && alive(x)) G.stun(x);
      if (T >= 3 && total) G.near(x).forEach(n => G.dmg(n, Math.max(1, Math.round(total / 2))));
    },
    aiv: (G, u, t) => (t && !t.isChef ? tval(t) * 0.3 + (pwT(u) >= 2 && !t.stun ? tval(t) * 0.5 : 0) : -5),
  },
});
heroPower('atlas', {
  pp: 'holding a huge steel globe on his shoulders, muscles straining, the heroes below sheltered in his shadow',
  n: 'Porter le monde',
  bio: 'Le plus fort de la Garde : pendant l’Onde, il a retenu à bout de bras la tour qui s’effondrait. Depuis, il porte tout, et les coups destinés à ses amis passent d’abord par lui.',
  txt: (k, t) => `Il prend sur lui ${t >= 3 ? 60 : 40} % des dégâts subis par vos autres héros${t >= 3 ? ', 40 % de ceux de votre chef' : t >= 2 ? ' et votre chef' : ''}.${t >= 1 ? ` Arrive avec ${k(15)} Armure.` : ''}`,
  up: ['Arrive avec de l’Armure', 'Protège aussi votre chef', 'Prend 60 % des dégâts'],
  on: {
    share: (a, t) => (t.isChef ? (pwT(a) >= 2 ? 0.4 : 0) : pwT(a) >= 3 ? 0.6 : 0.4),
    enter: (G, u) => { if (pwT(u) >= 1) G.ar(u, G.sc(u, 15)); },
  },
});
heroPower('airain', {
  pp: 'bronze colossus turning into a living statue, metal skin glowing, cracks of golden light running across the bronze',
  n: 'Statue d’airain', pcl: () => 'Invulnérable',
  bio: 'Le géant de bronze qui gardait l’entrée du port, réveillé par l’Onde. Quand il le veut, il redevient statue : plus rien ne l’entame, puis il reprend chair d’un coup.',
  txt: (k, t) => `Devient statue jusqu’à votre prochain tour : invulnérable.${t >= 1 ? ` Vos autres héros : +${k(6)} Armure.` : ''}${t >= 2 ? ` Se soigne de ${k(15)}.` : ''}${t >= 3 ? ` Puis frappe tous les héros adverses (${k(12)}).` : ''}`,
  up: ['Vos autres héros gagnent de l’Armure', 'Il se soigne', 'En reprenant chair, il frappe tous les héros adverses'],
  on: {
    inv: u => (u.pc || 0) > 0,
    start: (G, u) => {
      if (!u.pc) return;
      if (u.pc > 1) { u.pc--; return; }   // Simultané : posée en cours de manche, la statue tient toute la manche suivante
      u.pc = 0; ev('txt', u.uid, 'Reprend chair', 'buff');
      if (pwT(u) >= 3) G.foes(u.own).forEach(f => G.hurt(f, G.sc(u, 12), 'acier'));
    },
  },
  act: {
    k: 's', tg: 'none', c: 2, ok: (G, u) => !u.pc, no: 'Déjà en statue',
    fx: (G, u) => { const T = pwT(u); u.pc = B.sim ? 2 : 1; ev('txt', u.uid, 'Statue d’airain !', 'blk'); if (T >= 1) others(G, u).forEach(m => G.ar(m, G.sc(u, 6))); if (T >= 2) G.heal(u, G.sc(u, 15)); },
    aiv: (G, u) => { const f = G.foes(u.own).length; return f ? 4 + f * 3 + (u.hp < u.maxHp * 0.5 ? 10 : 0) + (pwT(u) >= 3 ? f * 4 : 0) : -5; },
  },
});

/* ---------- L'Ouvre-Faille (neutre) : fait entrer un héros de la main ----------
   Le héros le plus cher de la main (à coût égal, le plus fort) entre en jeu sans payer son coût, comme s'il était joué :
   case libre choisie au mieux, entrée avec la cible que l'IA choisirait. Sert surtout à poser les héros à 7 et 8. */
const failleId = i => { const s = B.p[i]; return s.hand.filter(id => CARDS[id].type === 'hero').sort((a, b) => CARDS[b].cost - CARDS[a].cost || CARDS[b].atq - CARDS[a].atq)[0] || null; };
function faillePlay(i) {
  const s = B.p[i], id = failleId(i), hi = id ? s.hand.indexOf(id) : -1;
  if (hi < 0 || !canSum(i, id)) return null;
  const c = CARDS[id], n = costOf(i, id), ts = c.target ? cardTargets(i, id) : [];
  const t = ts.length ? aiTarget(c.ai || 'dmg', ts, 10, i) : null;
  const e0 = s.energy, tu = B.turn, lo = B.loose, before = new Set(s.board);
  s.energy += n; B.turn = i; B.loose = 1;   // le coût est offert : l'Énergie revient telle qu'elle était
  let ok = false;
  try { ok = playCard(i, hi, t ? t.uid : '', null); } finally { s.energy = e0; B.turn = tu; B.loose = lo; }
  return ok ? s.board.find(x => !before.has(x) && x.id === id && alive(x)) || null : null;   // pas un Drone invoqué par son entrée
}
heroPower('ouvrefaille', {
  pp: 'young locksmith woman turning a glowing key in mid-air, a swirling portal tearing open beside her as an armored ally steps out of it',
  n: 'Portail',
  bio: 'Serrurière du vieux quartier, Inès a pris l’Onde en crochetant la porte d’un laboratoire. Depuis, aucune serrure ne lui résiste, pas même celle de l’espace : elle tourne sa clé dans le vide, une faille s’ouvre, et un allié en sort.',
  txt: (k, t) => `Portail : le héros le plus cher de votre main entre en jeu sur une case libre, sans payer son coût.${t >= 1 ? ` Il arrive avec ${k(8)} Armure.` : ''}${t >= 2 ? ' Piochez 1 carte.' : ''}${t >= 3 ? ' Il arrive Survolté.' : ''}`,
  up: ['Le héros arrive avec de l’Armure', 'Piochez 1 carte', 'Le héros arrive Survolté'],
  act: {
    k: 's', tg: 'none', c: 3, ok: (G, u) => !!failleId(u.own) && canSum(u.own, ''), no: 'Aucun héros en main, ou terrain plein',
    fx: (G, u) => {
      const T = pwT(u);
      ev('txt', u.uid, 'Portail !', 'sup');
      const v = faillePlay(u.own);
      if (!v) { ev('txt', u.uid, 'La faille se referme', 'deb'); return; }
      if (T >= 1) G.ar(v, G.sc(u, 8));
      if (T >= 2) G.draw(u.own, 1);
      if (T >= 3) G.up(v, 2);   // Survolté jusqu'à la fin de la manche suivante
    },
    aiv: (G, u) => {
      const i = u.own, id = failleId(i);
      if (!id || !canSum(i, '')) return -50;
      const c = CARDS[id], n = costOf(i, id), s = B.p[i];
      return 6 + n * 3.5 + (n > s.energy ? 10 : 0) + (n >= 7 ? 14 : 0) - effA(u) * 0.5;   // un héros qu'on ne pourrait pas payer vaut beaucoup plus
    },
  },
});
