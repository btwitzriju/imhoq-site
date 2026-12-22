/* imhoq CRM service worker.
   Installability + offline shell ONLY.
   Authenticated CRM pages/data are NEVER cached: navigations and API/data
   requests always go to the network. Only static assets and icons cache. */
const CACHE = "imhoq-crm-shell-v1";
const SHELL = ["/offline.html", "/manifest.webmanifest", "/icons/crm-192.png", "/icons/crm-512.png", "/icons/crm-apple-180.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Page navigations: network only (auth pages/data never cached), offline page as fallback.
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match("/offline.html")));
    return;
  }

  // Static build assets + icons: cache-first (immutable, no user data).
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname === "/manifest.webmanifest") {
    event.respondWith(
      caches.match(request).then((hit) =>
        hit || fetch(request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return res;
        })
      )
    );
  }
  // Everything else (CRM data, RSC payloads, API): network, uncached.
});
