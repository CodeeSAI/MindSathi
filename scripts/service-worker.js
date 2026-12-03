const prefix = "mindsathi-shell-";
const cacheName = prefix + "__BUILD_ID__";
const assets = __APP_ASSETS__.map((path) => new URL(path, self.registration.scope).href);
const appShell = new URL("index.html", self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) =>
    cache.addAll(assets.map((url) => new Request(url, { cache: "reload" })))
  ));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(Promise.all([
    caches.keys().then((keys) => Promise.all(keys
      .filter((key) => key.startsWith(prefix) && key !== cacheName)
      .map((key) => caches.delete(key)))),
    self.clients.claim(),
  ]));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;

  if (request.mode === "navigate") {
    // Serve the shell matching this worker. New versions activate after old tabs close.
    event.respondWith(caches.open(cacheName).then(async (cache) =>
      await cache.match(appShell) ?? fetch(request)
    ));
  } else if (assets.includes(request.url)) {
    event.respondWith(caches.open(cacheName).then(async (cache) =>
      await cache.match(request) ?? fetch(request)
    ));
  }
});
