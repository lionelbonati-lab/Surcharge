'use strict';
/* ============ Dessins des objets d'équipement et des artéfacts ============
   Style cartoon de BD : formes pleines cernées d'encre (#16131f), un reflet clair, aucun dégradé (pas d'id SVG partagés).
   Chaque dessin tient dans un carré 100 × 100. Fenêtre « butin » quand on gagne ou achète un objet : dessin + rareté en étoiles. */
const IK = '#16131f';
const s4 = (w = 4) => `stroke="${IK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const ln = (d, c = IK, w = 4) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const hexPts = (cx, cy, r) => [-90, -30, 30, 90, 150, 210].map(a => (cx + r * Math.cos(a * Math.PI / 180)).toFixed(1) + ',' + (cy + r * Math.sin(a * Math.PI / 180)).toFixed(1)).join(' ');
const spark = (x, y, r, c) => `<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z" fill="${c}" ${s4(2)}/>`;
/* Poing fermé vu de face (quatre doigts repliés, pouce par-dessus) : c = couleur, k = plaque sur les phalanges ou '', g = joints lumineux ou '', cuff = manchette. */
const fistArt = (c, k, g, cuff) => `<rect x="38" y="74" width="38" height="20" rx="5" fill="${cuff}" ${s4()}/>
  <rect x="26" y="38" width="60" height="42" rx="13" fill="${c}" ${s4()}/>
  ${[27, 41, 55, 69].map(x => `<rect x="${x}" y="20" width="15" height="32" rx="7.5" fill="${c}" ${s4()}/>${ln(`M${x + 4} 26 L${x + 4} 32`, '#fff', 2.5)}`).join('')}
  ${k ? `<rect x="25" y="20" width="61" height="11" rx="5" fill="${k}" ${s4(3.5)}/>${ln('M32 24 L46 24', '#fff', 2.5)}` : ''}
  ${g ? ln('M30 41 L82 41', g, 3) : ''}
  <path d="M22 58 C22 49 31 46 40 50 L62 55 C69 57 69 66 62 67 L34 69 C27 69 22 65 22 58 Z" fill="${c}" ${s4()}/>${ln('M30 55 L40 56', '#fff', 2.5)}`;
const chestArt = (c, hi) => `<path d="M20 18 L38 12 C42 22 58 22 62 12 L80 18 L84 46 C82 70 68 84 50 92 C32 84 18 70 16 46 Z" fill="${c}" ${s4()}/>
  <path d="M26 24 L36 20" stroke="${hi}" stroke-width="4" stroke-linecap="round"/>`;

const ITEM_ART = {
  /* ---- Communs ---- */
  gants: `<g transform="translate(-16 -6) rotate(-14 58 58)">${fistArt('#6e4524', '#8d96a8', '', '#4a2c14')}</g>${fistArt('#9a6235', '#b9c0cc', '', '#5c3a1e')}`,
  lunette: `<rect x="34" y="27" width="11" height="13" rx="2" fill="#3d3d52" ${s4()}/><rect x="16" y="38" width="62" height="20" rx="8" fill="#2b2b3a" ${s4()}/>
    <rect x="22" y="42" width="44" height="4" rx="2" fill="#6b6b85"/><rect x="8" y="34" width="16" height="28" rx="5" fill="#3d3d52" ${s4()}/>
    <rect x="70" y="31" width="18" height="34" rx="6" fill="#3d3d52" ${s4()}/><ellipse cx="89" cy="48" rx="6" ry="15" fill="#ff3b3b" ${s4()}/><ellipse cx="88" cy="42" rx="1.6" ry="4.5" fill="#fff"/>
    <rect x="34" y="57" width="9" height="12" fill="#2b2b3a" ${s4()}/><rect x="54" y="57" width="9" height="12" fill="#2b2b3a" ${s4()}/><rect x="26" y="68" width="46" height="8" rx="3" fill="#6b6b85" ${s4()}/>`,
  gilet: `<path d="M30 12 L42 12 C44 26 56 26 58 12 L70 12 L86 28 L80 50 L80 90 L20 90 L20 50 L14 28 Z" fill="#6f7d3c" ${s4()}/>
    ${ln('M50 30 L50 90')}${ln('M24 46 L45 46 M55 46 L76 46 M24 62 L45 62 M55 62 L76 62 M24 78 L45 78 M55 78 L76 78', '#4d5728', 3)}
    <rect x="30" y="66" width="12" height="7" rx="2" fill="#2b2b3a" ${s4(2.5)}/><rect x="58" y="66" width="12" height="7" rx="2" fill="#2b2b3a" ${s4(2.5)}/>${ln('M30 18 L38 18', '#a7b66a', 4)}`,
  bouclierp: `<circle cx="50" cy="50" r="40" fill="#4a78c9" ${s4()}/><circle cx="50" cy="50" r="28" fill="#d6dbe5" ${s4()}/><circle cx="50" cy="50" r="12" fill="#8d96a8" ${s4()}/>
    ${[[50, 16], [84, 50], [50, 84], [16, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${IK}"/>`).join('')}${ln('M27 31 C33 24 41 21 49 21', '#a9c6ff', 5)}<circle cx="46" cy="46" r="3" fill="#fff"/>`,
  trousse: `<rect x="37" y="16" width="26" height="16" rx="6" fill="none" ${s4(5)}/><rect x="12" y="28" width="76" height="60" rx="12" fill="#e8392f" ${s4()}/>
    ${ln('M14 42 L86 42', IK, 3)}<path d="M44 48 h12 v10 h10 v12 h-10 v10 h-12 v-10 h-10 v-12 h10 z" fill="#fff" ${s4(3)}/>${ln('M20 35 L40 35', '#ff9a8f', 4)}`,
  bottes: `${ln('M2 48 L12 48 M0 60 L10 60 M4 72 L12 72', IK, 3)}<path d="M26 14 L50 14 L52 50 C64 52 80 56 86 64 C90 70 88 78 82 78 L20 78 C16 78 14 74 14 70 L18 54 Z" fill="#2fa3ff" ${s4()}/>
    <path d="M12 72 L90 72 L88 84 C88 87 86 89 83 89 L17 89 C14 89 12 87 12 84 Z" fill="#fff" ${s4()}/>${ln('M30 40 L46 30 M32 54 L52 42 M46 64 L64 54', '#fff', 5)}
    <rect x="23" y="9" width="30" height="10" rx="4" fill="#ffd21f" ${s4()}/>`,
  ceinture: `<path d="M4 42 C30 52 70 52 96 42 L96 60 C70 70 30 70 4 60 Z" fill="#3d3d52" ${s4()}/>
    <rect x="12" y="50" width="18" height="24" rx="4" fill="#ffd21f" ${s4()}/><rect x="70" y="50" width="18" height="24" rx="4" fill="#ffd21f" ${s4()}/>${ln('M12 58 L30 58 M70 58 L88 58', IK, 3)}
    <circle cx="50" cy="57" r="15" fill="#ffd21f" ${s4()}/><circle cx="50" cy="57" r="6" fill="#e8392f" ${s4(3)}/>${ln('M42 49 L46 47', '#fff', 3)}`,
  casque: `<path d="M16 66 C16 36 30 20 50 20 C70 20 84 36 84 66 Z" fill="#ffd21f" ${s4()}/><rect x="44" y="21" width="12" height="44" fill="#ffe680" ${s4(3)}/>
    <path d="M6 66 L94 66 C94 74 88 77 80 77 L20 77 C12 77 6 74 6 66 Z" fill="#ffb300" ${s4()}/><rect x="39" y="34" width="22" height="15" rx="4" fill="#3d3d52" ${s4()}/>
    <circle cx="50" cy="41.5" r="5" fill="#fff6a0"/>${ln('M24 48 C26 38 32 31 38 27', '#fff3b0', 5)}`,
  boisson: `<rect x="28" y="14" width="44" height="76" rx="9" fill="#16c26b" ${s4()}/><ellipse cx="50" cy="17" rx="22" ry="6" fill="#d6dbe5" ${s4()}/>${ln('M46 15 L56 15', IK, 3)}
    <path d="M55 30 L38 58 L50 58 L44 80 L63 48 L51 48 Z" fill="#ffd21f" ${s4(3)}/><rect x="33" y="28" width="5" height="50" rx="2.5" fill="#7dffb6"/>`,
  radio: `<rect x="60" y="4" width="8" height="26" rx="3" fill="#2b2b3a" ${s4()}/><rect x="33" y="15" width="9" height="11" rx="2" fill="#2b2b3a" ${s4()}/>
    <rect x="22" y="40" width="8" height="18" rx="2" fill="#3d3d52" ${s4()}/><rect x="28" y="24" width="46" height="70" rx="9" fill="#ff7a1a" ${s4()}/>
    <rect x="36" y="32" width="30" height="16" rx="3" fill="#7df9ff" ${s4()}/><rect x="36" y="56" width="30" height="30" rx="4" fill="#2b2b3a" ${s4()}/>
    ${ln('M41 63 L61 63 M41 71 L61 71 M41 79 L61 79', '#6b6b85', 3)}${ln('M40 36 L48 36', '#fff', 2.5)}`,
  /* ---- Rares ---- */
  poingacier: `<path d="M36 78 L78 78 L84 98 L30 98 Z" fill="#6b7385" ${s4()}/>${fistArt('#9aa3b5', '', '#5ad1ff', '#5c6476')}<circle cx="57" cy="86" r="5" fill="#5ad1ff" ${s4(2.5)}/>`,
  viseur: `<path d="M34 40 L18 10 L52 22 Z" fill="#7df9ff" opacity=".35"/><circle cx="68" cy="20" r="10" fill="none" stroke="#2fc8e8" stroke-width="3"/>${ln('M68 5 L68 35 M53 20 L83 20', '#2fc8e8', 2)}
    <path d="M6 48 C6 34 94 34 94 48 L94 58 C94 64 88 66 82 63 L18 63 C12 66 6 64 6 58 Z" fill="#2b2b3a" ${s4()}/>
    <path d="M16 44 C30 39 70 39 84 44 L82 57 C70 55 30 55 18 57 Z" fill="#7df9ff" ${s4(3)}/>${ln('M24 46 L42 44', '#fff', 3)}`,
  armure: `${chestArt('#5a6b85', '#a9b9d6')}${ln('M26 34 L74 34 M23 50 L77 50 M30 66 L70 66', IK, 3.5)}${ln('M50 22 L50 90', IK, 3)}
    ${[[30, 28], [70, 28], [28, 44], [72, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="${IK}"/>`).join('')}`,
  plaques: `${[[34, 33], [65.2, 33], [49.6, 60]].map(([x, y], i) => `<polygon points="${hexPts(x, y, 18)}" fill="${i === 2 ? '#a3acbe' : '#8d96a8'}" ${s4()}/><circle cx="${x}" cy="${y}" r="4.5" fill="#7dffb6" ${s4(2.5)}/>`).join('')}
    ${ln('M26 24 L33 20', '#d6dbe5', 3)}${ln('M57 24 L64 20', '#d6dbe5', 3)}`,
  injecteur: `<g transform="rotate(-35 50 50)">${ln('M50 76 L50 98', IK, 4)}<rect x="44" y="70" width="12" height="9" rx="2" fill="#8d96a8" ${s4()}/>
    <rect x="44" y="4" width="12" height="16" rx="3" fill="#3d3d52" ${s4()}/><rect x="39" y="17" width="22" height="56" rx="7" fill="#d6dbe5" ${s4()}/>
    <rect x="45" y="26" width="10" height="38" rx="3" fill="#39ff8a" ${s4(3)}/><circle cx="50" cy="34" r="2" fill="#d6ffe6"/><circle cx="51" cy="46" r="1.5" fill="#d6ffe6"/></g>`,
  cape: `<path d="M30 14 L70 14 L88 86 C74 93 62 84 50 91 C38 84 26 93 12 86 Z" fill="#6a4cff" ${s4()}/>${ln('M41 20 L30 86 M59 20 L70 86 M50 20 L50 89', '#4a30c9', 4)}
    <rect x="25" y="8" width="50" height="12" rx="5" fill="#ffd21f" ${s4()}/>${ln('M63 32 L69 60', '#cbbcff', 4)}${spark(76, 40, 7, '#fff')}`,
  batterie: `${ln('M10 12 L18 20 L13 23 L22 32', '#2fc8e8', 3)}${ln('M90 14 L82 22 L87 25 L78 34', '#2fc8e8', 3)}
    <rect x="29" y="15" width="13" height="13" rx="2" fill="#e8392f" ${s4()}/><rect x="58" y="15" width="13" height="13" rx="2" fill="#2b2b3a" ${s4()}/>
    <rect x="16" y="26" width="68" height="62" rx="9" fill="#3d3d52" ${s4()}/><rect x="16" y="44" width="68" height="24" fill="#ffd21f" ${s4()}/>
    <path d="M55 46 L42 58 L50 58 L46 67 L59 54 L51 54 Z" fill="${IK}"/>${ln('M24 34 L40 34', '#6b6b85', 3)}`,
  lame: `<g transform="rotate(28 50 50)"><path d="M44 56 L44 16 C44 10 50 3 57 3 L57 56 Z" fill="#c9f1ff" ${s4()}/>${ln('M53 9 L53 52', '#7df9ff', 3)}
    <rect x="33" y="54" width="34" height="9" rx="4" fill="#ff2fd6" ${s4()}/><rect x="43" y="62" width="14" height="32" rx="5" fill="#2b2b3a" ${s4()}/>${ln('M45 70 L55 70 M45 78 L55 78 M45 86 L55 86', '#6b6b85', 2.5)}</g>
    ${ln('M78 22 C84 28 84 36 80 42 M86 16 C94 26 94 40 88 48', '#ff2fd6', 3)}`,
  lentille: `<path d="M60 50 L99 32 L99 68 Z" fill="#fff6a0" opacity=".85"/><circle cx="40" cy="50" r="31" fill="#c9893a" ${s4()}/><circle cx="40" cy="50" r="21" fill="#bff3ff" ${s4(3)}/>
    ${[0, 90, 180, 270].map(a => `<circle cx="${(40 + 26 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(50 + 26 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="2.5" fill="${IK}"/>`).join('')}
    ${ln('M28 42 C31 36 37 33 43 33', '#fff', 4)}`,
  masque: `${ln('M22 34 L6 30 M78 34 L94 30', IK, 5)}<path d="M22 30 C22 14 78 14 78 30 L76 60 C72 76 62 84 50 84 C38 84 28 76 24 60 Z" fill="#3d3d52" ${s4()}/>
    <ellipse cx="38" cy="38" rx="10" ry="8" fill="#7df9ff" ${s4(3)}/><ellipse cx="62" cy="38" rx="10" ry="8" fill="#7df9ff" ${s4(3)}/>
    <rect x="43" y="58" width="14" height="20" rx="4" fill="#2b2b3a" ${s4()}/>
    ${[28, 72].map(x => `<circle cx="${x}" cy="70" r="13" fill="#8d96a8" ${s4()}/><circle cx="${x}" cy="70" r="6" fill="#5c6476" ${s4(2.5)}/>`).join('')}${ln('M33 35 L37 33', '#fff', 2.5)}${ln('M57 35 L61 33', '#fff', 2.5)}`,
  /* ---- Épiques ---- */
  reacteurs: `${[32, 68].map(x => `<path d="M${x - 8} 74 C${x - 14} 84 ${x - 6} 96 ${x} 99 C${x + 6} 96 ${x + 14} 84 ${x + 8} 74 Z" fill="#ff7a1a" ${s4(3)}/><path d="M${x - 4} 76 C${x - 6} 84 ${x - 2} 90 ${x} 92 C${x + 2} 90 ${x + 6} 84 ${x + 4} 76 Z" fill="#ffd21f"/>`).join('')}
    ${[20, 56].map(x => `<rect x="${x}" y="14" width="24" height="58" rx="11" fill="#d6dbe5" ${s4()}/><path d="M${x + 4} 70 L${x + 20} 70 L${x + 22} 79 L${x + 2} 79 Z" fill="#3d3d52" ${s4()}/><rect x="${x + 5}" y="22" width="5" height="40" rx="2.5" fill="#fff"/>`).join('')}
    <rect x="40" y="26" width="20" height="36" rx="4" fill="#e8392f" ${s4()}/><circle cx="50" cy="38" r="4" fill="#ffd21f" ${s4(2)}/>`,
  embleme: `<path d="M14 22 L24 22 L24 13 L36 13 L36 22 L44 22 L44 13 L56 13 L56 22 L64 22 L64 13 L76 13 L76 22 L86 22 L86 50 C86 72 70 86 50 94 C30 86 14 72 14 50 Z" fill="#ffd21f" ${s4()}/>
    <path d="M26 32 L74 32 L74 52 C74 66 64 76 50 82 C36 76 26 66 26 52 Z" fill="#ffb300" ${s4(3)}/><path d="M42 79 L42 62 C42 54 58 54 58 62 L58 76" fill="#7a4a10" ${s4(3)}/>
    ${ln('M32 40 L44 40 M56 40 L68 40 M38 48 L50 48 M50 48 L62 48', '#c98600', 3)}${ln('M20 28 L20 44', '#fff6c9', 4)}`,
  generateur: `<path d="M12 68 C12 22 88 22 88 68 Z" fill="#7df9ff" fill-opacity=".3" stroke="#2fc8e8" stroke-width="3"/>
    ${[[34, 44], [50, 34], [66, 44], [50, 54]].map(([x, y]) => `<polygon points="${hexPts(x, y, 8)}" fill="none" stroke="#bff8ff" stroke-width="2"/>`).join('')}
    <rect x="24" y="64" width="52" height="26" rx="9" fill="#3d3d52" ${s4()}/><circle cx="50" cy="66" r="9" fill="#7df9ff" ${s4(3)}/><rect x="30" y="76" width="10" height="5" rx="2" fill="#7dffb6"/><rect x="60" y="76" width="10" height="5" rx="2" fill="#ff4fd8"/>`,
  exo: `${ln('M24 22 L40 60 L78 74', IK, 15)}${ln('M24 22 L40 60 L78 74', '#ffb300', 8)}${ln('M32 24 L46 52', '#d6dbe5', 5)}${ln('M48 54 L72 64', '#d6dbe5', 5)}
    ${[[24, 22], [40, 60], [78, 74]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#3d3d52" ${s4()}/><circle cx="${x}" cy="${y}" r="3" fill="#ffd21f"/>`).join('')}
    ${ln('M84 68 L95 62 M84 80 L95 87', IK, 6)}`,
  cristal: `${ln('M14 86 C26 80 38 92 50 86 C62 80 74 92 86 86', '#b98cff', 4)}${ln('M20 28 C13 40 13 54 20 64 M80 28 C87 40 87 54 80 64', '#b98cff', 4)}
    <path d="M50 6 L70 32 L60 72 L40 72 L30 32 Z" fill="#a46bff" ${s4()}/>${ln('M50 6 L50 72 M30 32 L70 32 M50 6 L40 32 L50 72 M50 6 L60 32', '#dcc6ff', 2.5)}${ln('M36 30 L44 14', '#fff', 3)}`,
  coeur: `${ln('M36 14 L36 4 M64 14 L64 4', IK, 7)}${ln('M36 13 L36 6 M64 13 L64 6', '#8d96a8', 3)}
    <path d="M50 88 C20 66 10 50 10 34 C10 20 22 12 34 12 C42 12 48 18 50 24 C52 18 58 12 66 12 C78 12 90 20 90 34 C90 50 80 66 50 88 Z" fill="#8d96a8" ${s4()}/>
    ${ln('M22 50 L34 50 M66 50 L78 50 M50 66 L50 78', '#5c6476', 3)}<circle cx="50" cy="44" r="15" fill="#39ff8a" ${s4(3)}/><circle cx="50" cy="44" r="6" fill="#d6ffe6"/>${ln('M20 28 C22 22 28 18 34 18', '#d6dbe5', 4)}`,
  blindage: `<path d="M18 14 L82 14 L82 70 C82 82 66 92 50 94 C34 92 18 82 18 70 Z" fill="#3b6fd6" ${s4()}/>
    ${[28, 46, 64].map((y, i) => ln(i % 2 ? `M18 ${y} Q24 ${y + 12} 30 ${y} Q40 ${y + 12} 50 ${y} Q60 ${y + 12} 70 ${y} Q76 ${y + 12} 82 ${y}` : `M18 ${y} Q29 ${y + 12} 40 ${y} Q50 ${y + 12} 60 ${y} Q71 ${y + 12} 82 ${y}`, IK, 3)).join('')}
    ${ln('M24 20 L40 20', '#9cc0ff', 4)}${ln('M58 20 L74 20', '#9cc0ff', 4)}`,
  griffes: `${ln('M62 12 L70 19 L63 23 L74 31', '#ffd21f', 3)}${ln('M18 22 L12 31 L19 33 L11 42', '#ffd21f', 3)}
    ${[0, 17, 34].map(d => `<path d="M${30 + d} 70 C${26 + d} 44 ${30 + d} 20 ${40 + d} 6 C${40 + d} 26 ${40 + d} 46 ${42 + d} 70 Z" fill="#d6dbe5" ${s4()}/>`).join('')}
    <rect x="22" y="66" width="58" height="27" rx="9" fill="#3d3d52" ${s4()}/>${ln('M30 76 L72 76', '#6b6b85', 3)}`,
  /* ---- Légendaires ---- */
  bracelets: `${ln('M4 28 C24 16 38 24 48 38', '#ff4fd8', 5)}${ln('M96 40 C80 30 70 40 66 56', '#7df9ff', 5)}
    ${[[34, 52], [64, 70]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="12" fill="none" stroke="${IK}" stroke-width="13"/><ellipse cx="${x}" cy="${y}" rx="22" ry="12" fill="none" stroke="#ffd21f" stroke-width="7"/>
      <path d="M${x - 16} ${y - 6} C${x - 8} ${y - 11} ${x + 4} ${y - 12} ${x + 12} ${y - 9}" stroke="#fff6c9" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="${y + 12}" r="4.5" fill="#ff4fd8" ${s4(2.5)}/>`).join('')}`,
  couronne: `<path d="M14 74 L10 28 L32 50 L50 18 L68 50 L90 28 L86 74 Z" fill="#ffd21f" ${s4()}/>${[[10, 28], [50, 18], [90, 28]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ffd21f" ${s4(3)}/>`).join('')}
    <rect x="12" y="70" width="76" height="16" rx="4" fill="#ffb300" ${s4()}/><path d="M50 40 L60 53 L50 66 L40 53 Z" fill="#a46bff" ${s4(3)}/>${ln('M47 46 L50 43', '#fff', 2.5)}
    <circle cx="28" cy="78" r="3.5" fill="#e8392f" ${s4(2)}/><circle cx="50" cy="78" r="3.5" fill="#2fa3ff" ${s4(2)}/><circle cx="72" cy="78" r="3.5" fill="#e8392f" ${s4(2)}/>${ln('M20 62 L18 40', '#fff6c9', 3)}`,
  noyau: `<circle cx="50" cy="50" r="32" fill="#ff4fd8" opacity=".3"/><circle cx="50" cy="50" r="22" fill="#ff7af0" ${s4(3)}/><circle cx="50" cy="50" r="10" fill="#fff"/>
    ${ln('M38 40 L44 46 L40 50 L46 56 M62 38 L56 46 L62 50 L56 58', '#fff', 2)}
    <ellipse cx="50" cy="50" rx="34" ry="38" fill="none" stroke="${IK}" stroke-width="6"/><ellipse cx="50" cy="50" rx="14" ry="38" fill="none" stroke="${IK}" stroke-width="5"/>
    <rect x="34" y="6" width="32" height="10" rx="3" fill="#8d96a8" ${s4()}/><rect x="34" y="84" width="32" height="10" rx="3" fill="#8d96a8" ${s4()}/>`,
  egide: `<circle cx="50" cy="50" r="42" fill="#c9893a" ${s4()}/><circle cx="50" cy="50" r="31" fill="#5a3a1e" ${s4(3)}/>
    ${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<circle cx="${(50 + 37 * Math.cos(a)).toFixed(1)}" cy="${(50 + 37 * Math.sin(a)).toFixed(1)}" r="3" fill="#ffd21f" ${s4(1.5)}/>`; }).join('')}
    ${ln('M50 32 L50 70 M50 46 L37 33 M50 46 L63 33 M50 58 L40 68 M50 58 L60 68', '#ffd21f', 6)}${ln('M24 34 C28 26 34 20 42 17', '#f2c27a', 4)}`,
  /* ---- Mythiques ---- */
  sceptre: `<circle cx="50" cy="26" r="23" fill="#a46bff" opacity=".3"/><rect x="44" y="40" width="12" height="56" rx="4" fill="#2b2b3a" ${s4()}/>
    <rect x="41" y="60" width="18" height="6" rx="2" fill="#ffd21f" ${s4(2.5)}/><rect x="41" y="86" width="18" height="6" rx="2" fill="#ffd21f" ${s4(2.5)}/>
    <circle cx="50" cy="26" r="16" fill="#3a0f4d" ${s4()}/>${ln('M43 22 C47 15 58 19 56 28 C54 34 44 32 46 26', '#ff2f5a', 3)}
    ${ln('M31 28 C31 41 40 46 50 46 C60 46 69 41 69 28', IK, 9)}${ln('M31 28 C31 41 40 46 50 46 C60 46 69 41 69 28', '#ffd21f', 4)}`,
  armurefeu: `${chestArt('#4a3a35', '#7a655c')}${ln('M30 30 L40 44 L34 56 M62 26 L57 40 L67 52 L61 66 M44 70 L52 82 M26 50 L22 62', '#ff5a1a', 5)}
    ${ln('M30 30 L40 44 L34 56 M62 26 L57 40 L67 52 L61 66 M44 70 L52 82', '#ffd21f', 1.8)}`,
  marteau: `<rect x="44" y="38" width="12" height="58" rx="4" fill="#6e3f1d" ${s4()}/>${ln('M44 60 L56 66 M44 72 L56 78 M44 84 L56 90', '#3d2410', 3)}
    <rect x="4" y="13" width="11" height="26" rx="3" fill="#ffd21f" ${s4()}/><rect x="85" y="13" width="11" height="26" rx="3" fill="#ffd21f" ${s4()}/>
    <rect x="12" y="7" width="76" height="38" rx="6" fill="#c4141f" ${s4()}/>${ln('M34 13 L28 25 L37 25 L31 39 M66 13 L60 25 L69 25 L63 39', '#ffd21f', 3.5)}${ln('M18 13 L18 24', '#ff7a7a', 3)}`,
  /* ---- Célestes ---- */
  aureole: `<ellipse cx="50" cy="54" rx="40" ry="17" fill="none" stroke="${IK}" stroke-width="15"/><ellipse cx="50" cy="54" rx="40" ry="17" fill="none" stroke="#7fe9ff" stroke-width="9"/>
    <ellipse cx="50" cy="54" rx="40" ry="17" fill="none" stroke="#ff9be8" stroke-width="9" stroke-dasharray="22 40"/><ellipse cx="50" cy="54" rx="40" ry="17" fill="none" stroke="#fff3a0" stroke-width="9" stroke-dasharray="12 50" stroke-dashoffset="30"/>
    ${spark(18, 24, 8, '#fff3a0')}${spark(80, 20, 10, '#7fe9ff')}${spark(54, 14, 6, '#ff9be8')}${spark(86, 82, 6, '#fff3a0')}`,
  ailes: `<g>${['', 'transform="translate(100 0) scale(-1 1)"'].map(t => `<g ${t}><path d="M47 52 L8 12 L18 38 L2 42 L20 56 L6 72 L28 70 L38 90 Z" fill="#7fe9ff" ${s4()}/>
      ${ln('M47 52 L18 38 M47 52 L20 56 M47 52 L28 70', '#ff9be8', 2.5)}${ln('M14 24 L22 34', '#fff', 3)}</g>`).join('')}</g>${spark(50, 50, 12, '#fff3a0')}`,
};

/* Artéfacts des chefs (Armurerie). */
const ART_ART = {
  couronne: `<path d="M16 72 L14 30 L30 46 L40 22 L50 40 L60 22 L70 46 L86 30 L84 72 Z" fill="#d6dbe5" ${s4()}/><rect x="13" y="66" width="74" height="18" rx="4" fill="#c4141f" ${s4()}/>
    ${spark(50, 75, 7, '#ffd21f')}${ln('M22 58 L20 40', '#fff', 3)}${[[14, 30], [40, 22], [60, 22], [86, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#ffd21f" ${s4(2.5)}/>`).join('')}`,
  egide: `<path d="M50 6 L88 18 L84 54 C80 74 66 88 50 96 C34 88 20 74 16 54 L12 18 Z" fill="#ffd21f" ${s4()}/><path d="M50 16 L78 25 L75 53 C72 69 62 80 50 86 C38 80 28 69 25 53 L22 25 Z" fill="#2f5fd0" ${s4(3)}/>
    ${spark(50, 50, 15, '#fff')}${ln('M30 30 L44 25', '#7fa6ff', 3)}`,
  amulette: `${ln('M20 8 C20 40 80 40 80 8', IK, 6)}${ln('M20 8 C20 40 80 40 80 8', '#ffd21f', 2.5)}<circle cx="50" cy="38" r="5" fill="#ffd21f" ${s4(3)}/>
    <path d="M50 92 C24 74 16 62 16 50 C16 40 24 34 33 34 C40 34 46 38 50 44 C54 38 60 34 67 34 C76 34 84 40 84 50 C84 62 76 74 50 92 Z" fill="#ffd21f" ${s4()}/>
    <path d="M50 82 C31 68 26 60 26 52 C26 46 30 42 36 42 C42 42 46 46 50 52 C54 46 58 42 64 42 C70 42 74 46 74 52 C74 60 69 68 50 82 Z" fill="#e8392f" ${s4(2.5)}/>${ln('M32 50 C33 47 36 46 39 46', '#fff', 3)}`,
  grimoire: `<path d="M18 14 L80 14 C84 14 86 16 86 20 L86 88 L24 88 C20 88 18 86 18 82 Z" fill="#6a2fb0" ${s4()}/><rect x="18" y="78" width="66" height="10" fill="#f2e6c9" ${s4(3)}/>
    ${[[18, 14], [86, 14]].map(([x, y]) => `<path d="M${x} ${y + 12} L${x} ${y} L${x === 18 ? x + 12 : x - 12} ${y} Z" fill="#ffd21f" ${s4(2.5)}/>`).join('')}
    <circle cx="52" cy="46" r="15" fill="#ffd21f" ${s4(3)}/><ellipse cx="52" cy="46" rx="9" ry="5" fill="#fff" ${s4(2)}/><circle cx="52" cy="46" r="3" fill="${IK}"/>
    <rect x="80" y="40" width="12" height="14" rx="3" fill="#ffd21f" ${s4(3)}/>${ln('M26 22 L26 70', '#9a6be0', 4)}`,
  orbe: `<rect x="30" y="80" width="40" height="12" rx="4" fill="#6e3f1d" ${s4()}/><path d="M36 80 L40 70 L60 70 L64 80" fill="#8d96a8" ${s4()}/>
    <circle cx="50" cy="42" r="32" fill="#2f5fd0" ${s4()}/>${ln('M54 18 L42 40 L54 42 L44 64', '#ffd21f', 5)}${ln('M54 18 L42 40 L54 42 L44 64', '#fff', 1.8)}
    ${ln('M28 30 C32 22 38 18 46 16', '#9cc0ff', 4)}`,
  cape: `<path d="M28 14 L72 14 L90 88 C76 94 62 85 50 92 C38 85 24 94 10 88 Z" fill="#c4141f" ${s4()}/>${ln('M40 20 L28 86 M60 20 L72 86', '#8a0d16', 4)}
    <rect x="24" y="8" width="52" height="12" rx="5" fill="#2b2b3a" ${s4()}/><circle cx="50" cy="16" r="10" fill="#ffd21f" ${s4(3)}/>${ln('M50 16 C50 12 55 12 55 16 C55 21 46 21 46 15 C46 9 58 9 58 16', IK, 2)}`,
  etendard: `<rect x="14" y="6" width="8" height="90" rx="3" fill="#6e3f1d" ${s4()}/><circle cx="18" cy="7" r="6" fill="#ffd21f" ${s4(3)}/>
    <path d="M22 14 L88 14 L76 34 L88 54 L22 54 Z" fill="#c4141f" ${s4()}/>${ln('M40 42 L52 30 L64 42 M40 50 L52 38 L64 50', '#ffd21f', 4)}${ln('M28 20 L50 20', '#ff7a7a', 3)}`,
  gantelet: `<path d="M36 78 L78 78 L84 98 L30 98 Z" fill="#c98600" ${s4()}/>${fistArt('#ffd21f', '', '', '#c98600')}<circle cx="57" cy="87" r="7" fill="#7df9ff" ${s4(3)}/>${ln('M52 87 C54 84 56 90 58 87 C60 84 62 90 63 87', IK, 1.6)}`,
  sablier: `<rect x="16" y="6" width="68" height="10" rx="3" fill="#6e3f1d" ${s4()}/><rect x="16" y="84" width="68" height="10" rx="3" fill="#6e3f1d" ${s4()}/>
    <path d="M26 16 L74 16 C74 36 56 44 56 50 C56 56 74 64 74 84 L26 84 C26 64 44 56 44 50 C44 44 26 36 26 16 Z" fill="#bff3ff" fill-opacity=".7" ${s4()}/>
    <path d="M34 72 C40 66 60 66 66 72 L70 84 L30 84 Z" fill="#ffd21f"/><path d="M40 26 L60 26 C58 34 52 40 50 44 C48 40 42 34 40 26 Z" fill="#ffd21f"/>
    ${ln('M62 20 L56 32 L64 38 L58 48', IK, 3)}${ln('M32 22 L34 34', '#fff', 3)}`,
};

const artSvg = body => `<svg class="itart" viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;
const itemSVG = x => artSvg(ITEM_ART[x] || '');
const artefactSVG = a => artSvg(ART_ART[a] || '');
/* Rareté en étoiles : Commun 1 … Céleste 6. */
const RAR_N = { C: 1, R: 2, E: 3, L: 4, M: 5, X: 6 };
const RAR_NAME = { C: 'Commun', R: 'Rare', E: 'Épique', L: 'Légendaire', M: 'Mythique', X: 'Céleste' };
const rarStars = (r, big) => `<span class="rstars r${r}${big ? ' big' : ''}" title="${RAR_NAME[r] || ''}">${Array.from({ length: RAR_N[r] || 1 }, (_, i) => `<i style="--i:${i}">★</i>`).join('')}</span>`;

/* Fenêtre « butin » : list = [['it', id] | ['art', id], …]. */
function lootHTML(list, title) {
  const one = ([k, id]) => {
    const it = k === 'it', o = it ? ITEMS[id] : ARTS[id];
    if (!o) return '';
    const fx = it ? itemText(id, null, 1) : o.d;
    return `<div class="loot r${o.rar}"><div class="loot-art">${it ? itemSVG(id) : artefactSVG(id)}</div>
      ${rarStars(o.rar, 1)}<b class="loot-n">${o.n}</b><small class="loot-k">${RAR_NAME[o.rar]} · ${it ? 'équipement' : 'artéfact de chef'}</small><p>${fx}</p></div>`;
  };
  const hasIt = list.some(l => l[0] === 'it'), hasArt = list.some(l => l[0] === 'art');
  return `${mhead(title || (list.length > 1 ? 'Butin !' : hasArt ? 'Nouvel artéfact !' : 'Nouvel objet !'))}
    <div class="loots">${list.map(one).join('')}</div>
    <p class="narr center">${hasIt ? 'Équipe-le depuis la fiche d’un héros (3 emplacements par héros).' : ''}${hasIt && hasArt ? ' ' : ''}${hasArt ? 'Un artéfact se porte par le chef d’une faction, dans l’Armurerie.' : ''}</p>
    <div class="row center"><button class="btn primary big" data-act="close">Super !</button>${hasIt ? '<button class="btn" data-act="go" data-to="gear">Atelier</button>' : ''}${hasArt ? '<button class="btn" data-act="go" data-to="armory">Armurerie</button>' : ''}</div>`;
}
function showLoot(list, title) { if (!list || !list.length) return; openModal(lootHTML(list, title), true); SFX.play('ult'); }
/* Petite rangée de butin sur l'écran de fin de combat. */
const lootRowHTML = list => `<div class="lootrow">${list.map(([k, id]) => { const o = k === 'it' ? ITEMS[id] : ARTS[id]; return o ? `<button class="lootmini r${o.rar}" data-act="lootshow" data-k="${k}" data-id="${id}">${k === 'it' ? itemSVG(id) : artefactSVG(id)}<span><b>${o.n}</b>${rarStars(o.rar)}</span></button>` : ''; }).join('')}</div>`;
ACT.lootshow = el => showLoot([[el.dataset.k, el.dataset.id]]);
