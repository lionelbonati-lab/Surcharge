'use strict';
/* ============ Prompts d'illustration ============
   Fabrique, pour chaque héros, le prompt à donner à un générateur d'images. Utilisé par le jeu (bouton Prompt) et par prompts.html. */
const PROMPTS = (() => {
/* Le style commun à toutes les illustrations, calqué sur des couvertures de comics modernes. */
const STYLE = 'Original character, clean simple superhero comic style, bold uniform black outlines, large flat areas of bright color, simple hard-edged shadows in one darker tone only, minimal interior lines, no texture, no grain, no cross-hatching, no halftone on the character, simplified shapes and clean silhouette, low level of detail, dynamic heroic pose, simple radial burst background with a light halftone dot pattern, upper body (head to hips), vertical 4:5 portrait, character centered with the head in the upper third, no text, no speech bubble, no watermark, no frame.';
const POWER = {
  foudre: 'yellow lightning bolts around the body', brasier: 'bright cartoon flames', givre: 'ice shards and frosty swirls',
  psy: 'glowing purple psychic energy and floating orbs', neon: 'pink and cyan neon cyber glow, holographic glitches', acier: 'shiny steel armor pieces',
  neutre: 'a warm golden heroic glow',
};
const BG = { foudre: 'electric yellow and deep blue', brasier: 'orange and crimson', givre: 'icy cyan and white', psy: 'violet and magenta', neon: 'hot pink and black', acier: 'steel grey and orange', neutre: 'gold and cream' };
const ROLE = {
  C: 'throwing a powerful punch toward the viewer, huge foreshortened fist in the foreground',
  T: 'aiming and firing an energy blast from one outstretched hand toward the viewer',
  S: 'one hand raised, channeling a glowing aura of support energy, calm determined expression',
  G: 'standing guard like a wall, arms crossed or shield raised, massive armored shoulders',
};
/* Ce qui distingue les raretés : plus le héros est rare, plus l'image est spectaculaire. */
const RARP = {
  L: 'LEGENDARY hero at full power: iconic pose, gold trim on the costume, glowing eyes, bright energy aura, light rays behind, a golden glow outline around the figure, still simple and clean',
  E: 'EPIC elite hero: metallic trim on the costume, strong energy aura, glowing eyes',
  R: 'seasoned hero: one or two distinctive costume details, small energy effects around the hands, confident pose',
  C: 'street-level hero: simple practical costume, minimal energy effects, simple city rooftop hinted in the background',
};
const SPECIES_EN = { wolf: 'wolf', hyena: 'spotted hyena', bear: 'cave bear', ape: 'yeti', cat: 'sabre-toothed tiger', lion: 'lab-made chimera lion', bird: 'storm falcon',
  lizard: 'salamander lizard', mammoth: 'woolly mammoth', fish: 'fish', scorpion: 'glass scorpion', golem: 'magma rock golem' };
/* Nom de couleur le plus proche, pour qu'un outil d'image comprenne la palette. */
const NAMES = [['black', '#16131f'], ['charcoal', '#3d404a'], ['grey', '#8d99ae'], ['silver', '#c9d1db'], ['white', '#f4f4f4'], ['red', '#e8392f'], ['crimson', '#a3162b'],
  ['orange', '#ff7a1a'], ['gold', '#ffb300'], ['yellow', '#ffd21f'], ['lime green', '#8fd14f'], ['green', '#2f9e57'], ['teal', '#19b99a'], ['cyan', '#6ef3ff'],
  ['sky blue', '#5ad1ff'], ['blue', '#2196e8'], ['navy blue', '#1b2f6b'], ['purple', '#8a3ffc'], ['violet', '#b98cff'], ['pink', '#ff4fa3'], ['magenta', '#d6249f'],
  ['brown', '#6b4330'], ['tan', '#c9a27a'], ['burgundy', '#5a1a24']];
const rgb = h => { const n = parseInt(String(h).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const cname = h => {
  if (!h || h[0] !== '#') return '';
  const [r, g, b] = rgb(h); let best = '', bd = 1e9;
  for (const [n, x] of NAMES) { const [R, G, B] = rgb(x), d = (r - R) ** 2 * 2 + (g - G) ** 2 * 4 + (b - B) ** 2 * 3; if (d < bd) { bd = d; best = n; } }
  return best;
};
const skinName = h => { const i = SKINS.indexOf(h); return i < 0 ? '' : ['fair', 'light', 'light olive', 'tan', 'medium brown', 'brown', 'dark brown', 'deep dark brown'][i] + ' skin'; };
const hairName = a => {
  if (!a.hair) return a.mohawk ? 'a mohawk' : '';
  const st = { long: 'long', bob: 'bob-cut', ponytail: 'ponytail', bun: 'bun', afro: 'afro' }[a.hs] || 'short';
  return `${st} ${cname(a.hair)} hair`;
};

function prompt(c) {
  const a = heroArt(c, 1, 0), ty = c.ty || 'neutre';
  const bits = [];
  if (a.k === 'beast') {
    bits.push(`A fierce real ${SPECIES_EN[SPECIES[c.id]] || "beast"} (an actual animal, not anthropomorphic) named "${c.name}", snarling, powerful, head and chest facing the viewer`,
      `fur and body mainly ${cname(a.c)}${a.c2 ? ' with ' + cname(a.c2) + ' markings' : ''}, glowing ${cname(a.eye) || 'amber'} eyes`);
  } else if (a.k === 'mech' || a.k === 'drone') {
    bits.push(`A ${a.k === 'drone' ? 'flying combat drone' : 'heavy combat robot'} named "${c.name}"`, `armor mainly ${cname(a.c)}${a.c2 ? ' and ' + cname(a.c2) : ''}, glowing ${cname(a.eye) || 'cyan'} optics`);
  } else {
    bits.push(`A superhero named "${c.name}"`);
    const look = [skinName(a.skin), hairName(a)].filter(Boolean);
    if (look.length) bits.push(look.join(', '));
    const head = a.visor ? `a ${cname(a.c2 || a.ec || '#6ef3ff')} visor helmet` : a.full ? `a full face ${cname(a.hc || a.c)} cowl with glowing white eye slits` : a.cowl ? `a ${cname(a.cowl)} cowl mask` : a.hood ? `a ${cname(a.hood)} hood` : a.maskc ? `a ${cname(a.maskc)} domino mask` : '';
    if (head) bits.push('wearing ' + head);
    if (a.crown) bits.push('a ' + cname(a.crown) + ' crown');
    if (a.hat) bits.push('a ' + cname(a.hat) + ' hat');
    if (a.horns) bits.push('small horns');
    if (a.scar) bits.push('a scar across the face');
    bits.push(`skintight super suit mainly ${cname(a.c)}${a.c2 || a.ec ? ' with ' + cname(a.c2 || a.ec) + ' accents' : ''}, ${logo(c, a)}`);
    if (a.cape) bits.push(`a long ${cname(a.cape)} cape billowing in the wind`);
    if (a.w >= 52 || c.role === 'G') bits.push('huge powerful build');
    bits.push(ROLE[c.role] || ROLE.C);
  }
  const BGR = { L: "bright gold and yellow", E: "purple and violet", R: "blue and sky blue", C: "grey and silver" };
  bits.push(POWER[ty] || POWER.neutre, `radial burst background rays in ${BGR[c.rar] || BG[ty] || BG.neutre} (the color of its rarity)`);
  if (RARP[c.rar]) bits.push(RARP[c.rar]);
  return (bits.join(', ') + '. ' + STYLE).replace(/\ba ([aeio])/g, 'an $1');
}

/* Logo de poitrine propre à chaque héros : son symbole (son emblème, sinon celui de sa faction),
   la forme qui l'entoure, ses couleurs, et parfois l'initiale de son nom. */
const SYMB = { speed: 'double forward chevrons', bolt: 'lightning bolt', up: 'upward arrow', hex: 'hexagon nut', echo: 'concentric sound waves', star: 'five-pointed star',
  shield: 'small shield', flame: 'flame', wall: 'brick wall', fist: 'clenched fist', plus: 'medical cross', eye: 'open eye', hourglass: 'hourglass', skull: 'skull',
  spiral: 'hypnotic spiral', coin: 'coin', heart: 'heart', burst: 'starburst', snow: 'snowflake', blade: 'crossed blades', target: 'target reticle', wave: 'ocean wave', crown: 'crown' };
const FSYMB = { foudre: 'lightning bolt', brasier: 'flame', givre: 'snowflake', psy: 'open eye', neon: 'pixel heart', acier: 'gear', neutre: 'five-pointed star', meute: 'wolf head', celeste: 'winged sun' };
const SHAPES = ['circle', 'diamond', 'shield-shaped crest', 'triangle', 'hexagon', 'rounded square', 'chevron badge'];
function logo(c, a) {
  const h = hashStr(c.id), sym = SYMB[a.emblem] || FSYMB[c.f] || FSYMB[c.ty] || 'five-pointed star';
  const shape = SHAPES[h % SHAPES.length], init = c.name.replace(/^(l['’]|le |la |les )/i, '').charAt(0).toUpperCase();
  const withL = (h >>> 4) % 3 === 0 && init ? ` combined with a stylized letter "${init}"` : '';
  const fg = cname(a.ec || a.c2 || '#ffd21f');
  let bg = cname(a.c2 && a.c2 !== a.ec ? a.c2 : '#16131f');
  if (bg === fg || bg === cname(a.c)) bg = fg === 'black' ? 'white' : 'black';
  const extra = ['', ', with a thin outer ring', ', with two small wings on the sides', ', with sharp spikes on the edges', ', split diagonally in two tones', ', with three small stars above it', ', with speed lines trailing behind it'][(h >>> 9) % 7];
  return `a unique personal chest logo: a ${fg} ${sym} symbol${withL} inside a ${bg} ${shape}${extra}, simple, bold and clearly readable`;
}

/* Prompt de la Variante (finition rare) : la même image, recolorée dans la palette propre au héros.
   À utiliser dans ChatGPT en joignant l'illustration normale du héros. */
const PAL_EN = {
  Or: 'gleaming gold and pure white, with polished gold metallic sheen',
  Argent: 'chrome silver and deep black, with mirror-like metallic highlights',
  Nuit: 'midnight black and deep navy blue, with thin glowing cyan lines',
  Jade: 'jade green and antique gold',
  Braise: 'charcoal black and ember red-orange, with glowing cracks like cooling lava',
  Cosmos: 'deep cosmic purple and night blue, filled with tiny stars and nebula swirls',
  Givre: 'icy white and pale crystal blue, with delicate frost patterns',
};
const BGR2 = { L: 'bright gold and yellow', E: 'purple and violet', R: 'blue and sky blue', C: 'grey and silver' };
function variant(c) {
  const pal = ALT_PAL[altIdx(c.id)];
  return `Using the attached image of "${c.name}" as the exact reference, create its rare alternate "variant edition": same character, same pose, same framing, same face and same clean comic style. `
    + `Only change the colors: recolor the whole costume (or fur, feathers, armor) and the power effects in ${PAL_EN[pal]}. Keep the same chest logo shape in the new colors. `
    + `Keep the radial burst background rays in ${BGR2[c.rar] || 'grey and silver'}. ${STYLE}\n\nIf no image is attached, draw this hero with the new colors above: ${prompt(c)}`;
}
const palName = c => ALT_PAL[altIdx(c.id)];

/* Prompt du détourage : la même image, sans aucun fond, pour que le héros puisse sortir de la carte. */
function cutout(c, v) {
  return `Using the attached image of "${c.name}"${v ? ' (variant edition)' : ''}, give me exactly the same character: same pose, same framing, same colors, same clean comic style, nothing redrawn. `
    + `Remove the background completely: output a PNG with a fully transparent background. Remove the rays, the halftone dots, the glow behind the character and every background element. `
    + `Keep the whole character, its black outlines and the power effects touching its body. Do not crop the character. `
    + `If a transparent background is not possible, use a plain flat pure white background with nothing else on it.`;
}

return { STYLE, prompt, logo, variant, palName, cutout };
})();

