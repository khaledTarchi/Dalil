/**
 * service-worker.js — Dalil PWA Offline Cache Strategy
 *
 * Strategy: Cache-first for static assets, Network-first for API calls.
 * Falls back to cached shell when offline.
 *
 * Cache version: bump CACHE_VERSION on each deployment to invalidate old caches.
 */

const CACHE_VERSION = 'dalil-v1.0.0';

// Assets to pre-cache on install (app shell)
const SHELL_ASSETS = [
  '/',
  '/static/css/main.css',
  '/static/js/app.js',
  '/static/js/api.js',
  '/static/js/icons.js',
  '/static/js/views/home.js',
  '/static/js/views/wilaya.js',
  '/static/js/views/guide.js',
  '/static/js/views/dashboard.js',
  '/manifest.json',
];

// ── Install — pre-cache the shell ────────────────────────────
self.addEventListener('install', event => {
  console.log('[SW] Installing cache:', CACHE_VERSION);
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(cache => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())   // activate immediately
  );
});

// ── Activate — clean up old caches ───────────────────────────
self.addEventListener('activate', event => {
  console.log('[SW] Activating:', CACHE_VERSION);
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(k => k !== CACHE_VERSION)
          .map(k => {
            console.log('[SW] Deleting old cache:', k);
            return caches.delete(k);
          })
      )
    ).then(() => self.clients.claim())
  );
});

// ── Fetch — routing strategy ──────────────────────────────────
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // 1. API calls → Network-first (no caching)
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request).catch(() =>
        new Response(
          JSON.stringify({ error: 'You are offline. Please reconnect.' }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );
    return;
  }

  // 2. Static assets & shell → Cache-first with network fallback
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;

      return fetch(request)
        .then(networkResponse => {
          // Only cache successful GET responses
          if (
            request.method === 'GET' &&
            networkResponse.status === 200 &&
            !url.pathname.startsWith('/api/')
          ) {
            const clone = networkResponse.clone();
            caches.open(CACHE_VERSION).then(cache => cache.put(request, clone));
          }
          return networkResponse;
        })
        .catch(() => {
          // Offline fallback → return cached shell
          if (request.destination === 'document') {
            return caches.match('/');
          }
          return new Response('Offline', { status: 503 });
        });
    })
  );
});
