// Service worker: don't intercept /api/* at all; for everything else, network-first
// with no synthetic 503 — let the browser's native offline UI handle it.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Never intercept API — always go straight to network
  if (url.pathname.startsWith('/api/')) return;
  // For everything else, just pass through to network with no caching at all
  return; // do not call event.respondWith — browser handles natively
});
