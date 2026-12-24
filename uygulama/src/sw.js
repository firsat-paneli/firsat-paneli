// Fırsat Radarı servis çalışanı: site internet yokken de açılır. scripts/paketle.mjs sürüm ve listeyi doldurur.
const KABUK = "kabuk-__SURUM__", VERI = "veri";
const LISTE = __LISTE__;
self.addEventListener("install", (e) => e.waitUntil(caches.open(KABUK).then((c) => c.addAll(LISTE)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("kabuk-") && k !== KABUK) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.startsWith("/_next/static/")) return e.respondWith(caches.match(e.request).then((c) => c || fetch(e.request)));
  if (u.pathname === "/veri/ilanlar.json") return e.respondWith(agOnce(e.request, VERI, u.pathname));
  if (e.request.mode === "navigate") return e.respondWith(agOnce(e.request, null, u.pathname));
});
async function agOnce(istek, depo, yol) {
  try {
    const y = await fetch(istek);
    if (y.ok && depo) (await caches.open(depo)).put(yol, y.clone());
    return y;
  } catch (hata) {
    const c = (await caches.match(yol)) || (istek.mode === "navigate" && (await caches.match(yol.startsWith("/firsat/") ? "/ilan/" : "/")));
    if (c) return c;
    throw hata;
  }
}
