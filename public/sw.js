// Zaroori store service worker: keeps what the shopper has seen so the shop still opens without a connection.
const VERSION = "v2";
const STATIC = `zaroori-static-${VERSION}`;
const PAGES = `zaroori-pages-${VERSION}`;
const DATA = `zaroori-data-${VERSION}`;
const IMAGES = `zaroori-images-${VERSION}`;
const KEEP = [STATIC, PAGES, DATA, IMAGES];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(PAGES).then((c) => c.addAll(["/", "/offline.html"]).catch(() => undefined)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("zaroori-") && !KEEP.includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

async function networkFirst(request, cacheName, fallback) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put(request, res.clone());
    return res;
  } catch {
    return (await cache.match(request)) || (fallback ? await fallback() : Response.error());
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

// A resized photo: the saved copy at once, and a fresh one fetched behind it, so a replaced photo does arrive.
async function savedThenRefreshed(event) {
  const cache = await caches.open(IMAGES);
  const hit = await cache.match(event.request);
  const fresh = fetch(event.request).then((res) => {
    if (res.ok) cache.put(event.request, res.clone());
    return res;
  });
  if (!hit) return fresh;
  event.waitUntil(fresh.catch(() => undefined));
  return hit;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Product and category lists: fresh when online, last copy when not.
  if (url.pathname === "/api/store/products" || url.pathname.startsWith("/api/store/products/") || url.pathname === "/api/store/categories") {
    event.respondWith(networkFirst(request, DATA));
    return;
  }
  if (url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/image")) {
    event.respondWith(savedThenRefreshed(event));
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || /\.(?:png|jpe?g|webp|avif|svg|ico|woff2?)$/.test(url.pathname)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Pages: network first, then the last copy seen, then a plain offline page.
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, PAGES, () => caches.match("/offline.html")));
  }
});
