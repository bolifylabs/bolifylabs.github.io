// Lets Bolify open without internet. The page itself is always fetched fresh
// when online, so new versions show up immediately.
var CACHE = "bolify-pro-v4";
var FILES = ["./", "./manifest.webmanifest"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }));
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf("bolify-") === 0 && k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  var path = url.pathname === "/index.html" ? "/" : url.pathname;
  if (FILES.indexOf(path) < 0) return; // guide.pdf and video.mp4 stay online-only
  e.respondWith(
    fetch(e.request).then(function (res) {
      if (res.ok && !res.redirected) {
        var copy = res.clone();
        e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(path, copy); }));
      }
      return res;
    }).catch(function () {
      return caches.match(path).then(function (hit) { return hit || Response.error(); });
    })
  );
});
