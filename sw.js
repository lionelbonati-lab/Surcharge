/* Surcharge : cache hors ligne. Change VERSION à chaque mise à jour du jeu. */
const VERSION = 'surcharge-v124';
const FILES = ['./', 'index.html', 'style.css?v=124', 'gear.css?v=124', 'art.js?v=124', 'art2.js?v=124', 'illus.js?v=124', 'data.js?v=124', 'core.js?v=124', 'content.js?v=124', 'content2.js?v=124', 'content3.js?v=124', 'content4.js?v=124', 'content5.js?v=124', 'content6.js?v=124', 'powers.js?v=124', 'powers-psy.js?v=124', 'powers-neon.js?v=124', 'powers-brasier.js?v=124', 'powers-givre.js?v=124', 'items.js?v=124', 'ui.js?v=124', 'gear.js?v=124', 'itemart.js?v=124', 'battle.js?v=124', 'vic.js?v=124', 'sim.js?v=124', 'trials.js?v=124', 'patrol.js?v=124',
  'firebase-config.js?v=124', 'net-firebase.js?v=124', 'manifest.webmanifest', 'icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || /firebase|googleapis\.com\/identitytoolkit|gstatic\.com\/firebasejs/.test(u.href) && !/fonts/.test(u.href)) return;
  // Réseau d'abord pour le jeu (mises à jour), cache en secours ; les polices restent en cache.
  const fonts = /fonts\.(googleapis|gstatic)\.com/.test(u.host);
  e.respondWith(
    (fonts ? caches.match(r).then(hit => hit || fetch(r)) : fetch(r)).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r).then(hit => hit || caches.match('index.html')))
  );
});
