var SW_CACHE = "quran-reels-sw-v2";
var DATA_CACHE = "quran-reels-offline-v1";
var PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(SW_CACHE).then(function (cache) {
      return cache.addAll(PRECACHE_URLS).catch(function () {});
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (key) {
          return key !== SW_CACHE && key !== DATA_CACHE;
        }).map(function (key) {
          return caches.delete(key);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  var url = event.request.url;
  var isQuranApi = url.indexOf("api.alquran.cloud") > -1 || url.indexOf("everyayah.com") > -1;

  if (isQuranApi) {
    event.respondWith(
      caches.open(DATA_CACHE).then(function (dataCache) {
        return dataCache.match(event.request).then(function (cachedRes) {
          if (cachedRes) return cachedRes;
          return fetch(event.request).then(function (networkRes) {
            if (networkRes && networkRes.ok) {
              dataCache.put(event.request, networkRes.clone());
            }
            return networkRes;
          }).catch(function () {
            return cachedRes || Response.error();
          });
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.open(SW_CACHE).then(function (swCache) {
      return swCache.match(event.request).then(function (cachedRes) {
        var netFetch = fetch(event.request).then(function (networkRes) {
          if (networkRes && networkRes.ok && networkRes.type !== "opaque") {
            swCache.put(event.request, networkRes.clone());
          }
          return networkRes;
        }).catch(function () {
          return cachedRes;
        });
        return cachedRes || netFetch;
      });
    })
  );
});
