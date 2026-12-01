// Looply service worker: installable PWA + offline fallback.
// Paths are relative to the scope, so it works at user.github.io/<repo>/ as well as at a domain root.
const CACHE = "looply-v5";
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

// Message notifications (sent by the "push-mesaj" Supabase function).
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "Looply", body: event.data ? event.data.text() : "Yeni mesajın var" };
  }
  const url = new URL(data.url || "mesajlar/", self.registration.scope).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      // Don't ring while the user is already looking at that chat.
      if (list.some((c) => c.visibilityState === "visible" && c.url === url)) return;
      return self.registration.showNotification(data.title || "Looply", {
        body: data.body || "Yeni mesajın var",
        icon: `${BASE}icons/icon-192.png?v=2`,
        badge: `${BASE}icons/icon-192.png?v=2`,
        tag: data.tag,
        renotify: true,
        data: { url },
      });
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || self.registration.scope;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => c.url.startsWith(self.registration.scope));
      if (open) return open.focus().then((c) => c.navigate(url));
      return self.clients.openWindow(url);
    }),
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
