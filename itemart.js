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

/* ---- Implants de la Patrouille de nuit ---- */
const flameArt = (x, y, h, c, ci) => `<path d="M${x} ${y} C${x - 12} ${y - 8} ${x - 5} ${y - h * 0.6} ${x} ${y - h} C${x + 4} ${y - h * 0.55} ${x + 12} ${y - 8} ${x} ${y} Z" fill="${c}" ${s4(3)}/>
  <path d="M${x} ${y - 3} C${x - 6} ${y - 7} ${x - 2} ${y - h * 0.45} ${x} ${y - h * 0.68} C${x + 2} ${y - h * 0.42} ${x + 6} ${y - 7} ${x} ${y - 3} Z" fill="${ci}"/>`;
const heartPath = 'M50 92 C22 74 8 56 8 38 C8 24 18 14 31 14 C40 14 46 19 50 27 C54 19 60 14 69 14 C82 14 92 24 92 38 C92 56 78 74 50 92 Z';
const nanoBot = (x, y, r, c) => `${ln(`M${x - r * .9} ${y + r * .5} L${x - r * 1.4} ${y + r * 1.2} M${x + r * .9} ${y + r * .5} L${x + r * 1.4} ${y + r * 1.2} M${x - r * .4} ${y + r} L${x - r * .6} ${y + r * 1.5} M${x + r * .4} ${y + r} L${x + r * .6} ${y + r * 1.5}`, IK, 3)}
  ${ln(`M${x} ${y - r} L${x} ${y - r * 1.45}`, IK, 3)}<circle cx="${x}" cy="${y - r * 1.5}" r="3" fill="#5dff9e" ${s4(2)}/>
  <circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${s4(3)}/><circle cx="${x}" cy="${y - r * .1}" r="${r * .4}" fill="#fff" ${s4(2.5)}/><circle cx="${x + r * .08}" cy="${y - r * .1}" r="${r * .17}" fill="${IK}"/>`;
const IMP_ART = {
  reacteur: `<circle cx="50" cy="50" r="42" fill="#ffd21f" opacity=".2"/>${ln('M12 40 L20 44 L14 48 L22 52', '#ffd21f', 3)}${ln('M88 40 L80 44 L86 48 L78 52', '#ffd21f', 3)}
    <rect x="38" y="5" width="24" height="11" rx="3" fill="#8d96a8" ${s4()}/><rect x="26" y="14" width="48" height="14" rx="5" fill="#6b7385" ${s4()}/>
    <rect x="30" y="27" width="40" height="46" fill="#bff6ff" ${s4()}/>${ln('M36 33 L36 66', '#fff', 4)}
    <path d="M56 31 L40 54 L50 54 L44 71 L62 46 L52 46 L60 31 Z" fill="#ffd21f" ${s4(3)}/>
    <rect x="26" y="72" width="48" height="14" rx="5" fill="#6b7385" ${s4()}/><rect x="34" y="85" width="32" height="9" rx="3" fill="#3d3d52" ${s4()}/>${ln('M31 18 L44 18', '#b9c0cc', 3)}`,
  batterie: `${spark(14, 28, 7, '#ff7af0')}${spark(86, 80, 6, '#ff4fd8')}<rect x="40" y="7" width="20" height="12" rx="3" fill="#8d96a8" ${s4()}/>
    <polygon points="${hexPts(50, 56, 38)}" fill="#3d2a6b" ${s4()}/><polygon points="${hexPts(50, 56, 27)}" fill="#1e1533" ${s4(3)}/>${ln('M23 42 L23 68', '#7d63c4', 4)}
    ${[[40, 0], [50, 0], [60, 1], [70, 1]].map(([y, on]) => `<rect x="36" y="${y}" width="28" height="7" rx="2" fill="${on ? '#ff4fd8' : '#3d2a6b'}" ${s4(2)}/>`).join('')}${ln('M39 72 L47 72', '#ffc2f4', 2)}`,
  turbo: `${ln('M4 34 L20 34 M2 50 L16 50 M4 66 L20 66', IK, 3)}<circle cx="57" cy="50" r="38" fill="#ff7a1a" ${s4()}/><circle cx="57" cy="50" r="28" fill="#d6dbe5" ${s4(3)}/>
    ${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="57" cy="37" rx="7" ry="12" fill="#8d96a8" ${s4(3)} transform="rotate(${a} 57 50) rotate(28 57 37)"/>`).join('')}
    <circle cx="57" cy="50" r="8" fill="#3d3d52" ${s4(3)}/><circle cx="55" cy="48" r="2.5" fill="#fff"/>${ln('M30 28 C36 20 44 16 53 15', '#ffb36b', 5)}`,
  blindage: `${[[64, '#5a6b85'], [42, '#6f82a3'], [20, '#8d9fc0']].map(([y, c]) => `<path d="M14 ${y} C30 ${y - 10} 70 ${y - 10} 86 ${y} L84 ${y + 20} C68 ${y + 11} 32 ${y + 11} 16 ${y + 20} Z" fill="${c}" ${s4()}/>
    ${ln(`M26 ${y + 1} C40 ${y - 5} 60 ${y - 5} 74 ${y + 1}`, '#c9d6ee', 3)}<circle cx="24" cy="${y + 9}" r="3" fill="#d6dbe5" ${s4(2)}/><circle cx="76" cy="${y + 9}" r="3" fill="#d6dbe5" ${s4(2)}/>`).join('')}`,
  adrenaline: `${ln('M16 58 L16 34 M8 42 L16 34 L24 42', IK, 9)}${ln('M16 58 L16 34 M8 42 L16 34 L24 42', '#ffd21f', 4)}
    ${ln('M86 46 L86 20 M78 28 L86 20 L94 28', IK, 9)}${ln('M86 46 L86 20 M78 28 L86 20 L94 28', '#ffd21f', 4)}
    <g transform="rotate(15 50 55)"><rect x="38" y="8" width="24" height="13" rx="3" fill="#8d96a8" ${s4()}/><path d="M36 20 L64 20 L64 78 C64 90 36 90 36 78 Z" fill="#e9f7ff" ${s4()}/>
    <path d="M38.5 44 L61.5 44 L61.5 78 C61.5 87 38.5 87 38.5 78 Z" fill="#e8392f"/>${ln('M38 44 L62 44', IK, 3)}${ln('M43 26 L43 38', '#fff', 4)}
    <circle cx="54" cy="60" r="3.5" fill="#ff9a8f"/><circle cx="48" cy="72" r="2.5" fill="#ff9a8f"/>${ln('M43 52 L43 74', '#ff7a70', 3)}</g>`,
  nanobots: `${spark(82, 20, 7, '#5dff9e')}${nanoBot(22, 30, 10, '#5dd39e')}${nanoBot(80, 76, 11, '#5dd39e')}${nanoBot(50, 52, 21, '#16c26b')}
    <path d="M16 68 h8 v8 h8 v8 h-8 v8 h-8 v-8 h-8 v-8 h8 z" fill="#16c26b" ${s4(3)}/>`,
  tourelle: `${ln('M50 66 L24 94 M50 66 L76 94 M50 66 L50 94', IK, 8)}${ln('M50 66 L24 94 M50 66 L76 94 M50 66 L50 94', '#6b7385', 3)}
    <rect x="62" y="34" width="30" height="11" rx="3" fill="#3d3d52" ${s4()}/><rect x="88" y="30" width="9" height="19" rx="2" fill="#2b2b3a" ${s4()}/>
    <path d="M22 58 C22 30 34 20 50 20 C66 20 78 30 78 58 Z" fill="#8d96a8" ${s4()}/>${ln('M24 50 L76 50', IK, 3)}${ln('M30 44 C30 34 36 27 44 25', '#d6dbe5', 4)}
    <rect x="36" y="57" width="28" height="12" rx="3" fill="#3d3d52" ${s4()}/><circle cx="46" cy="38" r="9" fill="#ff3b3b" ${s4(3)}/><circle cx="43" cy="35" r="2.5" fill="#fff"/>`,
  egide: `<polygon points="${hexPts(50, 40, 34)}" fill="#7df9ff" fill-opacity=".35" stroke="#2fc8e8" stroke-width="4" stroke-linejoin="round"/>
    ${[[0, 0], ...[0, 60, 120, 180, 240, 300].map(a => [16.5 * Math.cos(a * Math.PI / 180), 16.5 * Math.sin(a * Math.PI / 180)])].map(([dx, dy]) => `<polygon points="${hexPts(50 + dx, 40 + dy, 9)}" fill="none" stroke="#2fc8e8" stroke-width="2.5"/>`).join('')}
    ${ln('M27 26 L27 50', '#e0fdff', 4)}<rect x="42" y="72" width="16" height="12" rx="3" fill="#3d3d52" ${s4()}/>
    <rect x="28" y="81" width="44" height="14" rx="5" fill="#6b7385" ${s4()}/><circle cx="50" cy="88" r="3.5" fill="#7df9ff" ${s4(2)}/>${ln('M33 85 L40 85', '#b9c0cc', 3)}`,
  sacoche: `${ln('M22 42 C22 4 78 4 78 42', IK, 8)}${ln('M22 42 C22 4 78 4 78 42', '#8a5a2b', 3.5)}
    <g transform="rotate(-10 40 34)"><rect x="28" y="16" width="24" height="34" rx="3" fill="#fff" ${s4(3)}/><rect x="32" y="20" width="16" height="11" rx="2" fill="#2fa3ff"/></g>
    <g transform="rotate(12 60 34)"><rect x="48" y="12" width="26" height="36" rx="3" fill="#fff" ${s4(3)}/><rect x="52" y="16" width="18" height="12" rx="2" fill="#ffd21f"/><circle cx="53" cy="17" r="4" fill="#e8392f" ${s4(2)}/></g>
    <rect x="12" y="38" width="76" height="54" rx="10" fill="#9a6235" ${s4()}/><path d="M20 84 L80 84" stroke="#c98a4a" stroke-width="3" stroke-dasharray="5 5"/>
    <path d="M12 46 C12 40 16 38 22 38 L78 38 C84 38 88 40 88 46 L88 60 C88 68 80 70 72 70 L28 70 C20 70 12 68 12 60 Z" fill="#7a4a24" ${s4()}/>${ln('M20 46 L34 44', '#a8703f', 4)}
    <rect x="42" y="62" width="16" height="14" rx="3" fill="#ffd21f" ${s4(3)}/>${ln('M50 65 L50 73', IK, 3)}`,
  escorte: `${[18, 82].map(x => `${ln(`M50 50 L${x} 33`, IK, 8)}${ln(`M50 50 L${x} 33`, '#8d96a8', 3)}<rect x="${x - 3}" y="25" width="6" height="9" rx="2" fill="#3d3d52" ${s4(2.5)}/>
    <ellipse cx="${x}" cy="25" rx="17" ry="5" fill="#d6dbe5" fill-opacity=".75" ${s4(3)}/>`).join('')}
    ${ln('M37 64 L31 84 M63 64 L69 84', IK, 4)}${ln('M22 85 L38 85 M62 85 L78 85', IK, 5)}${ln('M50 39 L50 30', IK, 3)}<circle cx="50" cy="28" r="3.5" fill="#ff3b3b" ${s4(2)}/>
    <rect x="30" y="38" width="40" height="28" rx="12" fill="#2fa3ff" ${s4()}/>${ln('M37 45 L47 43', '#a9d8ff', 4)}
    <circle cx="50" cy="67" r="10" fill="#2b2b3a" ${s4(3)}/><circle cx="50" cy="67" r="5" fill="#7df9ff"/><circle cx="47.5" cy="64.5" r="2" fill="#fff"/>`,
  braise: `<circle cx="50" cy="58" r="42" fill="#ff7a1a" opacity=".18"/>${flameArt(32, 40, 24, '#ff7a1a', '#ffd21f')}${flameArt(68, 40, 24, '#ff7a1a', '#ffd21f')}${flameArt(50, 42, 38, '#ff5a1a', '#ffd21f')}
    <path d="M50 94 C24 78 12 62 12 48 C12 36 21 28 32 28 C41 28 47 33 50 40 C53 33 59 28 68 28 C79 28 88 36 88 48 C88 62 76 78 50 94 Z" fill="#4a2620" ${s4()}/>
    ${ln('M28 44 L38 54 L32 66 M64 40 L60 54 L70 62 L64 76 M46 62 L52 74', '#ff7a1a', 5)}${ln('M28 44 L38 54 L32 66 M64 40 L60 54 L70 62 L64 76 M46 62 L52 74', '#ffd21f', 2)}`,
  noyau: `<circle cx="50" cy="50" r="44" fill="#7df9ff" opacity=".2"/>${ln('M24 27 L24 73 M76 27 L76 73', IK, 7)}${ln('M24 27 L24 73 M76 27 L76 73', '#8d96a8', 3)}
    <circle cx="50" cy="50" r="26" fill="#bff6ff" ${s4()}/>${ln('M50 37 L50 63 M38.7 43.5 L61.3 56.5 M38.7 56.5 L61.3 43.5', '#2fa3ff', 4)}
    ${ln('M46 37 L50 41 L54 37 M46 63 L50 59 L54 63', '#2fa3ff', 3)}${ln('M35 40 C37 34 41 31 46 30', '#fff', 4)}
    <path d="M20 22 L80 22 L72 32 L28 32 Z" fill="#6b7385" ${s4()}/><path d="M20 78 L80 78 L72 68 L28 68 Z" fill="#6b7385" ${s4()}/>
    <polygon points="44,22 50,6 56,22" fill="#bff6ff" ${s4(3)}/><polygon points="44,78 50,94 56,78" fill="#bff6ff" ${s4(3)}/>`,
  champ: `<path d="M50 60 L8 12 C30 0 70 0 92 12 Z" fill="#b98cff" fill-opacity=".3"/>${ln('M17 18 C38 9 62 9 83 18 M28 31 C42 24 58 24 72 31 M38 44 C46 40 54 40 62 44', '#a46bff', 3)}
    ${spark(16, 46, 5, '#e0c8ff')}${spark(84, 42, 6, '#e0c8ff')}<path d="M28 95 L34 82 L66 82 L72 95 Z" fill="#3d3d52" ${s4()}/><rect x="45" y="68" width="10" height="15" fill="#6b7385" ${s4(3)}/>
    <path d="M30 60 C30 75 70 75 70 60 Z" fill="#d6dbe5" ${s4()}/><ellipse cx="50" cy="60" rx="20" ry="6" fill="#6a4cff" ${s4(3)}/><circle cx="50" cy="58" r="5" fill="#e0c8ff" ${s4(2)}/>`,
  fureur: `<path d="M16 88 C6 66 12 46 22 34 C22 44 26 48 30 48 C26 32 36 16 50 5 C48 20 54 27 60 29 C60 21 66 15 75 12 C71 25 77 35 84 39 C84 33 88 29 93 28 C98 50 96 72 88 88 Z" fill="#ff7a1a" ${s4(3)}/>
    <path d="M26 86 C20 70 24 58 30 50 C32 58 36 60 40 58 C38 44 44 32 51 23 C51 35 57 41 63 41 C63 35 69 31 74 29 C72 39 78 47 82 49 C86 64 84 76 78 86 Z" fill="#ffd21f"/>
    <g transform="translate(6 10) scale(.88)">${fistArt('#e8392f', '', '#ffd21f', '#8a0d16')}</g>${ln('M6 14 C10 16 12 16 14 12 M18 12 C20 16 22 16 26 14 M26 24 C22 22 20 22 18 26 M14 26 C12 22 10 22 6 24', '#e8392f', 4)}`,
  sangfroid: `<path d="${heartPath}" fill="#2fa3ff" ${s4()}/>${ln('M18 32 C20 25 24 21 30 20', '#fff', 5)}${ln('M74 22 C80 24 84 28 86 34', '#8fd0ff', 4)}
    ${[IK, '#fff'].map((c, i) => ln('M50 34 L50 74 M32.7 44 L67.3 64 M32.7 64 L67.3 44 M43 37 L50 43 L57 37 M43 71 L50 65 L57 71', c, i ? 3.5 : 8)).join('')}
    <path d="M86 70 C80 80 80 88 86 88 C92 88 92 80 86 70 Z" fill="#e8392f" ${s4(3)}/>${ln('M84.5 79 L84.5 83', '#ff9a8f', 2)}`,
  aimant: `${ln('M50 58 C42 52 58 44 50 36 C42 28 58 20 50 12', '#ff4fd8', 5)}<circle cx="27" cy="14" r="5" fill="#ff7af0" ${s4(2)}/><circle cx="74" cy="9" r="4" fill="#ff7af0" ${s4(2)}/><circle cx="89" cy="22" r="3" fill="#ff7af0" ${s4(2)}/>
    ${ln('M14 18 L18 26 M86 32 L80 36', '#ff4fd8', 3)}<path d="M18 62 L18 30 L38 30 L38 62 C38 74 62 74 62 62 L62 30 L82 30 L82 62 C82 96 18 96 18 62 Z" fill="#e8392f" ${s4()}/>
    <rect x="18" y="30" width="20" height="14" fill="#d6dbe5" ${s4()}/><rect x="62" y="30" width="20" height="14" fill="#d6dbe5" ${s4()}/>${ln('M23 50 L23 64', '#ff8f87', 4)}`,
};
const artSvg = body => `<svg class="itart" viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;
/* Objet sans dessin : médaillon de la couleur de sa rareté, avec son picto. */
function itemBadgeSVG(x) {
  const I = ITEMS[x] || {}, c = (RAR[I.rar] || RAR.C).c, p = ICONS[I.icon] || ICONS.star, d = iconPath(I.icon);
  const glyph = typeof p === 'string' ? `<path d="${d}" fill="#fff" fill-rule="evenodd" stroke="${IK}" stroke-width="1.1" stroke-linejoin="round"/>`
    : `<path d="${d}" fill="none" stroke="${IK}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<circle cx="50" cy="50" r="42" fill="${c}" ${s4()}/>${ln('M24 34 C28 24 36 18 46 16', '#fff', 4)}<g transform="translate(20 20) scale(2.5)">${glyph}</g>`;
}
/* v198 : une case de planche (c colonnes, r lignes de 192 px), vue dans le carré 1–99 du dessin. */
const illusCut = (src, x, y, c, r) => `<svg class="cut" x="1" y="1" width="98" height="98" viewBox="${x * 192} ${y * 192} 192 192"><image href="${src}" width="${c * 192}" height="${r * 192}"/></svg>`;
const illusCell = (dir, f) => { const s = typeof ILLUS_SHEET !== 'undefined' && ILLUS_SHEET[dir + '/' + f], N = s && ILLUS_SHEET_N[s[0]];
  return N ? illusCut(`illus/sheets/${s[0]}.png`, s[1] % N[0], Math.floor(s[1] / N[0]), N[0], N[1]) : `<image href="illus/${dir}/${f}" x="1" y="1" width="98" height="98"/>`; };
const itemSVG = x => artSvg(typeof ILLUS_ITEM !== 'undefined' && ILLUS_ITEM[x] ? illusCell('items', ILLUS_ITEM[x]) : ITEM_ART[x] || (ITEMS[x] ? itemBadgeSVG(x) : ''));
/* v194 : un artéfact dessiné a une image par rareté (illus/artefacts/<type>-<rareté>.png), découpée de sa planche de 6. */
const arteDrawn = (a, r) => typeof ILLUS_ARTE !== 'undefined' && !!ILLUS_ARTE[a] && ILLUS_ARTE[a].includes(r || 'R');   // v197 : une image par rareté
// v197 : une bande par artéfact (illus/artefacts/<type>.png, 6 cases de 192 px : C R E L M X), découpée ici par la vue de l'image.
const artefactSVG = (a, r) => artSvg(arteDrawn(a, r) ? illusCut(`illus/artefacts/${a}.png`, 'CRELMX'.indexOf(r || 'R'), 0, 6, 1) : ART_ART[a] || '');
const implantSVG = id => artSvg(typeof ILLUS_IMP !== 'undefined' && ILLUS_IMP[id] ? illusCell('implants', ILLUS_IMP[id]) : IMP_ART[id] || '');
/* Rareté en étoiles : Commun 1 … Céleste 6. */
const RAR_N = { C: 1, R: 2, E: 3, L: 4, M: 5, X: 6 };
const RAR_NAME = { C: 'Commun', R: 'Rare', E: 'Épique', L: 'Légendaire', M: 'Mythique', X: 'Céleste' };
const rarStars = (r, big) => `<span class="rstars r${r}${big ? ' big' : ''}" title="${RAR_NAME[r] || ''}">${Array.from({ length: RAR_N[r] || 1 }, (_, i) => `<i style="--i:${i}">★</i>`).join('')}</span>`;
/* Rareté d'un implant selon la Réputation qu'il demande : de base Rare, jusqu'à 220 Épique, au-delà Légendaire. */
const impRar = id => { const r = (IMPLANTS[id] || {}).rep || 0; return !r ? 'R' : r <= 220 ? 'E' : 'L'; };
/* Ce qu'on peut gagner : k = 'it' (équipement), 'art' (artéfact de chef), 'imp' (implant de patrouille). */
function lootOf(k, id) {
  if (k === 'imp') { const o = typeof IMPLANTS !== 'undefined' && IMPLANTS[id]; return o && { n: o.n, rar: impRar(id), svg: implantSVG(id), kind: 'implant de patrouille', fx: o.d, lock: !impOpen(id) && o.rep }; }
  if (k === 'art') { const o = artObj(id); return o && { n: o.n, rar: o.r, svg: artefactSVG(o.a, o.r), kind: 'artéfact de chef', fx: o.d }; }   // id : « type:rareté »
  return isItem(id) ? { n: ITEMS[id].n, rar: ITEMS[id].rar, svg: itemSVG(id), kind: 'équipement · ' + IT_FAM[ITEMS[id].fam].n, fx: itemText(id) } : null;
}

/* Fenêtre « butin » : list = [['it' | 'art' | 'imp', id], …]. next : fonction appelée à la fermeture (la Patrouille enchaîne). */
let LOOT_NEXT = null;
function lootHTML(list, title, next, view) {   // view : simple consultation (en combat), sans conseils ni liens vers les menus
  const one = ([k, id]) => {
    const o = lootOf(k, id);
    if (!o) return '';
    return `<div class="loot r${o.rar}${o.lock ? ' lockd' : ''}"><div class="loot-art">${o.svg}</div>
      ${rarStars(o.rar, 1)}<b class="loot-n">${o.n}</b><small class="loot-k">${RAR_NAME[o.rar]} · ${o.kind}</small><p>${o.fx}</p>${o.lock ? `<p class="muted">Se débloque à ${o.lock} de Réputation.</p>` : ''}</div>`;
  };
  const has = k => list.some(l => l[0] === k), hasIt = has('it'), hasArt = has('art'), hasImp = has('imp');
  const tips = [hasIt && `Équipe-le depuis la fiche d’un héros (${ITEM_SLOTS} emplacements, un par type : tête, torse, mains, jambes, accessoire, gadget). À l’Atelier, 4 exemplaires s’assemblent en l’objet de la rareté suivante.`, hasArt && 'Un artéfact se porte par le chef d’une faction, dans l’Armurerie, où 4 exemplaires identiques s’assemblent en 1 de la rareté suivante.', hasImp && 'Un implant reste actif jusqu’à la fin de la patrouille.'].filter(Boolean).join(' ');
  const html = `${mhead(title || (list.length > 1 ? 'Butin !' : hasArt ? 'Nouvel artéfact !' : hasImp ? 'Nouvel implant !' : 'Nouvel objet !'))}
    <div class="loots${view ? ' compact' : ''}">${list.map(one).join('')}</div>
    ${view ? '' : `<p class="narr center">${tips}</p>`}
    <div class="row center"><button class="btn primary big" data-act="close">${next ? 'Continuer' : view ? 'OK' : 'Super !'}</button>${view ? '' : `${hasIt && !next ? '<button class="btn" data-act="go" data-to="gear">Atelier</button>' : ''}${hasArt && !next ? '<button class="btn" data-act="go" data-to="armory">Armurerie</button>' : ''}`}</div>`;
  return next ? html.replace(/data-act="close"/g, 'data-act="lootnext"') : html;
}
function showLoot(list, title, next) {
  if (!list || !list.length) return;
  LOOT_NEXT = next || null;
  openModal(lootHTML(list, title, next), true); SFX.play('ult');
  if (next) MODAL.dataset.lock = 1;
}
/* Petite rangée de butin sur l'écran de fin de combat. */
const lootRowHTML = list => `<div class="lootrow">${list.map(([k, id]) => { const o = lootOf(k, id); return o ? `<button class="lootmini r${o.rar}" data-act="lootshow" data-k="${k}" data-id="${id}">${o.svg}<span><b>${o.n}</b>${rarStars(o.rar)}</span></button>` : ''; }).join('')}</div>`;
ACT.lootshow = el => showLoot([[el.dataset.k, el.dataset.id]]);
ACT.lootnext = () => { const f = LOOT_NEXT; LOOT_NEXT = null; closeModal(); if (f) f(); };
