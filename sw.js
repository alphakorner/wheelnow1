/* SPINWIN VIP — sw.js : PWA offline + clic notifications */
const CACHE = 'spinwin-v1';
const ASSETS = ['./', './index.html', './styles.css', './config.js', './store.js', './audio.js', './wheel.js', './app.js', './admin.js', './push.js', './manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(r => {
      const cp = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, cp)).catch(() => {});
      return r;
    }).catch(() => caches.match(e.request))
  );
});

/* Web Push (futur Supabase + Worker VAPID) : déjà prêt côté SW */
self.addEventListener('push', e => {
  let d = { title: '🎰 SpinWin VIP', body: 'Nouvelle offre chez votre commerçant !' };
  try { d = Object.assign(d, e.data.json()); } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, icon: 'icon-192.png', badge: 'icon-192.png', vibrate: [80, 40, 80] }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then(ws => ws.length ? ws[0].focus() : clients.openWindow('./')));
});
