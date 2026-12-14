const SHELL_CACHE = "minhas-receitas-shell-v2";
const PAGES_CACHE = "minhas-receitas-pages-v2";
const MEDIA_CACHE = "minhas-receitas-media-v2";

const VALID_CACHES = new Set([SHELL_CACHE, PAGES_CACHE, MEDIA_CACHE]);

const PRECACHE_ASSETS = [
  "/icon.svg",
  "/icons/chef-toque.svg",
  "/icons/open-book.svg",
  "/icons/profile.svg",
  "/assets/logo-back-cover.svg",
  "/assets/logo-pages.svg",
  "/assets/logo-ribbon.svg",
  "/assets/logo-front-cover.svg",
  "/assets/logo-chef-hat.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !VALID_CACHES.has(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  // Cache Supabase public recipe covers for offline reading
  if (url.pathname.includes("/storage/v1/object/public/recipe-covers/")) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then(async (cache) => {
        const cached = await cache.match(event.request);
        const networkPromise = fetch(event.request)
          .then((response) => {
            if (response.ok) {
              cache.put(event.request, response.clone());
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Never cache auth callback or API mutations
  if (url.pathname.startsWith("/auth/")) return;

  // Network-first with cache save for HTML navigations & Next.js RSC payloads
  const isNavigation = event.request.mode === "navigate";
  const isRsc =
    event.request.headers.get("RSC") === "1" || url.searchParams.has("_rsc");

  if (isNavigation || isRsc) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok && response.status === 200) {
            const copy = response.clone();
            caches.open(PAGES_CACHE).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(event.request);
          if (cached) return cached;
          if (isNavigation) {
            const homeCached = await caches.match("/");
            if (homeCached) return homeCached;
          }
          return new Response(
            "Sem conexão. Abra uma receita enquanto estiver online para salvá-la para leitura offline.",
            {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            }
          );
        })
    );
    return;
  }

  // Cache-first for Next.js static bundles, SVG assets & icons
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/icon.svg"
  ) {
    event.respondWith(
      caches.match(event.request).then(
        (cached) =>
          cached ||
          fetch(event.request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(SHELL_CACHE).then((cache) => cache.put(event.request, copy));
            }
            return response;
          })
      )
    );
  }
});
