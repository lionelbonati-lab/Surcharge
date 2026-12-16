'use strict';
/* ============ Dessin des héros, version 2 ============
   Humains : vrai buste (torse, cou, bras, mains) et une posture propre à chaque héros.
   Bêtes : de vrais animaux selon l'espèce (loup, ours, félin, rapace, lézard, yéti, mammouth, poisson, scorpion, golem).
   Les drones, robots et l'Entropie gardent le dessin d'origine. */
const figureV1 = figureOld;

/* Espèce de chaque bête, d'après l'identifiant de la carte ou du méchant. */
const SPECIES = {
  louveteau: 'wolf', loupgris: 'wolf', alpha: 'wolf', fenrir: 'wolf', chacal: 'wolf', hyene: 'hyena', louvegarou: 'wolf',
  ours: 'bear', yeti: 'ape', tigredents: 'cat', chimere: 'lion', faucon: 'bird', salamandre: 'lizard', braise: 'lizard',
  cameleon: 'lizard', xeno: 'lizard', mammouth: 'mammoth', poisson: 'fish', scorpion: 'scorpion', golem: 'golem',
};
/* Postures possibles selon le rôle : cogneur, tireur, soutien, gardien. */
const POSES = { C: ['punch', 'fistup', 'guard', 'punch'], T: ['aim', 'cast', 'punch', 'aim'], S: ['cast', 'temple', 'channel', 'fistup'], G: ['cross', 'punch', 'guard', 'hips'] };

/* Palettes des Variantes (finition rare) : chaque héros a la sienne, fixe. Les filtres sont dans style.css (.fig.alt-N). */
const ALT_PAL = ['Or', 'Argent', 'Nuit', 'Jade', 'Braise', 'Cosmos', 'Givre'];
const altIdx = id => { let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % ALT_PAL.length; };
/* Image à utiliser pour un héros sur une carte : détourée si on l'a (le fond de rareté est alors dessiné par la carte). */
function illusPick(a) {
  // Chefs de faction et méchants : image détourée illus/chef-<clé>.png.
  if (a.chef && !a.vector && typeof ILLUS_CHEF !== 'undefined' && ILLUS_CHEF[a.chef]) return { src: ILLUS_CHEF[a.chef], cut: 1 };
  if (!a.id || a.vector || typeof ILLUS === 'undefined') return null;
  const alt = a.alt != null && a.alt >= 0, CUT = typeof ILLUS_CUT !== 'undefined' ? ILLUS_CUT : {}, ALT = typeof ILLUS_ALT !== 'undefined' ? ILLUS_ALT : {};
  // Un héros qui n'a qu'une image détourée (pas d'illustration avec fond) l'utilise partout, combat compris.
  const only = !ILLUS[a.id];
  if ((a.cut || only && !ALT[a.id]) && alt && CUT[a.id + '-variante']) return { src: CUT[a.id + '-variante'], cut: 1, own: 1 };
  if (alt && ALT[a.id]) return { src: ALT[a.id], own: 1 };
  if ((a.cut || only) && CUT[a.id]) return { src: CUT[a.id], cut: 1 };
  return ILLUS[a.id] ? { src: ILLUS[a.id] } : null;
}
function figure(a, cls) {
  const pk = illusPick(a);
  // Image détourée : position de la tête et échelle (ILLUS_HEAD), pour la caler sur le centre des rayons de la carte.
  const hd = pk && pk.cut && typeof ILLUS_HEAD !== 'undefined' ? ILLUS_HEAD[pk.src.replace(/-detoure\.png$/, '')] : null;
  if (pk && (pk.cut || pk.own))
    return `<img class="fig fig2 figimg${pk.cut ? ' figcut' : ''}${pk.own ? ' altimg' : ''} r${a.rar || "C"}${!pk.own && a.alt != null && a.alt >= 0 ? ' alt alt-' + a.alt : ''}${a.sk ? ' skin-' + a.sk : ''}${cls ? ' ' + cls : ''}"${hd ? ` style="--hx:${hd[0]};--hy:${hd[1]};--k:${hd[2]}"` : ''} src="illus/${pk.src}" alt="" draggable="false" decoding="async">`;
  // Variante dessinée pour ce héros (illus/<id>-variante.jpg) : elle remplace le filtre de couleurs.
  if (a.alt != null && a.alt >= 0 && a.id && !a.vector && typeof ILLUS_ALT !== 'undefined' && ILLUS_ALT[a.id])
    return `<img class="fig fig2 figimg altimg r${a.rar || "C"}${cls ? ' ' + cls : ''}" src="illus/${ILLUS_ALT[a.id]}" alt="" draggable="false" decoding="async">`;
  if (a.alt != null && a.alt >= 0) cls = (cls ? cls + ' ' : '') + 'alt alt-' + a.alt;
  const k = a.k || 'human';
  // Vraie illustration fournie pour ce héros : elle remplace le dessin (costumes et évolutions non appliqués).
  if (a.id && !a.vector && typeof ILLUS !== 'undefined' && ILLUS[a.id])
    return `<img class="fig fig2 figimg r${a.rar || "C"}${a.evo ? ' evo' + a.evo : ''}${cls ? ' ' + cls : ''}" src="illus/${ILLUS[a.id]}" alt="" draggable="false" decoding="async">`;
  if (k === 'drone' || k === 'mech' || k === 'entropie') return figureV1(a, cls);
  const uid = 'f2' + (++FIG_N), defs = [], memo = {};
  /* Dégradé de lumière : clair en haut à gauche, sombre en bas à droite. */
  const gr = col => {
    if (!col || String(col).startsWith('url')) return col;
    if (memo[col]) return memo[col];
    const id = uid + 'g' + defs.length;
    defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2=".8"><stop offset="0" stop-color="${shade(col, 0.3)}"/><stop offset=".5" stop-color="${col}"/><stop offset="1" stop-color="${shade(col, -0.42)}"/></linearGradient>`);
    return (memo[col] = `url(#${id})`);
  };
  const glowG = col => {
    const key = 'glow' + col; if (memo[key]) return memo[key];
    const id = uid + 'w' + defs.length;
    defs.push(`<radialGradient id="${id}"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${col}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`);
    return (memo[key] = `url(#${id})`);
  };
  const P = (d, fill, sw, extra) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${sw == null ? 2.6 : sw}" stroke-linejoin="round" stroke-linecap="round"${extra ? ' ' + extra : ''}/>`;
  const fur = (d, col, op) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="1.3" stroke-linecap="round" opacity="${op || .55}"/>`;
  const h = hashStr(a.id || a.c || ''), bit = (n, m) => (h >>> n) % m;
  const ty = a.ty || '', tcol = a.fc || ((typeof TYPES !== 'undefined' && TYPES[ty]) ? TYPES[ty].c : '#ffd21f');   // v199 : la couleur de la faction
  let s = '';
  if (TOP(a.rar)) s += `<ellipse class="burst" cx="60" cy="54" rx="48" ry="46" fill="none" stroke="#ffd21f" stroke-width="5" stroke-dasharray="3 7" opacity=".85"/><circle class="burst" cx="60" cy="54" r="42" fill="#fff6c9" opacity=".45"/>`;
  s += k === 'beast' ? beastSVG() : humanSVG();
  if (a.rar === 'E' || TOP(a.rar)) s += `<path d="M102 14l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
  if (defs.length) s += '<defs>' + defs.join('') + '</defs>';
  if (a.evo) {
    let back = `<circle class="burst" cx="60" cy="66" r="56" fill="${tcol}" opacity=".26"/><circle class="burst" cx="60" cy="66" r="56" fill="none" stroke="${tcol}" stroke-width="3" stroke-dasharray="2 6"/>`;
    if (a.evo > 1) {
      let rays = '';
      for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, u = t + 0.13; rays += `M60 66L${(60 + 80 * Math.cos(t)).toFixed(1)} ${(66 + 80 * Math.sin(t)).toFixed(1)}L${(60 + 80 * Math.cos(u)).toFixed(1)} ${(66 + 80 * Math.sin(u)).toFixed(1)}Z`; }
      back = `<path d="${rays}" fill="#ffd21f" opacity=".55"/>` + back;
    }
    s = back + s;
  }
  return `<svg class="fig fig2${cls ? ' ' + cls : ''}" viewBox="0 0 120 150" aria-hidden="true">${s}</svg>`;

  /* ---------------- Humain ---------------- */
  function humanSVG() {
    const role = a.role || 'C', hs = a.hs;
    const longHair = !!a.hair && (hs === 'long' || hs === 'bob' || hs === 'ponytail' || hs === 'bun' || hs === 'braids');
    const build = a.w >= 52 || role === 'G' ? 'heavy' : longHair || role === 'S' ? 'slim' : 'fit';
    const sw = (build === 'heavy' ? 28 : build === 'slim' ? 21 : 24) + bit(3, 3) - 1 + (a.w ? Math.round((a.w - 46) / 3) : 0);
    const skin = a.skin || SKINS[bit(7, SKINS.length)], c = a.c, trim = a.c2 || a.ec || shade(c, 0.45), dark = shade(c, -0.4);
    const sleeveless = !a.full && bit(9, 4) === 0, gloves = bit(11, 3) !== 0 || a.full;
    const armC = sleeveless ? skin : c, handC = gloves ? (a.full ? c : trim) : skin, foreC = gloves && !sleeveless ? c : armC;
    const pose = (POSES[role] || POSES.C)[bit(13, 4)];
    const tilt = [-5, -2, 0, 3, 5][bit(17, 5)];
    // Points des épaules ; A = bras gauche de l'image, B = bras droit.
    const sy = 64, SA = [60 - sw, sy], SB = [60 + sw, sy];
    const L = { relaxed: [[60 - sw - 5, 96], [60 - sw - 3, 124], 'fist'] }, R = {};
    const mir = p => [[120 - p[0][0], p[0][1]], [120 - p[1][0], p[1][1]], p[2]];
    const relaxA = [[60 - sw - 5, 96], [60 - sw - 2, 126], 'fist'];
    const hipsA = [[60 - sw - 13, 92], [60 - sw + 7, 116], 'fist'];
    let A = relaxA, Bm = mir(relaxA), front = 'B';
    if (pose === 'hips') { A = hipsA; Bm = mir(hipsA); }
    else if (pose === 'cross') { A = [[60 - sw + 1, 100], [71, 93], 'fist']; Bm = [[60 + sw - 1, 101], [49, 91], 'fist']; }
    else if (pose === 'fistup') { A = relaxA; Bm = [[60 + sw + 11, 46], [60 + sw + 6, 20], 'fist']; }
    else if (pose === 'guard') { A = [[60 - sw + 2, 98], [53, 77], 'fist']; Bm = [[60 + sw - 1, 99], [68, 80], 'fist']; }
    else if (pose === 'cast') { A = bit(19, 2) ? hipsA : relaxA; Bm = [[60 + sw + 12, 86], [60 + sw + 19, 64], 'palm']; }
    else if (pose === 'aim') { A = hipsA; Bm = [[60 + sw + 14, 72], [Math.min(112, 60 + sw + 30), 66], 'gun']; }
    else if (pose === 'temple') { A = relaxA; Bm = [[60 + sw + 6, 86], [75, 42], 'palm']; }
    else if (pose === 'channel') { A = [[60 - sw - 9, 92], [60 - sw + 3, 76], 'palm']; Bm = mir(A); }
    else if (pose === 'punch') { A = [[60 - sw - 11, 86], [60 - sw - 3, 70], 'fist']; Bm = [[60 + sw + 4, 84], [60 + sw * .62, 98], 'big']; }
    if (bit(21, 2) && pose !== 'cross' && pose !== 'guard' && pose !== 'channel') {   // une posture sur deux est inversée (main forte à gauche)
      const t = A; A = mir(Bm); Bm = mir(t); front = 'A';
    }
    let o = '';
    // Fond en explosion : rayons qui partent de la tête, comme sur une couverture de BD.
    let rays = '';
    for (let i = 0; i < 18; i++) { const t = i * Math.PI / 9 + bit(27, 5) * .07, u = t + .09; rays += `M60 40L${(60 + 110 * Math.cos(t)).toFixed(1)} ${(40 + 110 * Math.sin(t)).toFixed(1)}L${(60 + 110 * Math.cos(u)).toFixed(1)} ${(40 + 110 * Math.sin(u)).toFixed(1)}Z`; }
    const mk = uid + "m";
    defs.push(`<radialGradient id="${mk}g"><stop offset=".25" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="${mk}"><circle cx="60" cy="42" r="60" fill="url(#${mk}g)"/></mask>`);
    o += `<path class="burst" d="${rays}" fill="${({ L: "#ffd21f", E: "#8a3ffc", R: "#2196e8", C: "#8d99ae" })[a.rar] || tcol}" opacity=".4" mask="url(#${mk})"/><circle class="burst" cx="60" cy="44" r="34" fill="${glowG(tcol)}" opacity=".55"/>`;
    const auraW = sw - 4;
    o += `<g class="burst">${aura(ty, auraW, bit(23, 3))}</g>`;
    if (a.cape) {
      // Cape au vent : elle s'ouvre largement et claque derrière une épaule.
      const cc = a.cape, cd = shade(cc, -0.55), side = bit(29, 2) ? 1 : -1, fx = x => 60 + side * (x - 60);
      o += P(`M${fx(60 + sw - 2)} ${sy - 4}C${fx(60 + sw + 22)} ${sy - 26} ${fx(112)} ${sy - 30} ${fx(114)} ${sy - 40}C${fx(110)} ${sy - 14} ${fx(116)} ${sy + 8} ${fx(110)} ${sy + 22}C${fx(115)} ${sy + 34} ${fx(112)} ${sy + 52} ${fx(116)} ${sy + 70}L${fx(60 + sw)} ${sy + 30}Z`, gr(cc), 2.4)
        + fur(`M${fx(60 + sw + 10)} ${sy - 10}Q${fx(100)} ${sy - 18} ${fx(116)} ${sy - 32}M${fx(60 + sw + 8)} ${sy + 6}Q${fx(104)} ${sy + 10} ${fx(116)} ${sy + 20}`, cd, .8);
      o += P(`M${60 - sw + 2} ${sy - 2}C${60 - sw - 26} 90 ${Math.max(4, 60 - sw - 30)} 124 ${Math.max(2, 60 - sw - 34)} 150H${Math.min(118, 94 + sw)}C${Math.min(116, 90 + sw)} 124 ${86 + sw} 90 ${58 + sw} ${sy - 2}Z`, gr(cc))
        + `<path d="M${60 - sw - 4} 92Q${60 - sw - 18} 120 ${60 - sw - 24} 150H${60 - sw - 8}Q${60 - sw - 8} 118 ${60 - sw - 4} 92Z" fill="${cd}" opacity=".7"/>`
        + fur(`M${60 - sw - 10} 100Q${60 - sw - 18} 126 ${60 - sw - 22} 148M${70 + sw} 100Q${80 + sw} 126 ${84 + sw} 148`, cd, .8);
    }
    // Tête : on réutilise le visage détaillé du premier moteur, sans son buste.
    const H = figureV1(Object.assign({}, a, { headOnly: 1, evo: 0, rar: '' }));
    const kh = 0.66, hx = 60 + (pose === 'temple' ? -2 : 0), htop = 12;
    const headT = `translate(${(hx - 60 * kh).toFixed(2)} ${(htop - 38 * kh).toFixed(2)}) scale(${kh})`;
    const headG = inner => `<g transform="rotate(${tilt} 60 50)"><g transform="${headT}">${inner}</g></g>`;
    if (H && H.back) o += headG(H.back);
    // Torse : trapèzes, deltoïdes, taille, hanches.
    const wa = build === 'slim' ? sw - 7 : sw - 6, hp = build === 'slim' ? sw - 3 : sw - 4;
    const torso = `M${60 - sw - 3} ${sy + 8}C${60 - sw - 4} ${sy - 4} ${60 - sw + 5} ${sy - 9} 52 ${sy - 10}Q60 ${sy - 7} 68 ${sy - 10}C${60 + sw - 5} ${sy - 9} ${60 + sw + 4} ${sy - 4} ${60 + sw + 3} ${sy + 8}L${60 + wa + 2} ${sy + 38}Q${60 + wa} ${sy + 52} ${60 + hp} 150H${60 - hp}Q${60 - wa} ${sy + 52} ${60 - wa - 2} ${sy + 38}Z`;
    o += P(torso, gr(c), 2.8);
    // Ombre franche à l'encre (pas de dégradé mou), bordée de hachures.
    const shx = 60 + sw * .38, cel = shade(c, -0.58);
    let hatch = '';
    for (let y = sy - 6; y < 150; y += 5) hatch += `M${(shx - 4 + Math.sin(y) * 2).toFixed(1)} ${y}l-6 3`;
    o += shadeIn(uid + 't', torso, `<path d="M${shx} ${sy - 12}C${shx - sw * .25} ${sy + 20} ${shx + sw * .1} ${sy + 50} ${shx - sw * .12} 152H124V${sy - 12}Z" fill="${cel}" opacity=".82"/>`
      + `<path d="${hatch}" stroke="${cel}" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>`
      + `<path d="${torso}" fill="none" stroke="${tcol}" stroke-width="5" opacity=".5" transform="translate(-3 0)"/>`
      + (build !== 'slim' ? `<path d="M${60 - sw * .78} ${sy + 12}Q${60 - sw * .4} ${sy + 27} 60 ${sy + 19}Q${60 + sw * .4} ${sy + 27} ${60 + sw * .78} ${sy + 12}L${60 + sw * .78} ${sy + 18}Q${60 + sw * .4} ${sy + 33} 60 ${sy + 24}Q${60 - sw * .4} ${sy + 33} ${60 - sw * .78} ${sy + 18}Z" fill="${cel}" opacity=".6"/><path d="M${60 - sw * .78} ${sy + 12}Q${60 - sw * .4} ${sy + 27} 60 ${sy + 19}Q${60 + sw * .4} ${sy + 27} ${60 + sw * .78} ${sy + 12}M60 ${sy - 2}V${sy + 19}" fill="none" stroke="${INK}" stroke-width="2.2" opacity=".85" stroke-linecap="round"/>`
        + `<path d="M60 ${sy + 24}V${sy + 46}M${54} ${sy + 31}q6 2 12 0M${54.5} ${sy + 39}q5.5 2 11 0M${60 - sw * .5} ${sy + 28}q-3 10 1 18M${60 + sw * .5} ${sy + 28}q3 10-1 18" fill="none" stroke="${INK}" stroke-width="1.6" opacity=".55" stroke-linecap="round"/>`
        : `<path d="M${60 - sw * .7} ${sy + 14}Q${60 - sw * .38} ${sy + 25} ${60 - 3} ${sy + 18}M${60 + sw * .7} ${sy + 14}Q${60 + sw * .38} ${sy + 25} ${60 + 3} ${sy + 18}" fill="none" stroke="${INK}" stroke-width="1.5" opacity=".45"/>`)
      + `<path d="M${60 - sw + 6} ${sy}Q${60 - sw + 2} ${sy + 16} ${60 - sw + 6} ${sy + 34}" fill="none" stroke="#fff" stroke-width="2.6" opacity=".35" stroke-linecap="round"/>`);
    // Costume : bande, ceinture, emblème.
    const suit = bit(25, 3);
    if (suit === 0) o += Ln(`M${60 - sw * .55} ${sy - 6}L60 ${sy + 26}L${60 + sw * .55} ${sy - 6}`, trim, 4) + P(`M${60 - sw * .55} ${sy - 6}L60 ${sy + 26}L${60 + sw * .55} ${sy - 6}`, 'none', 1.2);
    else if (suit === 1) o += Ln(`M${60 - sw + 2} ${sy + 4}Q60 ${sy + 12} ${60 + sw - 2} ${sy + 4}`, trim, 3.5);
    o += P(`M${60 - wa - 1} ${sy + 46}H${60 + wa + 1}V${sy + 53}H${60 - wa - 1}Z`, gr(trim), 1.8) + P(`M55 ${sy + 45}h10v9H55Z`, gr(a.ec || '#ffd21f'), 1.5);
    if (a.emblem) {
      const ey = sy + 14;
      o += `<circle cx="60" cy="${ey}" r="10.5" fill="${dark}" stroke="${INK}" stroke-width="2.4"/><circle cx="60" cy="${ey}" r="8" fill="none" stroke="${trim}" stroke-width="1.3" opacity=".8"/><g transform="translate(51 ${ey - 9}) scale(.75)"><path d="${iconPath(a.emblem)}" fill="${a.ec || '#fff'}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" fill-rule="evenodd"/></g>`;
    }
    // Cou : il s'évase dans les trapèzes, sans contour en bas.
    const neck = `M53.5 44C54 50 53 55 49 ${sy - 8}Q60 ${sy - 4} 71 ${sy - 8}C67 55 66 50 66.5 44Z`;
    o += `<path d="${neck}" fill="${gr(skin === a.skin || !a.full ? skin : (a.hc || c))}"/>` + `<path d="M53.5 44C54 50 53 55 49 ${sy - 8}M66.5 44C66 50 67 55 71 ${sy - 8}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`
      + shadeIn(uid + 'n', neck, `<path d="M40 40H80V52Q60 58 40 52Z" fill="${shade(skin, -0.5)}" opacity=".7"/>`)
      + `<path d="M56 48Q57.5 54 60 ${sy - 6}M64 48Q62.5 54 60 ${sy - 6}" fill="none" stroke="${shade(skin, -0.45)}" stroke-width="1.3" opacity=".7" stroke-linecap="round"/>`;
    if (a.cowl || a.hood || a.full) o += P(`M48 ${sy - 9}Q60 ${sy - 3} 72 ${sy - 9}L70 ${sy - 4}Q60 ${sy + 1} 50 ${sy - 4}Z`, gr(a.cowl || a.hood || a.hc || c), 1.8);
    // Épaulettes des gardiens.
    const pads = role === 'G' ? P(`M${60 - sw - 8} ${sy + 10}C${60 - sw - 10} ${sy - 6} ${60 - sw + 6} ${sy - 12} ${60 - sw + 12} ${sy - 4}L${60 - sw + 8} ${sy + 12}Z`, gr(trim), 2.2) + P(`M${68 + sw} ${sy + 10}C${70 + sw} ${sy - 6} ${54 + sw} ${sy - 12} ${48 + sw} ${sy - 4}L${52 + sw} ${sy + 12}Z`, gr(trim), 2.2) : '';
    // Bras : épaule → coude → poignet, puis la main.
    const uw = build === 'heavy' ? 13 : build === 'slim' ? 9.5 : 11.5, fw = uw - 2.2;
    const arm = (S0, def) => {
      const [E, W, hand] = def;
      const dx = W[0] - E[0], dy = W[1] - E[1], dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl;
      const Hc = [W[0] + ux * 4.5, W[1] + uy * 4.5];
      let g = `<path d="M${S0[0]} ${S0[1] + 3}L${E[0]} ${E[1]}" stroke="${INK}" stroke-width="${uw + 3.4}" stroke-linecap="round" fill="none"/>`
        + `<path d="M${E[0]} ${E[1]}L${W[0]} ${W[1]}" stroke="${INK}" stroke-width="${fw + 3.4}" stroke-linecap="round" fill="none"/>`
        + `<path d="M${S0[0]} ${S0[1] + 3}L${E[0]} ${E[1]}" stroke="${gr(armC)}" stroke-width="${uw}" stroke-linecap="round" fill="none"/>`
        + `<path d="M${E[0]} ${E[1]}L${W[0]} ${W[1]}" stroke="${gr(foreC)}" stroke-width="${fw}" stroke-linecap="round" fill="none"/>`;
      if (gloves && !sleeveless) g += `<path d="M${E[0] + (W[0] - E[0]) * .55} ${E[1] + (W[1] - E[1]) * .55}L${W[0]} ${W[1]}" stroke="${gr(handC)}" stroke-width="${fw + .6}" stroke-linecap="round" fill="none"/>`;
      // Muscle : reflet le long du bras, creux du coude.
      g += `<path d="M${S0[0] - 2} ${S0[1] + 5}L${E[0] - 2} ${E[1] - 2}" stroke="#fff" stroke-width="1.8" opacity=".35" stroke-linecap="round"/>`
        + `<circle cx="${E[0]}" cy="${E[1]}" r="1.6" fill="${INK}" opacity=".35"/>`;
      if (sleeveless) g += `<path d="M${S0[0] + (E[0] - S0[0]) * .25} ${S0[1] + (E[1] - S0[1]) * .25 + 2}q${uy * 4} ${-ux * 4} ${(E[0] - S0[0]) * .4} ${(E[1] - S0[1]) * .4}" fill="none" stroke="${shade(skin, -0.45)}" stroke-width="1.3" opacity=".6"/>`;
      const hc = gr(handC);
      if (hand === 'big') {
        // Coup de poing en raccourci : l'avant-bras s'élargit vers le lecteur, le poing est énorme.
        const R = fw * 1.55, nx = -uy, ny = ux, w0 = fw * .55, w1 = fw * 1.05;
        const fa = `M${E[0] + nx * w0} ${E[1] + ny * w0}L${W[0] + nx * w1} ${W[1] + ny * w1}L${W[0] - nx * w1} ${W[1] - ny * w1}L${E[0] - nx * w0} ${E[1] - ny * w0}Z`;
        g += `<path d="M${W[0] - 30} ${W[1] - 4}l-14 -3M${W[0] - 28} ${W[1] + 6}l-16 2M${W[0] + 26} ${W[1] - 8}l14 -5M${W[0] + 28} ${W[1] + 4}l16 1" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>`
          + P(fa, gr(gloves ? handC : foreC), 2.4)
          + `<path d="M${W[0] - 2 - R} ${W[1] - R * .8}Q${W[0] - R * 1.1} ${W[1] + R * 1.1} ${W[0]} ${W[1] + R * 1.05}Q${W[0] + R * 1.1} ${W[1] + R * 1.1} ${W[0] + R + 2} ${W[1] - R * .8}Q${W[0]} ${W[1] - R * 1.3} ${W[0] - 2 - R} ${W[1] - R * .8}Z" fill="${hc}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>`
          + [-.72, -.24, .24, .72].map(j => `<ellipse cx="${(W[0] + j * R).toFixed(1)}" cy="${(W[1] - R * .55).toFixed(1)}" rx="${(R * .27).toFixed(1)}" ry="${(R * .3).toFixed(1)}" fill="${hc}" stroke="${INK}" stroke-width="1.8"/>`).join('')
          + `<path d="M${W[0] - R * .5} ${W[1] - R * .35}v${R * .55}M${W[0]} ${W[1] - R * .35}v${R * .6}M${W[0] + R * .5} ${W[1] - R * .35}v${R * .55}" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" opacity=".75"/>`
          + `<path d="M${W[0] - R * .9} ${W[1] + R * .25}Q${W[0] - R * .2} ${W[1] + R * .05} ${W[0] + R * .35} ${W[1] + R * .45}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`
          + `<path d="M${W[0] + R * .2} ${W[1] + R * .2}Q${W[0] + R * .9} ${W[1] + R * .4} ${W[0] + R * .85} ${W[1] - R * .35}L${W[0] + R + 2} ${W[1] - R * .8}Q${W[0] + R * 1.1} ${W[1] + R * 1.1} ${W[0]} ${W[1] + R * 1.05}Z" fill="${shade(handC, -0.55)}" opacity=".55"/>`
          + `<path d="M${W[0] - R * .7} ${W[1] - R * .75}q${R * .25} -${R * .18} ${R * .45} 0" stroke="#fff" stroke-width="1.6" opacity=".6" stroke-linecap="round" fill="none"/>`;
      } else if (hand === 'fist') {
        g += `<circle cx="${Hc[0]}" cy="${Hc[1]}" r="${fw * .62}" fill="${hc}" stroke="${INK}" stroke-width="2.2"/>`
          + `<path d="M${Hc[0] - fw * .35} ${Hc[1] - 1}h${fw * .7}M${Hc[0] - fw * .3} ${Hc[1] + 2}h${fw * .6}" stroke="${INK}" stroke-width="1" opacity=".55"/>`;
      } else if (hand === 'palm') {
        g += `<circle cx="${Hc[0] + ux * 5}" cy="${Hc[1] + uy * 5}" r="13" fill="${glowG(tcol)}" opacity=".9"/>`
          + `<ellipse cx="${Hc[0]}" cy="${Hc[1]}" rx="${fw * .55}" ry="${fw * .7}" fill="${hc}" stroke="${INK}" stroke-width="2" transform="rotate(${Math.atan2(uy, ux) * 180 / Math.PI + 90} ${Hc[0]} ${Hc[1]})"/>`
          + [-1.5, 0, 1.5].map(j => `<path d="M${Hc[0] + uy * j * 1.6} ${Hc[1] - ux * j * 1.6}l${ux * 5} ${uy * 5}" stroke="${INK}" stroke-width="1.1" stroke-linecap="round" opacity=".6"/>`).join('')
          + `<circle cx="${Hc[0] + ux * 9}" cy="${Hc[1] + uy * 9}" r="3" fill="#fff"/>`;
      } else if (hand === 'gun') {
        const ang = Math.atan2(uy, ux) * 180 / Math.PI;
        g += `<g transform="translate(${Hc[0]} ${Hc[1]}) rotate(${ang})"><path d="M-2 -5h16v6h-9v6h-7z" fill="${gr(shade(trim, -0.3))}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="16" cy="-2" r="3.5" fill="${glowG(tcol)}"/></g>`
          + `<circle cx="${Hc[0]}" cy="${Hc[1]}" r="${fw * .55}" fill="${hc}" stroke="${INK}" stroke-width="2"/>`;
      }
      return g;
    };
    const armA = arm(SA, A), armB = arm(SB, Bm);
    // Ordre : les bras « derrière » la tête d'abord, la tête, puis les bras devant.
    const raised = def => def[1][1] < 50;
    const backArms = [], frontArms = [];
    [[A, armA], [Bm, armB]].forEach(([d, g]) => (raised(d) && pose !== 'temple' ? backArms : frontArms).push(g));
    o += backArms.join('');
    if (H) o += headG(H.head) + (H.defs ? `<defs>${H.defs}</defs>` : '');
    if (front === 'A') frontArms.reverse();
    o += frontArms.join('') + pads;
    return o;
  }

  /* ---------------- Bêtes ---------------- */
  function beastSVG() {
    const sp = SPECIES[a.id] || 'wolf', c = a.c, c2 = a.c2 || shade(a.c, 0.4), eye = a.eye && a.eye !== '#ffffff' ? a.eye : '#ffb300';
    const dk = shade(c, -0.45), lt = shade(c, 0.35), snarl = bit(5, 2) === 0;
    const eyeS = (x, y, r, sl) => `<path d="M${x - r * 1.5} ${y + sl}Q${x} ${y - r * 1.2} ${x + r * 1.5} ${y - sl}Q${x} ${y + r * 1.1} ${x - r * 1.5} ${y + sl}Z" fill="${eye}" stroke="${INK}" stroke-width="1.4"/><ellipse cx="${x}" cy="${y}" rx="${r * .35}" ry="${r * .8}" fill="${INK}"/><circle cx="${x - r * .4}" cy="${y - r * .35}" r="${r * .28}" fill="#fff"/>`;
    let o = aura(ty, 44, bit(7, 3));
    if (sp === 'wolf' || sp === 'hyena') {
      const hy = sp === 'hyena';
      // Ruff de fourrure et poitrail.
      o += P('M12 150C14 116 28 94 42 84L60 98 78 84C92 94 106 116 108 150Z', gr(c));
      o += P('M40 150C42 124 50 108 60 100 70 108 78 124 80 150Z', gr(c2), 1.6);
      o += fur('M22 128l6 6M18 140l7 4M98 128l-6 6M102 140l-7 4M30 108l6 6M90 108l-6 6M50 118l4 6M70 118l-4 6M56 132l3 6M66 136l-3 6', dk);
      // Oreilles.
      o += P(hy ? 'M30 34C24 14 34 6 44 22Z' : 'M32 34L36 4 52 24Z', gr(c)) + P(hy ? 'M90 34C96 14 86 6 76 22Z' : 'M88 34L84 4 68 24Z', gr(c));
      o += P(hy ? 'M33 28C30 18 34 13 40 22Z' : 'M37 28L38 12 47 24Z', '#d88a8a', 1) + P(hy ? 'M87 28C90 18 86 13 80 22Z' : 'M83 28L82 12 73 24Z', '#d88a8a', 1);
      // Crâne, joues touffues, museau.
      const head = 'M30 40C30 18 90 18 90 40L98 56 86 60 80 72 70 88H50L40 72 34 60 22 56Z';
      o += P(head, gr(c));
      o += shadeIn(uid + 'h', head, `<path d="M64 16C84 30 92 52 76 92H110V16Z" fill="${dk}" opacity=".45"/><path d="M42 50Q60 44 78 50L72 92H48Z" fill="${c2}" opacity=".85"/>`);
      o += fur('M26 54l-4 4M30 60l-5 3M94 54l4 4M90 60l5 3M44 30l4 6M76 30l-4 6M60 24v6', dk);
      if (hy) o += [[40, 34], [52, 28], [70, 30], [80, 38], [36, 46], [84, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${dk}" opacity=".7"/>`).join('');
      o += eyeS(46, 45, 4.4, 2) + eyeS(74, 45, 4.4, -2);
      o += `<path d="M38 40l14 4M82 40l-14 4" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
      // Museau et truffe.
      o += P('M50 58Q60 54 70 58L68 78Q60 84 52 78Z', gr(c2), 1.6);
      o += P('M53 68Q60 64 67 68L62 74H58Z', '#1d1a24', 1.6) + `<path d="M56 67.5q2-1 3 0" stroke="#fff" stroke-width="1" opacity=".7"/>`;
      if (snarl) o += P('M50 78Q60 92 70 78Q60 84 50 78Z', '#5a1a24', 1.6) + P('M53 79l2 6 2-5zM67 79l-2 6-2-5z', '#fff', 1);
      else o += `<path d="M60 74v6M52 80q8 4 16 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
    } else if (sp === 'bear' || sp === 'ape') {
      const ape = sp === 'ape';
      o += P('M6 150C8 108 26 84 60 82 94 84 112 108 114 150Z', gr(c));
      o += fur('M18 120l6 8M24 104l6 6M96 104l-6 6M102 120l-6 8M40 96l3 7M80 96l-3 7M60 112v8M48 128l3 8M72 128l-3 8', dk);
      if (ape) {
        o += P('M28 150C26 124 30 108 40 100 46 120 48 136 46 150Z', gr(c)) + P('M92 150C94 124 90 108 80 100 74 120 72 136 74 150Z', gr(c));
        o += `<circle cx="38" cy="144" r="10" fill="${gr(c2)}" stroke="${INK}" stroke-width="2.4"/><circle cx="82" cy="144" r="10" fill="${gr(c2)}" stroke="${INK}" stroke-width="2.4"/>`;
      }
      if (!ape) o += `<circle cx="34" cy="22" r="10" fill="${gr(c)}" stroke="${INK}" stroke-width="2.6"/><circle cx="86" cy="22" r="10" fill="${gr(c)}" stroke="${INK}" stroke-width="2.6"/><circle cx="34" cy="23" r="5" fill="${dk}"/><circle cx="86" cy="23" r="5" fill="${dk}"/>`;
      const head = ape ? 'M32 44C30 12 90 12 88 44L92 66C88 84 76 92 60 92S32 84 28 66Z' : 'M28 42C26 12 94 12 92 42C96 62 86 86 60 88 34 86 24 62 28 42Z';
      o += P(head, gr(c));
      o += shadeIn(uid + 'h', head, `<path d="M66 10C88 26 96 60 74 96H110V10Z" fill="${dk}" opacity=".45"/>`);
      o += fur('M34 30l4 5M46 22l2 6M74 22l-2 6M86 30l-4 5M30 56l4 2M90 56l-4 2', dk);
      if (ape) {
        o += P('M40 42Q60 32 80 42L82 70Q72 84 60 84 48 84 38 70Z', gr(c2), 1.8);
        o += `<path d="M38 42Q49 34 58 42M62 42Q71 34 82 42" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`;
        o += eyeS(49, 47, 3.6, 0) + eyeS(71, 47, 3.6, 0);
        o += `<path d="M55 58q5 3 10 0M56 60l-1 2M64 60l1 2" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
        o += snarl ? P('M47 70Q60 80 73 70Q60 74 47 70Z', '#5a1a24', 1.6) + P('M50 71l2 5 2-4zM70 71l-2 5-2-4z', '#fff', 1) : `<path d="M50 72q10 5 20 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
      } else {
        o += eyeS(46, 44, 3.4, 1) + eyeS(74, 44, 3.4, -1);
        o += P('M44 58C44 48 76 48 76 58 76 72 70 80 60 80S44 72 44 58Z', gr(c2), 1.8);
        o += P('M53 56Q60 52 67 56L63 62H57Z', '#1d1a24', 1.6);
        o += snarl ? P('M50 68Q60 80 70 68Q60 72 50 68Z', '#5a1a24', 1.6) + P('M53 69l2 5 2-4zM67 69l-2 5-2-4z', '#fff', 1) : `<path d="M60 62v5M54 70q6 3 12 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
      }
    } else if (sp === 'cat' || sp === 'lion') {
      const lion = sp === 'lion';
      o += P('M10 150C12 112 30 92 60 90 90 92 108 112 110 150Z', gr(c));
      o += P('M42 150C44 124 50 108 60 104 70 108 76 124 78 150Z', gr(lt), 1.4);
      if (lion) o += P('M60 2C30 2 12 22 14 50 16 74 30 94 60 98 90 94 104 74 106 50 108 22 90 2 60 2Z', gr(c2)) + fur('M24 30l8 6M18 50l9 2M22 72l8-4M96 30l-8 6M102 50l-9 2M98 72l-8-4M40 12l4 8M80 12l-4 8M60 6v8', shade(c2, -0.45), .7);
      if (lion) o += P('M40 22L30 6 46 16ZM80 22L90 6 74 16Z', '#e9e2cf', 1.6);
      o += P('M30 30L32 12 46 22ZM90 30L88 12 74 22Z', gr(c)) + P('M34 26L35 17 42 22ZM86 26L85 17 78 22Z', '#d88a8a', 1);
      const head = 'M28 44C26 16 94 16 92 44L98 60 86 70 76 82H44L34 70 22 60Z';
      o += P(head, gr(c));
      o += shadeIn(uid + 'h', head, `<path d="M66 14C88 28 94 58 74 88H110V14Z" fill="${dk}" opacity=".4"/><path d="M46 56Q60 50 74 56L70 84H50Z" fill="${lt}" opacity=".85"/>`);
      if (!lion) o += Ln('M34 36l10 4M32 46l9 2M86 36l-10 4M88 46l-9 2M54 24l2 8M66 24l-2 8M60 22v8', INK, 2.2);
      o += eyeS(47, 46, 4.2, 2) + eyeS(73, 46, 4.2, -2);
      o += P('M54 58Q60 55 66 58L61 64H59Z', '#c25a6a', 1.6) + `<path d="M60 64v4M53 70q7 3 14 0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
      o += [[46, 64], [44, 68], [74, 64], [76, 68]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="${INK}"/>`).join('') + Ln('M42 66l-14-2M42 69l-13 3M78 66l14-2M78 69l13 3', '#fff', 1);
      if (!lion) o += P('M53 68l-2 20 5-17zM67 68l2 20-5-17z', '#f4efe4', 1.4);
      else if (snarl) o += P('M52 72Q60 82 68 72Q60 76 52 72Z', '#5a1a24', 1.4);
    } else if (sp === 'bird') {
      // Ailes déployées, poitrail en plumes, tête de rapace.
      o += P('M60 76C38 56 14 46 2 50 8 64 6 80 16 90 10 100 14 112 26 116 30 122 40 124 50 120Z', gr(c)) + P('M60 76C82 56 106 46 118 50 112 64 114 80 104 90 110 100 106 112 94 116 90 122 80 124 70 120Z', gr(c));
      o += fur('M12 64q14 4 26 14M10 84q14 2 30 6M22 104q12-2 24-6M108 64q-14 4-26 14M110 84q-14 2-30 6M98 104q-12-2-24-6', dk, .7);
      o += P('M38 150C38 112 46 88 60 84 74 88 82 112 82 150Z', gr(c2));
      o += [96, 108, 120, 132, 144].map((y, j) => `<path d="M${46 + j} ${y}q${7 - j} 5 ${14 - 2 * j} 0q${7 - j} 5 ${14 - 2 * j} 0" fill="none" stroke="${shade(c2, -0.45)}" stroke-width="1.3" opacity=".7"/>`).join('');
      const head = 'M40 52C38 22 82 20 82 46 82 62 74 76 60 84 50 80 42 68 40 52Z';
      o += P(head, gr(c));
      o += shadeIn(uid + 'h', head, `<path d="M66 20C84 30 84 60 64 86H100V20Z" fill="${dk}" opacity=".45"/><path d="M42 56Q52 60 60 84 48 76 42 56Z" fill="#fff" opacity=".6"/>`);
      o += `<circle cx="70" cy="42" r="6.5" fill="#ffd21f" stroke="${INK}" stroke-width="1.8"/><circle cx="70.5" cy="42" r="3.4" fill="${INK}"/><circle cx="69" cy="40.5" r="1.2" fill="#fff"/>`;
      o += `<path d="M60 36l18 3" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
      o += P('M74 48C88 46 96 54 92 66 90 60 84 58 78 60Z', gr('#ffd21f'), 2) + P('M78 60Q84 58 90 62', 'none', 1.4);
    } else if (sp === 'lizard') {
      const crest = a.id === 'braise' ? 'flame' : a.id === 'cameleon' ? 'frill' : 'spines';
      o += P('M14 150C16 118 32 98 60 96 88 98 104 118 106 150Z', gr(c));
      o += [[30, 120], [44, 108], [60, 104], [76, 108], [90, 120], [38, 136], [60, 124], [82, 136]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${c2}" opacity=".55" stroke="${INK}" stroke-width=".8"/>`).join('');
      if (crest === 'flame') o += P('M44 30C36 14 46 6 50 0 52 10 58 8 60 0 64 10 70 6 72 2 76 12 82 18 74 32Z', gr('#ffb300'), 2);
      if (crest === 'frill') o += P('M18 44C8 20 30 6 60 4 90 6 112 20 102 44Z', gr(c2), 2) + fur('M30 14l8 18M46 8l4 22M60 6v24M74 8l-4 22M90 14l-8 18', shade(c2, -0.4), .7);
      if (crest === 'spines') o += P('M40 26L46 10 52 24 58 6 64 24 70 10 78 26Z', gr(c2), 2);
      const head = 'M22 56C20 32 40 22 60 22S100 32 98 56C96 74 80 88 60 88S24 74 22 56Z';
      o += P(head, gr(c));
      o += shadeIn(uid + 'h', head, `<path d="M64 20C90 30 100 60 70 92H110V20Z" fill="${dk}" opacity=".45"/><path d="M30 64Q60 90 90 64L88 92H32Z" fill="${c2}" opacity=".7"/>`);
      o += [[42, 36], [54, 32], [68, 33], [80, 38], [36, 48], [84, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="${dk}" opacity=".6"/>`).join('');
      o += `<circle cx="36" cy="52" r="9" fill="${gr(c)}" stroke="${INK}" stroke-width="2.2"/><circle cx="84" cy="52" r="9" fill="${gr(c)}" stroke="${INK}" stroke-width="2.2"/>` + eyeS(36, 52, 5, 0) + eyeS(84, 52, 5, 0);
      o += `<circle cx="54" cy="62" r="1.4" fill="${INK}"/><circle cx="66" cy="62" r="1.4" fill="${INK}"/>`;
      o += snarl ? P('M36 70Q60 86 84 70Q60 78 36 70Z', '#5a1a24', 1.8) + P('M42 72l2 4 2-3zM52 74l2 4 2-3zM64 74l2 4 2-3zM74 72l2 4 2-3z', '#fff', .8) : `<path d="M34 70Q60 82 86 70" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
      if (crest === 'flame') o += `<circle cx="60" cy="20" r="18" fill="${glowG('#ffb300')}" opacity=".6"/>`;
    } else if (sp === 'mammoth') {
      o += P('M4 150C4 100 24 70 60 68 96 70 116 100 116 150Z', gr(c));
      o += fur('M14 110q4 14 2 30M26 96q4 16 2 36M94 96q-4 16-2 36M106 110q-4 14-2 30M40 84q2 16 0 30M80 84q-2 16 0 30', dk, .7);
      o += P('M14 56C2 70 6 98 22 104 30 90 30 70 26 56Z', gr(c)) + P('M106 56C118 70 114 98 98 104 90 90 90 70 94 56Z', gr(c));
      const head = 'M26 50C24 16 96 16 94 50 92 70 80 80 60 82 40 80 28 70 26 50Z';
      o += P(head, gr(c)) + shadeIn(uid + 'h', head, `<path d="M64 14C90 26 96 60 70 86H110V14Z" fill="${dk}" opacity=".45"/>`);
      o += fur('M36 24q4 8 2 16M48 18q2 10 0 18M72 18q-2 10 0 18M84 24q-4 8-2 16', dk, .7);
      o += eyeS(44, 50, 3, 0) + eyeS(76, 50, 3, 0);
      o += P('M38 70C30 84 30 104 44 116 48 108 46 94 50 80ZM82 70C90 84 90 104 76 116 72 108 74 94 70 80Z', gr(c2 || '#e9e2cf'), 2);
      o += P('M52 60C50 84 56 112 52 132 46 142 54 150 62 144 70 132 66 108 68 84 68 62 60 58 52 60Z', gr(c));
      o += fur('M54 80h12M54 92h13M55 104h12M56 116h11M55 128h10', dk, .7);
    } else if (sp === 'fish') {
      o += P('M110 70L92 54 92 86Z', gr(c2));
      const body = 'M10 70C24 40 70 34 94 70 70 106 24 100 10 70Z';
      o += P(body, gr(c)) + shadeIn(uid + 'h', body, `<path d="M10 74Q50 92 94 72V110H10Z" fill="#fff" opacity=".45"/>` + [30, 44, 58, 72].map(x => `<path d="M${x} 50q8 20 0 40" fill="none" stroke="${INK}" stroke-width="1.2" opacity=".3"/>`).join(''));
      o += P('M46 46C52 30 66 30 72 48Z', gr(c2), 2) + P('M48 92C54 108 66 108 72 92Z', gr(c2), 2);
      o += `<circle cx="28" cy="64" r="7" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="27" cy="64" r="3.6" fill="${INK}"/><circle cx="25.5" cy="62.5" r="1.3" fill="#fff"/>`;
      o += `<path d="M12 74q6 3 10 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
      o += [[60, 22], [80, 30], [100, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="none" stroke="#fff" stroke-width="1.6" opacity=".8"/>`).join('');
    } else if (sp === 'scorpion') {
      o += P('M60 96C64 70 84 58 90 34 94 18 84 6 74 10', 'none', 9) + `<path d="M60 96C64 70 84 58 90 34 94 18 84 6 74 10" fill="none" stroke="${gr(c)}" stroke-width="6" stroke-linecap="round"/>`;
      o += P('M74 10L62 4 66 16Z', gr(c2), 2);
      o += P('M30 150C30 112 42 96 60 94 78 96 90 112 90 150Z', gr(c));
      o += [108, 120, 132, 144].map(y => `<path d="M36 ${y}Q60 ${y - 6} 84 ${y}" fill="none" stroke="${INK}" stroke-width="1.4" opacity=".5"/>`).join('');
      o += [-1, 1].map(sd => P(`M${60 + sd * 22} 104L${60 + sd * 40} 92 ${60 + sd * 44} 70`, 'none', 7) + `<path d="M${60 + sd * 22} 104L${60 + sd * 40} 92 ${60 + sd * 44} 70" fill="none" stroke="${gr(c)}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>`
        + P(`M${60 + sd * 44} 72C${60 + sd * 56} 64 ${60 + sd * 54} 44 ${60 + sd * 42} 46L${60 + sd * 44} 58 ${60 + sd * 36} 54C${60 + sd * 34} 66 ${60 + sd * 38} 72 ${60 + sd * 44} 72Z`, gr(c2), 2)).join('');
      o += P('M44 100C44 84 76 84 76 100Z', gr(c), 2.2);
      o += [[52, 92], [58, 90], [62, 90], [68, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${eye}" stroke="${INK}" stroke-width=".8"/>`).join('');
    } else {   // golem : bloc de roche, fissures incandescentes
      const glow = c2;
      o += P('M8 150L14 104 34 86 60 92 86 86 106 104 112 150Z', gr(c));
      o += P('M10 104L18 74 40 76 36 100Z', gr(c)) + P('M110 104L102 74 80 76 84 100Z', gr(c));
      o += P('M38 82L36 42 48 26 72 26 84 42 82 82 60 90Z', gr(c));
      o += shadeIn(uid + 'h', 'M38 82L36 42 48 26 72 26 84 42 82 82 60 90Z', `<path d="M64 20L90 40V96H62Z" fill="${dk}" opacity=".45"/>`);
      o += `<path d="M24 112l10 8-4 12 8 8M96 112l-10 8 4 12-8 8M60 96v14l-6 8 6 10M44 40l6 10-4 10M76 40l-6 10 4 10M20 86l8 4M100 86l-8 4" fill="none" stroke="${glow}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 112l10 8-4 12 8 8M96 112l-10 8 4 12-8 8M60 96v14l-6 8 6 10" fill="none" stroke="#fff" stroke-width=".8" opacity=".7"/>`;
      o += P('M44 54h12l-2 5H46ZM76 54H64l2 5h8Z', eye, 1.4) + `<circle cx="50" cy="56" r="7" fill="${glowG(eye)}" opacity=".7"/><circle cx="70" cy="56" r="7" fill="${glowG(eye)}" opacity=".7"/>`;
      o += P('M50 72h20l-3 6H53Z', glow, 1.6);
    }
    return o;
  }
}

/* Performance : une figure dessinée (SVG de ~10 Ko) est transformée une seule fois en image en cache.
   Le combat se redessine à chaque appui : recopier ces SVG dans la page coûtait l'essentiel du temps. */
const FIG_CACHE = new Map();
const figureSVG = figure;
figure = function (a, cls) {
  const html = figureSVG(a, cls);
  if (!html.startsWith('<svg') || typeof Blob === 'undefined') return html;
  const m = html.match(/^<svg class="([^"]*)"/), klass = m ? m[1] : 'fig';
  const body = html.replace(/^<svg class="[^"]*"/, '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="150"').replace(/f2\d+/g, 'fx').replace(/\bfg\d+/g, 'fh');   // tête (fg) et corps (f2) : préfixes distincts, sinon leurs dégradés se confondent
  // Sans fond (nob : copie Hors-cadre, fond de rareté en image) : le SVG cache lui-même rayons, halo et aura (le CSS de la page n'entre pas dans une <img>).
  const body2 = a && a.nob ? body.replace(/^(<svg[^>]*>)/, '$1<style>.burst{display:none}</style>') : body;
  let url = FIG_CACHE.get(body2);
  if (!url) {
    try { url = URL.createObjectURL(new Blob([body2], { type: 'image/svg+xml' })); } catch (e) { return html; }
    if (FIG_CACHE.size > 400) FIG_CACHE.clear();   // (les anciennes adresses restent valides)
    FIG_CACHE.set(body2, url);
  }
  return `<img class="${klass} figsvg" src="${url}" alt="" draggable="false">`;
};
