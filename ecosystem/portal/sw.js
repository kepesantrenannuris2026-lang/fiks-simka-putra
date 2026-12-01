// Service worker aplikasi Kepesantrenan Nuris (cakupan "/").
// Sengaja minimal: semua permintaan tetap ke jaringan (data selalu terbaru); hanya bila offline, halaman navigasi
// menampilkan pemberitahuan. Data API (Supabase, lintas origin) tidak pernah disimpan. Mutabaah memakai service
// worker-nya sendiri di /mutabaah/ (cakupan lebih spesifik), jadi tidak terpengaruh.
const VERSI = 'nuris-20261201';
const OFFLINE = '/offline.html';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll([OFFLINE, '/logo.svg', '/icon-192.png'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('nuris-') && k !== VERSI).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || r.mode !== 'navigate' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(fetch(r).catch(() => caches.match(OFFLINE)));
});

// Notifikasi HP: pemberitahuan pembaruan aplikasi dari pimpinan (1 Des 2026).
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Kepesantrenan Nuris', {
    body: d.body || '', icon: '/icon-192.png', badge: '/icon-192.png', tag: d.tag || 'nuris-info', data: { url: d.url || '/' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    for (const w of ws) if (new URL(w.url).origin === self.location.origin && 'focus' in w) { if ('navigate' in w) w.navigate(url).catch(() => {}); return w.focus(); }
    return self.clients.openWindow(url);
  }));
});
