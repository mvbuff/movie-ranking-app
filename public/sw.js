const CACHE_NAME = 'peerrank-static-v1';
const OFFLINE_ASSETS = [
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(OFFLINE_ASSETS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Never intercept non-GET requests or API/auth calls
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Static Next.js build assets & app icons: cache-first with background refresh
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/')
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const networkFetch = fetch(request)
          .then((res) => {
            if (res && res.status === 200) {
              cache.put(request, res.clone());
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
    return;
  }

  // Page navigations: network-first with friendly offline fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(
            `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
  <meta name="theme-color" content="#09090d" />
  <title>PeerRank — Offline</title>
  <style>
    body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
      background:#09090d; color:#f4f4f8; font-family:-apple-system,BlinkMacSystemFont,sans-serif; padding:24px; text-align:center; }
    .card { max-width:340px; padding:28px; border-radius:20px; background:#14141e; border:1px solid rgba(255,255,255,0.1); }
    h1 { font-size:22px; margin:0 0 8px; color:#fcd34d; }
    p { font-size:14px; color:#a1a1aa; margin:0 0 20px; line-height:1.5; }
    button { background:#f59e0b; color:#09090d; border:none; padding:10px 20px; border-radius:12px; font-weight:700; font-size:14px; cursor:pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>You're Offline</h1>
    <p>PeerRank needs a connection to load live ratings and reviews from your circle.</p>
    <button onclick="location.reload()">Try Again</button>
  </div>
</body>
</html>`,
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          )
      )
    );
  }
});
