const CACHE_NAME = "arkanum-shell-v2";
const ROOT_URL = new URL("./", self.location.href).toString();

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const response = await fetch(ROOT_URL);
    const html = await response.clone().text();
    await cache.put(ROOT_URL, response.clone());

    const assetPaths = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)]
      .map((match) => match[1])
      .filter((path) => !path.startsWith("data:") && !path.startsWith("mailto:"));
    const assetUrls = [...new Set(assetPaths.map((path) => new URL(path, ROOT_URL).toString()))]
      .filter((url) => new URL(url).origin === self.location.origin);

    await Promise.all(assetUrls.map(async (url) => {
      try { await cache.add(url); } catch { /* Optional metadata assets may fail independently. */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("arkanum-shell-") && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === "basic") await cache.put(request, response.clone());
      return response;
    } catch {
      return (await cache.match(request)) || (await cache.match(ROOT_URL)) || Response.error();
    }
  })());
});
