/* Surcharge : cache hors ligne. Change VERSION à chaque mise à jour du jeu. */
const VERSION = 'surcharge-v200';
const FILES = ['./', 'index.html', 'style.css?v=126', 'gear.css?v=126', 'art.js?v=126', 'art2.js?v=126', 'illus.js?v=126', 'data.js?v=126', 'core.js?v=126', 'content.js?v=126', 'content2.js?v=126', 'content3.js?v=126', 'content4.js?v=126', 'content5.js?v=126', 'content6.js?v=126', 'powers.js?v=126', 'powers-psy.js?v=126', 'powers-neon.js?v=126', 'powers-brasier.js?v=126', 'powers-givre.js?v=126', 'items.js?v=126', 'items2.js?v=126', 'aigear.js?v=126', 'ui.js?v=126', 'gear.js?v=126', 'itemart.js?v=126', 'itemart2.js?v=126', 'faclogo.js?v=126', 'battle.js?v=126', 'vic.js?v=126', 'terrain.js?v=155', 'sim.js?v=126', 'trials.js?v=126', 'patrol.js?v=126', 'charge.js?v=200', 'chnet.js?v=200', 'layout.js?v=200',
  'firebase-config.js?v=126', 'net-firebase.js?v=126', 'manifest.webmanifest', 'icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin && /firebase|googleapis\.com\/identitytoolkit|gstatic\.com\/firebasejs/.test(u.href) && !/fonts/.test(u.href)) return;   // les fichiers du site (firebase-config.js…) restent en cache
  // Réseau d'abord pour le jeu (mises à jour), cache en secours ; les polices restent en cache.
  const fonts = /fonts\.(googleapis|gstatic)\.com/.test(u.host);
  e.respondWith(
    (fonts ? caches.match(r).then(hit => hit || fetch(r)) : fetch(r)).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r).then(hit => hit || caches.match('index.html')))
  );
});
