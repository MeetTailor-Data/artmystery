const STATIC_CACHE = 'mudra-static-v3';
const IMAGE_CACHE = 'mudra-images-v3';
const FONT_CACHE = 'mudra-fonts-v3';

// Warm-cache core artwork & QR images right after initial load so Gallery & Payment open instantly
const PRECACHE_IMAGES = [
  '/images/hero.jpg',
  '/images/upi-qr.png',
  '/images/art-1.webp',
  '/images/art-2.webp',
  '/images/art-3.webp',
  '/images/art-4.webp',
  '/images/art-5.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(IMAGE_CACHE)
      .then((cache) => Promise.allSettled(PRECACHE_IMAGES.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([STATIC_CACHE, IMAGE_CACHE, FONT_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // 1. Google Fonts: Stale-While-Revalidate (instant repeat text rendering)
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((res) => {
            if (res && res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // 2. Images: Cache-First (0ms artwork loading on repeat visits)
  const isImage =
    request.destination === 'image' ||
    /\.(webp|png|jpe?g|gif|svg|ico)$/i.test(url.pathname);
  if (isImage) {
    event.respondWith(
      caches.open(IMAGE_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response && response.ok) cache.put(request, response.clone());
        return response;
      })
    );
    return;
  }

  // 3. Vite hashed JS/CSS bundles: Stale-While-Revalidate
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response && response.ok) cache.put(request, response.clone());
        return response;
      })
    );
    return;
  }

  // 4. HTML navigations: Network-First so new deployments always appear immediately
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, res.clone()));
          }
          return res;
        })
        .catch(() => caches.match(request))
    );
  }
});
