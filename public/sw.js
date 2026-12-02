// Service worker for Channel Crossing. Registered in production builds only
// (see ChannelCrossing.tsx); `next dev` unregisters it and clears its caches.
const CACHE = 'channel-crossing-shell-v4';
const SHELL = ['/', '/manifest.webmanifest', '/icon.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png', '/images/leshuttle-depot.jpg', '/images/eurotunnel-portal.jpg', '/images/leshuttle-9802-pantograph.jpg', '/images/leshuttle-terminal.jpg', '/images/leshuttle-vehicle-shuttle.jpg', '/images/channel-route-map.jpg', '/images/leshuttle-carriage-interior.jpg'];

// Cache every hashed Next.js asset referenced by an HTML document, so a page
// that has been revalidated can always restart offline with its own chunks.
async function precacheAssetsFrom(cache, html) {
  const assets = [...new Set([...html.matchAll(/(?:src|href)=["']([^"']*\/_next\/static\/[^"']+)["']/g)]
    .map((match) => new URL(match[1], self.location.origin).href))];
  await Promise.all(assets.map(async (asset) => {
    if (await cache.match(asset)) return;
    try {
      const response = await fetch(asset);
      if (response.ok) await cache.put(asset, response);
    } catch { /* Retried on the next revalidation or runtime fetch. */ }
  }));
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const response = await fetch('/', { cache: 'reload' });
    if (!response.ok) throw new Error('Unable to cache the Channel Crossing app shell.');
    const html = await response.clone().text();
    await cache.put('/', response);
    await precacheAssetsFrom(cache, html);
    await Promise.all(SHELL.slice(1).map(async (path) => {
      try {
        const res = await fetch(path, { cache: 'reload' });
        if (res.ok) await cache.put(path, res);
      } catch { /* Optional shell file. */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('channel-crossing-shell-') && key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Navigations: serve the cached shell immediately, refresh it (and its
  // chunks) in the background. Any same-origin navigation falls back to the shell.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match('/');
      const refresh = fetch('/', { cache: 'no-cache' }).then(async (response) => {
        if (response.ok) {
          const html = await response.clone().text();
          await precacheAssetsFrom(cache, html); // chunks first, then swap the HTML
          await cache.put('/', response.clone());
        }
        return response;
      });
      if (cached) { event.waitUntil(refresh.catch(() => undefined)); return cached; }
      try {
        return await refresh;
      } catch {
        return new Response('Channel Crossing is not available offline yet. Open the app once while online to prepare offline access.', {
          status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
    })());
    return;
  }

  // Hashed build assets and static shell files: cache first, populate on miss.
  if (url.pathname.startsWith('/_next/static/') || SHELL.includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
  }
});
