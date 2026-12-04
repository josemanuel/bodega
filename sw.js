/* Service worker de Mi Sommelier.
   Sube VERSION cada vez que publiques cambios en index.html u otros ficheros de la app. */
const VERSION = 'ms-v1.5';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];
const BASE = new URL(self.registration.scope).pathname;
const INDEX = new URL('index.html', self.registration.scope).href;
const esApp = u => u.pathname === BASE || u.pathname === BASE + 'index.html';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;            // APIs externas (p. ej. Open Food Facts): siempre a la red
  if (r.mode === 'navigate') {
    if (!esApp(u)) return;                              // PDF, zip, etc.: que los gestione el navegador
    e.respondWith(fetch(r).then(res => {                // la app: red primero, caché si no hay conexión
      if (res.status === 200) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(INDEX, cp)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(INDEX)));
    return;
  }
  e.respondWith(caches.match(r).then(hit => {           // resto: caché y actualización en segundo plano
    const red = fetch(r).then(res => {
      if (res.status === 200) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)).catch(() => {}); }
      return res;
    }).catch(() => hit);
    return hit || red;
  }));
});
