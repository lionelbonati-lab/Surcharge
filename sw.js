/* Surcharge : cache hors ligne. Change VERSION à chaque mise à jour du jeu. */
const VERSION = 'surcharge-v110';
const FILES = ['./', 'index.html', 'style.css?v=110', 'art.js?v=110', 'art2.js?v=110', 'illus.js?v=110', 'data.js?v=110', 'core.js?v=110', 'content.js?v=110', 'content2.js?v=110', 'content3.js?v=110', 'content4.js?v=110', 'content5.js?v=110', 'content6.js?v=110', 'items.js?v=110', 'ui.js?v=110', 'gear.js?v=110', 'itemart.js?v=110', 'battle.js?v=110', 'vic.js?v=110', 'sim.js?v=110', 'trials.js?v=110', 'patrol.js?v=110',
  'firebase-config.js?v=110', 'net-firebase.js?v=110', 'manifest.webmanifest', 'icon.svg'];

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
