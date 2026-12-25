/* Offline copy: serve from cache at once, refresh it in the background. Change the name below with every release. */
const CACHE = 'burak-3';
const CORE = ['./', 'style.css', 'js/pack.js', 'js/show.js', 'js/rooms.js', 'js/stage.js', 'vendor/three.min.js', 'models/burak.glb', 'models/journey.glb',
  'fonts/marcellus.woff2', 'fonts/hanken.woff2', 'media/emblem.svg', 'media/land.webp', ...['packs', 'prawns', 'dairy', 'spices', 'nonfood'].map(n => `media/win-${n}.webp`)];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('burak-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin || request.headers.has('range')) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const kept = await c.match(request, { ignoreSearch: true });
    const fresh = fetch(request).then(r => { if (r.status === 200) c.put(request, r.clone()); return r; });
    if (!kept) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return kept;
  }));
});
