/* Surcharge : cache hors ligne. Change VERSION à chaque mise à jour du jeu. */
const VERSION = 'surcharge-v125';
const FILES = ['./', 'index.html', 'style.css?v=125', 'gear.css?v=125', 'art.js?v=125', 'art2.js?v=125', 'illus.js?v=125', 'data.js?v=125', 'core.js?v=125', 'content.js?v=125', 'content2.js?v=125', 'content3.js?v=125', 'content4.js?v=125', 'content5.js?v=125', 'content6.js?v=125', 'powers.js?v=125', 'powers-psy.js?v=125', 'powers-neon.js?v=125', 'powers-brasier.js?v=125', 'powers-givre.js?v=125', 'items.js?v=125', 'items2.js?v=125', 'aigear.js?v=125', 'ui.js?v=125', 'gear.js?v=125', 'itemart.js?v=125', 'itemart2.js?v=125', 'faclogo.js?v=125', 'battle.js?v=125', 'vic.js?v=125', 'sim.js?v=125', 'trials.js?v=125', 'patrol.js?v=125',
  'firebase-config.js?v=125', 'net-firebase.js?v=125', 'manifest.webmanifest', 'icon.svg'];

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
