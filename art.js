'use strict';
/* ============ Dessin : pictos, personnages, décors, sons ============ */
const INK = '#16131f';

/* Pictos 24×24. Une chaîne = tracé plein ; {s:…} = tracé au trait. */
const ICONS = {
  bolt: 'M13.5 1.5 4 13.5h5.6L8 22.5 19.5 9.5h-5.8z',
  fist: 'M5 9a2 2 0 0 1 2-2h1V5.5a1.5 1.5 0 0 1 3 0V7h1V5a1.5 1.5 0 0 1 3 0v2h1V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-1a6 6 0 0 1-6-6z',
  shield: 'M12 1.5 3.5 5v6.2c0 5.2 3.6 9.7 8.5 11.3 4.9-1.6 8.5-6.1 8.5-11.3V5z',
  eye: 'M1 12s4-7.5 11-7.5S23 12 23 12s-4 7.5-11 7.5S1 12 1 12zm11-4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  star: 'M12 1.5l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.3l-6.3 3.6 1.5-7.1L1.8 8.9 9 8.1z',
  skull: 'M12 2a8.5 8.5 0 0 0-8.5 8.5c0 3 1.5 5.2 3.5 6.5V20A1.5 1.5 0 0 0 8.5 21.5h7A1.5 1.5 0 0 0 17 20v-3c2-1.3 3.5-3.5 3.5-6.5A8.5 8.5 0 0 0 12 2zM8.5 9a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6zm7 0a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6z',
  heart: 'M12 21.5S3 15.5 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.5-9 12.5-9 12.5z',
  hex: 'M12 1.5l9 5.2v10.6l-9 5.2-9-5.2V6.7zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  flame: 'M12.5 1.5c.5 4.5 6 6.5 6 12.5a6.5 6.5 0 0 1-13 0c0-2.5 1.2-4.2 2.5-5.5 0 2 .8 3.3 2 3.5-.5-4 0-7 2.5-10.5z',
  target: 'M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21zm0 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zm0 3.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  wave: { s: 'M2 7c3.3-4 6.7-4 10 0s6.7 4 10 0M2 12.5c3.3-4 6.7-4 10 0s6.7 4 10 0M2 18c3.3-4 6.7-4 10 0s6.7 4 10 0' },
  wall: 'M2 4h20v4.5H2zM2 9.8h9.3v4.5H2zM12.7 9.8H22v4.5h-9.3zM2 15.5h20V20H2z',
  speed: 'M1.5 4.5 9 12l-7.5 7.5h5L14 12 6.5 4.5zM11 4.5l7.5 7.5-7.5 7.5h5l7.5-7.5L16 4.5z',
  mask: 'M1.5 8.5c3.5-2.5 7.5-2.5 10.5 0 3-2.5 7-2.5 10.5 0 0 5.5-3 9-6.5 9-2 0-3.2-1.5-4-3.5-.8 2-2 3.5-4 3.5-3.5 0-6.5-3.5-6.5-9zm5 2c-1 .8-.5 3 1.5 3s3-1.2 3-2-3.300-2-4.500-1zm11 0c-1.200-1-4.500 0-4.500 1s1 2 3 2 2.500-2.200 1.500-3z',
  plus: 'M9 2.5h6V9h6.5v6H15v6.5H9V15H2.5V9H9z',
  coin: 'M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21zm0 3.5a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM10.5 8h3v8h-3z',
  crown: 'M2.5 19h19L23 7l-6 4.5L12 4l-5 7.5L1 7z',
  cards: 'M3 7h11v14H3zM8 3h13v14h-5V5H8z',
  blade: 'M21.5 2.5l-6 1L5.5 13.5l5 5L20.5 8.5zM4.5 14.5l-2 2 1.800 1.800L2 20.600 3.400 22l2.300-2.300L7.500 21.500l2-2z',
  up: 'M12 2.5l9 10h-5.5v9h-7v-9H3z',
  down: 'M12 21.5l9-10h-5.5v-9h-7v9H3z',
  hourglass: 'M5 2h14v4.5L14.5 12l4.5 5.5V22H5v-4.5L9.5 12 5 6.5z',
  spiral: { s: 'M12 12c0-1.5 2.5-1.5 2.5.5 0 2.5-5.5 2.5-5.5-1 0-4 8.5-4 8.500 1.500 0 5.500-11.500 5.500-11.500-2 0-7 14.500-7 14.500 2.500' },
  burst: 'M12 1l2.3 5.4 5.5-2.200-2.200 5.500L23 12l-5.400 2.300 2.200 5.500-5.500-2.200L12 23l-2.300-5.400-5.500 2.200 2.200-5.500L1 12l5.400-2.300-2.200-5.500 5.500 2.200z',
  echo: 'M9 5a7 7 0 1 0 0 14A7 7 0 0 0 9 5zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM15 5v3a4 4 0 0 1 0 8v3a7 7 0 0 0 0-14z',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm3 0h4V7a2 2 0 0 0-4 0z',
  tent: 'M12 2 1.5 21h8L12 15l2.5 6h8z',
  snow: { s: 'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 3.6l3 2.4 3-2.4M9 20.4l3-2.4 3 2.4M4.2 10.6l3.5-.7-1.2-3.4M19.8 13.4l-3.5.7 1.2 3.4M4.2 13.4l3.5.7-1.2 3.4M19.8 10.6l-3.5-.7 1.2-3.4' },
  question: 'M8 8.500a4.200 4.200 0 1 1 6.600 3.400c-1.100.800-1.600 1.400-1.600 2.600h-2.500c0-2.200.900-3.300 2.300-4.300a1.700 1.700 0 1 0-2.500-1.700zM10.500 17h3v3h-3z',
};
function iconPath(n) { const p = ICONS[n] || ICONS.star; return typeof p === 'string' ? p : p.s; }
function icon(n, cls) {
  const p = ICONS[n] || ICONS.star;
  const body = typeof p === 'string'
    ? `<path fill-rule="evenodd" d="${p}"/>`
    : `<path d="${p.s}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg class="ico${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
}

/* Personnages : bustes assemblés à partir de formes simples, cernés d'encre. */
function figure(a, cls) {
  const S = (d, fill, sw, extra) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${sw || 4}" stroke-linejoin="round" stroke-linecap="round"${extra ? ' ' + extra : ''}/>`;
  const k = a.k || 'human';
  const eye = a.eye || '#fff';
  let s = '';
  if (k === 'drone') {
    s += `<ellipse cx="34" cy="34" rx="20" ry="5" fill="${a.c2 || '#d7dde2'}" stroke="${INK}" stroke-width="3"/><ellipse cx="86" cy="34" rx="20" ry="5" fill="${a.c2 || '#d7dde2'}" stroke="${INK}" stroke-width="3"/>`;
    s += S('M34 38V54M86 38V54', 'none', 4);
    s += `<circle cx="60" cy="80" r="34" fill="${a.c}" stroke="${INK}" stroke-width="4"/>`;
    s += S('M30 94c10 14 50 14 60 0', 'none', 3);
    s += `<circle cx="60" cy="76" r="15" fill="${eye}" stroke="${INK}" stroke-width="4"/><circle cx="60" cy="76" r="6" fill="${INK}"/>`;
    s += S('M44 112l-8 20M76 112l8 20', 'none', 4);
  } else if (k === 'mech') {
    s += S('M10 150V106l12-14h76l12 14v44Z', a.c);
    s += S('M4 98h30v26H4zM86 98h30v26H86z', a.c2 || a.c);
    s += `<rect x="36" y="34" width="48" height="52" rx="7" fill="${a.c}" stroke="${INK}" stroke-width="4"/>`;
    s += `<rect x="42" y="50" width="36" height="11" rx="3" fill="${eye}" stroke="${INK}" stroke-width="3"/>`;
    s += S('M60 34V18', 'none', 4) + `<circle cx="60" cy="14" r="5" fill="${eye}" stroke="${INK}" stroke-width="3"/>`;
    s += S('M46 72h28M46 78h28', 'none', 3);
    s += `<circle cx="60" cy="126" r="11" fill="${eye}" stroke="${INK}" stroke-width="4"/>`;
  } else if (k === 'beast') {
    s += S('M22 150C20 120 36 102 60 102S100 120 98 150Z', a.c2 || a.c);
    s += S('M32 54L24 14 48 38H72L96 14 88 54 82 88 60 102 38 88Z', a.c);
    s += S('M40 58l14 5-3 7-11-4z', eye, 2.5) + S('M80 58l-14 5 3 7 11-4z', eye, 2.5);
    s += S('M54 76h12l-6 6z', INK, 2);
    s += S('M46 86l4 8 5-7 5 8 5-8 5 7 4-8', '#fff', 2.5);
  } else if (k === 'entropie') {
    s += S('M6 150C16 96 40 60 60 10 80 60 104 96 114 150Z', '#1d0d33');
    s += `<ellipse cx="60" cy="86" rx="48" ry="13" fill="none" stroke="#ff4fd8" stroke-width="5" transform="rotate(-14 60 86)"/>`;
    s += `<circle cx="60" cy="86" r="27" fill="#05020a" stroke="${INK}" stroke-width="4"/>`;
    s += `<circle cx="60" cy="86" r="27" fill="none" stroke="#8a3ffc" stroke-width="3" stroke-dasharray="6 5"/>`;
    s += S('M45 82l11 3-2 6-9-3z', '#fff', 2) + S('M75 82l-11 3 2 6 9-3z', '#fff', 2) + S('M56 70l4-7 4 7-4 6z', '#ff4fd8', 2);
  } else {
    const w = a.w || 40, skin = a.skin || '#f0c8a0';
    if (a.cape) s += S(`M${64 - w} 150C${46 - w} 122 ${60 - w} 98 ${76 - w} 92H${44 + w}C${60 + w} 98 ${74 + w} 122 ${56 + w} 150Z`, a.cape);
    if (a.hair) s += S('M34 64C24 100 30 124 24 146H96C90 124 96 100 86 64 86 24 34 24 34 64Z', a.hair);
    s += S(`M${60 - w} 150C${58 - w} 120 ${74 - w} 102 60 102S${62 + w} 120 ${60 + w} 150Z`, a.c);
    if (a.emblem) s += `<g transform="translate(46 116) scale(1.15)"><path d="${iconPath(a.emblem)}" fill="${a.ec || '#fff'}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" fill-rule="evenodd"/></g>`;
    s += S('M50 82h20v22H50z', a.full ? (a.hc || a.c2 || a.c) : skin);
    s += `<ellipse cx="60" cy="60" rx="25" ry="30" fill="${a.full ? (a.hc || a.c2 || a.c) : skin}" stroke="${INK}" stroke-width="4"/>`;
    if (a.cowl) s += S('M35 62C34 20 86 20 85 62L82 71H68L60 65 52 71H38Z', a.cowl);
    if (a.hood) s += S('M30 84C20 18 100 18 90 84L84 62C80 40 40 40 36 62Z', a.hood);
    if (a.maskc) s += S('M36 52H84V66C76 71 68 64 60 64S44 71 36 66Z', a.maskc);
    if (a.visor) s += `<rect x="38" y="52" width="44" height="11" rx="4" fill="${eye}" stroke="${INK}" stroke-width="3"/>`;
    else if (a.cyclops) s += `<circle cx="60" cy="58" r="9" fill="${eye}" stroke="${INK}" stroke-width="3"/><circle cx="60" cy="58" r="3" fill="${INK}"/>`;
    else s += S('M40 55l14 3-2 7-11-2z', eye, 2.5) + S('M80 55l-14 3 2 7 11-2z', eye, 2.5);
    if (a.mouth !== 0) s += S(a.grin ? 'M49 77q11 8 22 0' : 'M52 79h16', 'none', 3);
    if (a.third) s += S('M56 42l4-6 4 6-4 5z', a.third, 2);
    if (a.horns) s += S('M40 40L28 12 50 32Z', a.horns) + S('M80 40L92 12 70 32Z', a.horns);
    if (a.mohawk) s += S('M50 34L54 10 60 26 66 8 70 34Z', a.mohawk);
    if (a.hat) s += S('M40 34V10H80V34Z', a.hat) + S('M28 34H92V41H28Z', a.hat);
    if (a.crown) s += S('M38 36V16L49 27 60 10 71 27 82 16V36Z', a.crown);
    if (a.scar) s += S('M71 44L78 72', 'none', 3);
  }
  return `<svg class="fig${cls ? ' ' + cls : ''}" viewBox="0 0 120 150" aria-hidden="true">${s}</svg>`;
}

/* Décors : horizon de ville tramé, dessiné une fois par chapitre. */
const _bg = {};
function skyline(act) {
  if (_bg[act]) return _bg[act];
  try {
    const W = 960, H = 420, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const P = [
      { sky: ['#ffd76a', '#ff8a3d', '#c2355b'], sun: '#fff6c9', far: '#6b2f5e', near: '#27123a', win: '#ffd76a' },
      { sky: ['#24155e', '#7b2ff7', '#ff4fa3'], sun: '#ffe9f5', far: '#35197a', near: '#160a36', win: '#6ef3ff' },
      { sky: ['#0b0514', '#4a0d2e', '#c21f2f'], sun: '#ff5a36', far: '#2a0a1c', near: '#070309', win: '#ff3b30' },
      { sky: ['#0d1b3d', '#2a6fb0', '#bfefff'], sun: '#ffffff', far: '#1d3b6b', near: '#0a1530', win: '#ff8a3d' },
    ][act - 1];
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, P.sky[0]); gr.addColorStop(.55, P.sky[1]); gr.addColorStop(1, P.sky[2]);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = P.sun; g.beginPath(); g.arc(W * .7, H * .42, 96, 0, 7); g.fill();
    g.fillStyle = 'rgba(22,19,31,.17)';
    for (let y = 0, row = 0; y < H; y += 9, row++) for (let x = (row % 2) * 4.5; x < W; x += 9) {
      g.beginPath(); g.arc(x, y, .4 + 2.7 * (y / H), 0, 7); g.fill();
    }
    let seed = act * 97 + 13;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const layer = (col, base, minH, maxH, wins) => {
      let x = -10;
      while (x < W) {
        const w = 40 + rnd() * 70, h = minH + rnd() * (maxH - minH);
        g.fillStyle = col; g.fillRect(x, H - base - h, w, h + base);
        if (rnd() < .3) g.fillRect(x + w / 2 - 2, H - base - h - 26, 4, 26);
        if (wins) {
          g.fillStyle = P.win;
          for (let wy = H - base - h + 10; wy < H - 34; wy += 16) for (let wx = x + 8; wx < x + w - 10; wx += 14) if (rnd() < .33) g.fillRect(wx, wy, 6, 8);
        }
        x += w + 2 + rnd() * 6;
      }
    };
    layer(P.far, 40, 90, 230, false);
    layer(P.near, 0, 50, 150, true);
    g.fillStyle = INK; g.fillRect(0, H - 26, W, 26);
    return (_bg[act] = cv.toDataURL('image/jpeg', .82));
  } catch (e) { return (_bg[act] = ''); }
}

/* Étoile d'éclat (onomatopées) en clip-path. */
(function () {
  const pts = [];
  for (let i = 0; i < 28; i++) {
    const r = i % 2 ? 36 : 50, t = i / 28 * Math.PI * 2;
    pts.push((50 + r * Math.cos(t)).toFixed(1) + '% ' + (50 + r * Math.sin(t)).toFixed(1) + '%');
  }
  document.documentElement.style.setProperty('--star', 'polygon(' + pts.join(',') + ')');
})();

/* Sons : petite synthèse WebAudio, aucun fichier. */
const SFX = (function () {
  let ctx = null, on = true;
  function ac() {
    if (!on) return null;
    try {
      if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch (e) { return null; }
  }
  function tone(f, dur, type, vol, slide, delay) {
    const a = ac(); if (!a) return;
    try {
      const t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
      o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
      g.gain.setValueAtTime(vol || .06, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .03);
    } catch (e) {}
  }
  function noise(dur, vol, delay, freq) {
    const a = ac(); if (!a) return;
    try {
      const t = a.currentTime + (delay || 0), n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = freq || 1800;
      src.buffer = buf; g.gain.value = vol || .12;
      src.connect(f); f.connect(g); g.connect(a.destination); src.start(t);
    } catch (e) {}
  }
  const S = {
    card: d => tone(480, .07, 'triangle', .05, 320, d),
    draw: d => tone(700, .04, 'triangle', .025, 200, d),
    hit: d => { noise(.13, .16, d, 1500); tone(150, .12, 'square', .06, -90, d); },
    zap: d => { tone(1200, .1, 'sawtooth', .04, -900, d); noise(.06, .06, d, 5000); },
    block: d => { tone(880, .05, 'square', .03, 0, d); tone(590, .09, 'triangle', .04, 0, d + .03); },
    hurt: d => { noise(.18, .2, d, 900); tone(110, .2, 'sawtooth', .07, -60, d); },
    buff: d => { tone(440, .08, 'triangle', .04, 0, d); tone(660, .12, 'triangle', .04, 0, d + .07); },
    debuff: d => { tone(330, .1, 'sawtooth', .03, -120, d); },
    coin: d => { tone(1320, .06, 'square', .03, 0, d); tone(1760, .12, 'square', .03, 0, d + .06); },
    click: d => tone(620, .04, 'square', .025, 0, d),
    nope: d => tone(160, .1, 'square', .04, -40, d),
    ult: d => { tone(220, .5, 'sawtooth', .06, 660, d); noise(.5, .1, d + .35, 2500); tone(880, .35, 'square', .05, -500, d + .4); },
    win: d => [523, 659, 784, 1047].forEach((f, i) => tone(f, .16, 'square', .045, 0, d + i * .11)),
    lose: d => [392, 330, 262, 196].forEach((f, i) => tone(f, .28, 'sawtooth', .045, 0, d + i * .2)),
  };
  return {
    get on() { return on; },
    set on(v) { on = !!v; },
    wake() { ac(); },
    play(name, delayMs) { if (!on) return; const f = S[name]; if (f) f((delayMs || 0) / 1000); },
  };
})();
