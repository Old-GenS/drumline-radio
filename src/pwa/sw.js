// Service worker template. The build in vite.config.ts substitutes the two placeholders below
// with the list of every built file and a hash of that list.
const PRECACHE = __PRECACHE__;
const CACHE = 'drumline-radio-' + __VERSION__;

// A new build takes over as soon as it is cached, instead of waiting for every window to close (an
// installed iPhone app almost never closes). Files are fetched past the browser's HTTP cache, so the
// new cache can't pick up old files.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
      // A failed install must not leave a half-filled cache that looks like this build.
      .catch((error) => caches.delete(CACHE).then(() => { throw error; })),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((name) => name.startsWith('drumline-radio-') && name !== CACHE)
          .map((name) => caches.delete(name)),
      ),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;

  // A navigation to the radio (the site root) gets the cached radio page, and one to the holiday
  // player (xmas/) its cached page. Other pages (instruments.html) go to the network, so they aren't
  // answered with the radio.
  if (request.mode === 'navigate') {
    const root = new URL(self.registration.scope).pathname;
    const page = new URL(request.url).pathname.slice(root.length);
    const cachedPage =
      page === '' || page === 'index.html' ? './' : page === 'xmas/' || page === 'xmas/index.html' ? 'xmas/' : null;
    if (cachedPage) {
      event.respondWith(
        caches.match(cachedPage, { cacheName: CACHE, ignoreVary: true }).then((cached) => (cached ? plain(cached) : fetch(request))),
      );
    }
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true, ignoreVary: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then(async (response) => {
        // A carol backdrop is cached on demand, the first time the holiday player shows it.
        if (response.ok && holidayAsset(request.url)) {
          try {
            const cache = await caches.open(CACHE);
            await cache.put(request, response.clone());
          } catch {
            // A full or unavailable cache must not stop the image from showing.
          }
        }
        return response;
      });
    }),
  );
});

// The holiday player's full-size backdrops (xmas/<id>.jpg): cached when first shown, not precached.
function holidayAsset(url) {
  const root = new URL(self.registration.scope).pathname;
  const path = new URL(url).pathname.slice(root.length);
  return /^xmas\/[^/]+\.jpe?g$/i.test(path);
}

// A response that came through a redirect can't answer a page load (Chrome shows "This site can't be
// reached"), and some hosts redirect a page to its folder address. Such a response is copied into a
// plain one first.
function plain(response) {
  if (!response.redirected) return response;
  return response.blob().then((body) => new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers }));
}
