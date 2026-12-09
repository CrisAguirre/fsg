// Service worker del PWA de Grupo Prisma Visión.
// Estrategia:
//   - Navegación: red primero y respaldo al index.html cacheado (shell offline).
//   - /assets/* (nombres con hash): caché primero, son inmutables.
//   - /glasses/manifest.json: red primero (cambia sin cambiar de URL).
//   - Imágenes y GLB: caché primero + actualización en segundo plano.
//   - API y CDN (otro origen): no se interceptan; la app ya maneja timeouts,
//     reintentos y caché de catálogo en localStorage.
// Suba VERSION cuando quiera invalidar todas las cachés del cliente.
const VERSION = "v11";
const SHELL_CACHE = `gpv-shell-${VERSION}`;
const RUNTIME_CACHE = `gpv-runtime-${VERSION}`;
const CURRENT_CACHES = new Set([SHELL_CACHE, RUNTIME_CACHE]);

const PRECACHE = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  // Sin skipWaiting: la versión nueva queda en espera y la app avisa al usuario
  // (UpdatePrompt). Así no se mezclan assets viejos y nuevos a mitad de sesión.
  event.waitUntil(caches.open(SHELL_CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => !CURRENT_CACHES.has(key)).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

async function fetchAndCache(request) {
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(RUNTIME_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  return fetchAndCache(request);
}

async function networkFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) {
      await cache.put("/index.html", response.clone());
      return response;
    }
  } catch {
    // Sin red: se sirve el shell cacheado.
  }
  return (await cache.match("/index.html")) || (await cache.match("/")) || Response.error();
}

/**
 * El manifest de modelos cambia (rot, materiales) sin cambiar de URL. Debe ir a
 * la red primero; si se sirve cache-first, los ajustes nuevos no llegan nunca.
 */
async function networkFirstManifest(request) {
  try {
    const response = await fetch(request, { cache: "no-store" });
    if (response.ok) {
      const cache = await caches.open(RUNTIME_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    return (
      (await caches.match(request)) ||
      (await caches.match("/glasses/manifest.json")) ||
      Response.error()
    );
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;
  if (request.headers.has("range")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (url.pathname.endsWith("/glasses/manifest.json")) {
    event.respondWith(networkFirstManifest(request));
    return;
  }

  // El resto (imágenes, try-on, GLB): responde rápido desde caché y refresca en
  // segundo plano. waitUntil se registra de forma síncrona.
  const networkPromise = fetchAndCache(request);
  event.waitUntil(networkPromise.catch(() => {}));
  event.respondWith(caches.match(request).then((cached) => cached || networkPromise));
});
