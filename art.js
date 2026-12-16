'use strict';
/* ============ Dessin : pictos, personnages, décors, sons ============ */
const INK = '#16131f';

/* Pictos 24×24. Une chaîne = tracé plein ; {s:…} = tracé au trait. */
const ICONS = {
  volt: 'M9 1.5h6V4h3.5a1.5 1.5 0 0 1 1.5 1.5V21a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 21V5.5A1.5 1.5 0 0 1 5.500 4H9zM7 8.5l3.700 10h2.600l3.700-10h-2.800L12 15.300 9.800 8.500z',   // Volts (la monnaie) : une pile marquée d'un V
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
  moon: 'M14.5 2.5A9.500 9.500 0 1 0 21.500 15 7.500 7.500 0 0 1 14.500 2.500z',   // v282 : Endormi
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

/* ---------- Variété des personnages ---------- */
function hashStr(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; }
const SKINS = ['#f6d7bd', '#f0c8a0', '#e9b98f', '#d6a27e', '#c98f6b', '#a8704e', '#8d5a3c', '#6b4330'];
const HAIRS = ['#16131f', '#3b2a1e', '#6b3a1e', '#c98a3a', '#ffd76a', '#e8392f', '#ffffff', '#8a3ffc', '#2196e8', '#ff4fa3', '#5a5a66'];
function shade(hex, f) {
  const n = parseInt(String(hex || '#888888').slice(1), 16);
  if (isNaN(n)) return hex;
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f));
  return '#' + c.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}
const Ln = (d, col, sw) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw || 3}" stroke-linecap="round" stroke-linejoin="round"/>`;
/* Aura du type, derrière le buste. */
function aura(ty, w, v) {
  const o = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"`;
  if (ty === 'foudre') return `<path d="M${14 + v * 3} 20l10 14h-6l8 16-16-18h6z" fill="#ffd21f" ${o}/><path d="M${100 - v * 3} 14l-9 15h6l-7 15 15-17h-6z" fill="#ffd21f" ${o}/>`;
  if (ty === 'brasier') return [16, 104].map((x, j) => `<path d="M${x} 96c-8-10 0-18 2-30 4 8 10 10 8 20 4-2 4-8 4-8 4 8 2 16-6 20z" fill="${j ? '#ffb300' : '#ff5a36'}" ${o}/>`).join('');
  if (ty === 'givre') return [[18, 30], [102, 22], [10, 70 + v * 4]].map(([x, y]) => `<path d="M${x} ${y - 9}l5 9-5 9-5-9z" fill="#bfefff" ${o}/>`).join('');
  if (ty === 'psy') return [[16, 34], [104, 28], [12 + v * 4, 84]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#b98cff" ${o}/><circle cx="${x - 1.5}" cy="${y - 1.5}" r="2" fill="#fff"/>`).join('');
  if (ty === 'neon') return `<path d="M8 40h14M98 34h14M6 70h10M104 64h10" stroke="#ff4fa3" stroke-width="4" stroke-linecap="round"/><path d="M8 40h14M98 34h14M6 70h10M104 64h10" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>`;
  if (ty === 'acier') return `<path d="M${60 - w - 6} 104l6-10 6 10M${54 + w} 104l6-10 6 10" fill="none" stroke="#5d6778" stroke-width="3"/>`;
  return '';
}
/* Arme ou objet tenu par les tireurs, selon le type. */
function weapon(ty, x, y, col, v) {
  const o = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const hand = `<circle cx="${x}" cy="${y + 6}" r="8" fill="${col}" ${o}/>`;
  if (ty === 'psy' || (ty === 'neon' && v)) return hand + `<circle cx="${x}" cy="${y - 8}" r="9" fill="${ty === 'psy' ? '#b98cff' : '#6ef3ff'}" ${o}/><circle cx="${x - 3}" cy="${y - 11}" r="3" fill="#fff"/>`;
  if (ty === 'brasier') return `<path d="M${x - 3} ${y + 10}l3-26 4 26z" fill="#8a4b1c" ${o}/><path d="M${x} ${y - 16}c-8-6-4-14 0-20 4 6 8 14 0 20z" fill="#ffb300" ${o}/>` + hand;
  if (ty === 'givre') return `<path d="M${x} ${y + 18}V${y - 22}" ${o} fill="none"/><path d="M${x} ${y - 34}l6 12h-12z" fill="#bfefff" ${o}/>` + hand;
  if (ty === 'foudre') return `<path d="M${x - 2} ${y + 16}V${y - 18}" ${o} fill="none"/><path d="M${x + 4} ${y - 34}l-10 14h6l-4 10 10-14h-6z" fill="#ffd21f" ${o}/>` + hand;
  if (ty === 'acier') return `<path d="M${x - 14} ${y - 6}h26v8h-26z" fill="#8d99ae" ${o}/><path d="M${x - 14} ${y - 12}l-4 20" fill="none" ${o}/>` + hand;
  return `<path d="M${x - 4} ${y - 4}h22v9h-14v8h-8z" fill="#3d404a" ${o}/>` + hand;
}
/* Dessin d'un héros : son costume, plus son identité (id, rôle, type, rareté) pour les variantes. */
const evoOf = lv => (lv >= 50 ? 2 : lv >= 25 ? 1 : 0);
const EVO_N = ["", "Éveillé", "Ultime"];
/* Costumes : chaque héros débloque des costumes en montant de niveau. Le costume change les couleurs de sa tenue. */
const SKINS_ALT = [
  { n: 'Classique', lv: 1 },
  { n: 'Nocturne', lv: 10, map: a => ({ c: shade(a.c, -0.62), c2: shade(a.c2 || a.c, -0.5), cape: a.cape && '#16131f', cowl: a.cowl && '#16131f', hood: a.hood && '#2a2a35', hc: a.hc && '#2a2a35', maskc: a.maskc && '#16131f', ec: '#ff4fd8', eye: '#ff4fd8' }) },
  { n: 'Chrome', lv: 20, map: a => ({ c: '#bfc7d1', c2: '#8d99ae', cape: a.cape && '#5d6778', cowl: a.cowl && '#8d99ae', hood: a.hood && '#8d99ae', hc: a.hc && '#d7dde2', maskc: a.maskc && '#5d6778', hat: a.hat && '#5d6778', ec: '#2196e8', eye: '#6ef3ff' }) },
  { n: 'Néon', lv: 30, map: a => ({ c: '#16131f', c2: '#ff4fa3', cape: a.cape && '#ff4fa3', cowl: a.cowl && '#2a1050', hood: a.hood && '#2a1050', hc: a.hc && '#2a1050', maskc: a.maskc && '#6ef3ff', ec: '#6ef3ff', eye: '#6ef3ff', hair: a.hair && '#ff4fa3' }) },
  { n: 'Légende d’or', lv: 50, map: a => ({ c: '#ffd21f', c2: '#ffb300', cape: '#e8392f', cowl: a.cowl && '#ffb300', hood: a.hood && '#fff6c9', hc: a.hc && '#ffd21f', maskc: a.maskc && '#e8392f', hat: a.hat && '#ffb300', ec: '#ffffff', eye: '#fff6c9', crown: a.crown || (a.k ? '' : '#ffd21f') }) },
];
function skinArt(art, k) {
  const S = SKINS_ALT[k];
  if (!S || !S.map) return art;
  const o = Object.assign({}, art), m = S.map(art);
  for (const key in m) if (m[key]) o[key] = m[key];
  o.sk = k;   // v273 : le costume se voit aussi sur les illustrations (classe skin-k)
  return o;
}
/* sk : costume ; non précisé, celui choisi par le joueur pour ce héros. */
const heroArt = (c, lv, sk) => skinArt(Object.assign({ id: c.id, role: c.role, ty: c.ty, fc: typeof FACTIONS !== 'undefined' && FACTIONS[c.f] ? FACTIONS[c.f].c : '', rar: c.rar, evo: evoOf(lv || 1), alt: sk === undefined && typeof altOf === 'function' ? altOf(c.id) : -1 }, c.art), sk === undefined ? (typeof skinOf === 'function' ? skinOf(c.id) : 0) : sk);
/* Signature de chaque héros : son effet de tir, son coup au contact, son cri, sa façon de bouger et d'entrer en jeu.
   Tirée de son identifiant (une carte peut la fixer avec sig: {...}). */
const SIG_D = { foudre: ['zap', 'laser', 'orbs', 'meteor'], neon: ['laser', 'shards', 'orbs', 'zap'], psy: ['rings', 'orbs', 'laser', 'shards'], acier: ['shards', 'meteor', 'laser', 'rings'],
  brasier: ['fireball', 'meteor', 'shards', 'laser'], givre: ['lance', 'shards', 'meteor', 'orbs'], neutre: ['shards', 'laser', 'meteor', 'orbs'] };
const SIG_M = ['pow', 'xslash', 'spin', 'quake'];
const SIG_W = ['ZAP !', 'KRAK !', 'FWOOSH !', 'BAM !', 'SHLAK !', 'VRRR !', 'TCHAK !', 'BOUM !', 'KRRSH !', 'FZZT !', 'PAF !', 'WHAM !', 'SKREE !', 'CLANG !', 'ZING !', 'POF !', 'BLAM !', 'CRAC !'];
const SIG_I = ['bob', 'sway', 'pulse', 'float'];
const SIG_E = ['drop', 'rise', 'spin', 'glitch', 'zoom'];
const _sig = {};
function heroSig(c) {
  if (_sig[c.id]) return _sig[c.id];
  const h = hashStr('sig:' + c.id), d = SIG_D[c.ty] || SIG_D.neutre;
  return (_sig[c.id] = Object.assign({ d: d[h % 4], m: SIG_M[(h >>> 3) % 4], word: SIG_W[(h >>> 6) % SIG_W.length], idle: SIG_I[(h >>> 11) % 4], enter: c.rar === 'L' ? 'legend' : SIG_E[(h >>> 14) % 5] }, c.sig || {}));
}

/* Personnages : bustes assemblés à partir de formes simples, cernés d'encre.
   Ombrage en aplat façon BD : une ombre franche côté droit, un reflet côté gauche, découpés dans la forme (clipPath). */
let FIG_N = 0;
const shadeIn = (id, d, inner) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;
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
    s += `<path d="M70 48A34 34 0 0 1 72 112 36 36 0 0 0 70 48Z" fill="${shade(a.c, -0.45)}" opacity=".55"/><path d="M36 70Q40 54 54 49" fill="none" stroke="#fff" stroke-width="3.5" opacity=".55" stroke-linecap="round"/>`;
    s += `<path d="M28 82h10M82 82h10" stroke="${INK}" stroke-width="2.5" opacity=".6"/><circle cx="60" cy="76" r="19" fill="${shade(a.c, -0.3)}" stroke="${INK}" stroke-width="3"/>`;
    s += `<circle cx="60" cy="76" r="15" fill="${eye}" stroke="${INK}" stroke-width="4"/><circle cx="60" cy="76" r="6" fill="${INK}"/><circle cx="55" cy="71" r="3" fill="#fff" opacity=".9"/>`;
    s += S('M44 112l-8 20M76 112l8 20', 'none', 4);
  } else if (k === 'mech') {
    s += S('M10 150V106l12-14h76l12 14v44Z', a.c);
    s += S('M4 98h30v26H4zM86 98h30v26H86z', a.c2 || a.c);
    s += `<rect x="36" y="34" width="48" height="52" rx="7" fill="${a.c}" stroke="${INK}" stroke-width="4"/>`;
    s += `<rect x="42" y="50" width="36" height="11" rx="3" fill="${eye}" stroke="${INK}" stroke-width="3"/>`;
    s += S('M60 34V18', 'none', 4) + `<circle cx="60" cy="14" r="5" fill="${eye}" stroke="${INK}" stroke-width="3"/>`;
    s += S('M46 72h28M46 78h28', 'none', 3);
    s += `<circle cx="60" cy="126" r="11" fill="${eye}" stroke="${INK}" stroke-width="4"/><circle cx="56.5" cy="122.5" r="3" fill="#fff" opacity=".85"/>`;
    // Blindage : plaques ombrées, rivets, reflets métalliques.
    s += `<path d="M84 92l14 0 12 14v44H84Z" fill="${INK}" opacity=".2"/><path d="M70 34h14v52H70z" fill="${INK}" opacity=".18"/>`;
    s += [[18, 112], [102, 112], [18, 140], [102, 140], [42, 40], [78, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${shade(a.c, 0.5)}" stroke="${INK}" stroke-width="1.4"/>`).join('');
    s += `<path d="M16 110V140M40 38V58" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/><path d="M44 54h12" stroke="#fff" stroke-width="2.2" opacity=".85" stroke-linecap="round"/>`;
  } else if (k === 'beast') {
    s += S('M22 150C20 120 36 102 60 102S100 120 98 150Z', a.c2 || a.c);
    s += S('M32 54L24 14 48 38H72L96 14 88 54 82 88 60 102 38 88Z', a.c);
    s += S('M40 58l14 5-3 7-11-4z', eye, 2.5) + S('M80 58l-14 5 3 7 11-4z', eye, 2.5);
    s += S('M54 76h12l-6 6z', INK, 2);
    s += S('M46 86l4 8 5-7 5 8 5-8 5 7 4-8', '#fff', 2.5);
    // Fourrure : ombre côté droit, reflet, touffes, éclat dans les yeux.
    s += `<path d="M72 38L96 14 88 54 82 88 60 102 66 84C80 70 80 54 72 38Z" fill="${shade(a.c, -0.45)}" opacity=".45"/><path d="M60 102C82 106 96 124 98 150H80C82 130 74 112 60 102Z" fill="${shade(a.c2 || a.c, -0.45)}" opacity=".4"/>`;
    s += `<path d="M38 50l-4 10M42 70l-5 6M80 70l5 6M46 22l3 10M30 120l8 6M40 112l6 8M90 122l-8 6" fill="none" stroke="${INK}" stroke-width="2" opacity=".5" stroke-linecap="round"/>`;
    s += `<path d="M34 48Q36 30 46 24" fill="none" stroke="#fff" stroke-width="3" opacity=".45" stroke-linecap="round"/><circle cx="47" cy="62" r="1.3" fill="#fff"/><circle cx="73" cy="62" r="1.3" fill="#fff"/><path d="M57 77.5h4" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>`;
  } else if (k === 'entropie') {
    s += S('M6 150C16 96 40 60 60 10 80 60 104 96 114 150Z', '#1d0d33');
    s += `<ellipse cx="60" cy="86" rx="48" ry="13" fill="none" stroke="#ff4fd8" stroke-width="5" transform="rotate(-14 60 86)"/>`;
    s += `<circle cx="60" cy="86" r="27" fill="#05020a" stroke="${INK}" stroke-width="4"/>`;
    s += `<circle cx="60" cy="86" r="27" fill="none" stroke="#8a3ffc" stroke-width="3" stroke-dasharray="6 5"/>`;
    s += S('M45 82l11 3-2 6-9-3z', '#fff', 2) + S('M75 82l-11 3 2 6 9-3z', '#fff', 2) + S('M56 70l4-7 4 7-4 6z', '#ff4fd8', 2);
  } else {
    /* Variantes tirées de l'identifiant du héros : silhouette selon le rôle, coiffure, visage, accessoire, aura du type. */
    const h = hashStr(a.id || a.c || ''), bit = (n, m) => (h >>> n) % m;
    const role = a.role || '', ty = a.ty || '';
    const w = (a.w || (role === 'G' ? 50 : role === 'T' ? 38 : role === 'S' ? 42 : 44) + bit(3, 5) - 2) + 4, skin = a.skin || SKINS[bit(7, SKINS.length)];
    const dark = shade(a.c, -0.35), trim = a.c2 || a.ec || shade(a.c, 0.45);
    const helmet = a.full || a.cowl || a.hood;
    const hairC = a.hair || (helmet || a.hat || a.mohawk ? '' : HAIRS[bit(11, HAIRS.length)]);
    const style = a.hs || (a.hair ? ['long', 'long', 'bob', 'ponytail', 'bun', 'afro', 'swept', 'spiky'] : ['spiky', 'swept', 'bun', 'cap', 'afro', 'cap'])[bit(15, a.hair ? 8 : 6)];
    /* Rendu réaliste : dégradés de lumière (haut gauche) vers l'ombre (bas droite), lumière de contour aux couleurs du type. */
    const uid = 'fg' + (++FIG_N), defs = [], memo = {};
    const face = a.full ? (a.hc || a.c2 || a.c) : skin, tcol = a.fc || ((typeof TYPES !== 'undefined' && TYPES[ty]) ? TYPES[ty].c : trim);   // v199 : la couleur de la faction (plus de types)
    const gr = col => {
      if (!col || String(col).startsWith('url')) return col;
      if (memo[col]) return memo[col];
      const id = uid + 'g' + defs.length;
      defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2=".75"><stop offset="0" stop-color="${shade(col, 0.32)}"/><stop offset=".45" stop-color="${col}"/><stop offset="1" stop-color="${shade(col, -0.42)}"/></linearGradient>`);
      return (memo[col] = `url(#${id})`);
    };
    const grk = col => {
      const id = uid + 'k';
      if (!memo.k) defs.push(`<radialGradient id="${id}" cx=".36" cy=".34" r=".8"><stop offset="0" stop-color="${shade(col, 0.24)}"/><stop offset=".5" stop-color="${col}"/><stop offset=".85" stop-color="${shade(col, -0.22)}"/><stop offset="1" stop-color="${shade(col, -0.36)}"/></radialGradient>`);
      return (memo.k = `url(#${id})`);
    };
    const hairF = hairC ? gr(hairC) : '';
    if (TOP(a.rar)) s += `<ellipse class="burst" cx="60" cy="58" rx="46" ry="44" fill="none" stroke="#ffd21f" stroke-width="6" stroke-dasharray="3 7" opacity=".9"/><circle class="burst" cx="60" cy="58" r="40" fill="#fff6c9" opacity=".55"/>`;
    s += aura(ty, w, bit(19, 3));
    if (a.cape) s += S(`M${64 - w} 150C${46 - w} 122 ${60 - w} 98 ${76 - w} 92H${44 + w}C${60 + w} 98 ${74 + w} 122 ${56 + w} 150Z`, gr(a.cape));
    /* Proportions de comics : tête plus petite que les épaules (groupe réduit autour du cou). */
    const HEAD = '<g transform="translate(15 23) scale(.75)">';
    const hb0 = s.length;
    if (hairC && !helmet && ['long', 'bob', 'ponytail', 'afro', 'braids'].includes(style)) {
      s += HEAD;
      if (style === 'long') s += S('M34 64C24 100 30 124 24 146H96C90 124 96 100 86 64 86 24 34 24 34 64Z', hairF) + Ln('M32 90q-2 26-4 50M40 96q0 24-4 46M88 90q2 26 4 50M80 96q0 24 4 46', shade(hairC, -0.4), 1.6);
      else if (style === 'bob') s += S('M32 60C28 94 40 96 46 94V72H74V94C80 96 92 94 88 60 86 24 34 24 32 60Z', hairF);
      else if (style === 'ponytail') s += S('M82 46C108 54 106 98 92 112 92 90 88 74 80 64Z', hairF) + Ln('M88 56q12 18 6 46M84 60q8 16 4 36', shade(hairC, -0.4), 1.5);
      else if (style === 'afro') s += `<circle cx="60" cy="50" r="36" fill="${hairF}" stroke="${INK}" stroke-width="4"/>`;
      else if (style === 'braids') for (const [x0, dx] of [[31, -2], [38, -1], [82, 1], [89, 2]]) for (let k = 0; k < 9; k++) s += `<ellipse cx="${x0 + dx * k * .6}" cy="${62 + k * 9}" rx="4.6" ry="5.8" fill="${hairF}" stroke="${INK}" stroke-width="2"/>`;
      s += '</g>';
    }
    const hb1 = s.length;
    if (role === 'S') s += S(`M${62 - w} 150C${58 - w} 116 ${70 - w} 100 60 100S${62 + w} 116 ${58 + w} 150Z`, dark);
    /* Buste humain : trapèzes qui montent vers le cou, épaules rondes, deltoïdes, bras le long du corps. */
    const body = `M${60 - w} 150L${61 - w} 128C${60 - w} 114 ${64 - w} 106 ${74 - w} 103C${80 - w * .5} 101 47 98 49 94Q60 97 71 94C73 98 ${40 + w * .5} 101 ${46 + w} 103C${56 + w} 106 ${60 + w} 114 ${59 + w} 128L${60 + w} 150Z`;
    if (a.cape) s += Ln(`M${64 - w} 146C${56 - w} 128 ${62 - w} 110 ${74 - w} 98M${56 + w} 146C${64 + w} 128 ${58 + w} 110 ${46 + w} 98`, shade(a.cape, -0.4), 2.5);
    s += S(body, gr(a.c));
    s += shadeIn(uid + 'b', body, `<path d="M${60 + w * .32} 100C${60 + w * .12} 124 ${60 + w * .4} 140 ${60 + w * .22} 152H124V100Z" fill="${dark}" opacity=".5"/>`
      + `<path d="M${67 - w} 150C${65 - w} 128 ${73 - w} 114 ${84 - w} 108" fill="none" stroke="#fff" stroke-width="3.5" opacity=".5" stroke-linecap="round"/>`
      + `<path d="M${60 + w * .5} 118l9-7M${60 + w * .52} 126l10-8M${60 + w * .55} 134l10-8M${60 + w * .58} 142l10-8M${60 + w * .6} 150l10-8" stroke="${INK}" stroke-width="1.4" opacity=".4" stroke-linecap="round"/>` + `<path d="${body}" fill="none" stroke="${tcol}" stroke-width="6" opacity=".5" transform="translate(-3 0)"/><path d="M${60 - w * .55} 116Q60 124 ${60 + w * .55} 116" fill="none" stroke="#fff" stroke-width="2" opacity=".25"/>`);
    // Musculature : deltoïdes et pectoraux pour les cogneurs et les gardiens, épaules pour les autres.
    const mus = `stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".55"`;
    s += `<path d="M${63 - w} 124q${w * .22}-3 ${w * .34}-15M${57 + w} 124q-${w * .22}-3 -${w * .34}-15" ${mus}/>`;
    if (role === 'C' || role === 'G') s += `<path d="M${60 - w * .62} 113Q${60 - w * .3} 121 60 114Q${60 + w * .3} 121 ${60 + w * .62} 113" ${mus}/>`;
    // Détails du costume : bande, col, ceinture, selon un tirage.
    const suit = bit(21, 4);
    if (suit === 0) s += Ln(`M${60 - w * .45} 106L60 132 ${60 + w * .45} 106`, trim, 5) + S(`M${60 - w * .45} 106L60 132 ${60 + w * .45} 106`, 'none', 1.5);
    else if (suit === 1) s += `<rect x="${62 - w}" y="138" width="${w * 2 - 4}" height="7" fill="${trim}" stroke="${INK}" stroke-width="2.5"/>`;
    else if (suit === 2) s += Ln(`M${68 - w} 120Q60 128 ${52 + w} 120`, trim, 4);
    if (role === 'G') s += S(`M${56 - w} 118C${54 - w} 100 ${70 - w} 98 ${80 - w} 104L${78 - w} 120Z`, trim) + S(`M${64 + w} 118C${66 + w} 100 ${50 + w} 98 ${40 + w} 104L${42 + w} 120Z`, trim)
      + `<circle cx="${68 - w}" cy="110" r="2.5" fill="${INK}"/><circle cx="${52 + w}" cy="110" r="2.5" fill="${INK}"/>`;
    /* Plus de poses de rôle (bras levés, poings, armes, bouclier) : le buste reste sobre, le rôle se lit au médaillon. */
    if (a.emblem) s += `<circle cx="60" cy="130" r="15.5" fill="${dark}" stroke="${INK}" stroke-width="3"/><circle cx="60" cy="130" r="12" fill="none" stroke="${trim}" stroke-width="1.6" opacity=".8"/><path d="M49 122a14 14 0 0 1 9-6" fill="none" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round"/><g transform="translate(46 116) scale(1.15)"><path d="${iconPath(a.emblem)}" fill="${a.ec || '#fff'}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" fill-rule="evenodd"/></g>`;
    // Cou large, ombre franche sous la mâchoire, trapèzes.
    // Bras séparés du torse, clavicules.
    s += `<path d="M${67 - w} 118Q${64 - w} 134 ${66 - w} 150M${53 + w} 118Q${56 + w} 134 ${54 + w} 150" fill="none" stroke="${INK}" stroke-width="1.8" opacity=".45" stroke-linecap="round"/>`;
    // Cou musclé qui s'évase dans les trapèzes (pas de contour en bas : il se fond dans le buste).
    const neck = 'M51.5 76C52 86 50 93 45 99Q60 104 75 99C70 93 68 86 68.5 76Z';
    s += `<path d="${neck}" fill="${gr(face)}"/>` + `<path d="M51.5 76C52 86 50 93 45 99M68.5 76C68 86 70 93 75 99" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
    s += shadeIn(uid + 'n', neck, `<path d="M44 76H76V88Q60 96 44 88Z" fill="${shade(face, -0.5)}" opacity=".75"/><path d="M62 88Q66 94 74 100H80V76H66Z" fill="${shade(face, -0.4)}" opacity=".5"/>`)
      + `<path d="M54 82Q57 92 60 99M66 82Q63 92 60 99" fill="none" stroke="${shade(face, -0.45)}" stroke-width="1.6" opacity=".7" stroke-linecap="round"/>`
      + `<path d="M58.5 99q1.5 2 3 0" fill="none" stroke="${shade(face, -0.5)}" stroke-width="1.4" stroke-linecap="round"/>`;
    s += `<path d="M58 102Q48 101 ${78 - w} 106M62 102Q72 101 ${42 + w} 106" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".4" stroke-linecap="round"/>`;
    const h0 = s.length;
    s += HEAD;
    // Visage anguleux : pommettes, mâchoire carrée, menton marqué.
    const fx = 22 + bit(25, 3), fy = 31 + bit(27, 3), jw = fx - 6 - bit(1, 3);
    const fd = `M${60 - fx + 1} 56C${60 - fx} ${58 - fy - 4} ${60 + fx} ${58 - fy - 4} ${60 + fx - 1} 56Q${61 + fx} 63 ${59 + fx} 68L${60 + jw} 81Q${67} ${60 + fy} 60 ${60 + fy}Q${53} ${60 + fy} ${60 - jw} 81L${61 - fx} 68Q${59 - fx} 63 ${60 - fx + 1} 56Z`;
    // Oreilles (masquées par casque ou capuche).
    if (!a.full && !helmet) [[60 - fx, 1], [60 + fx, -1]].forEach(([x, sd]) => { s += S(`M${x + sd * 2} 55C${x - sd * 7} 51 ${x - sd * 8} 66 ${x + sd * 1} 70Z`, gr(face), 2.6) + `<path d="M${x - sd * 1} 57q${-sd * 4} 3 ${-sd * 1} 9" fill="none" stroke="${shade(face, -0.45)}" stroke-width="1.6" stroke-linecap="round"/>`; });
    s += S(fd, a.full ? gr(face) : grk(face), 3);
    const hatch = (x, y, n, sp) => { let d = ''; for (let j = 0; j < n; j++) d += `M${x + j * sp} ${y + j * sp * .5}l5-4`; return `<path d="${d}" stroke="${INK}" stroke-width="1.3" opacity=".45" stroke-linecap="round"/>`; };
    s += shadeIn(uid + 'f', fd, `<path d="M68 26C84 42 84 70 70 94H100V26Z" fill="${shade(face, -0.32)}" opacity=".85"/>`
      + (a.full ? '' : `<ellipse cx="49" cy="56" rx="10" ry="3.6" fill="${shade(face, -0.4)}" opacity=".35"/><ellipse cx="71" cy="56" rx="10" ry="3.6" fill="${shade(face, -0.4)}" opacity=".45"/>`)   // orbites ombrées sous les sourcils
      + (a.full ? '' : `<path d="M${60 - jw + 2} 80Q58 ${62 + fy} 60 ${60 + fy - 1}" fill="none" stroke="${shade(face, -0.45)}" stroke-width="3" opacity=".5"/>`)
      + `<path d="M42 46Q44 36 54 32" fill="none" stroke="#fff" stroke-width="${a.full ? 4 : 2.2}" opacity="${a.full ? .7 : .4}" stroke-linecap="round"/>`
      + `<path d="${fd}" fill="none" stroke="${tcol}" stroke-width="5" opacity=".55" transform="translate(-2.6 0)"/>`   // lumière de contour du type
      + (a.full ? '' : `<ellipse cx="45" cy="70" rx="6" ry="3.5" fill="#e8392f" opacity=".1"/>`));
    if (!a.full) {
      // Nez modelé : arête en ombre, reflet, ailes et narines.
      s += `<path d="M58 58Q56.5 64 56 68.5" fill="none" stroke="${shade(face, -0.4)}" stroke-width="2.2" opacity=".7" stroke-linecap="round"/><path d="M61.5 58v8" stroke="#fff" stroke-width="1.6" opacity=".45" stroke-linecap="round"/>`
        + S('M55 69.8q1.5 2.6 5 2.3q3.5 .3 5-2.3', 'none', 1.4) + `<path d="M57 70.6l1 .8M63 70.6l-1 .8" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
      s += `<path d="M53 74q-2.5 3-1.5 6M67 74q2.5 3 1.5 6" fill="none" stroke="${shade(face, -0.4)}" stroke-width="1.3" opacity=".45" stroke-linecap="round"/>`;   // sillons
      s += `<path d="M56.5 ${86 + bit(27, 3)}q3.5 1.6 7 0" fill="none" stroke="${shade(face, -0.45)}" stroke-width="1.2" opacity=".55" stroke-linecap="round"/>`;   // creux du menton
    }
    const gloss = d => `<path d="${d}" fill="none" stroke="#fff" stroke-width="3" opacity=".55" stroke-linecap="round"/>`;
    if (a.cowl) s += S('M35 62C34 20 86 20 85 62L82 71H68L60 65 52 71H38Z', a.cowl) + `<path d="M70 26C84 34 86 50 85 62L82 71H72C78 56 78 38 70 26Z" fill="${shade(a.cowl, -0.35)}" opacity=".6"/>` + gloss('M41 50Q43 32 56 27');
    if (a.hood) s += S('M30 84C20 18 100 18 90 84L84 62C80 40 40 40 36 62Z', a.hood) + `<path d="M76 28C96 40 96 64 90 84L84 62C82 50 80 40 76 28Z" fill="${shade(a.hood, -0.4)}" opacity=".6"/>` + gloss('M35 62Q33 36 50 26');
    if (a.maskc) s += S(bit(2, 2) ? 'M36 52H84V66C76 71 68 64 60 64S44 71 36 66Z' : 'M34 54C44 46 54 50 60 56 66 50 76 46 86 54 82 66 72 68 60 62 48 68 38 66 34 54Z', a.maskc);
    if (a.visor) s += `<rect x="38" y="52" width="44" height="11" rx="4" fill="${eye}" stroke="${INK}" stroke-width="3"/><path d="M42 55.5h13M60 55.5h4" stroke="#fff" stroke-width="2.2" opacity=".85" stroke-linecap="round"/><rect x="66" y="53.5" width="14" height="8" rx="3" fill="${INK}" opacity=".18"/>`;
    else if (a.cyclops) s += `<circle cx="60" cy="58" r="9" fill="${eye}" stroke="${INK}" stroke-width="3"/><circle cx="60" cy="58" r="3" fill="${INK}"/>`;
    else {
      // Yeux réalistes : blanc en amande, iris coloré, pupille, reflet, paupière épaisse inclinée vers le nez.
      const ey = bit(5, 3), op = [2.2, 2.8, 2.5][ey], tilt = [2.2, 1, 1.6][ey], glow = !!a.eye && a.eye !== '#fff', iris = glow ? eye : ['#5b3a1e', '#2f6db0', '#3d7a3a', '#7a4a22', '#6b7b8c'][bit(17, 5)];
      if (!a.maskc) s += `<path d="M38 55q10-5 20 1M82 55q-10-5-20 1" stroke="${shade(face, -0.45)}" stroke-width="5" opacity=".35" fill="none" stroke-linecap="round"/>`;
      [[49.5, 1], [70.5, -1]].forEach(([cx, sd]) => {
        const xi = cx + sd * 5.8, xo = cx - sd * 5.8, alm = `M${xo} 59Q${cx} ${59 - op - 1.4} ${xi} ${59 + tilt * .4}Q${cx} ${59 + op} ${xo} 59Z`;
        s += `<path d="${alm}" fill="${glow ? eye : '#f3eee4'}" stroke="${INK}" stroke-width="1.3"/>`;
        if (!glow) s += `<circle cx="${cx + sd * .8}" cy="59.3" r="${op * .95}" fill="${iris}" stroke="${INK}" stroke-width=".9"/><circle cx="${cx + sd * .8}" cy="59.3" r="${op * .45}" fill="${INK}"/><circle cx="${cx + sd * .8 - 1.1}" cy="58.1" r=".95" fill="#fff"/>`;
        else s += `<path d="${alm}" fill="#fff" opacity=".45" transform="translate(${cx} 59) scale(.45) translate(${-cx} -59)"/>`;
        s += `<path d="M${xo - sd * 1.2} ${59.6}Q${cx} ${59 - op - 2.2 - tilt} ${xi + sd * .6} ${59 + tilt * .5}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`
          + `<path d="M${xo + sd} ${60.8}Q${cx} ${59 + op + 1.6} ${xi - sd} ${60.4}" fill="none" stroke="${shade(face, -0.45)}" stroke-width="1.1" opacity=".8"/>`;
      });
      // Sourcils épais, froncés vers le centre.
      if (!a.maskc && !helmet) { const bc = shade(hairC || '#3b2a1e', -0.35); s += `<path d="${bit(9, 2) ? 'M39 51.5q8-3 16.5 3l-.6 1.8q-8-4-15.6-2.6zM81 51.5q-8-3-16.5 3l.6 1.8q8-4 15.6-2.6z' : 'M39.5 53q7-5.5 15.5-1.2l-.4 1.7q-7.5-2.6-14.6 1zM80.5 53q-7-5.5-15.5-1.2l.4 1.7q7.5-2.6 14.6 1z'}" fill="${bc}" stroke="${INK}" stroke-width=".8" stroke-linejoin="round"/>`; }
    }
    // Bouches de héros avec lèvres : mâchoire serrée, rictus en coin, moue sévère, dents serrées.
    if (a.mouth !== 0) {
      const mo = a.grin ? 0 : 1 + bit(13, 2), lip = shade(face, -0.28);
      const low = `<path d="M54.5 80.5q5.5 3.6 11 0" fill="none" stroke="${lip}" stroke-width="3" stroke-linecap="round" opacity=".85"/><path d="M57 82.6h6" stroke="#fff" stroke-width="1" opacity=".4" stroke-linecap="round"/>`;
      s += mo === 0 ? low + S('M52 78q7.5 2.4 15.5-2.4', 'none', 1.8) + S('M66.5 73.6l2.4 2.4', 'none', 1.6)
        : mo === 1 ? low + S('M52.5 78.6q7.5-1.4 15 0', 'none', 1.7) + `<path d="M53 76.6q7-2.6 14 0" fill="none" stroke="${lip}" stroke-width="1.6" opacity=".7"/>`
        : mo === 2 ? low + S('M52.5 79.4q7.5 .6 15-2.2', 'none', 1.7)
        : `<path d="M51.5 76.5h17l-1.5 6h-14z" fill="${lip}" stroke="${INK}" stroke-width="2"/>` + S('M53 77.5h14v3.6H53Z', '#f4efe4', 1.2) + `<path d="M53 79.3h14M56.5 77.5v3.6M60 77.5v3.6M63.5 77.5v3.6" stroke="${INK}" stroke-width=".9" opacity=".7"/>`;
    }
    if (hairC && !helmet) {
      const hp = style === 'spiky' ? 'M34 56L28 30 42 38 42 18 54 32 60 12 66 32 78 18 78 38 92 30 86 56C78 42 42 42 34 56Z'
        : style === 'swept' ? 'M35 60C28 22 94 18 87 52 78 38 58 34 44 46 40 50 37 55 35 60Z'
        : style === 'afro' ? 'M36 50C40 30 80 30 84 50 74 40 46 40 36 50Z'
        : 'M35 56C33 26 87 26 85 56 78 44 68 40 60 43 52 40 42 44 35 56Z';
      s += S(hp, hairF);
      // Mèches et reflet, découpés dans la forme de la chevelure.
      s += shadeIn(uid + 'h', hp, Ln(style === 'spiky' ? 'M40 52l-6-18M49 46l-3-20M60 44V18M71 46l3-20M80 52l6-18' : 'M38 56Q40 36 56 28M46 50Q52 34 70 28M58 44Q68 32 84 40M68 42Q78 40 86 52', shade(hairC, -0.42), 1.4)
        + Ln(style === 'spiky' ? 'M45 42l2-10M56 38l1-12' : 'M44 44Q50 33 63 31', shade(hairC, 0.6), 2.6) + Ln(style === 'spiky' ? 'M52 40l1-6' : 'M50 37Q56 33 62 33', '#fff', 1.2));
      if (style === 'bun') s += `<circle cx="60" cy="24" r="10" fill="${hairF}" stroke="${INK}" stroke-width="4"/>` + Ln('M55 20q3-4 8-3', shade(hairC, 0.55), 2.2) + Ln('M53 26q7 4 14 0', shade(hairC, -0.4), 1.3);
    }
    if (a.third) s += S('M56 42l4-6 4 6-4 5z', a.third, 2);
    if (a.horns) s += S('M40 40L28 12 50 32Z', a.horns) + S('M80 40L92 12 70 32Z', a.horns);
    if (a.mohawk) s += S('M50 34L54 10 60 26 66 8 70 34Z', a.mohawk);
    if (a.hat) s += S('M40 34V10H80V34Z', a.hat) + `<path d="M66 10h14v24H66z" fill="${INK}" opacity=".22"/><path d="M40 27h40v6H40z" fill="${trim}" stroke="${INK}" stroke-width="2"/>` + gloss('M45 14v10') + S('M28 34H92V41H28Z', a.hat);
    if (a.crown) s += S('M38 36V16L49 27 60 10 71 27 82 16V36Z', a.crown) + `<path d="M60 10L71 27 82 16V36H62Z" fill="${INK}" opacity=".18"/><circle cx="49" cy="31" r="2.6" fill="#e8392f" stroke="${INK}" stroke-width="1.5"/><circle cx="60" cy="30" r="3" fill="#2196e8" stroke="${INK}" stroke-width="1.5"/><circle cx="71" cy="31" r="2.6" fill="#6df09a" stroke="${INK}" stroke-width="1.5"/>`;
    if (a.scar) s += S('M71 44L78 72', 'none', 3);
    s += '</g>';
    if (a.headOnly) return { back: s.slice(hb0, hb1), head: s.slice(h0), defs: defs.join('') };
    if (a.rar === 'E' || TOP(a.rar)) s += `<path d="M98 20l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
    if (defs.length) s += '<defs>' + defs.join('') + '</defs>';
  }
  /* Évolution : Éveillé au niveau 25 (halo du type, insigne), Ultime au niveau 50 (rayons dorés, insigne d'or). */
  if (a.evo) {
    const col = a.fc || ((typeof TYPES !== 'undefined' && TYPES[a.ty]) ? TYPES[a.ty].c : '#ffd21f');
    let back = `<circle cx="60" cy="74" r="56" fill="${col}" opacity=".28"/><circle cx="60" cy="74" r="56" fill="none" stroke="${col}" stroke-width="3" stroke-dasharray="2 6"/>`;
    if (a.evo > 1) {
      let rays = '';
      for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, u = t + 0.13; rays += `M60 74L${(60 + 80 * Math.cos(t)).toFixed(1)} ${(74 + 80 * Math.sin(t)).toFixed(1)}L${(60 + 80 * Math.cos(u)).toFixed(1)} ${(74 + 80 * Math.sin(u)).toFixed(1)}Z`; }
      back = `<path d="${rays}" fill="#ffd21f" opacity=".55"/>` + back;
    }
    s = back + s;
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
      { sky: ['#ffe08a', '#ff5a36', '#7a1f2b'], sun: '#fff6c9', far: '#5a1a2e', near: '#1d0b12', win: '#ffd21f' },
      { sky: ['#1a2a1a', '#3f6b3a', '#c8e6a0'], sun: '#f6ffd9', far: '#24401f', near: '#0c180a', win: '#ffd21f' },
      { sky: ['#fdf6e3', '#ffd27f', '#7fd6ff'], sun: '#ffffff', far: '#5a7fb0', near: '#1d2f55', win: '#fff6c9' },
      { sky: ['#0a1e2a', '#1f6f8b', '#99f2e6'], sun: '#eafffb', far: '#0f3f52', near: '#04141b', win: '#ffd21f' },
      { sky: ['#05030f', '#1d0d33', '#8a3ffc'], sun: '#ff4fd8', far: '#2a1050', near: '#080412', win: '#6ef3ff' },
      { sky: ['#2b0f0f', '#8a2a0a', '#ffb300'], sun: '#fff1a8', far: '#4a1a0a', near: '#140604', win: '#ff5a36' },
      { sky: ['#1b1b1b', '#4a4a55', '#c9c9d6'], sun: '#ffffff', far: '#2e2e38', near: '#0e0e12', win: '#ff8a3d' },
      { sky: ['#000000', '#3b0a45', '#ffd21f'], sun: '#ffffff', far: '#1d0524', near: '#050106', win: '#ff4fd8' },
      { sky: ['#060d1c', '#183059', '#d98b2b'], sun: '#fff2d6', far: '#10223f', near: '#040a14', win: '#6ef3ff' },   // 13 : Grande Antenne (mode Charge)
    ][act === 13 ? 12 : (act - 1) % 12];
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
    // adresse courte (blob) plutôt que 50 Ko de texte recopiés dans la page à chaque redessin
    const d = cv.toDataURL('image/jpeg', .82);
    try { const b = atob(d.split(',')[1]), u8 = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i); return (_bg[act] = URL.createObjectURL(new Blob([u8], { type: 'image/jpeg' }))); }
    catch (e) { return (_bg[act] = d); }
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

/* Sons : synthèse WebAudio, aucun fichier.
   Effets + musique → compresseur → volume général ; réverb partagée en envoi. */
const SFX = (function () {
  let ctx = null, dead = false, on = true, musOn = true, woke = false;
  let sfxBus = null, musBus = null, verbIn = null, mDly = null, nbuf = null, cbuf = null, curve = null;
  const OUT = {}, last = {}, MUS_LV = .5;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = l => l[Math.floor(Math.random() * l.length)];

  /* ---------- Chaîne de sortie ---------- */
  // Réverb : réponse impulsionnelle stéréo générée (bruit adouci, -60 dB en 1,6 s)
  function impulse(a) {
    const sr = a.sampleRate, n = Math.floor(sr * 1.8), b = a.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let lp = 0;
      for (let i = 0; i < n; i++) { const x = i / sr; lp += .5 * (Math.random() * 2 - 1 - lp); d[i] = lp * Math.exp(-x * 4.3) * Math.min(1, x / .01); }
    }
    return b;
  }
  // Tampons partagés : bruit blanc, crépitement (impulsions éparses), courbe de saturation
  function shared(a) {
    const sr = a.sampleRate, n = Math.floor(sr * 2);
    nbuf = a.createBuffer(1, n, sr); cbuf = a.createBuffer(1, n, sr);
    const w = nbuf.getChannelData(0), c = cbuf.getChannelData(0);
    for (let i = 0; i < n; i++) w[i] = Math.random() * 2 - 1;
    for (let i = 0; i < n; i++) if (Math.random() < .0016) {
      const v = rnd(.3, 1), L = Math.floor(rnd(20, 140));
      for (let j = 0; j < L && i + j < n; j++) c[i + j] += v * (Math.random() * 2 - 1) * (1 - j / L);
    }
    curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) curve[i] = Math.tanh(2.4 * (i / 511.5 - 1)) / Math.tanh(2.4);
  }
  function build(a) {
    const comp = a.createDynamicsCompressor(), master = a.createGain();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 3.5; comp.attack.value = .003; comp.release.value = .25;
    master.gain.value = .85; comp.connect(master); master.connect(a.destination);
    sfxBus = a.createGain(); sfxBus.connect(comp);
    musBus = a.createGain(); musBus.gain.value = MUS_LV; musBus.connect(comp);
    // réverb : coupe-bas → convolution → retour
    const hp = a.createBiquadFilter(), cv = a.createConvolver(), ret = a.createGain();
    hp.type = 'highpass'; hp.frequency.value = 220; cv.buffer = impulse(a); ret.gain.value = .8;
    hp.connect(cv); cv.connect(ret); ret.connect(comp); verbIn = hp;
    // écho de la musique : chaque répétition plus sombre
    const fb = a.createGain(), lp = a.createBiquadFilter(), dOut = a.createGain();
    mDly = a.createDelay(1); mDly.delayTime.value = .45; fb.gain.value = .3; lp.type = 'lowpass'; lp.frequency.value = 2400; dOut.gain.value = .5;
    mDly.connect(lp); lp.connect(fb); fb.connect(mDly); lp.connect(dOut); dOut.connect(musBus);
    OUT.dry = sfxBus; OUT.wet = verbIn;
    shared(a);
  }
  function ac() {
    if (!on || dead) return null;
    try {
      if (!ctx) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) { dead = true; return null; }
        const c = new A();
        try { build(c); } catch (e) { try { c.close(); } catch (e2) {} throw e; }
        ctx = c;
      }
    } catch (e) { dead = true; return null; }
    if (ctx.state === 'closed') return null;
    if (ctx.state !== 'running' && !document.hidden) { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
    return ctx;
  }

  /* ---------- Briques ---------- */
  // Sortie d'une voix : gain (enveloppe) → panoramique → bus sec, plus envois réverb / écho
  function strip(o) {
    const a = ctx, out = o.out || OUT, g = a.createGain(), ns = [g];
    g.gain.value = 0;
    let end = g;
    if (o.pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); end = p; ns.push(p); }
    end.connect(out.dry);
    if (o.rv && out.wet) send(end, out.wet, o.rv, ns);
    if (o.dl && out.dly) send(end, out.dly, o.dl, ns);
    return { g, ns };
  }
  function send(from, to, v, ns) { const s = ctx.createGain(); s.gain.value = v; from.connect(s); s.connect(to); ns.push(s); }
  // Fin de la source : on débranche tout ce qu'elle utilisait
  function bye(src, ns) { src.onended = () => ns.forEach(n => { try { n.disconnect(); } catch (e) {} }); }
  // Enveloppe ADSR : attaque linéaire, déclin et relâche exponentiels ; rend l'instant de fin
  function adsr(p, t, o, pk) {
    const at = o.a || .005, d = o.d || .1, h = o.h || 0, r = o.r || .08, s = Math.max(.0001, pk * (o.s || 0));
    p.setValueAtTime(.0001, t);
    p.linearRampToValueAtTime(pk, t + at);
    p.exponentialRampToValueAtTime(s, t + at + d);
    if (h) p.setValueAtTime(s, t + at + d + h);
    p.exponentialRampToValueAtTime(.0001, t + at + d + h + r);
    return t + at + d + h + r;
  }
  // Filtre balayé : départ fq, crête fp (option) puis arrivée fq2
  function filt(o, t, ns) {
    const fl = ctx.createBiquadFilter(), fr = fl.frequency, fa = o.fa || .03;
    fl.type = o.ft || 'lowpass'; fl.Q.value = o.q || .7;
    fr.setValueAtTime(o.fq, t);
    if (o.fp) fr.exponentialRampToValueAtTime(o.fp, t + fa);
    if (o.fq2) fr.exponentialRampToValueAtTime(o.fq2, t + Math.max(fa + .01, o.ft2 || .2));
    ns.push(fl); return fl;
  }
  // Voix : oscillateurs désaccordés → filtre → enveloppe (option : vibrato)
  function voice(o) {
    const a = ctx, t = o.t, st = strip(o), det = o.det || [0];
    const end = adsr(st.g.gain, t, o, (o.v || .05) / Math.sqrt(det.length));
    const inp = o.fq ? filt(o, t, st.ns) : st.g;
    if (inp !== st.g) inp.connect(st.g);
    let lg = null, src = null;
    if (o.vib) {
      const l = a.createOscillator(); lg = a.createGain();
      l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg);
      l.start(t); l.stop(end + .05); st.ns.push(l, lg);
    }
    det.forEach(c => {
      src = a.createOscillator(); src.type = o.w || 'sine';
      src.frequency.setValueAtTime(o.f, t);
      if (o.f2) src.frequency.exponentialRampToValueAtTime(o.f2, t + (o.sl || end - t));
      src.detune.value = c; if (lg) lg.connect(src.detune);
      src.connect(inp); src.start(t); src.stop(end + .05); st.ns.push(src);
    });
    bye(src, st.ns);
    return end;
  }
  // Cloche FM : rapport entier = cristal, non entier = métal
  function bell(o) {
    const a = ctx, t = o.t, st = strip(o), dur = o.dur || .5, f = o.f, r = o.ratio || 2, ix = (o.ix || 1) * f * r;
    const c = a.createOscillator(), m = a.createOscillator(), mg = a.createGain(), g = st.g.gain;
    c.frequency.value = f; m.frequency.value = f * r;
    mg.gain.setValueAtTime(ix, t); mg.gain.exponentialRampToValueAtTime(Math.max(1, ix * .08), t + dur);
    m.connect(mg); mg.connect(c.frequency); c.connect(st.g);
    g.setValueAtTime(.0001, t); g.linearRampToValueAtTime(o.v || .05, t + (o.a || .002)); g.exponentialRampToValueAtTime(.0001, t + dur);
    [c, m].forEach(x => { x.start(t); x.stop(t + dur + .05); });
    st.ns.push(c, m, mg); bye(c, st.ns);
  }
  // Souffle : bruit partagé → filtre balayé → enveloppe
  function hiss(o) {
    const a = ctx, t = o.t, dur = o.dur || .2, at = o.a || .004, st = strip(o), src = a.createBufferSource(), g = st.g.gain;
    src.buffer = o.buf || nbuf; src.loop = true;
    const fl = filt({ ft: o.ft || 'bandpass', fq: o.f || 1000, fp: o.fp, fa: o.fa, fq2: o.f2, ft2: dur, q: o.q || 1 }, t, st.ns);
    src.connect(fl); fl.connect(st.g);
    g.setValueAtTime(.0001, t); g.linearRampToValueAtTime(o.v || .1, t + at); g.exponentialRampToValueAtTime(.0001, t + Math.max(at + .01, dur));
    src.start(t, Math.random() * 1.5); src.stop(t + dur + .03);
    st.ns.push(src); bye(src, st.ns);
  }
  // Grosse caisse : sinus saturé dont la hauteur chute, plus un petit clic
  function kick(o) {
    const a = ctx, t = o.t, dur = o.dur || .35, v = o.v || .4, st = strip(o), s = a.createOscillator(), sh = a.createWaveShaper(), g = st.g.gain;
    s.frequency.setValueAtTime(o.f || 150, t); s.frequency.exponentialRampToValueAtTime(o.f2 || 45, t + (o.sl || .09));
    sh.curve = curve; s.connect(sh); sh.connect(st.g);
    g.setValueAtTime(.0001, t); g.linearRampToValueAtTime(v, t + .003); g.exponentialRampToValueAtTime(.0001, t + dur);
    s.start(t); s.stop(t + dur + .03); st.ns.push(s, sh); bye(s, st.ns);
    if (o.click !== 0) hiss({ t, dur: .015, ft: 'highpass', f: 3000, v: v * .25, out: o.out, pan: o.pan });
  }
  // Caisse claire : bruit filtré + corps accordé
  function snare(o) {
    const v = o.v || .12, b = { out: o.out, pan: o.pan };
    hiss(Object.assign({ t: o.t, dur: .16, ft: 'highpass', f: 1400, q: .7, v, rv: o.rv }, b));
    hiss(Object.assign({ t: o.t, dur: .07, ft: 'bandpass', f: 3500, q: 1.2, v: v * .5 }, b));
    voice(Object.assign({ t: o.t, f: 210, f2: 150, sl: .06, w: 'triangle', a: .001, d: .08, v: v * .7 }, b));
  }
  // Claquement de mains : trois éclats rapprochés
  function clap(o) { [0, .011, .022].forEach((dt, i) => hiss({ t: o.t + dt, dur: i === 2 ? .14 : .02, ft: 'bandpass', f: 1300, q: 1.6, v: o.v, rv: o.rv, out: o.out, pan: o.pan })); }
  function hat(o) { hiss({ t: o.t, dur: o.dur || .04, ft: 'highpass', f: 7000, q: .8, v: o.v || .03, pan: o.pan, out: o.out }); }
  // Cuivres : scies désaccordées, le filtre s'ouvre à l'attaque
  function brass(o) { return voice(Object.assign({ w: 'sawtooth', det: [-9, 0, 9], a: .03, d: .25, s: .65, r: .3, fq: 500, fp: 3000, fa: .05, fq2: 1300, ft2: .35, q: 1.2 }, o)); }

  /* ---------- Effets ---------- */
  const S = {
    // Carte : froissement léger + pichenette
    card: t => {
      const p = rnd(-.2, .2);
      hiss({ t, dur: .13, a: .035, ft: 'bandpass', f: 1100, f2: 3800, q: .9, v: .085, pan: p });
      hiss({ t: t + .085, dur: .035, ft: 'highpass', f: 4500, v: .05, pan: p });
      voice({ t: t + .085, f: 540, f2: 380, sl: .04, w: 'triangle', a: .002, d: .05, v: .035, pan: p });
    },
    // Pioche : glissement rapide
    draw: t => {
      hiss({ t, dur: .1, a: .03, ft: 'bandpass', f: 2600, f2: 1400, q: 1.3, v: .05, pan: rnd(-.3, .3) });
      hiss({ t: t + .07, dur: .02, ft: 'highpass', f: 6000, v: .02 });
    },
    // Clic d'interface : discret, très court
    click: t => {
      voice({ t, f: 1900, f2: 1300, sl: .02, a: .001, d: .025, v: .04 });
      hiss({ t, dur: .012, ft: 'highpass', f: 6500, v: .018 });
    },
    // Coup : impact sourd + claquement
    hit: t => {
      const p = rnd(-.15, .15);
      kick({ t, f: 160, f2: 48, dur: .24, v: .45, pan: p });
      hiss({ t, dur: .13, ft: 'bandpass', f: 2200, f2: 500, q: .8, v: .22, pan: p, rv: .12 });
      voice({ t, f: 240, f2: 95, sl: .08, w: 'triangle', a: .001, d: .1, v: .1, pan: p });
    },
    // Blessure : plus lourd, plus grave
    hurt: t => {
      kick({ t, f: 120, f2: 38, dur: .34, v: .5 });
      hiss({ t, dur: .26, ft: 'lowpass', f: 2600, f2: 260, v: .26, rv: .15 });
      voice({ t, f: 170, f2: 72, w: 'sawtooth', det: [-18, 18], fq: 900, fq2: 300, a: .002, d: .22, v: .08 });
    },
    // Électricité : crépitement + arc
    zap: t => {
      hiss({ t, dur: .18, buf: cbuf, ft: 'highpass', f: 2200, v: .16, pan: rnd(-.3, .3) });
      voice({ t, f: 1700, f2: 220, sl: .13, w: 'sawtooth', det: [-14, 14], fq: 5000, fq2: 1200, ft2: .14, q: 2, a: .002, d: .14, v: .06 });
      voice({ t, f: 95, w: 'square', ft: 'bandpass', fq: 1800, q: 3, a: .002, d: .1, v: .04 });
    },
    // Parade : cliquetis métallique
    block: t => {
      bell({ t, f: 540, ratio: 2.76, ix: 3, dur: .42, v: .11, rv: .2 });
      bell({ t, f: 1290, ratio: 1.41, ix: 1.6, dur: .22, v: .05, pan: .2 });
      hiss({ t, dur: .05, ft: 'bandpass', f: 3200, q: 3, v: .12 });
      kick({ t, f: 220, f2: 100, dur: .09, v: .16, click: 0 });
    },
    // Bonus : scintillement qui monte
    buff: t => {
      [660, 880, 1100, 1320].forEach((f, i) => bell({ t: t + i * .05, f, ix: .6, dur: .4, v: .045, pan: i % 2 ? .3 : -.3, rv: .35 }));
      voice({ t, f: 440, f2: 880, sl: .3, w: 'sawtooth', det: [-8, 8], fq: 1200, fq2: 4000, ft2: .3, a: .08, d: .25, v: .045, rv: .3 });
      hiss({ t, dur: .38, a: .15, ft: 'highpass', f: 5000, f2: 9000, v: .03 });
    },
    // Malus : souffle sombre qui retombe
    debuff: t => {
      hiss({ t, dur: .45, a: .05, ft: 'bandpass', f: 1400, f2: 250, q: 1.5, v: .12, rv: .25 });
      voice({ t, f: 300, f2: 110, w: 'sawtooth', det: [-15, 0, 15], fq: 900, fq2: 250, ft2: .4, a: .02, d: .38, v: .065 });
      voice({ t, f: 110, f2: 55, a: .01, d: .35, v: .1 });
    },
    // Pièce : tintement brillant
    coin: t => {
      bell({ t, f: 1976, ix: .8, dur: .14, v: .06, pan: .15 });
      bell({ t: t + .07, f: 2637, ix: .8, dur: .5, v: .07, pan: .15, rv: .3 });
      hiss({ t: t + .07, dur: .1, ft: 'highpass', f: 8000, v: .02 });
    },
    // Refus : deux notes feutrées qui descendent
    nope: t => [[233, 0], [196, .1]].forEach(([f, dt]) => voice({ t: t + dt, f, w: 'triangle', det: [-6, 6], fq: 700, q: .8, a: .005, d: .1, v: .08 })),
    // Coup spécial : montée cinématique + déflagration
    ult: t => {
      hiss({ t, dur: .55, a: .5, ft: 'bandpass', f: 300, f2: 4200, q: 2, v: .11 });
      voice({ t, f: 110, f2: 440, sl: .5, w: 'sawtooth', det: [-20, -7, 7, 20], fq: 400, fq2: 3200, ft2: .5, a: .45, d: .08, v: .07 });
      const b = t + .5;
      kick({ t: b, f: 120, f2: 34, sl: .14, dur: .9, v: .6, rv: .2 });
      hiss({ t: b, dur: 1.1, ft: 'lowpass', f: 4000, f2: 180, v: .3, rv: .4 });
      [110, 165, 220].forEach((f, i) => brass({ t: b, f, a: .01, d: .3, s: .5, r: .45, v: .055, pan: (i - 1) * .3, rv: .35 }));
      bell({ t: b + .02, f: 1320, dur: 1, v: .04, rv: .5 });
    },
    // Victoire : courte fanfare de cuivres, accord majeur
    win: t => {
      [[392, 0], [523, .13], [659, .26]].forEach(([f, dt]) => brass({ t: t + dt, f, d: .1, s: .5, r: .12, v: .07, rv: .25 }));
      const c = t + .4;
      [523, 659, 784, 1047].forEach((f, i) => brass({ t: c, f, d: .3, s: .7, h: .5, r: .6, v: .055, pan: [-.3, -.1, .1, .3][i], rv: .35 }));
      voice({ t: c, f: 131, a: .01, d: .3, s: .6, h: .5, r: .5, v: .12 });
      kick({ t: c, f: 110, f2: 50, dur: .5, v: .35, rv: .2 });
      hiss({ t: c, dur: 1.4, ft: 'highpass', f: 6000, v: .045, rv: .3 });
    },
    // Défaite : accords sombres qui descendent
    lose: t => [[220, 262, 330], [196, 247, 294], [175, 208, 262]].forEach((ch, i) => {
      const z = i === 2, e = { t: t + i * .45, a: .05, d: .3, s: .6, h: z ? .5 : .15, r: z ? .9 : .3 };
      ch.forEach((f, j) => voice(Object.assign({ f, w: 'sawtooth', det: [-7, 7], fq: 1300, fq2: 450, ft2: .6, v: .045, pan: (j - 1) * .25, rv: .4 }, e)));
      voice(Object.assign({ f: ch[0] / 2, v: .09 }, e));
    }),

    /* Thèmes des pouvoirs */
    // Foudre : claquement + grondement
    th_bolt: t => {
      hiss({ t, dur: .14, buf: cbuf, ft: 'highpass', f: 1500, v: .26 });
      hiss({ t, dur: .08, ft: 'highpass', f: 3000, v: .2 });
      voice({ t, f: 3000, f2: 150, sl: .1, w: 'sawtooth', det: [-30, 30], fq: 8000, fq2: 2000, ft2: .1, a: .001, d: .1, v: .05 });
      hiss({ t: t + .04, dur: 1.1, a: .06, ft: 'lowpass', f: 420, f2: 70, q: .8, v: .26, rv: .3 });
      voice({ t: t + .03, f: 58, f2: 36, a: .02, d: .6, v: .16 });
    },
    // Feu : souffle + crépitement
    th_fire: t => {
      hiss({ t, dur: .55, a: .18, ft: 'bandpass', f: 400, fp: 1800, fa: .25, f2: 700, q: .8, v: .15, rv: .2 });
      hiss({ t: t + .05, dur: .65, buf: cbuf, ft: 'bandpass', f: 2600, q: .6, v: .12, pan: rnd(-.3, .3) });
      hiss({ t, dur: .5, a: .1, ft: 'lowpass', f: 320, v: .12 });
    },
    // Glace : carillon cristallin + souffle givré
    th_ice: t => {
      [2093, 2637, 3136, 4186].forEach((f, i) => bell({ t: t + i * .045, f, ratio: 3, ix: 1.2, dur: .7, v: .04, pan: -.45 + i * .3, rv: .5 }));
      hiss({ t, dur: .65, a: .12, ft: 'highpass', f: 6000, f2: 9500, v: .05, rv: .3 });
      hiss({ t, dur: .03, ft: 'bandpass', f: 4200, q: 4, v: .1 });
    },
    // Psy : sons ondulants, déphasés
    th_psy: t => {
      voice({ t, f: 440, f2: 660, sl: .5, w: 'triangle', det: [-25, 25], vib: [7, 60], fq: 1800, a: .1, d: .3, s: .6, h: .1, r: .3, v: .07, pan: -.25, rv: .45 });
      voice({ t: t + .05, f: 660, f2: 990, sl: .5, vib: [5.3, 80], a: .12, d: .3, s: .5, h: .1, r: .3, v: .045, pan: .25, rv: .5 });
      hiss({ t, dur: .55, a: .2, ft: 'bandpass', f: 800, f2: 2400, q: 6, v: .05 });
    },
    // Cyber : bips numériques filtrés
    th_cyber: t => {
      const sc = [988, 1175, 1319, 1568, 1760, 2093];
      for (let i = 0; i < 6; i++) voice({ t: t + i * .045, f: pick(sc), w: 'square', fq: 2200, q: 2, a: .001, d: .035, v: .045, pan: i % 2 ? .35 : -.35, rv: .15 });
      hiss({ t: t + .1, dur: .03, ft: 'bandpass', f: 3000, q: 8, v: .06 });
      hiss({ t: t + .2, dur: .02, ft: 'bandpass', f: 5000, q: 8, v: .05 });
    },
    // Acier : lourd fracas métallique
    th_steel: t => {
      bell({ t, f: 180, ratio: 2.41, ix: 5, dur: 1.1, v: .14, rv: .3 });
      bell({ t, f: 415, ratio: 1.73, ix: 3, dur: .6, v: .08, pan: .2 });
      kick({ t, f: 140, f2: 50, dur: .3, v: .35 });
      hiss({ t, dur: .08, ft: 'bandpass', f: 2500, q: 2, v: .18 });
    },
    // Bouclier : bourdon d'énergie + tintement
    th_shield: t => {
      voice({ t, f: 110, w: 'sawtooth', det: [-10, 10], vib: [9, 15], fq: 400, fp: 900, fa: .15, fq2: 500, ft2: .5, q: 3, a: .08, d: .2, s: .5, h: .15, r: .25, v: .08 });
      voice({ t, f: 220, a: .08, d: .2, s: .5, h: .15, r: .25, v: .05 });
      bell({ t: t + .06, f: 1760, ix: .8, dur: .55, v: .06, rv: .45 });
    },
    // Sacré : chœur qui enfle + cloche
    th_holy: t => {
      [523, 659, 784].forEach((f, i) => voice({ t, f, w: 'sawtooth', det: [-12, -4, 4, 12], vib: [5, 8], fq: 1400, q: 1, a: .25, d: .2, s: .8, h: .3, r: .5, v: .035, pan: (i - 1) * .35, rv: .6 }));
      bell({ t: t + .2, f: 1047, ix: 1.5, dur: 1.4, v: .07, rv: .6 });
    },
    // Bête : grondement + double griffure
    th_beast: t => {
      voice({ t, f: 70, f2: 58, w: 'sawtooth', det: [-20, 20], vib: [24, 40], fq: 520, fq2: 300, ft2: .4, q: 4, a: .05, d: .3, s: .5, h: .1, r: .2, v: .13 });
      hiss({ t, dur: .45, a: .06, ft: 'lowpass', f: 650, q: 3, v: .12 });
      [.25, .33].forEach((dt, i) => hiss({ t: t + dt, dur: .12, a: .02, ft: 'bandpass', f: 2000, f2: 6000, q: 1.5, v: .12, pan: i ? .3 : -.3 }));
    },
    // Explosion
    th_blast: t => {
      kick({ t, f: 110, f2: 30, sl: .2, dur: 1, v: .65 });
      hiss({ t, dur: 1.4, ft: 'lowpass', f: 4000, f2: 150, v: .38, rv: .35 });
      hiss({ t: t + .05, dur: .6, buf: cbuf, ft: 'bandpass', f: 1200, q: .7, v: .1 });
      voice({ t, f: 50, f2: 30, a: .005, d: 1, v: .22 });
    },
    // Rayon : balayage laser
    th_beam: t => {
      voice({ t, f: 2400, f2: 300, sl: .35, w: 'sawtooth', det: [-15, 15], fq: 6000, fq2: 1500, ft2: .35, q: 3, a: .005, d: .35, v: .055 });
      voice({ t, f: 1200, f2: 150, sl: .35, vib: [30, 30], a: .005, d: .35, v: .05 });
      hiss({ t, dur: .3, ft: 'bandpass', f: 3000, f2: 800, q: 3, v: .05 });
    },
    // Soin : étincelles douces qui montent
    th_heal: t => {
      [784, 988, 1175, 1568].forEach((f, i) => bell({ t: t + i * .07, f, ix: .5, dur: .55, v: .04, pan: -.3 + i * .2, rv: .5 }));
      voice({ t, f: 392, w: 'triangle', a: .15, d: .3, s: .5, r: .3, v: .04, rv: .3 });
      hiss({ t, dur: .5, a: .2, ft: 'highpass', f: 7000, v: .02 });
    },
    // Fumée : bouffée d'air
    th_smoke: t => {
      hiss({ t, dur: .5, a: .04, ft: 'lowpass', f: 1200, f2: 300, q: .5, v: .14, rv: .3 });
      hiss({ t, dur: .35, a: .03, ft: 'bandpass', f: 600, q: .8, v: .06 });
    },
    // Pluie de pièces
    th_coins: t => {
      const sc = [2093, 2349, 2637, 2794, 3136];
      for (let i = 0; i < 7; i++) bell({ t: t + i * .055 + rnd(0, .02), f: pick(sc), ix: .7, dur: .25, v: .04, pan: rnd(-.6, .6), rv: .25 });
    },
    // Lame : sifflement + reflet métallique
    th_slash: t => {
      hiss({ t, dur: .16, a: .05, ft: 'bandpass', f: 1500, f2: 6000, q: 2, v: .14, pan: rnd(-.3, .3) });
      bell({ t: t + .1, f: 3500, ratio: 1.5, ix: .5, dur: .25, v: .025 });
    },
    // Visée : bips de verrouillage, doux
    th_target: t => [[1320, 0, .05], [1320, .09, .05], [1760, .18, .14]].forEach(([f, dt, d]) => voice({ t: t + dt, f, a: .002, d, v: .045, rv: .15 })),

    /* Accumulateur, énergie, plateau */
    // L'accumulateur se charge : bourdon électrique qui monte
    charge: t => {
      voice({ t, f: 80, f2: 220, sl: .5, w: 'sawtooth', det: [-10, 10], vib: [14, 25], fq: 300, fq2: 2000, ft2: .5, q: 6, a: .4, d: .1, s: .6, r: .15, v: .07 });
      hiss({ t, dur: .5, a: .3, buf: cbuf, ft: 'highpass', f: 3000, v: .04 });
      bell({ t: t + .45, f: 1320, ix: .8, dur: .3, v: .04, rv: .3 });
    },
    // L'accumulateur se vide : bourdon qui retombe
    drain: t => {
      voice({ t, f: 220, f2: 70, w: 'sawtooth', det: [-10, 10], vib: [11, 30], fq: 1800, fq2: 250, ft2: .45, q: 5, a: .03, d: .4, r: .15, v: .07 });
      hiss({ t, dur: .45, ft: 'bandpass', f: 1500, f2: 300, q: 1.2, v: .04 });
    },
    // Énergie gagnée : éclair bref vers le haut
    energy: t => {
      voice({ t, f: 400, f2: 1800, sl: .12, w: 'sawtooth', det: [-12, 12], fq: 1500, fq2: 6000, ft2: .12, a: .003, d: .14, v: .05 });
      bell({ t: t + .08, f: 1760, dur: .3, v: .05, rv: .3 });
      hiss({ t, dur: .08, buf: cbuf, ft: 'highpass', f: 4000, v: .05 });
    },
    // Un héros arrive sur le plateau : souffle puis choc
    land: t => {
      hiss({ t, dur: .18, a: .12, ft: 'bandpass', f: 600, f2: 2000, q: .8, v: .08 });
      kick({ t: t + .14, f: 120, f2: 45, dur: .3, v: .4 });
      hiss({ t: t + .14, dur: .18, ft: 'lowpass', f: 900, f2: 200, v: .12, rv: .15 });
    },
    // Carte révélée : retournement + étincelles
    reveal: t => {
      hiss({ t, dur: .08, a: .02, ft: 'bandpass', f: 2000, f2: 4000, v: .08 });
      [1568, 2093, 2637].forEach((f, i) => bell({ t: t + .06 + i * .04, f, ix: .6, dur: .4, v: .035, pan: (i - 1) * .3, rv: .45 }));
    },
  };

  /* ---------- Musique : ré mineur, nappe + basse + arpège (+ batterie en partie) ---------- */
  const MOODS = { menu: { bpm: 84, lp: 700, drums: 0 }, battle: { bpm: 100, lp: 950, drums: 1 } };
  // Accords : [demi-tons depuis ré, mineur ?]
  const Dm = [0, 1], Gm = [5, 1], Bb = [8, 0], C = [10, 0], F = [3, 0], A = [7, 0];
  const PROGS = {
    menu: [[Dm, Bb, F, C, Dm, Bb, Gm, A], [Dm, F, C, Bb, Dm, F, Gm, A], [Bb, F, C, Dm, Bb, F, Gm, A]],
    battle: [[Dm, Bb, F, C, Dm, Bb, Gm, A], [Dm, C, Bb, A, Dm, F, Gm, A], [Dm, Bb, C, Dm, Gm, Bb, C, A], [Dm, Gm, Bb, C, Dm, Gm, Bb, A]],
  };
  const ARPS = [[0, 1, 2, 3, 2, 1, 0, 1], [0, 2, 3, 4, 3, 2, 4, 5], [0, 1, 2, 4, 1, 2, 3, 5], [3, 2, 1, 2, 4, 3, 2, 3], [0, 2, 1, 3, 2, 4, 3, 5]];
  const ARW = [[62, 79], [57, 74], [64, 83]];
  const KICKS = [[0, 8], [0, 7, 8], [0, 8, 10], [0, 3, 8], [0, 6, 8, 11]];
  const BASS = [[0, 2, 4, 6, 8, 10, 12, 14], [0, 3, 6, 8, 11, 14], [0, 2, 3, 6, 8, 10, 11, 14]];
  const MOTIF = [[0, 3, 0], [3, 1, 0], [4, 4, 1], [8, 7, 2]];   // [pas, durée, note de l'accord]
  const M = { want: 'menu', mood: null, L: null, step: 0, next: 0, timer: 0, loop: 0, prog: null };
  // Notes de l'accord comprises entre lo et hi (midi)
  function win(c, lo, hi) {
    const p = [c[0], c[0] + (c[1] ? 3 : 4), c[0] + 7].map(x => x % 12), r = [];
    for (let n = lo; n <= hi; n++) if (p.includes((n + 10) % 12)) r.push(n);
    return r;
  }
  // Couche d'une ambiance : sorties sèche, réverb et écho, fondues ensemble
  function layer(a) {
    const L = { dry: a.createGain(), wet: a.createGain(), dly: a.createGain() };
    L.dry.connect(musBus); L.wet.connect(verbIn); L.dly.connect(mDly);
    [L.dry, L.wet, L.dly].forEach(g => { g.gain.value = 0; });
    return L;
  }
  function fade(L, to, sec) {
    const t = ctx.currentTime;
    [[L.dry, 1], [L.wet, MUS_LV], [L.dly, 1]].forEach(([g, k]) => { const p = g.gain; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(to * k, t + sec); });
  }
  // Ce qui doit jouer : rien si son ou musique coupés, page cachée, ou avant le premier geste
  function sync() {
    const want = on && musOn && woke && !document.hidden ? M.want : null;
    if (want === M.mood || (want ? !ac() : !ctx)) return;
    try {
      if (M.L) { const old = M.L; fade(old, 0, want ? 1.2 : .6); setTimeout(() => [old.dry, old.wet, old.dly].forEach(g => { try { g.disconnect(); } catch (e) {} }), 2500); M.L = null; }
      M.mood = want;
      if (!want) { clearInterval(M.timer); M.timer = 0; return; }
      M.L = layer(ctx); fade(M.L, 1, 1.5);
      M.step = 0; M.loop = 0; M.next = ctx.currentTime + .1;
      mDly.delayTime.setValueAtTime(45 / MOODS[want].bpm, ctx.currentTime);   // croche pointée
      if (!M.timer) M.timer = setInterval(tick, 25);
    } catch (e) {}
  }
  // Planificateur : programme les doubles-croches ~0,12 s à l'avance
  function tick() {
    const a = ctx; if (!a || !M.mood || !M.L) return;
    const md = MOODS[M.mood], sp = 15 / md.bpm;
    if (M.next < a.currentTime - .2) M.next = a.currentTime + .05;   // gros retard : on repart sans rattraper
    while (M.next < a.currentTime + .12) { try { seq(md, M.step, M.next, sp); } catch (e) {} M.next += sp; M.step++; }
  }
  // Nouvelle boucle de 8 mesures : grille, arpège, rythmes tirés au sort
  function newLoop(md) {
    const ps = PROGS[M.mood]; let p;
    do p = pick(ps); while (p === M.prog && ps.length > 1);
    M.prog = p; M.arp = pick(ARPS); M.aw = pick(ARW); M.kick = pick(KICKS); M.bass = pick(BASS);
    M.lp = md.lp * rnd(.8, 1.25); M.lead = Math.random() < .6; M.clap = Math.random() < .5; M.loop++;
  }
  // Nappe chaude : scies désaccordées → passe-bas commun, attaque lente
  function pad(c, t, len) {
    const a = ctx, st = strip({ out: M.L, rv: .55 }), fl = a.createBiquadFilter(), ns = st.ns;
    fl.type = 'lowpass'; fl.Q.value = .6;
    fl.frequency.setValueAtTime(M.lp * .7, t); fl.frequency.linearRampToValueAtTime(M.lp, t + len * .5); fl.frequency.linearRampToValueAtTime(M.lp * .8, t + len);
    fl.connect(st.g); ns.push(fl);
    const end = adsr(st.g.gain, t, { a: .5, d: .4, s: .75, h: Math.max(.1, len - .9), r: .9 }, .04);
    let src = null;
    win(c, 53, 67).slice(0, 4).forEach(m => [-9, 9].forEach(dc => {
      src = a.createOscillator(); src.type = 'sawtooth'; src.frequency.value = mtof(m); src.detune.value = dc + rnd(-3, 3);
      src.connect(fl); src.start(t); src.stop(end + .05); ns.push(src);
    }));
    if (src) bye(src, ns);
  }
  // Basse : sinus + scie filtrée (pour qu'elle s'entende sur téléphone)
  function bass(m, t, len, v) {
    const h = Math.max(0, len - .2), f = mtof(m);
    voice({ t, f, a: .01, d: .12, s: .7, h, r: .12, v, out: M.L });
    voice({ t, f, w: 'sawtooth', det: [-6, 6], fq: 520, fq2: 220, ft2: .25, q: 2, a: .005, d: .15, s: .5, h, r: .1, v: v * .5, out: M.L });
  }
  // Une double-croche de musique
  function seq(md, n, t, sp) {
    const s = n % 16, bar = (n >> 4) % 8, out = M.L, bat = md.drums;
    if (!s && !bar) newLoop(md);
    const c = M.prog[bar], root = 38 + c[0] % 12;
    if (!s) pad(c, t, sp * 16);
    // basse : pulsée en partie, tenue au menu
    if (bat) { if (M.bass.includes(s)) bass(root + (s === 6 && bar % 2 ? 12 : s === 14 && Math.random() < .4 ? 7 : 0), t, sp * 1.5, .075); }
    else if (!s) bass(root, t, sp * 15, .065);
    // arpège filtré : doubles-croches en partie (sauf début de boucle impaire), croches au menu
    const dense = bat && (bar >= 4 || M.loop % 2 === 0);
    if ((dense || s % 2 === 0) && Math.random() > (bat ? .12 : .2)) {
      const ar = win(c, M.aw[0], M.aw[1]), i = dense ? s % 8 : (s >> 1) % 8;
      voice({ t, f: mtof(ar[M.arp[i] % ar.length]), w: bat ? 'square' : 'triangle', fq: bat ? 2600 : 3000, fq2: 700, ft2: .15, q: 1.4, a: .004, d: sp * 2,
        v: (s % 4 ? 1 : 1.35) * (bat ? .026 : .03), pan: (dense ? s : s >> 1) % 2 ? .3 : -.3, rv: .25, dl: .4, out });
    }
    // mélodie : cloches éparses au menu, motif de cuivres héroïque en partie
    if (M.lead && !bat && (s === 0 || s === 6 || s === 10) && Math.random() < .45) bell({ t, f: mtof(pick(win(c, 74, 86))), ix: .9, dur: 1.4, v: .03, pan: rnd(-.4, .4), rv: .6, dl: .4, out });
    if (M.lead && bat && (bar === 0 || bar === 4)) {
      const k = MOTIF.find(x => x[0] === s);
      if (k) { const nt = win(c, 62, 76); brass({ t, f: mtof(nt[Math.min(k[2], nt.length - 1)]), det: [-7, 7], fp: 1800, fq2: 900, d: .1, s: .7, h: Math.max(0, k[1] * sp - .2), r: .2, v: .03, rv: .35, dl: .15, out }); }
    }
    // batterie : seulement en partie, et pas pendant l'intro (2 premières mesures)
    if (bat && !(M.loop === 1 && bar < 2)) {
      if (M.kick.includes(s)) kick({ t, f: 130, f2: 46, dur: .3, v: .3, out });
      if (s === 4 || s === 12) { snare({ t, v: .085, rv: .18, out }); if (s === 12 && M.clap) clap({ t, v: .05, rv: .2, out }); }
      if (bar === 7 && s >= 13) snare({ t, v: .035 + (s - 13) * .02, out });   // petit roulement avant la boucle
      if (s % 2 === 0) hat({ t, v: s % 4 ? .022 : .014, pan: .25, out });
      else if (Math.random() < .25) hat({ t, v: .009, pan: .25, out });
      if (s === 14 && bar % 2) hat({ t, dur: .22, v: .016, pan: .25, out });
      if (!s && !bar && M.loop > 1) hiss({ t, dur: 1.6, ft: 'highpass', f: 5500, v: .03, rv: .3, out });   // cymbale en tête de boucle
    } else if (!bat && M.loop > 1 && s % 4 === 2) hat({ t, v: .008, dur: .05, out });   // menu : léger shaker
  }

  // Page cachée : musique en pause, contexte suspendu ; reprise au retour
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    try {
      if (document.hidden) {
        sync();
        setTimeout(() => { try { if (document.hidden && ctx.state === 'running') ctx.suspend().catch(() => {}); } catch (e) {} }, 800);
      } else { if (woke) ac(); sync(); }
    } catch (e) {}
  });

  /* v281 (demande de l'utilisateur) : de vrais sons enregistrés (son/<clé>.mp3), chargés au premier besoin ; tant qu'un son
     n'est pas prêt, le son fabriqué le remplace. Le silence du début est sauté, la fin coupée en fondu. */
  const SMP_K = 'card click draw hit hurt block buff debuff nope ult win lose charge drain energy reveal th_bolt th_fire th_ice th_psy th_cyber th_steel th_shield th_holy th_beast th_blast th_beam th_heal zap thunder whoosh chime boom crack growl glitch sizzle clang heal spring wind swish thud laser bubble howl choir ice gulp buzz coin magic horn tick crunch roar fire firework screech cackle warble whistle groan jingle slash crackle saw chain shatter psywave flame spike digital disc holy starfall bite'.split(' ');   // v301 (demande de l'utilisateur) : bruitages ElevenLabs, son/<clé>.mp3 ; le son fabriqué reste en secours
  const SMP = {}, SMP_OFF = {}, SMP_LEN = {}, SMP_VOL = { click: .5, card: .7, draw: .7, tick: .6 }, ALIAS = {};
  function smpLoad(k) {
    if (SMP[k] || SMP_K.indexOf(k) < 0 || !ctx) return; SMP[k] = 1;
    fetch('son/' + k + '.mp3?v=4').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, ko) => ctx.decodeAudioData(b, ok, ko)))
      .then(buf => { const d = buf.getChannelData(0); let i = 0, pk = 0; for (let j = 0; j < d.length; j++) pk = Math.max(pk, Math.abs(d[j])); while (i < d.length && Math.abs(d[i]) < pk * .06) i++; SMP[k] = { buf, off: Math.max(i / buf.sampleRate, SMP_OFF[k] || 0), pk }; })
      .catch(() => { SMP[k] = 2; });
  }
  function smpPlay(k, t) {
    const s = SMP[k]; if (!s || !s.buf) return false;
    const a = ctx, src = a.createBufferSource(), g = a.createGain(), L = Math.min(SMP_LEN[k] || 9, s.buf.duration - s.off), v = (SMP_VOL[k] || .9) * Math.min(2.5, .7 / Math.max(.05, s.pk));
    src.buffer = s.buf; src.playbackRate.value = rnd(.95, 1.05);
    g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + L * .6); g.gain.linearRampToValueAtTime(0, t + L);
    src.connect(g); g.connect(sfxBus); src.start(t, s.off, L + .05); bye(src, [src, g]); return true;
  }
  return {
    get on() { return on; },
    set on(v) { on = !!v; sync(); },
    get musicOn() { return musOn; },
    set musicOn(v) { musOn = !!v; sync(); },
    wake() { woke = true; if (ac()) sync(); ['card', 'draw', 'buff', 'coin', 'nope', 'ult'].forEach(smpLoad); setTimeout(() => SMP_K.forEach(smpLoad), 1500); },   // v298 : tous les sons sont prêts avant d'en avoir besoin
    play(name, delayMs) {
      if (!on) return;
      const f = S[name], sk0 = ALIAS[name] || name, a = (f || SMP_K.indexOf(sk0) >= 0) && ac(); if (!a) return;   // v298 : un son enregistré sans équivalent synthétisé joue aussi
      try {
        const t = a.currentTime + .005 + (delayMs || 0) / 1000;
        if (Math.abs(t - (last[name] || -1)) < .03) return;   // même son au même instant : un seul
        last[name] = t; const sk = ALIAS[name] || name; smpLoad(sk); if (!smpPlay(sk, t) && f) f(t);
      } catch (e) {}
    },
    // v263 : déclare un son de plus, fabriqué avec les briques ci-dessus (sons propres aux héros)
    def(name, mk, key) { if (key) ALIAS[name] = key; if (!S[name]) S[name] = t => mk({ voice, bell, hiss, kick, snare, clap, hat, brass, rnd, pick, cbuf, nbuf }, t); },
    // Ambiance : 'menu', 'battle' ou null (arrêt en fondu) ; même ambiance = rien ne change
    music(mood) { M.want = MOODS[mood] ? mood : null; sync(); },
  };
})();
const figureOld = figure;   // premier moteur de dessin, réutilisé par art2.js
