/* Peel Rush service worker.
 *
 * Precache the small shell with cache:'reload', verify the banana-2d05758df215 build
 * stamp inside fetched HTML before activating, and delete ONLY caches starting
 * with `banana-` so sibling apps on ehsankia.com remain untouched.
 */
const CACHE = 'banana-2d05758df215';
const PREFIX = 'banana-';
const ASSETS = [
  './',
  './index.html',
  './tv.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-180.png',
  
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(ASSETS.filter(Boolean).map(u => new Request(u, { cache: 'reload' })));
    for (const u of ['./', './index.html']) {
      const r = await c.match(u);
      if (!r || !(await r.text()).includes(CACHE)) {
        await caches.delete(CACHE);
        throw new Error(u + ' is not ' + CACHE);
      }
    }
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map(k =>
        (k.startsWith(PREFIX) && k !== CACHE ? caches.delete(k) : null)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== location.origin) return;

  e.respondWith((async () => {
    const hit = await caches.match(req, { cacheName: CACHE, ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch (err) {
      if (req.mode === 'navigate') {
        const shell = await caches.match('./index.html', { cacheName: CACHE });
        if (shell) return shell;
      }
      throw err;
    }
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'skip-waiting') self.skipWaiting();
});
