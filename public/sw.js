// Looply service worker: installable PWA + offline fallback.
// Paths are relative to the scope, so it works at user.github.io/<repo>/ as well as at a domain root.
const CACHE = "looply-v4";
const BASE = new URL(self.registration.scope).pathname;
const OFFLINE = `${BASE}offline.html`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll([OFFLINE, `${BASE}icons/icon-192.png`]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // Supabase calls and media go straight to the network.

  // App code under _next/static never changes for a given file name: cache-first.
  if (url.pathname.startsWith(`${BASE}_next/static/`)) {
    event.respondWith(
      caches.open(CACHE).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  // Pages: network first, offline page when there is no connection.
  if (req.mode === "navigate") {
    event.respondWith(fetch(req, { cache: "no-cache" }).catch(() => caches.match(OFFLINE)));
  }
});
