/* sw.js — modo offline básico. Estrategia: red primero (así tus cambios se ven al desplegar) y caché como respaldo.
   Si publicas cambios grandes y no los ves, sube el número de VERSION. */
const VERSION = "v1";
const CACHE = "kte-" + VERSION;
const PRECACHE = [
  "./", "index.html", "config/destinations.js",
  "assets/css/main.css", "assets/css/map.css", "assets/css/animations.css",
  "assets/js/app.js", "assets/js/navigation.js", "assets/js/missions.js",
  "assets/js/map.js", "assets/js/codes.js", "assets/js/storage.js",
  "assets/images/manga/portada.webp",
  "assets/images/manga/pagina-1.webp", "assets/images/manga/pagina-2.webp", "assets/images/manga/pagina-3.webp",
  "assets/images/manga/pagina-4.webp", "assets/images/manga/pagina-5.webp", "assets/images/manga/pagina-6.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("kte-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (req.headers.has("range") || req.destination === "video" || req.destination === "audio") return; // el streaming lo gestiona el navegador

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("index.html")))
  );
});
