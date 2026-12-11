'use strict';
/* ============ Logos des factions ============
   Un écusson rond à la couleur de la faction, avec un symbole blanc cerné d'encre, différent des pictos de type :
   Survoltés : éclair ailé · Garde d'Acier : heaume · Cercle Onirique : lune et étoile · Syndicat Néon : couronne ·
   Incendiaires : torche · Front Polaire : sommet enneigé · Meute Sauvage : empreinte · Ordre de l'Aube : soleil levant ·
   Mercenaires : roue dentée. Carré 40 × 40. */
const FL_INK = '#16131f';
const flS = (w = 1.8) => `fill="#fff" stroke="${FL_INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const flCog = () => {
  const pts = [];
  for (let k = 0; k < 8; k++) for (const [da, r] of [[-11, 8.4], [-6, 11.6], [6, 11.6], [11, 8.4]]) {
    const a = (k * 45 + da) * Math.PI / 180;
    pts.push((20 + r * Math.cos(a)).toFixed(1) + ',' + (20 + r * Math.sin(a)).toFixed(1));
  }
  return `<polygon points="${pts.join(' ')}" ${flS()}/><circle cx="20" cy="20" r="3.6" fill="var(--fc)" stroke="${FL_INK}" stroke-width="1.6"/>`;
};
const FAC_LOGO = {
  foudre: `<path d="M13 15 C9 13.5 6.5 15.5 5.5 19 C8.5 17.8 10.5 18 12.5 19.2 Z" ${flS(1.4)}/><path d="M27 15 C31 13.5 33.5 15.5 34.5 19 C31.5 17.8 29.5 18 27.5 19.2 Z" ${flS(1.4)}/>
    <path d="M23 6.5 L14 21 L19.5 21 L17 33.5 L26.5 17.5 L21 17.5 Z" ${flS()}/>`,
  acier: `<path d="M11 31 L11 17.5 C11 11 15 8 20 8 C25 8 29 11 29 17.5 L29 31 Z" ${flS()}/><path d="M13.5 17 L26.5 17 L26.5 20 L21.5 20 L21.5 27 L18.5 27 L18.5 20 L13.5 20 Z" fill="${FL_INK}"/>`,
  psy: `<path d="M22 7.5 A12 12 0 1 0 32 26 A9 9 0 1 1 22 7.5 Z" ${flS()}/><path d="M27.5 9.5 L28.6 12.4 L31.5 12.6 L29.2 14.4 L30 17.3 L27.5 15.6 L25 17.3 L25.8 14.4 L23.5 12.6 L26.4 12.4 Z" ${flS(1.2)}/>`,
  neon: `<path d="M9 28 L9 14 L15 20.5 L20 10.5 L25 20.5 L31 14 L31 28 Z" ${flS()}/><rect x="9" y="27" width="22" height="4.5" rx="1.2" ${flS(1.6)}/><circle cx="20" cy="22.5" r="2.2" fill="var(--fc)" stroke="${FL_INK}" stroke-width="1.3"/>`,
  brasier: `<path d="M20 5.5 C24.5 9.5 26.5 13 24.6 17 C23.4 19.5 16.6 19.5 15.4 17 C13.6 13 16.5 11 17.6 8 C18.6 11 21 11.5 20 5.5 Z" ${flS()}/>
    <path d="M15 19.5 L25 19.5 L23 23.5 L17 23.5 Z" ${flS(1.6)}/><rect x="18.2" y="23.5" width="3.6" height="10" rx="1" ${flS(1.6)}/>`,
  givre: `<path d="M6.5 30 L16.5 12 L21 19 L24.5 14 L33.5 30 Z" ${flS()}/><path d="M13.8 17 L16.5 12 L19.2 16.3 L17.8 15.3 L16.5 17.3 L15.3 15.6 Z" fill="var(--fc)" stroke="${FL_INK}" stroke-width="1.1" stroke-linejoin="round"/>`,
  meute: `<ellipse cx="20" cy="25" rx="6.6" ry="5.4" ${flS()}/>${[[11.6, 18.2], [16.4, 12.8], [23.6, 12.8], [28.4, 18.2]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.8" ry="3.4" ${flS(1.5)}/>`).join('')}`,
  celeste: `${[-160, -130, -100, -80, -50, -20].map(a => { const r = a * Math.PI / 180; return `<path d="M${(20 + 9.5 * Math.cos(r)).toFixed(1)} ${(25 + 9.5 * Math.sin(r)).toFixed(1)} L${(20 + 14 * Math.cos(r)).toFixed(1)} ${(25 + 14 * Math.sin(r)).toFixed(1)}" stroke="${FL_INK}" stroke-width="4.2" stroke-linecap="round"/><path d="M${(20 + 9.5 * Math.cos(r)).toFixed(1)} ${(25 + 9.5 * Math.sin(r)).toFixed(1)} L${(20 + 14 * Math.cos(r)).toFixed(1)} ${(25 + 14 * Math.sin(r)).toFixed(1)}" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`; }).join('')}
    <path d="M12 25 A8 8 0 0 1 28 25 Z" ${flS()}/><rect x="7" y="25" width="26" height="3.4" rx="1.2" ${flS(1.5)}/>`,
  neutre: flCog(),
};
/* Écusson d'une faction (svg). cls : classe en plus. */
const facLogo = (f, cls) => {
  const F = FACTIONS[f];
  if (!F || !FAC_LOGO[f]) return '';
  return `<svg class="flogo${cls ? ' ' + cls : ''}" viewBox="0 0 40 40" style="--fc:${F.c}" role="img" aria-label="${F.n}"><title>${F.n}</title><circle cx="20" cy="20" r="18" fill="${F.c}" stroke="${FL_INK}" stroke-width="2.6"/><circle cx="20" cy="20" r="14.5" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/>${FAC_LOGO[f]}</svg>`;
};
