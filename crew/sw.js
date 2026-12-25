// The web clock-in closed on 25-12-26. A phone that saved the old page fetches this in its place: it throws the saved
// copies away, removes itself and reloads the open page, which is then the "has closed" notice from the site.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith("crew-web-")) await caches.delete(key);
    await self.registration.unregister();
    for (const page of await self.clients.matchAll({ type: "window" })) page.navigate(page.url).catch(() => {});
  })());
});
