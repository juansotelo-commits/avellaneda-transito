// Transitando: funcionamiento sin conexión.
// - Archivos de la app con nombre único por versión: se guardan y se usan desde el teléfono.
// - Íconos y archivos de nombre fijo: internet primero, copia guardada si no hay señal.
// - Páginas y datos del mapa: siempre se piden a internet primero; si no hay señal, se usa la última copia.
// - Mapa base (CARTO): se guardan las partes ya vistas, con un límite.
// - Nunca se guardan el Admin, los reportes, los votos ni el seguimiento.
const VERSION = 'v2';
const STATIC = `transitando-static-${VERSION}`;
const PAGES = `transitando-pages-${VERSION}`;
const DATA = `transitando-data-${VERSION}`;
const MAP = `transitando-map-${VERSION}`;
const MAP_MAX_ENTRIES = 400;
const NETWORK_TIMEOUT_MS = 8000;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(PAGES).then((c) => c.add('/')).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = [STATIC, PAGES, DATA, MAP];
    for (const key of await caches.keys()) {
      if (key.startsWith('transitando-') && !keep.includes(key)) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

function withTimeout(promise) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT_MS))]);
}

// Internet primero; si falla o tarda, la última copia guardada.
async function networkFirst(request, cacheName, cacheKey) {
  const cache = await caches.open(cacheName);
  try {
    const response = await withTimeout(fetch(request));
    if (response.ok) cache.put(cacheKey, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function trimMapCache() {
  const cache = await caches.open(MAP);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAP_MAX_ENTRIES; i++) await cache.delete(keys[i]);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    const path = url.pathname;
    if (path.startsWith('/admin') || path.startsWith('/api/admin') || path.startsWith('/api/seguimiento') || path.startsWith('/api/photos')) return;
    // Archivos con nombre único por versión: nunca cambian, se usan desde el teléfono.
    if (path.startsWith('/_next/static/')) {
      event.respondWith(cacheFirst(request));
      return;
    }
    // Íconos y archivos de nombre fijo: pueden cambiar (por ejemplo, un logo nuevo), van por internet primero.
    if (path.startsWith('/icons/') || path.startsWith('/icon.svg') || path.startsWith('/apple-icon') || path === '/maplibre-gl-worker.mjs') {
      event.respondWith(networkFirst(request, STATIC, request));
      return;
    }
    if (path === '/api/overview' || path === '/api/live-traffic' || path === '/api/parking') {
      // Una sola copia por dato, sin importar los parámetros (?fresh=...).
      event.respondWith(networkFirst(request, DATA, new Request(url.origin + path)));
      return;
    }
    if (request.mode === 'navigate') {
      event.respondWith(networkFirst(request, PAGES, new Request(url.origin + path)).catch(async () => {
        return (await caches.match(new Request(url.origin + '/'))) || Response.error();
      }));
    }
    return;
  }

  if (url.hostname.endsWith('basemaps.cartocdn.com')) {
    event.respondWith(networkFirst(request, MAP, request).then((r) => { trimMapCache(); return r; }));
  }
});
