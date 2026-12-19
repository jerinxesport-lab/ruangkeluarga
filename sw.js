/* sw.js — Service worker: aset statis cache-dulu (disegarkan di latar), halaman jaringan-dulu.
   Permintaan ke server Apps Script, peta, dan font TIDAK pernah disimpan di sini. Naikkan VERSI setiap rilis. */
const VERSI = 'rk-1.0.0';
const ASET = ['./', './index.html', './css/app.css?v=1.0.0', './js/config.js?v=1.0.0', './js/ikon.js?v=1.0.0', './js/inti.js?v=1.0.0', './js/peta.js?v=1.0.0', './js/halaman.js?v=1.0.0',
  './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './vendor/leaflet/leaflet.js', './vendor/leaflet/leaflet.css'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('rk-') && k !== VERSI && k !== 'rk-foto-v1').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;           // API GAS, peta, font: langsung ke jaringan
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then((r) => { const k = r.clone(); caches.open(VERSI).then((c) => c.put('./index.html', k)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => {
    const jar = fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); caches.open(VERSI).then((c) => c.put(e.request, k)); } return r; }).catch(() => hit);
    return hit || jar;
  }));
});
