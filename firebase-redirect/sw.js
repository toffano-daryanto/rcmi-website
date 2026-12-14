// Old-address service worker (rcmi-website.web.app). Replaces the old offline cache and keeps push
// notifications working for members who turned them on here; taps open the new site at resincarmodel.com.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("push", (e) => {
  let p = {};
  try { const j = e.data ? e.data.json() : {}; p = j.data || j.notification || j; } catch (err) { p = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(p.title || "RCMI", {
    body: p.body || "", icon: "https://resincarmodel.com/img/icon-192.png", tag: p.tag || undefined, renotify: !!p.tag,
    data: { link: p.link || "/" }
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const l = new URL(e.notification.data?.link || "/", "https://resincarmodel.com");
  e.waitUntil(self.clients.openWindow("https://resincarmodel.com" + l.pathname + l.search + l.hash));
});
