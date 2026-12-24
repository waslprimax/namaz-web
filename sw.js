// Кэш оболочки, чтобы страница открывалась без интернета. Данные кэширует Firestore.
const C = 'namaz-v4';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'index.html', 'app.js', 'manifest.json', 'icon-192.png']))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const cl = r.clone(); caches.open(C).then(c => c.put(e.request, cl)); return r }).catch(() => caches.match(e.request)));
});

// Напоминания о намазе с сервера
self.addEventListener('push', e => {
  let m = {}; try { m = e.data ? e.data.json() : {} } catch (x) { m = { title: 'Намаз', body: e.data && e.data.text() } }
  e.waitUntil(self.registration.showNotification(m.title || 'Намаз', { body: m.body || '', tag: m.tag, renotify: true, icon: 'icon-192.png', badge: 'icon-192.png', data: { url: m.url || './' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) if ('focus' in w) return w.focus();
    return clients.openWindow(e.notification.data && e.notification.data.url || './');
  }));
});
