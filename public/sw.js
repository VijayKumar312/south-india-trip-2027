// Lets the installed app open without a signal. Trip data is never kept here: the page stores that itself.
const CACHE = "trip-v1";
/** Pages that open without a signal. */
const PAGES = ["/", "/places"];
const LASTING = /^\/(_next\/static|_next\/image|map|photos|icons)(\/|$)/;

// Photos are served per accepted format, so a saved one must match whatever the page asks with
const SAME = { ignoreVary: true };

const keep = async (cache, url) => {
  if (await cache.match(url, SAME)) return;
  const res = await fetch(url, url.startsWith("/_next/image") ? { headers: { Accept: "image/webp,*/*" } } : {});
  if (res.ok) await cache.put(url, res);
};

/** Keeps a page only once every file it needs is kept too, so an offline copy is never half there. */
async function keepPage(path, res) {
  const html = await res.clone().text();
  const cache = await caches.open(CACHE);
  const files = new Set([...html.matchAll(/\/_next\/static\/[^"'\\\s)<>]+/g)].map((m) => m[0]));
  await Promise.all([...files].map((f) => keep(cache, f)));
  await cache.put(path, res);
}

self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(["/map/base.webp", "/map/strip.webp", "/map/car.webp"].map((f) => keep(cache, f)));
      await Promise.all(PAGES.map(async (p) => keepPage(p, await fetch(p))));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (e) => {
  const urls = Array.isArray(e.data?.keep) ? e.data.keep : [];
  e.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.allSettled(
        urls.map((u) => new URL(u, location.origin)).filter((u) => u.origin === location.origin && LASTING.test(u.pathname)).map((u) => keep(cache, u.pathname + u.search)),
      ),
    ),
  );
});

self.addEventListener("fetch", (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    if (!PAGES.includes(url.pathname)) return;
    const fresh = fetch(request).then((res) => {
      if (res.ok) e.waitUntil(keepPage(url.pathname, res.clone()).catch(() => {}));
      return res;
    });
    e.waitUntil(fresh.catch(() => {}));
    e.respondWith(
      (async () => {
        const saved = await caches.match(url.pathname, SAME);
        if (!saved) return fresh;
        // On a weak signal, show the saved copy instead of a blank screen
        const slow = new Promise((r) => setTimeout(r, 3000, saved));
        return Promise.race([fresh.catch(() => saved), slow]);
      })(),
    );
    return;
  }

  if (LASTING.test(url.pathname))
    e.respondWith(
      (async () => {
        const saved = await caches.match(request, SAME);
        if (saved) return saved;
        const res = await fetch(request);
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy)));
        }
        return res;
      })(),
    );
});
