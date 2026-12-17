/* v263 (demande de l'utilisateur) : tous les héros ont leur animation d'arrivée et de pouvoir, et un son par pouvoir.
   Chaque héros combine : ses deux couleurs, son symbole, un motif d'arrivée, un motif de pouvoir et un son (avec sa hauteur).
   Les 8 héros de la démo (heroanim.js) gardent leurs animations faites à la main ; ils reçoivent ici leur son. */
(() => {
  if (typeof HA === 'undefined') return;
  const R = (a, b) => a + Math.random() * (b - a), rad = a => a * Math.PI / 180;
  const mk = (L, cls, x, y, html) => { const e = document.createElement('i'); e.className = 'ha ' + cls; e.style.left = x + 'px'; e.style.top = y + 'px'; if (html) e.innerHTML = html; L.appendChild(e); return e; };
  const go = (e, kf, ms, d, o) => { const ez = (o && o.easing) || 'ease-out'; const a = e.animate(kf.map(k => Object.assign({ easing: ez }, k)), { duration: ms, delay: d * 1000, fill: 'both', easing: 'linear' }); a.onfinish = () => e.remove(); return a; };
  const C = (x, y, k, r) => `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${k})${r ? ` rotate(${r}deg)` : ''}`;
  const P = el => { const m = chMid(el); return { x: m.x, y: m.y, w: Math.max(m.w, 40) * 1.7, t: Math.max(m.w, 40) }; };
  const col = (e, sp) => { e.style.setProperty('--c', sp.c); e.style.setProperty('--c2', sp.c2); return e; };
  const G = (L, sp, x, y, sz) => { const e = col(mk(L, 'ha-g', x, y), sp); e.textContent = sp.g + '︎'; e.style.fontSize = Math.round(sz) + 'px'; return e; };
  const W = (e, w) => { e.style.setProperty('--w', w + 'px'); return e; };
  const flash = (L, M, c, d, k) => go(mk(L, 'ha-flash', M.x, M.y), [{ transform: C(0, 0, .2), opacity: 0, background: c }, { transform: C(0, 0, k), opacity: .85, offset: .25 }, { transform: C(0, 0, k * 1.3), opacity: 0 }], 520, d);
  const ring = (L, M, sp, d, k, ms) => go(W(col(mk(L, 'ha-o', M.x, M.y), sp), M.t * k), [{ transform: C(0, 0, .2), opacity: 0 }, { transform: C(0, 0, .8), opacity: 1, offset: .3 }, { transform: C(0, 0, 1.25), opacity: 0 }], ms || 650, d);
  const bolt = (L, x0, y0, x1, y1, d, c, w) => {
    const len = Math.hypot(x1 - x0, y1 - y0), e = mk(L, 'ha-bolt', x0, y0, chBoltSVG(1));
    e.style.cssText += `;width:${len}px;height:${w}px;--c:${c};transform-origin:0 50%;transform:translateY(-50%) rotate(${Math.atan2(y1 - y0, x1 - x0)}rad)`;
    go(e, [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: .2, offset: .3 }, { opacity: 1, offset: .45 }, { opacity: 0 }], 480, d, { easing: 'linear' });
  };
  const path = (pts, fn) => pts.map((p, i) => Object.assign({ transform: C(p[0], p[1], p[2] == null ? 1 : p[2], p[3] || 0) }, fn ? fn(i, pts.length) : {}));

  /* ---------- Motifs d'arrivée : (L, M, d, sp, k) ; k = taille (1 à l'arrivée, plus petit à l'impact) ---------- */
  const RV = {
    // Le symbole jaillit tout autour
    burst: (L, M, d, sp, k = 1) => {
      flash(L, M, sp.c2, d, 1.3 * k); const n = k < 1 ? 6 : 10;
      for (let i = 0; i < n; i++) { const a = rad(i * 360 / n + R(-12, 12)), r = M.w * R(.45, .7) * k, e = G(L, sp, M.x, M.y, M.t * .28 * Math.max(k, .7)); go(e, [{ transform: C(0, 0, .3), opacity: 0 }, { transform: C(Math.cos(a) * r * .6, Math.sin(a) * r * .6, 1.1, R(-40, 40)), opacity: 1, offset: .35 }, { transform: C(Math.cos(a) * r, Math.sin(a) * r, .4, R(-90, 90)), opacity: 0 }], 700, d + i * .012, { easing: 'cubic-bezier(.2,.8,.4,1)' }); }
    },
    // Une colonne de lumière monte, les symboles s'élèvent avec elle
    rise: (L, M, d, sp) => {
      go(W(col(mk(L, 'ha-col', M.x, M.y - M.t * .3), sp), M.t * .9), [{ transform: C(0, M.t * .4, 1) + ' scaleY(.1)', opacity: 0 }, { transform: C(0, 0, 1) + ' scaleY(1)', opacity: .9, offset: .35 }, { transform: C(0, -M.t * .2, 1) + ' scaleY(1.1)', opacity: 0 }], 1000, d);
      for (let i = 0; i < 7; i++) { const x = R(-.45, .45) * M.t, e = G(L, sp, M.x + x, M.y + M.t * .45, M.t * R(.18, .28)); go(e, [{ transform: C(0, 0, .4), opacity: 0 }, { transform: C(R(-6, 6), -M.t * .5, 1), opacity: 1, offset: .4 }, { transform: C(R(-10, 10), -M.t * 1.1, .6), opacity: 0 }], 950, d + .1 + i * .07, { easing: 'ease-out' }); }
    },
    // Les symboles tombent du ciel sur la case
    rain: (L, M, d, sp) => {
      for (let i = 0; i < 9; i++) { const x = R(-.6, .6) * M.t, e = G(L, sp, M.x + x, M.y - M.t * 2, M.t * R(.2, .3)); go(e, [{ transform: C(0, 0, .8), opacity: 0 }, { transform: C(0, M.t * .8, 1), opacity: 1, offset: .3 }, { transform: C(R(-6, 6), M.t * 2 + R(-10, 10), .7), opacity: 0 }], 700, d + i * .06, { easing: 'ease-in' }); }
      flash(L, M, sp.c, d + .55, 1.1);
    },
    // Les symboles tournent autour du héros puis se rejoignent
    orbit: (L, M, d, sp) => {
      for (let i = 0; i < 6; i++) { const a0 = i * 60, pts = []; for (let s = 0; s <= 8; s++) { const a = rad(a0 + s * 40), r = M.t * .7 * (s < 6 ? 1 : (8 - s) / 3); pts.push([Math.cos(a) * r, Math.sin(a) * r * .55, s === 0 ? .3 : 1]); }
        go(G(L, sp, M.x, M.y, M.t * .24), path(pts, (j, n) => ({ opacity: j === 0 || j === n - 1 ? 0 : 1 })), 1000, d + i * .03, { easing: 'linear' }); }
      flash(L, M, sp.c2, d + .85, 1.1);
    },
    // Un rayon tombe d'en haut sur la case
    pillar: (L, M, d, sp) => {
      const e = col(mk(L, 'ha-pil', M.x, M.y), sp); e.style.width = M.t * .7 + 'px'; e.style.height = M.y + 40 + 'px';
      go(e, [{ transform: 'translate(-50%, -100%) scaleX(0)', opacity: 0 }, { transform: 'translate(-50%, -100%) scaleX(1)', opacity: 1, offset: .25 }, { transform: 'translate(-50%, -100%) scaleX(.6)', opacity: .9, offset: .6 }, { transform: 'translate(-50%, -100%) scaleX(0)', opacity: 0 }], 800, d);
      flash(L, M, '#fff', d + .15, 1.4); ring(L, M, sp, d + .2, 1.6);
    },
    // Il atterrit lourdement : onde au sol et poussière
    shock: (L, M, d, sp) => {
      for (let i = 0; i < 2; i++) go(W(col(mk(L, 'ha-ell', M.x, M.y + M.t * .32), sp), M.t * 1.2), [{ transform: C(0, 0, .2), opacity: 0 }, { transform: C(0, 0, 1), opacity: 1, offset: .3 }, { transform: C(0, 0, 1.7), opacity: 0 }], 700, d + i * .14);
      for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, e = col(mk(L, 'ha-dust', M.x, M.y + M.t * .32), sp); go(e, [{ transform: C(0, 0, .4), opacity: 0 }, { transform: C(s * M.t * R(.3, .5), -M.t * R(.1, .3), 1), opacity: .9, offset: .35 }, { transform: C(s * M.t * R(.7, 1), -M.t * R(.05, .2), .3), opacity: 0 }], 700, d + R(0, .1), { easing: 'cubic-bezier(.2,.8,.4,1)' }); }
      go(G(L, sp, M.x, M.y, M.t * .5), [{ transform: C(0, -M.t * .8, 1.6), opacity: 0 }, { transform: C(0, 0, 1), opacity: 1, offset: .25 }, { transform: C(0, 0, 1), opacity: 0 }], 600, d);
    },
    // Des langues de feu montent autour de lui
    flames: (L, M, d, sp) => {
      for (let i = 0; i < 10; i++) { const x = (i / 9 - .5) * M.t * 1.1, e = col(mk(L, 'ha-tongue', M.x + x, M.y + M.t * .35), sp), k = R(.7, 1.3) * (1 - Math.abs(x) / M.t * .8);
        go(e, [{ transform: C(0, 0, 0) + ' scaleY(.2)', opacity: 0 }, { transform: C(0, -M.t * .25 * k, k) + ' scaleY(1.3)', opacity: 1, offset: .3 }, { transform: C(R(-6, 6), -M.t * .45 * k, k * .9) + ' scaleY(.9)', opacity: 1, offset: .6 }, { transform: C(0, -M.t * .7 * k, .2) + ' scaleY(1.4)', opacity: 0 }], 900, d + R(0, .25)); }
      flash(L, M, sp.c, d + .1, 1.2);
    },
    // Des cristaux poussent en étoile
    frost: (L, M, d, sp) => {
      for (let i = 0; i < 6; i++) { const a = i * 60 + 30, e = col(mk(L, 'ha-crys', M.x, M.y, '<b></b>'), sp); e.style.height = M.t * .55 + 'px'; e.style.width = M.t * .16 + 'px';
        const ox = Math.cos(rad(a - 90)) * M.t * .32, oy = Math.sin(rad(a - 90)) * M.t * .32;
        go(e, [{ transform: C(0, 0, 0, a), opacity: 0 }, { transform: C(ox, oy, 1, a), opacity: 1, offset: .35 }, { transform: C(ox * 1.1, oy * 1.1, 1, a), opacity: 1, offset: .7 }, { transform: C(ox * 1.4, oy * 1.4, .6, a), opacity: 0 }], 950, d + i * .04, { easing: 'cubic-bezier(.2,.9,.3,1)' }); }
      flash(L, M, '#ffffff', d + .2, 1.1); for (let i = 0; i < 4; i++) go(G(L, sp, M.x + R(-.5, .5) * M.t, M.y + R(-.5, .5) * M.t, M.t * .2), [{ transform: C(0, 0, 0), opacity: 0 }, { transform: C(0, 0, 1.2, 45), opacity: 1, offset: .5 }, { transform: C(0, 0, 0, 90), opacity: 0 }], 600, d + .3 + i * .08);
    },
    // Trois griffures en travers
    claw: (L, M, d, sp, k = 1) => {
      for (let i = 0; i < 3; i++) { const e = col(mk(L, 'ha-claw', M.x, M.y), sp), off = (i - 1) * M.t * .2 * k; e.style.width = M.t * 1.05 * k + 'px';
        go(e, [{ transform: C(off * .5, off, 1, -38) + ' scaleX(0)', opacity: 1 }, { transform: C(off * .5, off, 1, -38) + ' scaleX(1)', opacity: 1, offset: .3 }, { transform: C(off * .5, off, 1, -38) + ' scaleX(1)', opacity: 0 }], 520, d + i * .07, { easing: 'cubic-bezier(.2,.9,.3,1)' }); }
      flash(L, M, sp.c, d + .15, .9 * k);
    },
    // Des blocs de pixels clignotent
    glitch: (L, M, d, sp) => {
      for (let i = 0; i < 12; i++) { const e = col(mk(L, 'ha-blk', M.x + R(-.7, .7) * M.t, M.y + R(-.6, .6) * M.t), sp); e.style.width = R(.15, .6) * M.t + 'px'; e.style.height = R(.05, .16) * M.t + 'px'; if (i % 3 === 0) e.style.background = sp.c2;
        go(e, [{ opacity: 0, transform: C(0, 0, 1) }, { opacity: 1, transform: C(R(-12, 12), 0, 1), offset: .2 }, { opacity: 0, transform: C(R(-20, 20), 0, 1), offset: .4 }, { opacity: 1, transform: C(R(-8, 8), 0, 1), offset: .6 }, { opacity: 0, transform: C(0, 0, 1) }], 600, d + R(0, .3), { easing: 'steps(1)' }); }
      go(G(L, sp, M.x, M.y - M.t * .1, M.t * .45), [{ opacity: 0, transform: C(0, 0, 1) }, { opacity: 1, transform: C(-6, 0, 1.1), offset: .3 }, { opacity: 1, transform: C(5, 0, 1), offset: .6 }, { opacity: 0, transform: C(0, 0, 1.2) }], 700, d + .15, { easing: 'steps(1)' });
    },
    // Son symbole s'écrase sur la case
    stamp: (L, M, d, sp) => {
      go(G(L, sp, M.x, M.y - M.t * .1, M.t * .6), [{ transform: C(0, 0, 3.2, -15), opacity: 0 }, { transform: C(0, 0, .9, -6), opacity: 1, offset: .25 }, { transform: C(0, 0, 1, -6), opacity: 1, offset: .7 }, { transform: C(0, -10, 1.1, -6), opacity: 0 }], 1000, d, { easing: 'cubic-bezier(.5,0,.8,.4)' });
      ring(L, M, sp, d + .24, 1.5); flash(L, M, sp.c2, d + .24, 1.2);
    },
    // Les symboles tourbillonnent vers lui
    spiral: (L, M, d, sp) => {
      for (let i = 0; i < 8; i++) { const a0 = i * 45, pts = []; for (let s = 0; s <= 8; s++) { const a = rad(a0 + s * 50), r = M.t * 1.1 * (1 - s / 8); pts.push([Math.cos(a) * r, Math.sin(a) * r, .4 + .7 * (1 - s / 8), s * 30]); }
        go(G(L, sp, M.x, M.y, M.t * .22), path(pts, (j, n) => ({ opacity: j === 0 || j === n - 1 ? 0 : 1 })), 850, d + i * .025, { easing: 'linear' }); }
      flash(L, M, sp.c2, d + .75, 1.2);
    },
    // Des bulles montent et éclatent
    bubbles: (L, M, d, sp) => {
      for (let i = 0; i < 9; i++) { const x = R(-.55, .55) * M.t, s = M.t * R(.16, .32), e = W(col(mk(L, 'ha-bub', M.x + x, M.y + M.t * .3), sp), s);
        go(e, [{ transform: C(0, 0, .2), opacity: 0 }, { transform: C(R(-8, 8), -M.t * .5, 1), opacity: 1, offset: .5 }, { transform: C(R(-12, 12), -M.t * .9, 1), opacity: 1, offset: .85 }, { transform: C(0, -M.t * .95, 1.6), opacity: 0 }], 1000, d + i * .06, { easing: 'ease-out' }); }
    },
    // Une auréole descend sur lui
    halo: (L, M, d, sp) => {
      go(W(col(mk(L, 'ha-halo', M.x, M.y - M.t * .55), sp), M.t * .8), [{ transform: C(0, -M.t * .5, 1.6), opacity: 0 }, { transform: C(0, 0, 1), opacity: 1, offset: .4 }, { transform: C(0, 0, 1), opacity: 1, offset: .75 }, { transform: C(0, -6, 1.1), opacity: 0 }], 1100, d);
      flash(L, M, sp.c, d + .3, 1.4); for (let i = 0; i < 5; i++) go(G(L, sp, M.x + R(-.6, .6) * M.t, M.y + R(-.5, .3) * M.t, M.t * .2), [{ transform: C(0, 0, 0), opacity: 0 }, { transform: C(0, 0, 1.1), opacity: 1, offset: .5 }, { transform: C(0, -10, 0), opacity: 0 }], 700, d + .35 + i * .07);
    },
    // Des bouffées de fumée l'entourent
    smoke: (L, M, d, sp) => {
      for (let i = 0; i < 8; i++) { const a = rad(i * 45 + R(-15, 15)), e = W(col(mk(L, 'ha-puff', M.x, M.y), sp), M.t * R(.5, .8)); if (i % 2) e.style.setProperty('--c', sp.c2);
        go(e, [{ transform: C(0, 0, .3), opacity: 0 }, { transform: C(Math.cos(a) * M.t * .3, Math.sin(a) * M.t * .25, 1), opacity: .9, offset: .35 }, { transform: C(Math.cos(a) * M.t * .6, Math.sin(a) * M.t * .45 - 12, 1.4), opacity: 0 }], 1000, d + R(0, .15)); }
      go(G(L, sp, M.x, M.y, M.t * .4), [{ transform: C(0, 0, .5), opacity: 0 }, { transform: C(0, 0, 1), opacity: 1, offset: .5 }, { transform: C(0, -14, 1.2), opacity: 0 }], 800, d + .3);
    },
    // Des arcs électriques crépitent autour de la case
    sparks: (L, M, d, sp) => {
      for (let i = 0; i < 5; i++) { const a = rad(i * 72 + R(-20, 20)), b = a + rad(R(60, 110)), r = M.t * .55; bolt(L, M.x + Math.cos(a) * r, M.y + Math.sin(a) * r, M.x + Math.cos(b) * r, M.y + Math.sin(b) * r, d + i * .07, sp.c, 22); }
      flash(L, M, sp.c, d + .1, 1.1); for (let i = 0; i < 6; i++) { const a = rad(i * 60 + R(-20, 20)), e = G(L, sp, M.x, M.y, M.t * .2); go(e, [{ transform: C(0, 0, .3), opacity: 1 }, { transform: C(Math.cos(a) * M.t * .8, Math.sin(a) * M.t * .8, .4), opacity: 0 }], 450, d + .3, { easing: 'cubic-bezier(.2,.8,.4,1)' }); }
    },
    // Il arrive en trombe : lignes de vitesse
    zip: (L, M, d, sp) => {
      for (let i = 0; i < 7; i++) { const y = (i / 6 - .5) * M.t * .9, e = col(mk(L, 'ha-zipl', M.x, M.y + y), sp); e.style.width = M.t * R(.6, 1) + 'px';
        go(e, [{ transform: C(-M.t * 1.6, 0, 1), opacity: 0 }, { transform: C(-M.t * .5, 0, 1), opacity: 1, offset: .5 }, { transform: C(M.t * .2, 0, 1) + ' scaleX(.2)', opacity: 0 }], 420, d + R(0, .12), { easing: 'ease-out' }); }
      go(G(L, sp, M.x, M.y, M.t * .45), [{ transform: C(-M.t, 0, 1, -20), opacity: 0 }, { transform: C(0, 0, 1.1, 0), opacity: 1, offset: .4 }, { transform: C(M.t * .1, -8, 1, 0), opacity: 0 }], 700, d + .1, { easing: 'cubic-bezier(.2,.9,.3,1)' });
    },
    // Un dôme de protection se lève
    dome: (L, M, d, sp) => {
      go(W(col(mk(L, 'ha-dome', M.x, M.y + M.t * .05), sp), M.t * 1.3), [{ transform: C(0, 0, 1) + ' scaleY(0)', opacity: 0 }, { transform: C(0, 0, 1) + ' scaleY(1.1)', opacity: 1, offset: .35 }, { transform: C(0, 0, 1) + ' scaleY(1)', opacity: 1, offset: .7 }, { transform: C(0, 0, 1.1) + ' scaleY(1)', opacity: 0 }], 1000, d, { easing: 'cubic-bezier(.2,.9,.3,1.2)' });
      go(G(L, sp, M.x, M.y - M.t * .35, M.t * .32), [{ transform: C(0, 10, .3), opacity: 0 }, { transform: C(0, 0, 1), opacity: 1, offset: .4 }, { transform: C(0, -6, 1), opacity: 0 }], 900, d + .2);
    },
  };

  /* ---------- Motifs de pouvoir : (L, A, B, d, sp) → temps avant l'impact ---------- */
  const PW = {
    orb: (L, A, B, d, sp) => {
      go(W(col(mk(L, 'ha-orb', A.x, A.y), sp), A.t * .32), [{ transform: C(0, 0, .3), opacity: 0 }, { transform: C(0, 0, 1), opacity: 1, offset: .15 }, { transform: C(B.x - A.x, B.y - A.y, .9), opacity: 1 }], 460, d, { easing: 'ease-in' });
      for (let i = 1; i < 5; i++) { const t = i / 5; go(G(L, sp, A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t, A.t * .16), [{ opacity: 0, transform: C(0, 0, .5) }, { opacity: .9, transform: C(0, 0, 1), offset: .3 }, { opacity: 0, transform: C(R(-10, 10), R(-10, 10), .3) }], 420, d + t * .42); }
      return .46;
    },
    lob: (L, A, B, d, sp) => {
      const h = Math.hypot(B.x - A.x, B.y - A.y) * .35 + 50, pts = []; for (let s = 0; s <= 8; s++) { const t = s / 8; pts.push([(B.x - A.x) * t, (B.y - A.y) * t - Math.sin(t * Math.PI) * h, .7 + Math.sin(t * Math.PI) * .5, s * 70]); }
      go(G(L, sp, A.x, A.y, A.t * .4), path(pts, (j) => ({ opacity: j === 0 ? 0 : 1 })), 560, d, { easing: 'linear' }); return .56;
    },
    beam: (L, A, B, d, sp) => {
      const len = Math.hypot(B.x - A.x, B.y - A.y), a = Math.atan2(B.y - A.y, B.x - A.x), e = col(mk(L, 'ha-beam', A.x, A.y), sp);
      e.style.width = len + 'px'; e.style.height = Math.max(12, A.t * .26) + 'px'; e.style.transformOrigin = '0 50%';
      go(e, [{ transform: `translateY(-50%) rotate(${a}rad) scaleX(0)`, opacity: 1 }, { transform: `translateY(-50%) rotate(${a}rad) scaleX(1)`, opacity: 1, offset: .3 }, { transform: `translateY(-50%) rotate(${a}rad) scaleX(1) scaleY(.2)`, opacity: 0 }], 600, d, { easing: 'cubic-bezier(.2,.9,.3,1)' });
      return .2;
    },
    bolt: (L, A, B, d, sp) => { bolt(L, A.x, A.y, B.x, B.y, d, sp.c, 30); bolt(L, A.x, A.y, B.x + R(-10, 10), B.y + R(-10, 10), d + .06, sp.c2, 20); return .14; },
    swarm: (L, A, B, d, sp) => {
      for (let i = 0; i < 6; i++) { const ox = R(-60, 60), oy = R(-60, 60), pts = [[0, 0, .4], [(B.x - A.x) * .3 + ox, (B.y - A.y) * .3 + oy, 1, 30], [(B.x - A.x) * .7 - ox * .6, (B.y - A.y) * .7 - oy * .6, 1, -30], [B.x - A.x, B.y - A.y, .6]];
        go(G(L, sp, A.x, A.y, A.t * .22), path(pts, j => ({ opacity: j === 0 ? 0 : 1 })), 560, d + i * .03, { easing: 'ease-in-out' }); }
      return .62;
    },
    drop: (L, A, B, d, sp) => {
      flash(L, A, sp.c2, d, .8);
      go(G(L, sp, B.x, B.y, B.t * .55), [{ transform: C(0, -B.y - 40, 1) + ' scaleY(1.6)', opacity: 1 }, { transform: C(0, 0, 1) + ' scaleY(1.3)', opacity: 1, offset: .85 }, { transform: C(0, 4, 1.15) + ' scaleY(.7)', opacity: 0 }], 460, d + .05, { easing: 'cubic-bezier(.6,0,1,.6)' });
      return .44;
    },
    dash: (L, A, B, d, sp) => {
      const len = Math.hypot(B.x - A.x, B.y - A.y), a = Math.atan2(B.y - A.y, B.x - A.x);
      [[sp.c, .14], ['#ffffff', .05]].forEach(([c, th], i) => { const e = mk(L, 'ha-beam', A.x, A.y); e.style.cssText += `;--c:${c};--c2:${sp.c2};width:${len}px;height:${A.t * th}px;transform-origin:0 50%`; go(e, [{ transform: `translateY(-50%) rotate(${a}rad) scaleX(0)`, opacity: 1 }, { transform: `translateY(-50%) rotate(${a}rad) scaleX(1)`, opacity: 1, offset: .4 }, { transform: `translateY(-50%) rotate(${a}rad) translateX(${len}px) scaleX(0)`, opacity: 0 }], 420, d + i * .03, { easing: 'cubic-bezier(.2,.9,.3,1)' }); });
      return .2;
    },
    chain: (L, A, B, d, sp) => { const n = 7; for (let i = 1; i <= n; i++) { const t = i / n; go(G(L, sp, A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t, A.t * .2), [{ transform: C(0, 0, 0), opacity: 0 }, { transform: C(0, 0, 1.2), opacity: 1, offset: .3 }, { transform: C(0, 0, .6), opacity: 0 }], 500, d + t * .4); } return .42; },
    wave: (L, A, B, d, sp) => {
      for (let i = 0; i < 3; i++) go(W(col(mk(L, 'ha-wv', A.x, A.y), sp), A.t * .6), [{ transform: C(0, 0, .3, 0), opacity: 0 }, { transform: C((B.x - A.x) * .5, (B.y - A.y) * .5, .9, 90), opacity: 1, offset: .5 }, { transform: C(B.x - A.x, B.y - A.y, 1.4, 180), opacity: 0 }], 560, d + i * .07, { easing: 'ease-in-out' });
      return .58;
    },
    slash: (L, A, B, d, sp) => { flash(L, A, sp.c, d, .7); return .18; },
    spin: (L, A, B, d, sp) => { go(G(L, sp, A.x, A.y, A.t * .42), [{ transform: C(0, 0, .4, 0), opacity: 0 }, { transform: C((B.x - A.x) * .1, (B.y - A.y) * .1, 1, 180), opacity: 1, offset: .1 }, { transform: C(B.x - A.x, B.y - A.y, 1, 1260), opacity: 1 }], 440, d, { easing: 'linear' }); return .44; },
    zig: (L, A, B, d, sp) => {
      const nx = -(B.y - A.y), ny = B.x - A.x, l = Math.hypot(nx, ny) || 1, pts = []; for (let s = 0; s <= 6; s++) { const t = s / 6, o = s % 2 ? (s % 4 === 1 ? 26 : -26) : 0; pts.push([(B.x - A.x) * t + nx / l * o, (B.y - A.y) * t + ny / l * o, s ? 1 : .4]); }
      go(G(L, sp, A.x, A.y, A.t * .34), path(pts, j => ({ opacity: j === 0 ? 0 : 1 })), 480, d, { easing: 'linear' }); return .48;
    },
  };

  /* ---------- Sons : (X, t, p) ; p = hauteur propre au héros ---------- */
  const SN = {
    zap: (X, t, p) => { X.hiss({ t, dur: .16, buf: X.cbuf, ft: 'highpass', f: 2200 * p, v: .14 }); X.voice({ t, f: 1500 * p, f2: 200 * p, sl: .12, w: 'sawtooth', det: [-14, 14], fq: 5000, fq2: 1200, ft2: .12, q: 2, a: .002, d: .13, v: .06 }); },
    thunder: (X, t, p) => { X.hiss({ t, dur: .12, buf: X.cbuf, ft: 'highpass', f: 1500, v: .24 }); X.hiss({ t: t + .04, dur: 1, a: .05, ft: 'lowpass', f: 420 * p, f2: 70, q: .8, v: .24, rv: .3 }); X.voice({ t: t + .03, f: 60 * p, f2: 36, a: .02, d: .6, v: .15 }); },
    whoosh: (X, t, p) => { X.hiss({ t, dur: .35, a: .1, ft: 'bandpass', f: 500 * p, fp: 3000 * p, fa: .15, f2: 800 * p, q: 1.5, v: .16, pan: -.3 }); X.hiss({ t: t + .08, dur: .25, a: .06, ft: 'bandpass', f: 1500 * p, f2: 600 * p, q: 2, v: .07, pan: .3 }); },
    chime: (X, t, p) => [1, 1.25, 1.5, 2].forEach((m, i) => X.bell({ t: t + i * .06, f: 880 * p * m, ix: .6, dur: .6, v: .045, pan: -.3 + i * .2, rv: .45 })),
    boom: (X, t, p) => { X.kick({ t, f: 110 * p, f2: 30, sl: .2, dur: .9, v: .55 }); X.hiss({ t, dur: 1.1, ft: 'lowpass', f: 3000 * p, f2: 150, v: .3, rv: .3 }); },
    crack: (X, t, p) => { X.hiss({ t, dur: .05, ft: 'highpass', f: 2500, v: .3 }); X.voice({ t, f: 900 * p, f2: 120, sl: .06, w: 'square', a: .001, d: .07, v: .06 }); X.hiss({ t, dur: .25, ft: 'bandpass', f: 1200 * p, q: 1, v: .08, rv: .25 }); },
    growl: (X, t, p) => { X.voice({ t, f: 80 * p, f2: 65 * p, w: 'sawtooth', det: [-20, 20], vib: [22, 40], fq: 600, fq2: 300, ft2: .4, q: 4, a: .04, d: .35, s: .5, h: .05, r: .2, v: .13 }); X.hiss({ t, dur: .4, a: .05, ft: 'lowpass', f: 700 * p, q: 3, v: .1 }); },
    glitch: (X, t, p) => { for (let i = 0; i < 7; i++) X.voice({ t: t + i * .03, f: X.rnd(300, 3000) * p, w: 'square', fq: 2600, q: 2, a: .001, d: .025, v: .04, pan: X.rnd(-.5, .5) }); X.hiss({ t: t + .1, dur: .03, ft: 'bandpass', f: 4000 * p, q: 8, v: .08 }); },
    sizzle: (X, t, p) => { X.hiss({ t, dur: .6, buf: X.cbuf, ft: 'bandpass', f: 3000 * p, q: .6, v: .15 }); X.hiss({ t, dur: .4, a: .05, ft: 'highpass', f: 6000, v: .05 }); },
    clang: (X, t, p) => { X.bell({ t, f: 300 * p, ratio: 2.41, ix: 4, dur: .9, v: .12, rv: .3 }); X.bell({ t, f: 700 * p, ratio: 1.73, ix: 2, dur: .4, v: .06, pan: .2 }); X.hiss({ t, dur: .05, ft: 'bandpass', f: 2800, q: 2, v: .14 }); },
    heal: (X, t, p) => { [784, 988, 1175, 1568].forEach((f, i) => X.bell({ t: t + i * .07, f: f * p, ix: .5, dur: .5, v: .04, pan: -.3 + i * .2, rv: .5 })); X.voice({ t, f: 392 * p, w: 'triangle', a: .15, d: .3, s: .5, r: .3, v: .04, rv: .3 }); },
    spring: (X, t, p) => { X.voice({ t, f: 300 * p, w: 'triangle', vib: [14, 140], a: .005, d: .4, v: .09 }); X.voice({ t, f: 900 * p, f2: 1800 * p, sl: .05, a: .001, d: .05, v: .04 }); },
    wind: (X, t, p) => { X.hiss({ t, dur: .9, a: .3, ft: 'bandpass', f: 300 * p, fp: 1200 * p, fa: .4, f2: 500 * p, q: 3, v: .14, rv: .3 }); X.hiss({ t, dur: .8, a: .4, ft: 'bandpass', f: 600 * p, q: 6, v: .05, pan: .3 }); },
    swish: (X, t, p) => { X.hiss({ t, dur: .16, a: .05, ft: 'bandpass', f: 1500 * p, f2: 6000 * p, q: 2, v: .15, pan: X.rnd(-.3, .3) }); X.bell({ t: t + .1, f: 3500 * p, ratio: 1.5, ix: .5, dur: .25, v: .025 }); },
    thud: (X, t, p) => { X.kick({ t, f: 130 * p, f2: 40, dur: .4, v: .5 }); X.hiss({ t, dur: .2, ft: 'lowpass', f: 900 * p, f2: 200, v: .14 }); },
    laser: (X, t, p) => { X.voice({ t, f: 2400 * p, f2: 300 * p, sl: .3, w: 'sawtooth', det: [-15, 15], fq: 6000, fq2: 1500, ft2: .3, q: 3, a: .005, d: .3, v: .055 }); X.voice({ t, f: 1200 * p, f2: 150, sl: .3, vib: [30, 30], a: .005, d: .3, v: .045 }); },
    bubble: (X, t, p) => { for (let i = 0; i < 5; i++) { const f = (400 + i * 120) * p * X.rnd(.9, 1.1); X.voice({ t: t + i * .07, f, f2: f * 2, sl: .05, a: .002, d: .06, v: .06, pan: X.rnd(-.4, .4) }); } },
    howl: (X, t, p) => { X.voice({ t, f: 330 * p, f2: 520 * p, sl: .4, w: 'triangle', det: [-8, 8], vib: [5, 18], a: .15, d: .3, s: .7, h: .2, r: .3, v: .07, rv: .5 }); X.voice({ t: t + .6, f: 520 * p, f2: 280 * p, sl: .5, w: 'triangle', vib: [5, 14], a: .02, d: .5, v: .05, rv: .5 }); },
    choir: (X, t, p) => { [1, 1.26, 1.5].forEach((m, i) => X.voice({ t, f: 440 * p * m, w: 'sawtooth', det: [-12, -4, 4, 12], vib: [5, 8], fq: 1400, q: 1, a: .2, d: .2, s: .8, h: .25, r: .4, v: .03, pan: (i - 1) * .35, rv: .6 })); X.bell({ t: t + .15, f: 880 * p * 2, ix: 1.2, dur: 1.2, v: .05, rv: .6 }); },
    ice: (X, t, p) => { [2093, 2637, 3136].forEach((f, i) => X.bell({ t: t + i * .04, f: f * p, ratio: 3, ix: 1.2, dur: .6, v: .04, pan: -.3 + i * .3, rv: .5 })); X.hiss({ t, dur: .03, ft: 'bandpass', f: 4200 * p, q: 4, v: .1 }); },
    gulp: (X, t, p) => { X.voice({ t, f: 180 * p, f2: 70 * p, sl: .15, a: .01, d: .18, v: .14 }); X.voice({ t: t + .16, f: 120 * p, f2: 260 * p, sl: .1, a: .01, d: .12, v: .08 }); },
    buzz: (X, t, p) => { X.voice({ t, f: 110 * p, w: 'sawtooth', det: [-10, 10], vib: [9, 15], fq: 400, fp: 1200, fa: .1, fq2: 500, ft2: .4, q: 3, a: .05, d: .2, s: .5, h: .1, r: .2, v: .08 }); X.hiss({ t, dur: .35, buf: X.cbuf, ft: 'highpass', f: 3000, v: .04 }); },
    coin: (X, t, p) => { X.bell({ t, f: 1976 * p, ix: .8, dur: .14, v: .06 }); X.bell({ t: t + .07, f: 2637 * p, ix: .8, dur: .5, v: .07, rv: .3 }); for (let i = 0; i < 3; i++) X.bell({ t: t + .15 + i * .06, f: X.pick([2349, 2794, 3136]) * p, ix: .7, dur: .2, v: .03, pan: X.rnd(-.5, .5) }); },
    magic: (X, t, p) => { [1, 1.125, 1.25, 1.5, 1.68, 2].forEach((m, i) => X.bell({ t: t + i * .05, f: 660 * p * m, ix: .7, dur: .45, v: .035, pan: i % 2 ? .3 : -.3, rv: .5 })); X.hiss({ t, dur: .5, a: .2, ft: 'highpass', f: 7000, v: .02 }); },
    horn: (X, t, p) => { X.brass({ t, f: 220 * p, d: .2, s: .7, h: .25, r: .3, v: .06, rv: .3 }); X.brass({ t: t + .02, f: 330 * p, d: .2, s: .7, h: .25, r: .3, v: .045, rv: .3 }); },
    tick: (X, t, p) => { for (let i = 0; i < 3; i++) X.voice({ t: t + i * .07, f: 2000 * p, w: 'square', fq: 3000, a: .001, d: .02, v: .04 }); X.bell({ t: t + .22, f: 1500 * p, dur: .3, v: .05, rv: .3 }); },
    crunch: (X, t, p) => { X.hiss({ t, dur: .25, buf: X.cbuf, ft: 'bandpass', f: 1500 * p, q: .8, v: .26 }); X.kick({ t, f: 200 * p, f2: 60, dur: .15, v: .25 }); X.hiss({ t, dur: .1, ft: 'highpass', f: 4000, v: .1 }); },
    roar: (X, t, p) => { X.voice({ t, f: 110 * p, f2: 70 * p, w: 'sawtooth', det: [-25, 0, 25], vib: [30, 50], fq: 900, fq2: 400, ft2: .6, q: 2, a: .06, d: .5, s: .4, r: .3, v: .12, rv: .25 }); X.hiss({ t, dur: .7, ft: 'lowpass', f: 1200, f2: 400, v: .15 }); },
    fire: (X, t, p) => { X.hiss({ t, dur: .55, a: .15, ft: 'bandpass', f: 400 * p, fp: 1800 * p, fa: .25, f2: 700, q: .8, v: .15, rv: .2 }); X.hiss({ t: t + .05, dur: .6, buf: X.cbuf, ft: 'bandpass', f: 2600 * p, q: .6, v: .12 }); X.hiss({ t, dur: .5, a: .1, ft: 'lowpass', f: 320, v: .1 }); },
    firework: (X, t, p) => { X.voice({ t, f: 400 * p, f2: 2400 * p, sl: .35, w: 'triangle', a: .01, d: .35, v: .04 }); X.kick({ t: t + .4, f: 150, f2: 50, dur: .3, v: .3 }); X.hiss({ t: t + .4, dur: .8, buf: X.cbuf, ft: 'highpass', f: 3000 * p, v: .15, rv: .4 }); },
    screech: (X, t, p) => X.voice({ t, f: 2400 * p, f2: 1600 * p, sl: .3, w: 'sawtooth', det: [-30, 30], fq: 3000, q: 4, vib: [40, 80], a: .02, d: .3, v: .05, rv: .3 }),
    cackle: (X, t, p) => [600, 700, 560, 650].forEach((f, i) => X.voice({ t: t + i * .09, f: f * p, f2: f * p * .8, sl: .06, w: 'sawtooth', fq: 1500, q: 3, a: .005, d: .07, v: .05 })),
    warble: (X, t, p) => { X.voice({ t, f: 500 * p, f2: 750 * p, sl: .5, w: 'triangle', det: [-25, 25], vib: [7, 60], fq: 1800, a: .1, d: .3, s: .6, h: .1, r: .3, v: .06, rv: .45 }); X.hiss({ t, dur: .55, a: .2, ft: 'bandpass', f: 800 * p, f2: 2400 * p, q: 6, v: .04 }); },
    whistle: (X, t, p) => { X.voice({ t, f: 2200 * p, vib: [28, 120], a: .01, d: .05, s: .9, h: .2, r: .05, v: .06 }); X.voice({ t: t + .36, f: 2200 * p, vib: [28, 120], a: .01, d: .05, s: .9, h: .08, r: .05, v: .06 }); },
    groan: (X, t, p) => { X.voice({ t, f: 90 * p, f2: 60 * p, w: 'sawtooth', det: [-30, 30], vib: [3, 20], fq: 500, q: 2, a: .2, d: .5, s: .6, r: .4, v: .1, rv: .4 }); X.hiss({ t, dur: .8, a: .3, ft: 'lowpass', f: 500, v: .08 }); },
    jingle: (X, t, p) => { for (let i = 0; i < 6; i++) X.bell({ t: t + i * .05, f: X.pick([2637, 3136, 3520, 2794]) * p, ratio: 3.5, ix: 1, dur: .35, v: .035, pan: X.rnd(-.5, .5), rv: .3 }); X.hat({ t, v: .04 }); },
  };
  /* v299 (choix de l'utilisateur) : retour aux sons synthétisés : chaque recette devient un son du jeu, et les sons ajoutés
     pour les nouveaux effets prennent la recette la plus proche. */
  if (typeof SFX !== 'undefined' && SFX.def) {
    Object.keys(SN).forEach(k => SFX.def(k, (X, t) => SN[k](X, t, 1)));
    const NEAR = { slash: 'swish', crackle: 'zap', saw: 'buzz', chain: 'clang', shatter: 'ice', psywave: 'warble', flame: 'fire', spike: 'crack', digital: 'glitch', disc: 'buzz', holy: 'choir', starfall: 'chime', bite: 'crunch', stomp: 'thud' };
    Object.keys(NEAR).forEach(k => SFX.def(k, (X, t) => SN[NEAR[k]](X, t, 1)));
  }

  /* ---------- Les héros : 'couleur couleur2 symbole arrivée pouvoir son hauteur' ---------- */
  const SPEC = {
    // Survoltés
    coursier: '#ffd21f #ffffff » zip dash whoosh 1.2', fusible: '#ffd21f #ff4a3a ✹ sparks zig zap .8', etincelle: '#6ef3ff #ffd21f ✦ sparks chain zap 1.3',
    ohm: '#6ef3ff #ffffff Ω orbit bolt buzz 1', farceuse: '#19b99a #ffd21f ? spiral spin spring 1.2', etincelante: '#fff6b0 #6ef3ff ✧ burst swarm chime 1.4',
    voltige: '#6ef3ff #b98cff ↯ zip zig zap 1.6', dynamo: '#ffd21f #6ef3ff ⟳ orbit orb buzz .7', aurore: '#19b99a #b98cff ✺ halo beam choir 1.2',
    paratonnerre: '#8d99ae #6ef3ff ▲ pillar bolt thunder .7', generatrice: '#ffd21f #46e07a ⚙ orbit orb buzz 1.15', arcvolt: '#6ef3ff #ffffff ⌁ sparks bolt crack 1.2',
    recordwoman: '#e8392f #ffd21f ★ zip dash whoosh .9', magnetar: '#ff4a3a #6ef3ff ◉ spiral wave buzz .6', tempestaire: '#bfe6ff #ffd21f ☁ rain drop thunder 1',
    apex: '#ffd21f #e8392f ▲ stamp dash crack .9', tonnerre: '#ffd21f #3a3550 ✹ pillar bolt thunder .6', polarite: '#ff4a3a #2196e8 ± spiral chain buzz 1.3',
    // Acier
    recrue: '#aab4c4 #ff8a3d ◆ shock orb clang 1.3', forgeron: '#ff8a3d #aab4c4 ⚒ stamp drop clang .8', medic: '#46e07a #ffffff ✚ dome chain heal 1',
    bonhomme: '#eef2f5 #ff8a3d ⬢ shock lob clang 1.1', armurier: '#5d6778 #ff8a3d ◈ stamp drop clang .9', riveteuse: '#aab4c4 #ffd21f • sparks chain tick 1.2',
    ferrailleur: '#8d99ae #ff8a3d ⚙ orbit spin crunch 1', soudeuse: '#ff8a3d #6ef3ff ✸ sparks beam sizzle 1.3', bouclier: '#7ff3ff #aab4c4 ⬡ dome wave clang 1.2',
    enclume: '#5d6778 #ff8a3d ▼ stamp drop thud .6', coach: '#e8392f #ffffff ! stamp swarm whistle 1', sentinelle: '#aab4c4 #ff4a3a ◎ orbit beam laser .9',
    commandant: '#ffd21f #5d6778 ★ stamp lob horn .8', blindor: '#7ff3ff #5d6778 ⬢ dome orb clang .7', vaillant: '#e8392f #ffffff ♥ halo orb choir .9',
    titan: '#8d99ae #ffd21f ▲ shock drop thud .5', forteresse: '#aab4c4 #ffd21f ⬢ dome wave clang .5', bastion: '#7ff3ff #ff8a3d ◇ dome lob horn 1.1',
    atlas: '#ffd21f #8d99ae ● shock wave horn .6', airain: '#c98a4a #ffd21f ◆ stamp orb clang .65',
    // Brasier
    allumette: '#ffb300 #e8392f • flames lob sizzle 1.4', cracheuse: '#ff8a1f #e8392f ~ flames wave fire 1.1', boxeur: '#e8392f #ffb300 ✖ stamp slash thud 1',
    flammejumelle: '#ff8a1f #ffd21f ✦ spiral swarm fire 1.3', petard: '#e8392f #ffd21f ✹ burst lob boom 1.2', salamandre: '#ff8a1f #46e07a ~ flames zig sizzle 1',
    cracheur: '#e8392f #ff8a1f ● flames beam fire .8', pyromane: '#ffb300 #e8392f ✹ flames orb fire 1.2', brasero: '#ff8a1f #5a2d0c ▲ rise drop sizzle .8',
    flambeur: '#ffd21f #e8392f ♦ stamp orb fire 1.5', feudejoie: '#ffb300 #ff4a3a ★ rise swarm fire .9', fondeuse: '#ff8a1f #aab4c4 ▼ flames drop sizzle .7',
    artificiere: '#ff3ad6 #ffd21f ✺ burst swarm firework 1', cendre: '#8d99ae #ff8a1f · smoke lob fire .6', ameardente: '#ff4a3a #ffd21f ♥ flames orb fire 1.05',
    golem: '#5a2d0c #ff8a1f ● shock lob thud .55', magma: '#e8392f #ffb300 ● flames wave boom .6', solaris: '#ffd21f #ff8a1f ☀ halo beam whoosh .6',
    supernova: '#fff6b0 #ff4a3a ✺ burst wave boom .5', phenix: '#ff8a1f #ffd21f ♦ flames orb screech 1.3', volcanis: '#e8392f #3a1a10 ▲ shock lob boom .45',
    // Givre
    flocon: '#9fe0ff #ffffff ❄ frost lob ice 1.5', lutin: '#46e07a #9fe0ff ✦ spiral zig ice 1.7', bucheron: '#c98a4a #9fe0ff ✖ frost slash crunch .9',
    patineuse: '#9fe0ff #ff4fa3 ❄ zip dash swish 1.3', glaconfarceur: '#9fe0ff #ffd21f ? frost spin spring 1.5', sentinellegel: '#9fe0ff #2196e8 ◎ frost beam ice .9',
    lamegivre: '#9fe0ff #ffffff ✦ frost slash swish 1.1', glacier: '#2196e8 #9fe0ff ▲ shock wave crunch .6', brisegivre: '#9fe0ff #e8392f ✖ stamp drop crunch 1.1',
    cryo: '#6ef3ff #ffffff ❄ frost beam ice 1.1', dameblanche: '#ffffff #9fe0ff ✧ frost wave ice .8', coeurgivre: '#9fe0ff #ff4fa3 ♥ frost orb ice 1.2',
    yeti: '#ffffff #9fe0ff ! shock lob roar .8', iceberg: '#2196e8 #ffffff ▲ frost drop crunch .5', sorciereneige: '#b98cff #9fe0ff ✦ frost swarm magic 1.1',
    reinehiver: '#9fe0ff #b98cff ♛ halo wave ice .65', reineglace: '#6ef3ff #ffffff ♛ frost wave ice .75', permafrost: '#2196e8 #9fe0ff ⬢ shock wave crunch .45',
    hiverneur: '#9fe0ff #5d6778 ❄ rain wave wind .7', zeroabs: '#ffffff #6ef3ff 0 frost wave ice .4',
    // Meute
    louveteau: '#c98a4a #ffd21f • claw slash growl 1.5', hyene: '#c98a4a #e8392f ! claw zig cackle 1', chacal: '#8d6a3a #e8392f ✖ claw slash growl 1.2',
    loupgris: '#8d99ae #ffffff ☾ claw dash howl 1', faucon: '#c98a4a #ffd21f ▼ rain dash screech 1', ours: '#5a3a1e #c98a4a ● shock slash roar .7',
    chamane: '#46e07a #c98a4a ✦ spiral orb howl 1.2', alpha: '#e8392f #ffd21f ★ stamp dash howl .8', tigredents: '#ffb300 #e8392f ▼ claw slash roar 1',
    lycan: '#8d99ae #b98cff ☾ claw zig howl .7', mammouth: '#8d6a3a #ffffff ▲ shock dash horn .5', fenrir: '#3a3550 #6ef3ff ☾ claw slash roar .6',
    behemoth: '#5a2d0c #e8392f ▲ stamp wave roar .45',
    // Néon
    voyou: '#ff3ad6 #ffd21f $ glitch dash coin 1', glitch: '#39ff9a #ff3ad6 # glitch zig glitch 1', hackeuse: '#39ff9a #2196e8 </> glitch beam glitch 1.3',
    guirlande: '#19b99a #e8392f ✦ sparks swarm jingle 1.25', receleur: '#ffd21f #5a2d0c $ rain swarm coin .8', coureuse: '#ff3ad6 #39ff9a » glitch dash whoosh 1.4',
    casseur: '#ffb300 #23232e ✖ shock slash crunch .8', pyro: '#ff8a1f #ff3ad6 ✹ flames wave fire 1.35', clown: '#ffffff #e8392f ● bubbles lob spring .9',
    hologramme: '#6ef3ff #ff3ad6 ◇ glitch orb laser 1.2', amplificateur: '#ff3ad6 #ffd21f ♪ rise wave buzz .5', cameleon: '#39ff9a #ffd21f ◉ spiral orb magic 1.3',
    pirate: '#ffd21f #23232e ☠ rain swarm coin 1.1', hacktiviste: '#39ff9a #ff4a3a ! glitch beam glitch .8', sniper: '#ff4a3a #ffffff ⊕ orbit beam laser .7',
    fossoyeur: '#5d6778 #39ff9a ✝ smoke drop thud .7', mecha: '#ffb300 #6ef3ff ⬢ dome chain clang .95', essaim: '#19b99a #e8392f • sparks swarm buzz 1.6',
    demolisseur: '#ffb300 #16131f ✖ glitch drop boom .7', baronr: '#ff3ad6 #ffd21f ♦ glitch swarm coin .7', matrice: '#39ff9a #6ef3ff 1 glitch wave glitch .6',
    binaire: '#39ff9a #ffffff 0 glitch chain tick 1.3', siphon: '#ff3ad6 #39ff9a ◉ glitch beam gulp 1',
    // Céleste
    novice: '#fff4c2 #ffd21f ✦ halo orb heal 1.5', gardienlum: '#ffd21f #ffffff ⬡ dome orb chime 1.1', ange: '#ffffff #ffd21f ✧ halo wave choir 1.3',
    paladin: '#ffd21f #aab4c4 ✚ pillar slash clang 1', pretresse: '#fff4c2 #46e07a ✚ rise orb heal 1.2', templier: '#ffd21f #e8392f ✚ dome lob clang .85',
    archange: '#ffffff #ffd21f ✦ pillar beam choir .8', oracleaube: '#ffb3d9 #ffd21f ◉ orbit orb magic 1.15', seraphin: '#ffd21f #ff8a1f ✺ halo swarm choir 1.5',
    jugement: '#ffd21f #ffffff ⚖ pillar drop choir .7', lumiere: '#fffbe0 #ffd21f ✦ burst wave chime .9', valkyrie: '#aab4c4 #ffd21f ▲ pillar dash horn 1',
    astreaube: '#ffd21f #6ef3ff ★ rain swarm chime 1.2', vestale: '#fff4c2 #ffd21f ◇ rise orb choir 1.1',
    // Cercle Onirique
    apprentie: '#b98cff #ffffff ✦ spiral wave magic 1.4', oracle: '#b98cff #ffd21f ◉ orbit beam magic .9', insomnie: '#3a2a6b #ff4a3a ! spiral zig warble 1.2',
    somnambule: '#b98cff #3a2a6b Z rise zig warble .8', cauchemar: '#3a2a6b #ff4a3a ☾ smoke wave groan .7', exorciste: '#ffffff #b98cff ✚ pillar beam choir 1',
    mentaliste: '#b98cff #ff4fa3 ◉ spiral beam warble 1', brumeuse: '#c9b8ff #ffffff ~ smoke wave wind 1.1', hypno: '#b98cff #ffffff ◎ spiral wave warble .6',
    reveur: '#c9b8ff #ffd21f ☁ bubbles swarm magic 1.05', sibylle: '#b98cff #ffd21f ♦ orbit orb magic .8', psyche: '#ff4fa3 #b98cff ◉ spiral zig warble 1.4',
    tisseuse: '#b98cff #ffffff ✶ orbit chain magic .7', neant: '#16131f #b98cff ● spiral wave gulp .5', sangsue: '#8a1f3a #ff4fa3 ◉ bubbles beam gulp .8',
    // Neutres
    medecin: '#46e07a #ffffff ✚ bubbles orb heal .9', jongleur: '#ffd21f #e8392f ✦ bubbles lob spring 1.1', robomedic: '#6ef3ff #46e07a ✚ glitch orb heal 1.3', brouilleur: '#8d99ae #ff3ad6 ≈ glitch wave glitch .75',
    mercenaire: '#ffd21f #5d6778 $ stamp swarm coin 1.2', kamikaze: '#e8392f #ffd21f ✹ burst dash boom .8', ombre: '#16131f #b98cff ● smoke dash swish .7',
    chasseurprime: '#ffd21f #e8392f $ orbit beam laser 1.1', spectre: '#c9b8ff #ffffff ~ smoke zig warble .5', voleuse: '#8a3ffc #b98cff ◇ smoke swarm magic .95',
    tacticien: '#6ef3ff #ffffff ⊕ orbit chain tick 1', ouvrefaille: '#b98cff #6ef3ff ◎ orbit wave magic .45', chimere: '#ff4fa3 #39ff9a ? spiral orb warble 1.6',
    colosse: '#8d99ae #e8392f ▲ shock slash thud .45', chasseuse: '#e8392f #ffffff ⊕ zip beam crack 1.4', origine: '#ffffff #ffd21f ✺ halo wave choir .6',
    firmament: '#2196e8 #ffd21f ★ rain wave chime .6', eternite: '#ffd21f #ffffff ∞ halo wave choir .5', perenoel: '#e8392f #ffffff ★ rain lob jingle 1',
  };
  // Les 8 héros de la démo : seulement leur son
  const SND8 = { foudroyeur: 'thunder 1.15', tempete: 'wind .9', flash: 'whoosh 1.6', zenith: 'choir 1.6', marchand: 'magic .7', morphee: 'warble .45', cupidon: 'spring 1.4', miroir: 'ice 1.8' };

  const def = (id, s, p) => { if (typeof SFX !== 'undefined' && SFX.def && SN[s]) { SFX.def('ha_' + id, (X, t) => { try { SN[s](X, t, p); } catch (e) { console.warn('son', id, e.message); } }, s); HA[id].snd = 'ha_' + id; HA[id].sk = s; } };
  Object.keys(SND8).forEach(id => { if (HA[id]) { const [s, p] = SND8[id].split(' '); def(id, s, +p); } });
  Object.keys(SPEC).forEach(id => {
    if (HA[id]) return;
    const a = SPEC[id].split(' '), sp = { c: a[0], c2: a[1], g: a[2], rv: a[3], pw: a[4], s: a[5], p: +a[6] };
    if (!RV[sp.rv] || !PW[sp.pw]) return;
    HA[id] = {
      rv: (L, h, d) => RV[sp.rv](L, P(h), d, sp, 1),
      pw: (L, s, h, f, d) => {
        const A = P(s), B = P(h);
        if (Math.hypot(B.x - A.x, B.y - A.y) < 4) { RV.burst(L, B, d, sp, .55); return .15; }   // pouvoir sur lui-même : juste l'éclat
        const t = PW[sp.pw](L, A, B, d, sp);
        if (sp.pw === 'slash') RV.claw(L, B, d + t, sp, .85); else RV.burst(L, B, d + t, sp, .55);
        return t;
      },
      sp,
    };
    def(id, sp.s, sp.p);
  });

  /* ---------- v267 (piste 1) : les héros jouent leur pouvoir, les cibles réagissent, une onomatopée de BD claque à l'impact ---------- */
  const ONO = { zap: 'BZZT !', thunder: 'KRAKOOM !', whoosh: 'FWOUCH !', chime: 'TING !', boom: 'BOUM !', crack: 'CRAC !', growl: 'GRRR !', glitch: 'BZZRT !',
    sizzle: 'PSSHHH !', clang: 'KLANG !', heal: 'TILIN !', spring: 'BOÏNG !', wind: 'FIOUUU !', swish: 'SHLAK !', thud: 'BAM !', laser: 'PIOU !', bubble: 'BLOP !',
    howl: 'AOUUU !', choir: 'AAAH !', ice: 'CRIC !', gulp: 'SLURP !', buzz: 'VRRR !', coin: 'KLING !', magic: 'PLING !', horn: 'TAAA !', tick: 'TIC TIC !',
    crunch: 'KRATCH !', roar: 'ROAAAR !', fire: 'FWOOM !', firework: 'PAN !', screech: 'KRIII !', cackle: 'HA HA !', warble: 'WOUOUOU !', whistle: 'TWIIIT !',
    groan: 'HOUUU !', jingle: 'DING DING !' };
  const COL8 = { foudroyeur: ['#ffe14a', '#3a3550'], tempete: ['#bfe6ff', '#2196e8'], flash: ['#ff2a2a', '#ffd21f'], zenith: ['#ffd21f', '#ff9a1f'],
    marchand: ['#ffd75e', '#b98cff'], morphee: ['#c9b8ff', '#3a2a6b'], cupidon: ['#ff4fa3', '#16131f'], miroir: ['#e8fbff', '#6ab8d8'] };
  const lum = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
  // la couleur du texte : celle du héros, sauf si elle est trop sombre pour se lire
  const tcol = (a, b) => lum(a) > .35 ? a : lum(b) > .35 ? b : '#ffd21f';
  const fig = h => h && h.querySelector && h.querySelector('.ch-fig .fig');
  const tile = h => h && h.classList && h.classList.contains('ch-t') ? h : null;
  // Le héros joue : il prend son élan vers sa cible (attaque au contact), recule en lançant (tir), ou se gonfle (pouvoir sur lui-même).
  const act = (s, h, kind, d, c) => {
    const T = tile(s); if (!T || !T.animate) return; const A = chMid(s), B = chMid(h), dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, z = T.style.zIndex;
    T.style.zIndex = 30; setTimeout(() => { T.style.zIndex = z; }, d * 1000 + 700);
    const kf = kind === 'lunge' ? [{ translate: '0 0', scale: 1 }, { translate: `${-ux * 8}px ${-uy * 8}px`, scale: .95, offset: .2 }, { translate: `${ux * Math.min(l * .45, 90)}px ${uy * Math.min(l * .45, 90)}px`, scale: 1.12, offset: .45 }, { translate: '0 0', scale: 1 }]
      : kind === 'pump' ? [{ scale: 1 }, { scale: .92, offset: .2 }, { scale: 1.16, offset: .45 }, { scale: 1 }]
      : kind === 'hop' ? [{ translate: '0 0', scale: 1 }, { translate: '0 -18px', scale: 1.08, offset: .35 }, { translate: '0 4px', scale: .96, offset: .6 }, { translate: '0 0', scale: 1 }]
      : [{ translate: '0 0', scale: 1 }, { translate: `${-ux * 10}px ${-uy * 10}px`, scale: .94, offset: .25 }, { translate: `${ux * 14}px ${uy * 14}px`, scale: 1.1, offset: .45 }, { translate: '0 0', scale: 1 }];
    T.animate(kf, { duration: 620, delay: d * 1000, easing: 'cubic-bezier(.3,.7,.4,1)' });
    const im = fig(s); if (im && im.animate) im.animate([{ filter: 'none' }, { filter: `drop-shadow(0 0 3px ${c}) drop-shadow(0 0 10px ${c}) brightness(1.25)`, offset: .3 }, { filter: `drop-shadow(0 0 3px ${c}) drop-shadow(0 0 10px ${c}) brightness(1.25)`, offset: .7 }, { filter: 'none' }], { duration: 800, delay: d * 1000 });
  };
  // La cible réagit : secouée et blanchie si elle est frappée, un petit bond si elle est renforcée.
  const react = (h, f, d) => {
    const T = tile(h); if (!T || !T.animate) return;
    if (f.k === 'up' || f.k === 'shd') { T.animate([{ translate: '0 0' }, { translate: '0 -10px', offset: .4 }, { translate: '0 0' }], { duration: 420, delay: d * 1000, easing: 'ease-out' }); return; }
    T.animate([{ translate: '0 0' }, { translate: '-7px 0', offset: .15 }, { translate: '6px 0', offset: .35 }, { translate: '-4px 0', offset: .55 }, { translate: '3px 0', offset: .75 }, { translate: '0 0' }], { duration: 420, delay: d * 1000 });
    const im = fig(h); if (im && im.animate) im.animate([{ filter: 'none' }, { filter: 'brightness(2.6) saturate(.3)', offset: .12 }, { filter: 'none', offset: .5 }], { duration: 380, delay: d * 1000 });
  };
  // Onomatopée de BD : le mot dans une bulle en étoile, avec des lignes de vitesse autour de l'impact.
  const ono = (L, h, word, c1, c2, d) => {
    const M = P(h), x = M.x + R(-.15, .15) * M.t, y = M.y - M.t * .5, r = R(-12, 12);
    const fo = mk(L, 'ha-focus', M.x, M.y); W(fo, M.t * 2.4);
    go(fo, [{ transform: C(0, 0, .5, r), opacity: 0 }, { transform: C(0, 0, 1, r), opacity: .9, offset: .25 }, { transform: C(0, 0, 1.15, r), opacity: 0 }], 420, d);
    // v269 (demande de l'utilisateur) : plus de mot en bulle, seulement les lignes de vitesse
  };
  /* ---------- v272 (piste 2) : effets dessinés (vfx/*.png, 4 par faction + 4 communs) par-dessus les motifs ---------- */
  // rv : effets d'arrivée ; go : projectile (0 = aucun) et son angle « vers l'avant » dans l'image (null = rond, il tourne) ; hit : impact
  // v278 : 2e planche par faction (suffixes 21 à 24) ajoutée aux arrivées ; l'Acier tire une roquette
  const VF = { foudre: { rv: [2, 4, 22, 23], go: 3, ga: null, hit: 1 }, acier: { rv: [1, 4, 22, 23], go: 21, ga: 0, hit: 1 }, psy: { rv: [1, 2, 21, 23], go: 3, ga: null, hit: 2 }, brasier: { rv: [1, 2, 21, 22], go: 3, ga: -18, hit: 1 },
    givre: { rv: [1, 2, 21, 22], go: 3, ga: -22, hit: 4 }, neon: { rv: [1, 3, 21, 24], go: 2, ga: 148, hit: 1 }, celeste: { rv: [1, 2, 21, 23], go: 4, ga: null, hit: 4 }, meute: { rv: [2, 4, 21, 22], go: 0, hit: 1 }, commun: { rv: [1, 4, 21, 23], go: 0, hit: 1 } };
  const vfK = f => VF[f] ? f : 'commun', VSEEN = {};
  const vpre = f => { f = vfK(f); if (VSEEN[f]) return; VSEEN[f] = 1; vvpre(f); [1, 2, 3, 4, 21, 22, 23, 24, 31, 32, 33, 34].forEach(i => { const im = new Image(); im.src = `vfx/${f}${i}.png`; }); if (!VSEEN._s) { VSEEN._s = 1; ['statut'].forEach(s => [11, 12, 13, 14, 21, 22, 23, 24, 31, 32, 33, 34].forEach(i => { const im = new Image(); im.src = `vfx/${s}${i}.png`; })); } };
  const vimg = (L, name, x, y, w) => { const e = mk(L, 'ha-spr', x, y); e.style.width = e.style.height = Math.round(w) + 'px'; e.style.backgroundImage = `url(vfx/${name}.png)`; return e; };
  const vhit = (L, h, name, d, k) => { if (typeof vfxSnd === 'function') vfxSnd(name, d); const M = P(h), r = R(-25, 25), e = vimg(L, name, M.x, M.y, M.t * (k || .85));
    go(e, typeof sprKf === 'function' ? sprKf(name, M.t * (k || .85)) : [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], 820, d); };   // v280 : le mouvement propre à l'effet
  /* v281 (demande de l'utilisateur) : impacts animés (vidéos Kie sur fond noir, posées en mode « écran » : le noir disparaît).
     Hors du calque des effets, qui isolerait le mélange. Une par faction ; sinon l'image fixe. */
  const VANIM = { foudre: 'foudre2', acier: 'acier1', psy: 'psy2', brasier: 'brasier1', givre: 'givre4', neon: 'neon1', celeste: 'celeste4', meute: 'meute1' }, VVPRE = {};
  /* v303 (demande de l'utilisateur) : 23 impacts dessinés de plus (v304 : 4 refaits) ont leur vidéo ; un héros dont l'impact est l'un d'eux le voit animé. */
  const VIMG = new Set('acier32 acier33 celeste31 foudre31 psy32 brasier31 brasier32 brasier33 celeste32 celeste33 foudre32 foudre33 givre31 givre32 givre33 meute31 meute32 meute33 neon31 neon32 neon33 psy31 psy33'.split(' '));
  const vvpre = f => { [VANIM[f], ...[...VIMG].filter(x => x.startsWith(f))].forEach(n => { if (!n || VVPRE[n]) return; const v = document.createElement('video'); v.preload = 'auto'; v.muted = true; v.src = `vfx/anim/${n}.mp4`; VVPRE[n] = v; }); };
  const vvid = (h, name, d, k) => {
    if (typeof CH_RM !== 'undefined' && CH_RM) return false;
    const M = P(h), w = Math.round(M.t * k * 1.5), e = document.createElement('video');
    e.className = 'ha-vid'; e.muted = true; e.playsInline = true; e.setAttribute('playsinline', ''); e.preload = 'auto'; e.src = `vfx/anim/${name}.mp4`;
    e.style.cssText = `left:${M.x}px;top:${M.y}px;width:${w}px;height:${w}px`; document.body.appendChild(e);
    const kill = () => e.remove();
    if (typeof vfxSnd === 'function') vfxSnd(name, d);   // v287 : le son de l'impact animé
    setTimeout(() => { if (!e.isConnected) return; e.playbackRate = 1.8; e.classList.add('on'); const p = e.play(); if (p && p.catch) p.catch(kill); }, d * 1000);
    e.addEventListener('timeupdate', () => { if (e.currentTime > 3.3) kill(); }); e.onerror = kill; setTimeout(kill, d * 1000 + 2600);
    return true;
  };
  const vfly = (L, s, h, name, ga, d, t) => { if (typeof vfxSnd === 'function') vfxSnd('commun22', d); const A = P(s), B = P(h), dx = B.x - A.x, dy = B.y - A.y, an = Math.atan2(dy, dx) * 180 / Math.PI, e = vimg(L, name, A.x, A.y, A.t * .55), r = ga == null ? 0 : an - ga;
    go(e, [{ transform: C(0, 0, .4, r), opacity: 0 }, { transform: C(dx * .12, dy * .12, 1, ga == null ? 60 : r), opacity: 1, offset: .15 }, { transform: C(dx, dy, 1, ga == null ? 400 : r), opacity: 1, offset: .96 }, { transform: C(dx, dy, .8, ga == null ? 420 : r), opacity: 0 }], Math.max(220, t * 1000), d, { easing: 'linear' }); };
  const facOf = id => { const c = typeof CARDS !== 'undefined' && CARDS[id]; return vfK(c && c.f); };
  if (typeof chStart === 'function' && !window.chStart.vf) { const cs0 = window.chStart; window.chStart = function (o) { try { vpre('commun'); o.S.p.forEach(p => vpre(p.fac || (p.deck && p.deck[0] && facOf(p.deck[0])))); } catch (e) { } return cs0.apply(this, arguments); }; window.chStart.vf = 1; }
  const lastOno = {};
  /* v291 (demande de l'utilisateur) : chaque héros a sa propre animation : son effet d'arrivée, son projectile (ou aucun), son impact
     (dessiné ou animé) et son geste, pris dans le thème de sa faction ; deux héros d'une faction n'ont jamais la même combinaison.
     Projectiles : [image, angle de l'image] (null : pas tourné) ; 0 = pas de projectile (corps à corps). V = l'impact animé de la faction. */
  const HPOOL = {
    foudre: { fly: [['foudre32', 0], ['foudre3', null], 0, ['foudre21', null]], hit: ['foudre31', 'foudre1', 'V', 'foudre33', 'foudre2', 'foudre34', 'foudre4', 'foudre22', 'foudre23'] },
    acier: { fly: [['acier33', null], ['acier3', 150], 0, ['acier23', null]], hit: ['acier31', 'acier1', 'V', 'acier32', 'acier4', 'acier34', 'acier22', 'acier24'] },
    psy: { fly: [['psy32', 0], ['psy3', null], 0, ['psy4', null]], hit: ['psy31', 'psy2', 'V', 'psy33', 'psy1', 'psy34', 'psy23', 'psy22', 'psy24'] },
    brasier: { fly: [['brasier3', -18], ['brasier4', null], 0], hit: ['brasier31', 'brasier1', 'V', 'brasier32', 'brasier2', 'brasier33', 'brasier21', 'brasier34', 'brasier22', 'brasier23'] },
    givre: { fly: [['givre34', 0], ['givre3', -22], 0, ['givre2', null]], hit: ['givre31', 'givre4', 'V', 'givre32', 'givre1', 'givre33', 'givre22', 'givre21', 'givre24'] },
    neon: { fly: [['neon33', null], ['neon2', 148], 0, ['neon4', null]], hit: ['neon31', 'neon1', 'V', 'neon32', 'neon3', 'neon34', 'neon22', 'neon21', 'neon24'] },
    celeste: { fly: [['celeste31', 0], ['celeste4', null], 0], hit: ['celeste32', 'celeste1', 'V', 'celeste33', 'celeste2', 'celeste34', 'celeste22', 'celeste21', 'celeste23'] },
    meute: { fly: [0, ['meute4', null]], hit: ['meute31', 'meute32', 'meute1', 'V', 'meute34', 'meute3', 'meute33', 'meute21', 'meute23', 'meute24'] },
    commun: { fly: [['commun22', null], 0, ['commun23', null]], hit: ['commun1', 'commun21', 'commun4', 'commun2', 'commun24', 'commun23'] }
  };
  const GEST = ['cast', 'lunge', 'hop', 'pump'], HPROF = {}, HRANK = {};
  Object.keys(HA).map(id => [facOf(id), id]).sort().forEach(([fa, id]) => { HRANK[fa] = HRANK[fa] || 0; const n = HRANK[fa]++, P = HPOOL[fa] || HPOOL.commun, nh = P.hit.length, nf = P.fly.length;
    const hit = P.hit[n % nh], fly = P.fly[Math.floor(n / nh) % nf], arrs = P.hit.filter(x => x !== 'V' && x !== hit), arr = arrs[(n * 5 + 3) % arrs.length];
    HPROF[id] = { hit, fly, arr, gest: GEST[(n + Math.floor(n / nh)) % GEST.length] }; });
  Object.keys(HA).forEach(id => {
    const H = HA[id], pw0 = H.pw; if (!pw0 || H.pw1) return;
    const c = H.sp ? H.sp.c : (COL8[id] || ['#ffd21f'])[0], c2 = H.sp ? H.sp.c2 : (COL8[id] || [0, '#ffffff'])[1], word = ONO[H.sk] || 'PAF !', mv = H.sp ? H.sp.pw : '';
    H.pw1 = 1;
    const fa = facOf(id), V = VF[fa], rv0 = H.rv, PR = HPROF[id] || { hit: fa + V.hit, fly: V.go ? [fa + V.go, V.ga] : 0, arr: fa + V.rv[0], gest: 'cast' };
    H.prof = PR;
    H.rv = (L, host, d) => { vpre(fa); vhit(L, host, PR.arr, d + .05, 1); };   // v291 : son effet d'arrivée à lui
    H.pw = (L, s, h, f, d) => {
      const self = s === h, A0 = chMid(s), B0 = chMid(h), dist = Math.hypot(B0.x - A0.x, B0.y - A0.y), t = self ? 0 : Math.min(.6, Math.max(.25, dist / 900));   // v277 : plus de motif tracé (pw0), le temps de vol vient de la distance
      act(s, h, self ? 'pump' : PR.fly === 0 ? 'lunge' : PR.gest, d, c);   // v291 : son geste à lui (sans projectile : il bondit sur sa cible)
      if (!self) react(h, f || {}, d + t);
      { const k = (f && f.k) || ''; vpre(fa);
        if (!self && PR.fly) vfly(L, s, h, PR.fly[0], PR.fly[1], d, t);
        if (k !== 'up' && k !== 'shd' && PR.hit === 'V' && VANIM[fa] && vvid(h, VANIM[fa], d + t, self ? .95 : .85)) return;
        if (k !== 'up' && k !== 'shd' && VIMG.has(PR.hit) && vvid(h, PR.hit, d + t, self ? .95 : .85)) return;
        vhit(L, h, k === 'up' ? 'commun3' : k === 'shd' ? 'acier2' : PR.hit === 'V' ? fa + V.hit : PR.hit, d + t, self ? .95 : .85); }
      return t;
    };
  });
})();
