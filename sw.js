// Кэш оболочки, чтобы страница открывалась без интернета. Данные кэширует Firestore.
const C = 'namaz-v10';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'index.html', 'app.js', 'manifest.json', 'icon-192.png']))));
const AC = 'namaz-audio'; // звук сур: не удаляется при обновлении
const AH = ['everyayah.com', 'download.quranicaudio.com', 'audio.qurancdn.com'];
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== AC).map(x => caches.delete(x))))));
/** Звук: из кэша, а если его нет, скачать целиком, сохранить и отдать (с поддержкой Range, её требует Safari). */
async function audioResp(req) {
  const url = req.url.split('#')[0], c = await caches.open(AC);
  let r = await c.match(url);
  if (!r) { const f = await fetch(url, { mode: 'cors' }); if (!f.ok) return f; await c.put(url, f.clone()); r = f }
  const b = await r.blob(), range = req.headers.get('range'), type = r.headers.get('content-type') || 'audio/mpeg';
  const m = range && /bytes=(\d*)-(\d*)/.exec(range);
  if (!m) return new Response(b, { status: 200, headers: { 'Content-Type': type, 'Content-Length': b.size, 'Accept-Ranges': 'bytes' } });
  const s = m[1] ? +m[1] : 0, e = m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1;
  return new Response(b.slice(s, e + 1), { status: 206, headers: { 'Content-Type': type, 'Content-Length': e - s + 1, 'Content-Range': `bytes ${s}-${e}/${b.size}`, 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'GET' && AH.includes(u.hostname)) { e.respondWith(audioResp(e.request).catch(() => fetch(e.request))); return }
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
