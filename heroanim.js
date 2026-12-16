/* v261 (demande de l'utilisateur) : chaque héros a sa propre animation de révélation et de pouvoir.
   Premier lot de démonstration : 4 Survoltés (Foudroyeur, Capitaine Tempête, Flash Rouge, Zénith)
   et 4 du Cercle Onirique (Marchand de Sable, Morphée, Cupidon Noir, Dame Miroir).
   rv(L, host, d)            : le héros arrive sur sa case (à la place des éclats de pose habituels).
   pw(L, src, host, f, d)    : un effet parti de ce héros vers une case ; renvoie le temps de trajet (s) avant l'impact. */
const HA = (() => {
  const R = (a, b) => a + Math.random() * (b - a);
  const mk = (L, cls, x, y, html) => { const e = document.createElement('i'); e.className = 'ha ' + cls; e.style.left = x + 'px'; e.style.top = y + 'px'; if (html) e.innerHTML = html; L.appendChild(e); return e; };
  // Joue une animation ; l'élément disparaît à la fin.
  // La courbe de vitesse s'applique entre deux étapes (pas à toute l'animation, sinon les fondus arrivent trop tôt).
  const go = (e, kf, ms, d, o) => { const ez = (o && o.easing) || 'ease-out'; const a = e.animate(kf.map(k => Object.assign({ easing: ez }, k)), { duration: ms, delay: d * 1000, fill: 'both', easing: 'linear' }); a.onfinish = () => e.remove(); return a; };
  const C = (x, y, k, r) => `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${k})${r ? ` rotate(${r}deg)` : ''}`;
  const P = el => { const m = chMid(el); return { x: m.x, y: m.y, w: Math.max(m.w, 40) * 1.7, t: m.w }; };   // w : taille de la scène (plus grande que la case)
  const flash = (L, M, col, d, k) => go(mk(L, 'ha-flash', M.x, M.y), [{ transform: C(0, 0, .2), opacity: 0, background: col }, { transform: C(0, 0, k || 1.6), opacity: .9, offset: .25 }, { transform: C(0, 0, (k || 1.6) * 1.3), opacity: 0 }], 520, d);
  const txt = (L, M, t, col, d) => { const e = mk(L, 'ha-txt', M.x, M.y - M.w * .2, t); e.style.color = col; go(e, [{ transform: C(0, 0, .2, -14), opacity: 0 }, { transform: C(0, 0, 1.25, -8), opacity: 1, offset: .2 }, { transform: C(0, -10, 1, -8), opacity: 1, offset: .75 }, { transform: C(0, -24, 1.1, -8), opacity: 0 }], 1100, d); };
  const bolt = (L, x0, y0, x1, y1, d, col, w) => {   // un éclair dessiné d'un point à l'autre
    const len = Math.hypot(x1 - x0, y1 - y0), e = mk(L, 'ha-bolt', x0, y0, chBoltSVG(1));
    e.style.cssText += `;width:${len}px;height:${w || 26}px;--c:${col};transform-origin:0 50%;transform:translateY(-50%) rotate(${Math.atan2(y1 - y0, x1 - x0)}rad)`;
    go(e, [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: .2, offset: .3 }, { opacity: 1, offset: .45 }, { opacity: 0 }], 520, d, { easing: 'linear' });
  };
  const A = {};

  /* Foudroyeur : un nuage noir se forme au-dessus, la foudre tombe. Son pouvoir frappe sa cible depuis le ciel. */
  const strike = (L, M, d, big) => {
    const top = M.y - M.w * (big ? 2.6 : 2.1), cl = mk(L, 'ha-cloud', M.x, top);
    cl.style.setProperty('--w', M.w * 1.5 + 'px');
    go(cl, [{ transform: C(0, -20, .4), opacity: 0 }, { transform: C(0, 0, 1), opacity: 1, offset: .3 }, { transform: C(0, 0, 1.05), opacity: 1, offset: .75 }, { transform: C(0, -8, 1.1), opacity: 0 }], 1150, d);
    for (let k = 0; k < (big ? 3 : 2); k++) bolt(L, M.x + R(-8, 8), top + 6, M.x + R(-M.w * .25, M.w * .25), M.y, d + .32 + k * .08, '#ffe14a', big ? 34 : 24);
    flash(L, M, '#fff6b0', d + .36, 1.5);
    for (let k = 0; k < 8; k++) { const a = k * 45 + R(-15, 15), r = M.w * R(.6, 1), s = mk(L, 'ha-spark', M.x, M.y); go(s, [{ transform: C(0, 0, 1), opacity: 1 }, { transform: C(Math.cos(a * Math.PI / 180) * r, Math.sin(a * Math.PI / 180) * r, .2), opacity: 0 }], 480, d + .4, { easing: 'cubic-bezier(.2,.8,.4,1)' }); }
    return .42;
  };
  A.foudroyeur = { rv: (L, h, d) => { strike(L, P(h), d, 1); }, pw: (L, s, h, f, d) => strike(L, P(h), d, 0) };

  /* Capitaine Tempête : une spirale de vent et de pluie l'entoure ; ses effets partent en tourbillon. */
  const swirl = (L, M, d, n, col) => { for (let k = 0; k < n; k++) { const e = mk(L, 'ha-ring', M.x, M.y); e.style.setProperty('--c', col); e.style.setProperty('--w', M.w * (1 + k * .35) + 'px'); go(e, [{ transform: C(0, 0, .3, 0), opacity: 0 }, { transform: C(0, 0, 1, 200), opacity: .9, offset: .4 }, { transform: C(0, 0, 1.3, 420), opacity: 0 }], 950, d + k * .09, { easing: 'cubic-bezier(.3,.6,.4,1)' }); } };
  A.tempete = {
    rv: (L, h, d) => {
      const M = P(h); swirl(L, M, d, 3, '#bfe6ff');
      for (let k = 0; k < 14; k++) { const x = R(-M.w, M.w), e = mk(L, 'ha-rain', M.x + x, M.y - M.w * 1.4); go(e, [{ transform: C(0, 0, 1, 12), opacity: 0 }, { transform: C(-10, M.w * .6, 1, 12), opacity: .9, offset: .3 }, { transform: C(-22, M.w * 1.5, 1, 12), opacity: 0 }], 600, d + R(0, .5), { easing: 'linear' }); }
      flash(L, M, '#d8f0ff', d + .25, 1.2);
    },
    pw: (L, s, h, f, d) => {   // une boule de vent qui file en spirale
      const A0 = P(s), B = P(h), e = mk(L, 'ha-gust', A0.x, A0.y);
      const n = 8, kf = []; for (let k = 0; k <= n; k++) { const t = k / n, sw = Math.sin(t * Math.PI * 3) * 26 * (1 - t); kf.push({ transform: C((B.x - A0.x) * t - (B.y - A0.y) / Math.hypot(B.x - A0.x, B.y - A0.y || 1) * sw, (B.y - A0.y) * t + (B.x - A0.x) / Math.hypot(B.x - A0.x, B.y - A0.y || 1) * sw, .6 + t * .6, t * 720), opacity: k === 0 ? 0 : 1 }); }
      go(e, kf, 620, d, { easing: 'ease-in-out' }); swirl(L, B, d + .58, 1, '#bfe6ff'); return .6;
    },
  };

  /* Flash Rouge : des traînées rouges traversent toute la rangée, il laisse des images de lui en arrivant. */
  const streak = (L, y, x0, x1, d, col, th) => { const e = mk(L, 'ha-streak', x0, y); e.style.cssText += `;--c:${col};height:${th}px;width:${Math.abs(x1 - x0)}px;transform-origin:${x1 > x0 ? '0' : '100%'} 50%`; if (x1 < x0) e.style.left = x1 + 'px'; go(e, [{ transform: 'translateY(-50%) scaleX(0)', opacity: 1 }, { transform: 'translateY(-50%) scaleX(1)', opacity: 1, offset: .45 }, { transform: 'translateY(-50%) scaleX(1)', opacity: 0 }], 520, d, { easing: 'cubic-bezier(.2,.9,.3,1)' }); };
  A.flash = {
    rv: (L, h, d) => {
      const M = P(h), W = innerWidth;
      for (let k = 0; k < 4; k++) streak(L, M.y + (k - 1.5) * M.w * .18, -20, W + 20, d + k * .04, k % 2 ? '#ff2a2a' : '#ffd21f', k % 2 ? 6 : 3);
      const im = h.querySelector('.ch-fig'); if (im) for (let k = 1; k <= 3; k++) { const g = mk(L, 'ha-echo', M.x, M.y); g.style.width = g.style.height = M.t + 'px'; g.innerHTML = im.innerHTML; go(g, [{ transform: C(-k * M.w * .45, 0, 1), opacity: 0 }, { transform: C(-k * M.w * .45, 0, 1), opacity: .55 / k, offset: .2 }, { transform: C(0, 0, 1), opacity: 0 }], 520, d + .12 + k * .05, { easing: 'ease-in' }); }
    },
    pw: (L, s, h, f, d) => { const A0 = P(s), B = P(h); streak(L, B.y, A0.x, B.x, d, '#ff2a2a', 7); streak(L, B.y + 6, A0.x, B.x, d + .04, '#ffd21f', 3); flash(L, B, '#ff6a4a', d + .22, 1.1); return .24; },
  };

  /* Zénith : un soleil se lève derrière lui, ses rayons tournent. Son pouvoir (double force) : le soleil pulse, « ×2 ». */
  const sun = (L, M, d, k) => {
    const r = mk(L, 'ha-rays', M.x, M.y - M.w * .3); r.style.setProperty('--w', M.w * 2 * k + 'px');
    go(r, [{ transform: C(0, M.w * .5, .3, 0), opacity: 0 }, { transform: C(0, 0, 1, 40), opacity: .95, offset: .35 }, { transform: C(0, 0, 1.1, 110), opacity: 0 }], 1300, d);
    const s = mk(L, 'ha-sun', M.x, M.y - M.w * .42); s.style.setProperty('--w', M.w * .38 * k + 'px');
    go(s, [{ transform: C(0, M.w * .7, .4), opacity: 0 }, { transform: C(0, -M.w * .1, 1), opacity: 1, offset: .4 }, { transform: C(0, -M.w * .1, 1.15), opacity: 0 }], 1300, d);
  };
  A.zenith = { rv: (L, h, d) => sun(L, P(h), d, 1), pw: (L, s, h, f, d) => { const M = P(h); sun(L, M, d, .8); txt(L, M, '×2', '#ffd21f', d + .3); return .35; } };

  /* Marchand de Sable : une pluie de sable doré forme une petite dune ; son pouvoir souffle du sable sur sa cible, qui s'endort. */
  const sand = (L, A0, B, d, n) => { for (let k = 0; k < n; k++) { const e = mk(L, 'ha-grain', A0.x, A0.y), mx = (B.x - A0.x) / 2 + R(-30, 30), my = (B.y - A0.y) / 2 - R(40, 80); go(e, [{ transform: C(0, 0, .6), opacity: 0 }, { transform: C(mx, my, 1), opacity: 1, offset: .45 }, { transform: C(B.x - A0.x + R(-12, 12), B.y - A0.y + R(-12, 12), .5), opacity: 0 }], 640, d + k * .025, { easing: 'ease-in-out' }); } };
  const zzz = (L, M, d) => { for (let k = 0; k < 3; k++) { const e = mk(L, 'ha-z', M.x + M.w * .2, M.y - M.w * .1, 'Z'); e.style.fontSize = 14 + k * 5 + 'px'; go(e, [{ transform: C(0, 0, .4), opacity: 0 }, { transform: C(k * 10, -k * 14 - 10, 1), opacity: 1, offset: .4 }, { transform: C(k * 14 + 8, -k * 18 - 34, 1), opacity: 0 }], 1000, d + k * .18); } };
  A.marchand = {
    rv: (L, h, d) => { const M = P(h); sand(L, { x: M.x, y: M.y - M.w * 1.6 }, M, d, 40); const u = mk(L, 'ha-dune', M.x, M.y + M.w * .38); u.style.setProperty('--w', M.w * 1.2 + 'px'); go(u, [{ transform: C(0, 0, .2), opacity: 0 }, { transform: C(0, 0, 1), opacity: 1, offset: .55 }, { transform: C(0, 0, 1), opacity: 0 }], 1300, d + .3); zzz(L, M, d + .7); },
    pw: (L, s, h, f, d) => { sand(L, P(s), P(h), d, 30); zzz(L, P(h), d + .6); return .62; },
  };

  /* Morphée : la nuit tombe, un croissant de lune et des étoiles ; son pouvoir est une vague de rêve sur toute la rangée. */
  const night = (L, M, d) => {
    const v = mk(L, 'ha-night', M.x, M.y); v.style.setProperty('--w', M.w * 2.6 + 'px'); go(v, [{ opacity: 0, transform: C(0, 0, .6) }, { opacity: .85, transform: C(0, 0, 1), offset: .35 }, { opacity: 0, transform: C(0, 0, 1.1) }], 1400, d);
    const m = mk(L, 'ha-moon', M.x + M.w * .35, M.y - M.w * .55); m.style.setProperty('--w', M.w * .55 + 'px'); go(m, [{ opacity: 0, transform: C(0, 14, .5, -30) }, { opacity: 1, transform: C(0, 0, 1, 0), offset: .4 }, { opacity: 0, transform: C(0, -6, 1, 10) }], 1400, d + .1);
    for (let k = 0; k < 7; k++) { const e = mk(L, 'ha-star', M.x + R(-M.w, M.w), M.y + R(-M.w * .9, M.w * .5), '✦'); go(e, [{ opacity: 0, transform: C(0, 0, .2) }, { opacity: 1, transform: C(0, 0, 1), offset: .5 }, { opacity: 0, transform: C(0, 0, .3) }], 900, d + .2 + k * .08); }
  };
  A.morphee = {
    rv: (L, h, d) => night(L, P(h), d),
    pw: (L, s, h, f, d) => { const A0 = P(s), B = P(h), e = mk(L, 'ha-wave', A0.x, A0.y); e.style.setProperty('--w', A0.w * 1.1 + 'px'); go(e, [{ transform: C(0, 0, .3), opacity: 0 }, { transform: C((B.x - A0.x) * .5, (B.y - A0.y) * .5, 1), opacity: .9, offset: .5 }, { transform: C(B.x - A0.x, B.y - A0.y, 1.2), opacity: 0 }], 700, d, { easing: 'ease-in-out' }); zzz(L, B, d + .55); return .6; },
  };

  /* Cupidon Noir : des cœurs noirs éclatent et des plumes tombent ; son pouvoir est une flèche à pointe de cœur. */
  A.cupidon = {
    rv: (L, h, d) => {
      const M = P(h);
      for (let k = 0; k < 9; k++) { const a = k * 40 + R(-10, 10), r = M.w * R(.35, .6), e = mk(L, 'ha-heart', M.x, M.y, '♥'); go(e, [{ transform: C(0, 0, .3), opacity: 0 }, { transform: C(Math.cos(a * Math.PI / 180) * r, Math.sin(a * Math.PI / 180) * r, 1.1, R(-30, 30)), opacity: 1, offset: .5 }, { transform: C(Math.cos(a * Math.PI / 180) * r * 1.2, Math.sin(a * Math.PI / 180) * r * 1.2 + 14, .5), opacity: 0 }], 900, d + k * .02); }
      for (let k = 0; k < 6; k++) { const e = mk(L, 'ha-feather', M.x + R(-M.w * .8, M.w * .8), M.y - M.w * .9); go(e, [{ transform: C(0, 0, 1, -40), opacity: 0 }, { transform: C(14, M.w * .5, 1, 30), opacity: .9, offset: .4 }, { transform: C(-10, M.w * 1.2, 1, -20), opacity: 0 }], 1300, d + .15 + k * .08, { easing: 'ease-in-out' }); }
    },
    pw: (L, s, h, f, d) => {
      const A0 = P(s), B = P(h), e = mk(L, 'ha-arrow', A0.x, A0.y, '<b></b>'), ang = Math.atan2(B.y - A0.y, B.x - A0.x) * 180 / Math.PI;
      go(e, [{ transform: C(0, 0, .6, ang), opacity: 0 }, { transform: C(0, 0, 1, ang), opacity: 1, offset: .15 }, { transform: C(B.x - A0.x, B.y - A0.y, 1, ang), opacity: 1 }], 420, d, { easing: 'cubic-bezier(.5,0,.9,.6)' });
      const hb = mk(L, 'ha-heart big', B.x, B.y, '♥'); go(hb, [{ transform: C(0, 0, .2), opacity: 0 }, { transform: C(0, 0, 1.6), opacity: 1, offset: .3 }, { transform: C(0, 0, 2.2), opacity: 0 }], 600, d + .4);
      return .42;
    },
  };

  /* Dame Miroir : des panneaux de miroir hexagonaux s'assemblent autour d'elle, un reflet balaie ; son pouvoir envoie des éclats qui forment le reflet. */
  const shine = (L, M, d) => { const e = mk(L, 'ha-shine', M.x, M.y); e.style.setProperty('--w', M.w * 1.3 + 'px'); go(e, [{ transform: C(-M.w * .7, 0, 1, 20), opacity: 0 }, { transform: C(0, 0, 1, 20), opacity: 1, offset: .5 }, { transform: C(M.w * .7, 0, 1, 20), opacity: 0 }], 520, d, { easing: 'linear' }); };
  A.miroir = {
    rv: (L, h, d) => {
      const M = P(h);
      for (let k = 0; k < 6; k++) { const a = k * 60, r = M.w * 1.1, e = mk(L, 'ha-pane', M.x, M.y, '<b></b>'); e.style.setProperty('--w', M.w * .42 + 'px'); go(e, [{ transform: C(Math.cos(a * Math.PI / 180) * r * 1.8, Math.sin(a * Math.PI / 180) * r * 1.8, .4, a), opacity: 0 }, { transform: C(Math.cos(a * Math.PI / 180) * r * .62, Math.sin(a * Math.PI / 180) * r * .62, 1, a + 90), opacity: 1, offset: .5 }, { transform: C(Math.cos(a * Math.PI / 180) * r * .7, Math.sin(a * Math.PI / 180) * r * .7, .9, a + 90), opacity: 0 }], 1000, d + k * .03, { easing: 'cubic-bezier(.2,.8,.3,1)' }); }
      shine(L, M, d + .45); flash(L, M, '#e8fbff', d + .5, 1.2);
    },
    pw: (L, s, h, f, d) => {
      const A0 = P(s), B = P(h);
      for (let k = 0; k < 7; k++) { const e = mk(L, 'ha-shard', A0.x, A0.y, '<b></b>'), mx = (B.x - A0.x) * .5 + R(-40, 40), my = (B.y - A0.y) * .5 + R(-40, 40); go(e, [{ transform: C(0, 0, .5, R(0, 360)), opacity: 0 }, { transform: C(mx, my, 1, R(0, 360)), opacity: 1, offset: .5 }, { transform: C(B.x - A0.x + R(-10, 10), B.y - A0.y + R(-10, 10), .6, R(0, 360)), opacity: 0 }], 600, d + k * .03, { easing: 'ease-in-out' }); }
      shine(L, B, d + .55); return .6;
    },
  };
  return A;
})();
