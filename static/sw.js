/* Learning Journal PWA Service Worker */
const STATIC_CACHE = 'lj-static-v3';
const RUNTIME_CACHE = 'lj-runtime-v3';

const APP_SHELL = [
  '/',
  '/journal',
  '/projects',
  '/about',
  '/offline',
  '/static/css/style.css',
  '/static/js/main.js',
  '/static/js/script.js',
  '/static/js/storage.js',
  '/static/js/browser.js',
  '/static/js/welcome.js',
  '/static/js/thirdparty.js',
  '/static/images/icons-192.png',
  '/static/images/icons-512.png',
  '/static/images/profile.jpeg',
  '/static/manifest.json'
];

const API_PATHS = ['/reflections', '/reflections/search'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((name) => ![STATIC_CACHE, RUNTIME_CACHE].includes(name))
          .map((name) => caches.delete(name))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  // Handle navigation requests with a network-first strategy and offline fallback
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, '/offline'));
    return;
  }

  // Runtime caching for API responses (reflections)
  if (API_PATHS.some((path) => url.pathname.startsWith(path))) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  // Same-origin static assets: stale-while-revalidate
  if (url.origin === location.origin) {
    event.respondWith(staleWhileRevalidate(request));
  }
});

async function networkFirst(request, offlineFallbackPath) {
  try {
    const freshResponse = await fetch(request);
    const cache = await caches.open(RUNTIME_CACHE);
    cache.put(request, freshResponse.clone());
    return freshResponse;
  } catch (error) {
    const cache = await caches.match(request);
    if (cache) return cache;
    if (offlineFallbackPath) {
      const fallback = await caches.match(offlineFallbackPath);
      if (fallback) return fallback;
    }
    return new Response('Offline', { status: 503, statusText: 'Offline' });
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const cachedResponse = await cache.match(request);

  const networkPromise = fetch(request)
    .then((networkResponse) => {
      if (networkResponse && networkResponse.ok) {
        cache.put(request, networkResponse.clone());
      }
      return networkResponse;
    })
    .catch(() => cachedResponse);

  return cachedResponse || networkPromise;
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

