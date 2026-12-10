/* Surcharge : cache hors ligne. Change VERSION à chaque mise à jour du jeu. */
const VERSION = 'surcharge-v78';
const FILES = ['./', 'index.html', 'style.css?v=78', 'art.js?v=78', 'art2.js?v=78', 'illus.js?v=78', 'data.js?v=78', 'core.js?v=78', 'content.js?v=78', 'content2.js?v=78', 'content3.js?v=78', 'content4.js?v=78', 'content5.js?v=78', 'content6.js?v=78', 'items.js?v=78', 'ui.js?v=78', 'gear.js?v=78', 'battle.js?v=78', 'trials.js?v=78', 'patrol.js?v=78',
  'firebase-config.js?v=78', 'net-firebase.js?v=78', 'manifest.webmanifest', 'icon.svg'];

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
