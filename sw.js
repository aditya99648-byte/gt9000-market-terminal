/* ==========================================================================
   GT-9000 service worker
   Cache-first for the shell so the terminal opens with no network at all.
   Bump CACHE whenever a shell file changes — activate prunes older versions.
   Quote requests are deliberately not cached: a stale price is worse than
   no price, so they fall through to the network and fail silently.
   ========================================================================== */
var CACHE = 'gt9000-v2';

var SHELL = [
  './',
  './index.html',
  './manifest.json',
  './assets/icon.svg',
  './css/tokens.css',
  './css/base.css',
  './css/panels.css',
  './css/components.css',
  './js/core/util.js',
  './js/core/store.js',
  './js/core/bus.js',
  './js/core/audio.js',
  './js/core/achievements.js',
  './js/core/panels.js',
  './js/data/universe.js',
  './js/data/engine.js',
  './js/ui/notify.js',
  './js/ui/charts.js',
  './js/ui/theme.js',
  './js/ui/layout.js',
  './js/ui/tape.js',
  './js/ui/commands.js',
  './js/ui/help.js',
  './js/panels/indices.js',
  './js/panels/heatmap.js',
  './js/panels/quotes.js',
  './js/panels/chart.js',
  './js/panels/clocks.js',
  './js/panels/movers.js',
  './js/panels/news.js',
  './js/panels/watchlist.js',
  './js/panels/alerts.js',
  './js/panels/portfolio.js',
  './js/app.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (k) {
          return k === CACHE ? null : caches.delete(k);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;   /* live quotes bypass the cache */
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      return hit || fetch(e.request).catch(function () { return caches.match('./index.html'); });
    })
  );
});
