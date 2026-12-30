/**
 * Docker for All v2.0 — Offline-First Service Worker (PWA)
 * Precaches versioned app shell, all interactive studio modules, icons, and full API.
 */
'use strict';

const STATIC_CACHE = 'dfa-static-v17';
const API_CACHE = 'dfa-api-v5';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.json',
  '/css/styles.css?v=2.2.10',
  '/js/diagrams.js?v=2.2.10',
  '/js/terminal.js?v=2.2.10',
  '/js/builder.js?v=2.2.10',
  '/js/linter.js?v=2.2.10',
  '/js/cacheviz.js?v=2.2.10',
  '/js/runcomposer.js?v=2.2.10',
  '/js/certificate.js?v=2.2.10',
  '/js/app.js?v=2.2.10',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/maskable-512.png',
  '/icons/apple-touch-icon.png',
];

const API_PRECACHE = [
  '/api/curriculum',
  '/api/lessons',
  '/api/cheatsheet',
  '/api/quizzes',
  '/api/projects',
  '/api/glossary',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(STATIC_CACHE).then((cache) => cache.addAll(STATIC_ASSETS)),
      caches.open(API_CACHE).then((cache) =>
        Promise.allSettled(API_PRECACHE.map((url) => cache.add(url)))
      ),
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== API_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/api/')) {
    if (url.pathname === '/api/health') return;
    event.respondWith(
      caches.open(API_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkFetch = fetch(request)
          .then((res) => {
            if (res && res.status === 200) cache.put(request, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put('/', copy));
          }
          return res;
        })
        .catch(async () => {
          const shell = (await caches.match('/')) || (await caches.match('/index.html'));
          return shell || (await caches.match('/offline.html'));
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
        }
        return res;
      });
    })
  );
});
