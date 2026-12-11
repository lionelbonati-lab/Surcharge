/* Surcharge : cache hors ligne. Change VERSION à chaque mise à jour du jeu. */
const VERSION = 'surcharge-v119';
const FILES = ['./', 'index.html', 'style.css?v=119', 'art.js?v=119', 'art2.js?v=119', 'illus.js?v=119', 'data.js?v=119', 'core.js?v=119', 'content.js?v=119', 'content2.js?v=119', 'content3.js?v=119', 'content4.js?v=119', 'content5.js?v=119', 'content6.js?v=119', 'powers.js?v=119', 'items.js?v=119', 'ui.js?v=119', 'gear.js?v=119', 'itemart.js?v=119', 'battle.js?v=119', 'vic.js?v=119', 'sim.js?v=119', 'trials.js?v=119', 'patrol.js?v=119',
  'firebase-config.js?v=119', 'net-firebase.js?v=119', 'manifest.webmanifest', 'icon.svg'];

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
