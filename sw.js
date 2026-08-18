/* UATer — Service Worker
   Strategy:
   - App shell (HTML/CSS/JS/icons): cache-first, precached on install → works fully offline.
   - CDN dependency (SheetJS xlsx lib): cache-first with network fallback, cached on first successful fetch
     so Excel export/import keeps working offline after the first run.
   - Navigation requests fall back to cached index.html (offline-first SPA behavior).
*/

const SHELL_CACHE = "uat-bench-shell-v1";
const RUNTIME_CACHE = "uat-bench-runtime-v1";

const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/styles.css",
  "./js/db.js",
  "./js/excel.js",
  "./js/app.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== SHELL_CACHE && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

function isShellRequest(url) {
  return SHELL_ASSETS.some((asset) => url.pathname.endsWith(asset.replace("./", "/")));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Navigations: try cache first (offline-first), then network, then cached index as fallback.
  if (req.mode === "navigate") {
    event.respondWith(
      caches.match("./index.html").then((cached) => {
        return cached || fetch(req).catch(() => caches.match("./index.html"));
      })
    );
    return;
  }

  // Same-origin app shell assets: cache-first.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put(req, copy));
          return res;
        }).catch(() => cached);
      })
    );
    return;
  }

  // Cross-origin (CDN library, fonts): cache-first with runtime cache, so it survives offline
  // once loaded successfully at least once.
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached);
    })
  );
});
