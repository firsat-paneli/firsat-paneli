// Fırsat Radarı servis çalışanı: son tarih hatırlatmalarını site kapalıyken de gösterir.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let veri = {};
  try { veri = e.data ? e.data.json() : {}; } catch { veri = { baslik: e.data && e.data.text() }; }
  const baslik = veri.baslik || "Fırsat Radarı";
  e.waitUntil(self.registration.showNotification(baslik, {
    body: veri.govde || "Başvurunu unutma. Detay için dokun.",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: veri.etiket || undefined,
    data: { url: veri.url || "/kaydettiklerim" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data && e.notification.data.url || "/", self.location.origin).href;
  e.waitUntil((async () => {
    const pencereler = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const acik = pencereler.find((p) => p.url.startsWith(self.location.origin));
    if (acik) { await acik.focus(); return acik.navigate(url); }
    return self.clients.openWindow(url);
  })());
});
