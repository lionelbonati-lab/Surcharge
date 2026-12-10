/* Surcharge : cache hors ligne. Change VERSION à chaque mise à jour du jeu. */
const VERSION = 'surcharge-v81';
const FILES = ['./', 'index.html', 'style.css?v=81', 'art.js?v=81', 'art2.js?v=81', 'illus.js?v=81', 'data.js?v=81', 'core.js?v=81', 'content.js?v=81', 'content2.js?v=81', 'content3.js?v=81', 'content4.js?v=81', 'content5.js?v=81', 'content6.js?v=81', 'items.js?v=81', 'ui.js?v=81', 'gear.js?v=81', 'battle.js?v=81', 'trials.js?v=81', 'patrol.js?v=81',
  'firebase-config.js?v=81', 'net-firebase.js?v=81', 'manifest.webmanifest', 'icon.svg'];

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
