/* Surcharge : cache hors ligne. Change VERSION à chaque mise à jour du jeu. */
const VERSION = 'surcharge-v120';
const FILES = ['./', 'index.html', 'style.css?v=120', 'art.js?v=120', 'art2.js?v=120', 'illus.js?v=120', 'data.js?v=120', 'core.js?v=120', 'content.js?v=120', 'content2.js?v=120', 'content3.js?v=120', 'content4.js?v=120', 'content5.js?v=120', 'content6.js?v=120', 'powers.js?v=120', 'items.js?v=120', 'ui.js?v=120', 'gear.js?v=120', 'itemart.js?v=120', 'battle.js?v=120', 'vic.js?v=120', 'sim.js?v=120', 'trials.js?v=120', 'patrol.js?v=120',
  'firebase-config.js?v=120', 'net-firebase.js?v=120', 'manifest.webmanifest', 'icon.svg'];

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
