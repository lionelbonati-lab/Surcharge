'use strict';
/* ============ Pouvoirs des héros : une histoire, une attaque simple, un pouvoir unique ============
   Chaque héros converti garde une attaque simple gratuite (mêlée ou distance selon son rôle) et reçoit un pouvoir
   qui remplace son ancien talent et ses listes d'attaques :
   - actif (act) : une attaque spéciale qui coûte de l'Énergie et prend l'action du héros ;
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
  Object.assign(c, { bio: o.bio, pwn: o.n, pwu: o.up, pcl: o.pcl || '', pp: o.pp || '', text: (k, t) => o.txt(k, t || 0) });   // pp : la pose de l'illustration, le héros en train d'utiliser son pouvoir
  if (o.act) {
    const mid = 'PQRSTUVWXY'[Math.floor(pwN / 62)] + PW_CH[pwN % 62]; pwN++;   // identifiant de 2 caractères, comme les autres attaques
    MOVES[mid] = Object.assign({ id: mid, n: o.n, t: c.ty, k: 's', c: 1, pw: 1 }, o.act, { p: Math.round((o.act.p || 0) * 1.5), txt: (k, t) => o.txt(k, t || 0) });
    c.pmv = mid;
  }
}
const pwT = u => ptier(u.lv);
const desarme = (x, n) => { x.atq = Math.max(1, x.atq - n); x.tir = Math.max(1, x.tir - n); ev('txt', x.uid, `−${n} ATQ −${n} TIR`, 'deb'); };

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
    k: 'd', c: 1, p: 9, pre: 1,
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
  txt: (k, t) => `Fin de tour : +${t >= 3 ? 2 : 1} Charge (${t >= 1 ? 4 : 3} au plus). Libère ses Charges sur un ennemi, chef compris : ${k(7)} dégâts Foudre par Charge${t >= 2 ? ', moitié aux voisins' : ''}.`,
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
    k: 'd', c: 2, p: 10, pre: 1,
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
  txt: (k, t) => `Attaquée et debout : +${t >= 2 ? 2 : 1} ATQ et +${t >= 2 ? 2 : 1} TIR${t >= 1 ? `, +${k(3)} Armure` : ''}.${t >= 3 ? ' Riposte aussi aux tirs.' : ''}`,
  up: ['Gagne aussi de l’Armure', '+2 ATQ et +2 TIR par attaque subie', 'Riposte aussi aux tirs'],
  on: {
    struck: (G, x, u, m) => {
      if (!alive(x)) return;
      const T = pwT(x), n = T >= 2 ? 2 : 1;
      G.stat(x, n, n); if (T >= 1) G.ar(x, G.sc(x, 3));
      if (T >= 3 && m.k === 'd' && alive(u)) { ev('txt', u.uid, 'Riposte !', 'deb'); G.dmg(u, Math.max(1, Math.round(effA(x) * RIPOSTE.p))); }
    },
  },
});
heroPower('tempete', {
  pp: 'charging forward and pointing ahead, shouting the order to attack, storm clouds and lightning behind him',
  n: 'Ordre de charge',
  bio: 'Ancien capitaine des pompiers, il a sorti cent personnes des tours en feu pendant l’Onde. Les Survoltés le suivent sans discuter : quand il charge, tout le monde charge.',
  txt: (k, t) => `Entrée : vos autres héros attaquent tout de suite${t >= 1 ? ', Survoltés (1 tour)' : ''}${t >= 3 ? `, +${k(8)} Armure` : ''}.${t >= 2 ? ` Il gagne +${k(2)} ATQ par allié.` : ''}`,
  up: ['Ses alliés deviennent Survoltés', '+ATQ pour chaque allié présent', 'Ses alliés gagnent de l’Armure'],
  on: {
    enter: (G, u) => {
      const T = pwT(u), o = others(G, u);
      o.forEach(m => { G.kw(m, 'c'); if (T >= 1) G.up(m, 1); if (T >= 3) G.ar(m, G.sc(u, 8)); });
      if (T >= 2 && o.length) G.stat(u, G.sc(u, 2) * o.length, 0);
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
    k: 'd', c: 2, p: 12, pre: 1,
    fx: (G, u, x) => { if (x.isChef) return; const T = pwT(u); [x].concat(G.near(x)).forEach(n => G.weak(n, T >= 3 ? 3 : 2)); if (T >= 3) G.stun(x); },
    post: (G, u, t) => {
      const T = pwT(u);
      if (T >= 1) G.allies(u.own).forEach(a => G.heal(a, G.sc(u, 6)));
      if (T >= 2 && t && !t.isChef) G.dmg(G.chef(1 - u.own), Math.max(1, Math.round(moveDmg(u, MOVES[CARDS[u.id].pmv], null) / 2)));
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
    hit: (G, u, t) => { const T = pwT(u); G.draw(u.own, 1); if (T >= 1) G.stat(u, 1, 0); if (T >= 2 && t && !t.isChef && t.hp <= 0) G.energy(u.own, 1); },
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
  txt: (k, t) => `Les tirs adverses le visent en premier.${t >= 1 ? ` Chaque tir subi : +${k(4)} Armure à votre chef${t >= 3 ? ' et à lui' : ''}.` : ''}${t >= 2 ? ` Renvoie ${k(5)} dégâts au tireur.` : ''}`,
  up: ['Chaque tir subi arme votre chef', 'Renvoie des dégâts au tireur', 'Gagne lui aussi de l’Armure'],
  on: {
    rod: 1,
    struck: (G, x, u, m) => {
      if (m.k !== 'd') return;
      const T = pwT(x);
      if (T >= 1) G.ar(G.chef(x.own), G.sc(x, 4));
      if (T >= 3 && alive(x)) G.ar(x, G.sc(x, 4));
      if (T >= 2 && alive(u)) G.hurt(u, G.sc(x, 5), 'foudre');
    },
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
    k: 'm', c: 3, p: 9, all: u => (pwT(u) >= 2 ? 2 : 1), leap: 1, norip: 1, hits: T => (T >= 3 ? 2 : 1),
    post: (G, u) => { if (pwT(u) >= 1 && alive(u)) G.ar(u, G.sc(u, 10)); },
  },
});
heroPower('flash', {
  pp: 'throwing a flurry of punches so fast his fists blur into a red streak of many fists',
  n: 'Tornade rouge', kw: 'c',
  bio: 'Ancien pilote pour la pègre, il s’est racheté une conduite… mais pas une vitesse. Ses poings partent si vite qu’on ne voit qu’une traînée rouge.',
  txt: (k, t) => `Rafale de ${t >= 3 ? 5 : t >= 1 ? 4 : 3} coups sur un héros (mêlée)${t >= 2 ? ', sans riposte' : ''}.`,
  up: ['4 coups', 'Pas de riposte', '5 coups'],
  act: { k: 'm', c: 2, p: 6, hits: T => 3 + (T >= 1 ? 1 : 0) + (T >= 3 ? 1 : 0), norip: u => pwT(u) >= 2 },
});
heroPower('generatrice', {
  pp: 'holding glowing power cables plugged into her own chest, sending crackling energy out to her allies',
  n: 'Branchement',
  bio: 'Adolescente du dernier étage d’une cité sans ascenseur, elle a avalé l’Onde et alimente tout l’immeuble. En combat, elle branche ses amis sur sa propre batterie.',
  txt: (k, t) => `Un autre allié qui a déjà attaqué peut rejouer ce tour${t >= 1 ? ', Survolté (1 tour)' : ''}.${t >= 2 ? ' +1 Énergie.' : ''}${t >= 3 ? ' Réveille aussi un Sonné et efface ses statuts.' : ''}`,
  up: ['L’allié devient Survolté', 'Vous regagnez 1 Énergie', 'Réveille un allié Sonné et le soigne de ses statuts'],
  act: {
    k: 's', tg: 'allyUnit', c: 1, ai: 'again',
    tf: (u, t) => t !== u && (t.att > 0 || (pwT(u) >= 3 && t.stun > 0)),
    fx: (G, u, t) => { const T = pwT(u); if (T >= 3) G.cleanse(t); t.att = Math.max(0, t.att - 1); ev('txt', t.uid, 'Rebranché !', 'buff'); if (T >= 1) G.up(t, 1); if (T >= 2) G.energy(u.own, 1); },
    aiv: (G, u, t) => (t ? tval(t) * 0.5 + 4 : 0),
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
  pp: 'raising one hand to summon a swirling thunderstorm overhead, lightning striking down all around her',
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
  pp: 'hands raised, a powerful magnetic field pulling metal weapons and armor plates through the air toward him, glowing field lines',
  n: 'Polarité',
  bio: 'Physicien des étoiles mortes, il a reçu l’Onde dans un accélérateur de particules. Il aimante les armes, les armures… et les mauvaises intentions.',
  txt: (k, t) => `Désarme un héros adverse : −${k(4)} ATQ et −${k(4)} TIR pour le combat.${t >= 1 ? ' Son Armure passe à votre chef.' : ''}${t >= 2 ? ` Ses voisins : −${k(2)}.` : ''}${t >= 3 ? ' Il est Sonné.' : ''}`,
  up: ['Arrache l’Armure pour votre chef', 'Désarme aussi les voisins', 'Sonne la cible'],
  act: {
    k: 's', tg: 'foeUnit', c: 2,
    fx: (G, u, t) => {
      const T = pwT(u);
      desarme(t, G.sc(u, 4));
      if (T >= 1 && t.ar > 0) { const a = t.ar; t.ar = 0; ev('txt', t.uid, 'Armure arrachée', 'deb'); G.ar(G.chef(u.own), a); }
      if (T >= 2) G.near(t).forEach(n => desarme(n, G.sc(u, 2)));
      if (T >= 3) G.stun(t);
    },
    aiv: (G, u, t) => (t ? Math.max(t.atq, t.tir) * 0.9 + (pwT(u) >= 1 ? t.ar * 0.6 : 0) : 0),
  },
});
heroPower('tonnerre', {
  pp: 'floating high above the viewer, both arms raised to call down a gigantic lightning strike from the sky, cape flowing',
  n: 'Jugement',
  bio: 'Le premier à avoir reçu l’Onde, au sommet de la Grande Antenne. Il s’est proclamé seigneur des orages et, pour l’instant, personne n’a osé le contredire.',
  txt: (k, t) => `La foudre tombe ${t >= 3 ? '2 fois ' : ''}sur tous les ennemis, chef compris (tir) ; vos héros sont Survoltés (1 tour).${t >= 1 ? ' Le plus fort est Sonné.' : ''}${t >= 2 ? ' +1 Énergie par K.O.' : ''}`,
  up: ['Sonne le héros adverse le plus fort', '+1 Énergie par K.O.', 'La foudre tombe deux fois'],
  act: {
    k: 'd', c: 3, p: 7, all: () => 2, hits: T => (T >= 3 ? 2 : 1),
    post: (G, u) => {
      const T = pwT(u), i = u.own;
      G.allies(i).forEach(a => G.up(a, 1));
      if (T >= 1) { const s = strongest(G.foes(i)); if (s) G.stun(s); }
      if (T >= 2) { const n = B.p[1 - i].board.filter(x => x.hp <= 0 && !x.gone).length; if (n) G.energy(i, n); }
    },
    aiv: (G, u) => G.allies(u.own).filter(a => a !== u && canAct(a)).length * 4,
  },
});
