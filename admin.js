/* Surcharge : console des codes promo (admin.html). Les codes sont rangés dans la base Firebase et lus par le jeu Android (Réglages, Code promo) :
     promos/<CODE>            { a: actif, d: contenu, t: création, fin: date de fin en ms, max: utilisations, rep: réutilisable }
     promos_use/<CODE>        { n: utilisations, p: { joueur: date }, note: note privée }
     admins/<identifiant>     true : ce compte peut créer des codes (à écrire à la main dans la console Firebase)
   Ce sont les règles de la base qui protègent les codes ; cette page ne fait que les écrire. */
const V = 'https://www.gstatic.com/firebasejs/10.12.2/';
const $ = id => document.getElementById(id);
const D = window.SC_CODES;
const CARTES = new Map(D.cartes.map(c => [c[0], c])), FACS = new Map(D.factions.map(f => [f[0], f])), RARS = new Map(D.raretes.map(r => [r[0], r])), ARTS = new Map(D.artefacts);
const FINITIONS = ['', 'Hors-cadre', 'Variante', 'Hors-cadre et Variante'];

const el = (tag, props = {}, ...enfants) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'on') e.addEventListener('click', v);
    else if (k === 'fond') e.style.background = v;
    else if (k in e && k !== 'list') e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...enfants.filter(x => x !== null && x !== undefined));
  return e;
};
const nb = n => Number(n).toLocaleString('fr-FR');
const jour = ms => new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
/* Comme le jeu (Promo.net) : majuscules sans accent et chiffres. */
const net = s => String(s).toUpperCase().normalize('NFD').replace(/[^A-Z0-9]/g, '').slice(0, 20);
const sansAccent = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');

// ---------- connexion ----------
let F = null, moi = null;
async function charge() {
  if (F) return F;
  if (!window.SC_FIREBASE) throw new Error('configuration');
  const [app, auth, db] = await Promise.all(['firebase-app.js', 'firebase-auth.js', 'firebase-database.js'].map(f => import(V + f)));
  const a = app.initializeApp(window.SC_FIREBASE);
  return (F = { auth, a: auth.getAuth(a), db, base: db.getDatabase(a) });
}
const lire = async voie => (await F.db.get(F.db.ref(F.base, voie))).val();
const refuse = e => /permission|denied/i.test(String((e && (e.code || '')) + ' ' + (e && e.message)));

function montre(id) {
  for (const x of ['attente', 'entree', 'refus', 'console']) $(x).hidden = x !== id;
  $('compte').hidden = !moi;
  if (moi) $('nom').textContent = moi.displayName || moi.email || '';
}
function dit(id, texte, ko) {
  const p = $(id);
  p.hidden = !texte;
  p.textContent = texte || '';
  if (id === 'f-msg') p.classList.toggle('ko', !!ko);
}
function panne(e) {
  const c = String((e && e.code) || '');
  if (/unauthorized-domain/.test(c)) return `Firebase refuse ce site. Ajoute « ${location.hostname} » dans Authentication, Paramètres, Domaines autorisés.`;
  if (/popup-closed|cancelled/.test(c)) return 'Connexion annulée.';
  if (/popup-blocked/.test(c)) return 'Le navigateur a bloqué la fenêtre de connexion. Autorise les fenêtres de ce site et réessaie.';
  if (refuse(e)) return 'La base refuse cette action. Vérifie que les dernières règles sont publiées dans Firebase.';
  return 'Impossible de joindre Firebase. Vérifie ta connexion et réessaie.';
}

async function entre() {
  let ok = false;
  try { ok = (await lire('admins/' + moi.uid)) === true; }
  catch (e) { if (!refuse(e)) { dit('e-msg', panne(e)); montre('entree'); return; } }
  if (!ok) { $('uid').textContent = moi.uid; montre('refus'); return; }
  montre('console');
  await actualise();
}

// ---------- le code en cours ----------
const neuf = () => ({ code: '', ancien: '', t: 0, a: true, zero: false, sh: 0, oh: 0, bo: 0, tout: false, cartes: [], facs: [], rec: [], fi: 0, arts: {}, fin: 0, max: 0, rep: false, note: '' });
let X = neuf();
const NOMBRES = { sh: 1000000, oh: 1000, bo: 1000, max: 1000000 };

const contenu = x => {
  const d = {};
  if (x.zero) d.zero = true;
  for (const k of ['sh', 'oh', 'bo']) if (x[k] > 0) d[k] = x[k];
  if (x.tout) d.tout = true;
  else {
    if (x.cartes.length) d.cartes = x.cartes;
    if (x.facs.length) d.facs = x.facs;
  }
  // une faction donnée en entier est déjà recrutée avec ses cartes
  const rec = x.tout ? [] : x.rec.filter(f => !x.facs.includes(f));
  if (rec.length) d.rec = rec;
  if (x.fi && (x.tout || x.cartes.length || x.facs.length)) d.fi = x.fi;
  if (Object.keys(x.arts).length) d.arts = x.arts;
  return d;
};
const liste = v => Array.isArray(v) ? v.filter(Boolean) : v && typeof v === 'object' ? Object.values(v) : [];
const depuis = (code, p, note) => {
  const d = p.d || {};
  return Object.assign(neuf(), { code, t: +p.t || 0, a: p.a === true, zero: d.zero === true, sh: +d.sh || 0, oh: +d.oh || 0, bo: +d.bo || 0, tout: d.tout === true,
    cartes: liste(d.cartes), facs: liste(d.facs), rec: liste(d.rec), fi: +d.fi || 0, arts: { ...(d.arts || {}) }, fin: +p.fin || 0, max: +p.max || 0, rep: p.rep === true, note: note || '' });
};
const mots = d => {
  const m = [];
  if (d.zero) m.push(['Recommence à zéro', 'z']);
  if (d.sh) m.push([nb(d.sh) + ' Volts']);
  if (d.oh) m.push([nb(d.oh) + ' Ohms']);
  if (d.bo) m.push([nb(d.bo) + (d.bo > 1 ? ' boosters' : ' booster')]);
  if (d.tout) m.push(['Toute la collection']);
  for (const f of liste(d.facs)) m.push([(FACS.get(f) || [f, f])[1] + ', toutes les cartes']);
  for (const c of liste(d.cartes)) m.push([(CARTES.get(c) || [c, c])[1]]);
  for (const f of liste(d.rec)) m.push(['Recrute ' + (FACS.get(f) || [f, f])[1]]);
  if (d.fi) m.push([FINITIONS[d.fi]]);
  for (const [k, n] of Object.entries(d.arts || {})) { const [a, r] = k.split(':'); m.push([(ARTS.get(a) || a) + ' ' + (RARS.get(r) || [r, r])[1] + (n > 1 ? ' ×' + n : '')]); }
  return m;
};

// ---------- formulaire ----------
const bascule = (t, v) => { const i = t.indexOf(v); if (i < 0) t.push(v); else t.splice(i, 1); };

function dessineListe() {
  const q = sansAccent($('q').value.trim()), f = $('q-fac').value, r = $('q-rar').value;
  const L = D.cartes.filter(c => (!q || sansAccent(c[1]).includes(q)) && (!f || c[2] === f) && (!r || c[3] === r));
  $('liste').replaceChildren(...(L.length ? L.map(c => el('button', { type: 'button', className: 'ligne', 'aria-pressed': X.cartes.includes(c[0]), on: e => {
    bascule(X.cartes, c[0]);
    e.currentTarget.setAttribute('aria-pressed', X.cartes.includes(c[0]));
    dessinePrises();
  } }, el('i', { fond: FACS.get(c[2])[2] }), c[1], el('small', {}, RARS.get(c[3])[1] + (c[5] ? ' · ' + D.saisons[c[5]] : '')))) : [el('p', { className: 'ligne' }, 'Aucune carte')]));
}
function dessinePrises() {
  $('prises').replaceChildren(...X.cartes.map(id => {
    const c = CARTES.get(id) || [id, id, 'neutre'];
    return el('button', { type: 'button', className: 'pince', 'aria-label': 'Retirer ' + c[1], on: () => { bascule(X.cartes, id); dessinePrises(); dessineListe(); } }, el('i', { fond: (FACS.get(c[2]) || [])[2] || '#999' }), c[1] + ' ✕');
  }));
  montreFin();
}
function montreFin() { $('bl-fi').hidden = !(X.tout || X.cartes.length || X.facs.length); }
function pinces(id, cle, L) {
  $(id).replaceChildren(...L.map(f => el('button', { type: 'button', className: 'pince', 'aria-pressed': X[cle].includes(f[0]), on: e => {
    bascule(X[cle], f[0]);
    e.currentTarget.setAttribute('aria-pressed', X[cle].includes(f[0]));
    montreFin();
  } }, el('i', { fond: f[2] }), f[1])));
}
function dessineArts() {
  $('arts').replaceChildren(...Object.entries(X.arts).map(([k, n]) => {
    const [a, r] = k.split(':'), nom = `${ARTS.get(a) || a} ${(RARS.get(r) || [r, r])[1]}${n > 1 ? ' ×' + n : ''}`;
    return el('button', { type: 'button', className: 'pince', 'aria-label': 'Retirer ' + nom, on: () => { if (--X.arts[k] < 1) delete X.arts[k]; dessineArts(); } }, el('i', { fond: (RARS.get(r) || [])[2] || '#999' }), nom + ' ✕');
  }));
}
/* Une date du formulaire vaut jusqu'à la fin de ce jour-là, à l'heure de cet ordinateur. */
const versJour = ms => { if (!ms) return ''; const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const deJour = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); return m ? new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59).getTime() : 0; };

function remplit() {
  $('f-titre').textContent = X.ancien ? 'Modifier ' + X.ancien : 'Nouveau code';
  $('b-garder').textContent = X.ancien ? 'Enregistrer' : 'Créer le code';
  $('b-annuler').hidden = !X.ancien;
  $('f-code').value = X.code;
  $('f-code').readOnly = !!X.ancien;
  $('b-hasard').hidden = !!X.ancien;
  for (const k of ['sh', 'oh', 'bo', 'max']) $('f-' + k).value = X[k] || '';
  for (const k of ['zero', 'tout', 'rep']) $('f-' + k).checked = X[k];
  $('f-fi').value = X.fi;
  $('f-fin').value = versJour(X.fin);
  $('f-note').value = X.note;
  cache();
  pinces('facs', 'facs', D.factions);
  pinces('rec', 'rec', D.factions.filter(f => f[3]));
  dessineArts(); dessineListe(); dessinePrises();
}
function cache() {
  for (const x of ['choix', 'bl-facs', 'bl-rec']) $(x).hidden = X.tout;
  montreFin();
}
function releve() {
  X.code = net($('f-code').value);
  for (const k in NOMBRES) X[k] = Math.max(0, Math.min(NOMBRES[k], Math.round(+$('f-' + k).value) || 0));
  for (const k of ['zero', 'tout', 'rep']) X[k] = $('f-' + k).checked;
  X.fi = +$('f-fi').value;
  X.fin = deJour($('f-fin').value);
  X.note = $('f-note').value.trim();
}
const hasard = () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(8)); return [...r].map(x => A[x % A.length]).join(''); };

const MODELES = [
  ['Reprendre à zéro', { zero: true, rep: true }],
  ['Toute la collection', { tout: true }],
  ['À zéro, collection complète', { zero: true, tout: true }],
  ['Bienvenue', { sh: 500, bo: 3 }],
];

async function garde(e) {
  e.preventDefault();
  releve();
  const d = contenu(X);
  if (X.code.length < 4) return dit('f-msg', 'Le code doit avoir au moins 4 lettres ou chiffres.', true);
  if (!Object.keys(d).length) return dit('f-msg', 'Ce code ne donne rien encore.', true);
  if (!X.ancien && codes[X.code]) return dit('f-msg', 'Ce code existe déjà.', true);
  if (X.fin && X.fin < Date.now()) return dit('f-msg', 'La date est déjà passée.', true);
  const p = { a: X.a, d, t: X.t || Date.now() };
  if (X.fin) p.fin = X.fin;
  if (X.max) p.max = X.max;
  if (X.rep) p.rep = true;
  $('b-garder').disabled = true;
  try {
    await F.db.update(F.db.ref(F.base), { ['promos/' + X.code]: p, [`promos_use/${X.code}/note`]: X.note || null });
    const c = X.code, neuve = !X.ancien;
    X = neuf(); $("q").value = ""; remplit();
    dit('f-msg', neuve ? `Le code ${c} est prêt.` : `Le code ${c} est modifié.`);
    await actualise();
  } catch (err) { dit('f-msg', panne(err), true); }
  $('b-garder').disabled = false;
}

// ---------- les codes ----------
let codes = {}, usage = {};
async function actualise() {
  dit('l-msg', '');
  try { [codes, usage] = (await Promise.all([lire('promos'), lire('promos_use')])).map(v => v || {}); }
  catch (e) { dit('l-msg', panne(e)); return; }
  const L = Object.entries(codes).sort((a, b) => (+b[1].t || 0) - (+a[1].t || 0));
  $('codes').replaceChildren(...(L.length ? L.map(([c, p]) => fiche(c, p, usage[c] || {})) : [el('p', { className: 'vide' }, 'Aucun code pour l’instant.')]));
}
const etat = (p, n) => p.a !== true ? 'Désactivé' : p.fin && Date.now() > p.fin ? 'Expiré' : p.max && n >= p.max ? 'Épuisé' : 'Actif';

async function copie(texte, b) {
  const avant = b.textContent;
  try { await navigator.clipboard.writeText(texte); b.textContent = 'Copié'; }
  catch (e) { b.textContent = 'Copie refusée'; }
  setTimeout(() => { b.textContent = avant; }, 1500);
}
function fiche(code, p, u) {
  const n = +u.n || 0, e = etat(p, n), dates = Object.values(u.p || {}).map(Number).filter(Boolean);
  const infos = [`${nb(n)}${p.max ? ' sur ' + nb(p.max) : ''} utilisation${n > 1 || p.max > 1 ? 's' : ''}`];
  if (dates.length) infos.push('dernière le ' + jour(Math.max(...dates)));
  if (p.fin) infos.push('jusqu’au ' + jour(p.fin));
  if (p.rep) infos.push('réutilisable');
  const agir = async f => { try { await f(); await actualise(); } catch (err) { dit('l-msg', panne(err)); } };
  let sur = 0;
  return el('article', { className: 'carte pile', style: 'gap: 10px' },
    el('div', { className: 'rang' }, el('span', { className: 'code' }, code), el('span', { className: 'etat' + (e === 'Actif' ? '' : ' off') }, e)),
    el('ul', { className: 'mots' }, ...mots(p.d || {}).map(([t, c]) => el('li', { className: c || '' }, t))),
    el('p', { className: 'petit' }, infos.join(' · ')),
    u.note ? el('p', { className: 'petit' }, u.note) : null,
    el('div', { className: 'rang' },
      el('button', { type: 'button', className: 'btn pt', on: ev => copie(code, ev.currentTarget) }, 'Copier'),
      el('button', { type: 'button', className: 'btn pt', on: () => { X = depuis(code, p, u.note); X.ancien = code; dit('f-msg', ''); remplit(); $('form').scrollIntoView({ behavior: 'smooth' }); } }, 'Modifier'),
      el('button', { type: 'button', className: 'btn pt', on: () => agir(() => F.db.set(F.db.ref(F.base, `promos/${code}/a`), p.a !== true)) }, p.a === true ? 'Désactiver' : 'Activer'),
      el('button', { type: 'button', className: 'btn pt', on: ev => {
        const b = ev.currentTarget;
        if (!sur) { sur = setTimeout(() => { sur = 0; b.textContent = 'Supprimer'; b.classList.remove('danger'); }, 4000); b.textContent = 'Confirmer'; b.classList.add('danger'); return; }
        clearTimeout(sur);
        agir(async () => { await F.db.update(F.db.ref(F.base), { ['promos/' + code]: null, ['promos_use/' + code]: null }); if (X.ancien === code) { X = neuf(); remplit(); } });
      } }, 'Supprimer')));
}

// ---------- mise en place ----------
$('q-fac').append(el('option', { value: '' }, 'Toutes les factions'), ...D.factions.map(f => el('option', { value: f[0] }, f[1])));
$('q-rar').append(el('option', { value: '' }, 'Toutes les raretés'), ...D.raretes.map(r => el('option', { value: r[0] }, r[1])));
$('a-id').append(...D.artefacts.map(a => el('option', { value: a[0] }, a[1])));
$('a-rar').append(...D.raretes.map(r => el('option', { value: r[0] }, r[1])));
$('modeles').append(...MODELES.map(([nom, m]) => el('button', { type: 'button', className: 'btn pt', on: () => {
  releve();
  X = Object.assign(neuf(), structuredClone(m), { code: X.ancien ? '' : X.code, note: X.ancien ? '' : X.note });
  dit('f-msg', ''); remplit();
} }, nom)));
for (const id of ['q', 'q-fac', 'q-rar']) $(id).addEventListener('input', dessineListe);
$('f-tout').addEventListener('change', () => { X.tout = $('f-tout').checked; cache(); });
$('f-code').addEventListener('blur', () => { $('f-code').value = net($('f-code').value); });
$('b-hasard').addEventListener('click', () => { $('f-code').value = hasard(); });
$('b-art').addEventListener('click', () => { const k = $('a-id').value + ':' + $('a-rar').value; X.arts[k] = Math.min(99, (X.arts[k] || 0) + 1); dessineArts(); });
$('b-annuler').addEventListener('click', () => { X = neuf(); dit('f-msg', ''); remplit(); });
$('form').addEventListener('submit', garde);
$('b-lire').addEventListener('click', actualise);
$('b-uid').addEventListener('click', e => copie(moi.uid, e.currentTarget));
$('b-revoir').addEventListener('click', entre);
$('b-sortir').addEventListener('click', () => F.auth.signOut(F.a));
$('b-entrer').addEventListener('click', async () => {
  dit('e-msg', '');
  const p = new F.auth.GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  try { await F.auth.signInWithPopup(F.a, p); } catch (e) { dit('e-msg', panne(e)); }
});
remplit();
charge().then(() => F.auth.onAuthStateChanged(F.a, u => { moi = u; if (u) entre(); else montre('entree'); }))
  .catch(e => { $('attente').textContent = e.message === 'configuration' ? 'La configuration Firebase du site est absente.' : 'Impossible de joindre Firebase. Vérifie ta connexion, puis recharge la page.'; });
