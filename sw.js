/* Surcharge : cache hors ligne. Change VERSION à chaque mise à jour du jeu. */
const VERSION = 'surcharge-v122';
const FILES = ['./', 'index.html', 'style.css?v=122', 'art.js?v=122', 'art2.js?v=122', 'illus.js?v=122', 'data.js?v=122', 'core.js?v=122', 'content.js?v=122', 'content2.js?v=122', 'content3.js?v=122', 'content4.js?v=122', 'content5.js?v=122', 'content6.js?v=122', 'powers.js?v=122', 'items.js?v=122', 'ui.js?v=122', 'gear.js?v=122', 'itemart.js?v=122', 'battle.js?v=122', 'vic.js?v=122', 'sim.js?v=122', 'trials.js?v=122', 'patrol.js?v=122',
  'firebase-config.js?v=122', 'net-firebase.js?v=122', 'manifest.webmanifest', 'icon.svg'];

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
