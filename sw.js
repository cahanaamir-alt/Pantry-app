// Service Worker for "המזווה שלי" v2.7
// Must sit next to index.html — it is registered from there as ./sw.js

var CACHE_NAME = 'pantry-v2.7';
var PRECACHE = ['./'];

// Third-party hosts that serve the app's static libraries and fonts.
// Their responses are opaque (no CORS), so they are cached as-is.
var STATIC_HOSTS = [
  'www.gstatic.com',
  'cdn.jsdelivr.net',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
];

self.addEventListener('install', function(e) {
  e.waitUntil(caches.open(CACHE_NAME).then(function(c) { return c.addAll(PRECACHE); }));
  self.skipWaiting();
});

self.addEventListener('activate', function(e) {
  e.waitUntil(caches.keys().then(function(names) {
    return Promise.all(names.filter(function(n) { return n !== CACHE_NAME; }).map(function(n) { return caches.delete(n); }));
  }));
  self.clients.claim();
});

self.addEventListener('fetch', function(e) {
  if (e.request.method !== 'GET') return;

  var url = new URL(e.request.url);
  var sameOrigin = url.origin === self.location.origin;
  // Everything else (Firestore, Auth, Open Food Facts, Gemini...) goes straight to the network
  if (!sameOrigin && STATIC_HOSTS.indexOf(url.hostname) === -1) return;

  // Network-first strategy with cache fallback
  e.respondWith(fetch(e.request).then(function(r) {
    if (r && (r.status === 200 || r.type === 'opaque')) {
      var rc = r.clone();
      caches.open(CACHE_NAME).then(function(c) { c.put(e.request, rc); });
    }
    return r;
  }).catch(function() {
    return caches.match(e.request).then(function(cached) { return cached || Response.error(); });
  }));
});
