'use strict';
/* ============ Dessins des objets ajoutés (items2.js) : Mobilité, Talisman, Vision ============
   Même style qu'itemart.js : formes pleines cernées d'encre, un reflet clair, pas de dégradé. Carré 100 × 100. */
/* Botte vue de profil, pointe à droite : c = couleur, sole = semelle ; dx/dy décalent le dessin. */
const bootArt = (c, sole, dx = 0, dy = 0) => `<g transform="translate(${dx} ${dy})"><path d="M26 10 L50 10 L52 44 C64 46 78 50 84 58 C88 64 86 70 80 70 L20 70 C16 70 14 66 14 62 L18 48 Z" fill="${c}" ${s4()}/>
  <path d="M12 66 L88 66 L86 76 C86 79 84 80 81 80 L17 80 C14 80 12 78 12 76 Z" fill="${sole}" ${s4()}/></g>`;
const starPath = (cx, cy, r1, r2) => 'M' + Array.from({ length: 10 }, (_, k) => { const a = (k * 36 - 90) * Math.PI / 180, r = k % 2 ? r2 : r1; return (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1); }).join(' L') + ' Z';
Object.assign(ITEM_ART, {
  /* ---- Mobilité ---- */
  jambieres: `${[18, 56].map(x => `<rect x="${x}" y="12" width="26" height="76" rx="12" fill="#5c6b80" ${s4()}/><circle cx="${x + 13}" cy="28" r="9" fill="#8d96a8" ${s4(3)}/>
    <rect x="${x - 3}" y="50" width="32" height="8" rx="3" fill="#2b2b3a" ${s4(3)}/><rect x="${x - 3}" y="70" width="32" height="8" rx="3" fill="#2b2b3a" ${s4(3)}/>${ln(`M${x + 6} 40 L${x + 6} 82`, '#a9b8cc', 3)}`).join('')}`,
  ressorts: `<g transform="translate(50 50) scale(.92) translate(-50 -50)">${bootArt('#e8392f', '#fff', 0, -6)}${ln('M30 78 L70 82 L30 86 L70 90 L30 94', IK, 8)}${ln('M30 78 L70 82 L30 86 L70 90 L30 94', '#b9c0cc', 4)}
    ${ln('M32 18 L46 12', '#ff9a8f', 4)}${ln('M2 30 L12 30 M0 42 L10 42', IK, 3)}</g>`,
  patins: `${bootArt('#8a3ffc', '#2b2b3a', 0, -4)}<ellipse cx="30" cy="84" rx="13" ry="5" fill="#5ad1ff" ${s4(3)}/><ellipse cx="70" cy="84" rx="13" ry="5" fill="#5ad1ff" ${s4(3)}/>
    ${ln('M16 94 L44 94 M56 94 L84 94', '#5ad1ff', 3)}${ln('M32 18 L46 12', '#c9a6ff', 4)}${ln('M30 40 L46 32', '#c9a6ff', 3)}`,
  chevilles: `<g transform="translate(50 50) scale(.92) translate(-50 -50)"><path d="M18 46 C6 44 0 50 2 56 C0 62 6 66 18 62 Z" fill="#ff8a3d" ${s4(3)}/><path d="M18 50 C12 50 10 54 12 56 C10 58 12 60 18 58 Z" fill="#ffd21f"/>
    <rect x="16" y="42" width="16" height="24" rx="4" fill="#8d96a8" ${s4()}/>${bootArt('#ffd21f', '#3d3d52', 10, 0)}${ln('M44 20 L58 14', '#fff6c9', 4)}${ln('M48 44 L60 38', '#e0a800', 3)}</g>`,
  bottesonde: `<g transform="translate(50 50) scale(.92) translate(-50 -50)">${bootArt('#b3123a', '#2b2b3a', 6, -2)}${ln('M2 26 C8 20 14 32 20 26', '#b98cff', 4)}${ln('M0 44 C6 38 12 50 18 44', '#b98cff', 4)}${ln('M4 62 C10 56 16 68 22 62', '#b98cff', 4)}
    ${ln('M38 30 C44 24 50 36 56 30', '#ff7ba0', 3)}${ln('M38 16 L52 10', '#ff7ba0', 4)}</g>`,
  foulees: `${bootArt('#b8f4ff', '#ff9be8', 0, 0)}<path d="M26 10 L50 10 L51 30 Z" fill="#ffd96b" ${s4(2)}/><path d="M52 44 C64 46 78 50 84 58 L60 60 Z" fill="#ff9be8" ${s4(2)}/>
    ${spark(14, 24, 7, '#ffd21f')}${spark(90, 30, 6, '#ff9be8')}${spark(8, 88, 5, '#b8f4ff')}${ln('M30 22 L44 16', '#fff', 4)}`,
  /* ---- Talisman ---- */
  pendentif: `${ln('M18 6 C22 40 78 40 82 6', '#8a5a2b', 4)}<circle cx="50" cy="40" r="5" fill="none" ${s4(3)}/>
    ${[[50, 52], [38, 64], [62, 64], [50, 76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="#3cbf5c" ${s4(3)}/>`).join('')}<circle cx="50" cy="64" r="6" fill="#2a8f44" ${s4(2)}/>
    ${ln('M50 86 L56 96', IK, 4)}${ln('M44 48 L48 45', '#b6f0c4', 3)}`,
  bague: `<ellipse cx="50" cy="64" rx="30" ry="24" fill="none" stroke="${IK}" stroke-width="16"/><ellipse cx="50" cy="64" rx="30" ry="24" fill="none" stroke="#ffd21f" stroke-width="9"/>
    ${ln('M28 58 C30 50 36 46 42 44', '#fff6c9', 3)}<path d="M34 32 L41 16 L59 16 L66 32 L50 48 Z" fill="#2fa3ff" ${s4()}/>${ln('M34 32 L66 32 M41 16 L50 32 L59 16 M50 32 L50 48', IK, 2)}${ln('M43 21 L47 21', '#fff', 3)}`,
  medaillon: `${ln('M22 4 L40 30 M78 4 L60 30', '#b9c0cc', 5)}${ln('M22 4 L40 30 M78 4 L60 30', IK, 1.5)}<circle cx="50" cy="60" r="31" fill="#ffd21f" ${s4()}/>
    <circle cx="50" cy="60" r="21" fill="#8a3ffc" ${s4(3)}/>${ln('M35 60 C41 51 46 69 52 60 C58 51 62 69 66 60', '#fff', 4)}${ln('M28 48 C30 42 34 38 40 35', '#fff6c9', 3)}`,
  amulgarde: `${ln('M20 4 C24 30 76 30 80 4', '#8a5a2b', 4)}<path d="M50 22 L78 32 L74 64 C70 80 50 92 50 92 C50 92 30 80 26 64 L22 32 Z" fill="#ffd21f" ${s4()}/>
    <polygon points="${hexPts(50, 56, 15)}" fill="#5ad1ff" ${s4(3)}/>${ln('M44 50 L48 47', '#fff', 3)}${ln('M30 38 L44 32', '#fff6c9', 4)}`,
  chaine: `${[[18, 10], [30, 20], [70, 20], [82, 10]].map(([x, y], k) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="6" transform="rotate(${k < 2 ? 40 : -40} ${x} ${y})" fill="none" stroke="${IK}" stroke-width="7"/><ellipse cx="${x}" cy="${y}" rx="9" ry="6" transform="rotate(${k < 2 ? 40 : -40} ${x} ${y})" fill="none" stroke="#6b6b85" stroke-width="3"/>`).join('')}
    <path d="M38 40 C38 26 62 26 62 40" fill="none" stroke="${IK}" stroke-width="10"/><path d="M38 40 C38 26 62 26 62 40" fill="none" stroke="#8d96a8" stroke-width="5"/>
    <rect x="26" y="40" width="48" height="44" rx="8" fill="#b3123a" ${s4()}/><circle cx="50" cy="58" r="6" fill="#b98cff" ${s4(3)}/><rect x="47" y="62" width="6" height="12" fill="#b98cff" ${s4(2)}/>${ln('M32 48 L32 74', '#ff7ba0', 3)}`,
  talisman: `<path d="${starPath(50, 52, 40, 17)}" fill="#b8f4ff" ${s4()}/><path d="${starPath(50, 52, 22, 10)}" fill="#ff9be8" ${s4(3)}/><circle cx="50" cy="52" r="7" fill="#ffd21f" ${s4(2)}/>
    ${spark(12, 14, 7, '#ffd21f')}${spark(88, 84, 6, '#ff9be8')}${spark(86, 16, 5, '#b8f4ff')}${ln('M38 30 L46 22', '#fff', 3)}`,
  /* ---- Vision ---- */
  bandeau: `<path d="M8 42 C30 30 70 30 92 42 L92 58 C70 46 30 46 8 58 Z" fill="#e8392f" ${s4()}/><circle cx="84" cy="52" r="7" fill="#c42a22" ${s4(3)}/>
    <path d="M84 56 C88 70 80 82 72 92 L64 86 C72 78 78 68 80 58 Z" fill="#e8392f" ${s4(3)}/><path d="M86 56 C96 66 98 78 96 90 L88 90 C88 78 86 68 82 60 Z" fill="#e8392f" ${s4(3)}/>
    ${ln('M18 42 C34 36 52 35 66 37', '#ff9a8f', 4)}`,
  lunettes: `<rect x="4" y="44" width="92" height="10" rx="4" fill="#3d3d52" ${s4(3)}/>${[32, 68].map(x => `<circle cx="${x}" cy="49" r="18" fill="#3d3d52" ${s4()}/><circle cx="${x}" cy="49" r="12" fill="#ff8a3d" ${s4(3)}/>${ln(`M${x - 6} 44 L${x - 2} 40`, '#fff', 3)}`).join('')}
    <rect x="46" y="44" width="8" height="8" rx="2" fill="#2b2b3a" ${s4(2)}/>`,
  heaume: `<path d="M16 72 C16 34 32 14 50 14 C68 14 84 34 84 72 L84 84 L16 84 Z" fill="#8d96a8" ${s4()}/><rect x="45" y="14" width="10" height="30" fill="#b9c0cc" ${s4(3)}/>
    <rect x="20" y="48" width="60" height="13" rx="5" fill="#b98cff" ${s4(3)}/>${ln('M26 54 L74 54', '#fff', 2)}${[24, 76].map(x => `<circle cx="${x}" cy="74" r="3" fill="${IK}"/>`).join('')}${ln('M24 38 C26 30 32 24 38 21', '#d6dbe5', 4)}`,
  casqueradar: `${ln('M50 26 L50 14', IK, 5)}<path d="M34 6 C40 18 60 18 66 6 Z" fill="#d6dbe5" ${s4(3)}/><circle cx="50" cy="9" r="3" fill="#e8392f" ${s4(2)}/>
    <path d="M16 74 C16 40 32 24 50 24 C68 24 84 40 84 74 L84 84 L16 84 Z" fill="#ffd21f" ${s4()}/><rect x="22" y="54" width="56" height="12" rx="5" fill="#2b2b3a" ${s4(3)}/><circle cx="64" cy="60" r="3" fill="#6df09a"/>
    ${ln('M74 18 C80 22 82 28 80 34 M80 12 C88 18 90 28 86 36', '#5ad1ff', 3)}${ln('M26 44 C28 36 34 31 40 29', '#fff6c9', 4)}`,
  diademe: `${ln('M10 30 C4 22 6 12 14 8 M90 30 C96 22 94 12 86 8 M18 22 C14 18 14 12 18 8 M82 22 C86 18 86 12 82 8', '#b98cff', 3)}
    <path d="M10 64 C30 52 70 52 90 64 L84 76 C66 66 34 66 16 76 Z" fill="#b3123a" ${s4()}/><path d="M36 58 L50 24 L64 58 Z" fill="#b3123a" ${s4()}/>
    <path d="M50 34 L58 46 L50 58 L42 46 Z" fill="#b98cff" ${s4(3)}/>${ln('M48 40 L50 37', '#fff', 3)}${ln('M18 66 C28 61 38 59 46 58', '#ff7ba0', 3)}`,
  couronnetoile: `<path d="M12 80 L12 44 L30 60 L40 32 L50 56 L60 32 L70 60 L88 44 L88 80 Z" fill="#b8f4ff" ${s4()}/><rect x="10" y="76" width="80" height="12" rx="4" fill="#ff9be8" ${s4()}/>
    ${[[12, 40], [40, 28], [60, 28], [88, 40]].map(([x, y]) => `<path d="${starPath(x, y, 9, 4)}" fill="#ffd21f" ${s4(2)}/>`).join('')}<circle cx="50" cy="66" r="6" fill="#ffd21f" ${s4(3)}/>
    ${ln('M20 54 L20 72', '#fff', 3)}${spark(50, 12, 6, '#ff9be8')}`,
});
