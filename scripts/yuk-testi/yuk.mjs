// Fırsat Radarı yük (stres) testi: her sayfa için önce tek istekle boyut ve ilk bayt süresi,
// sonra artan eşzamanlı bağlantıyla autocannon. Yalnızca okuma yapan sayfalar denenir;
// yapay zekâ çağıran /api/yz-oner ve yazma yapan uçlar bilerek dışarıda (bakiye ve veri korunsun).
//
//   HEDEF=https://firsat-paneli.vercel.app SEVIYELER=10,25,50 SURE=15 node yuk.mjs
import autocannon from "autocannon";

import { existsSync, readFileSync } from "node:fs";
// Hedef: HEDEF ortam değişkeni, yoksa bu klasördeki hedef.txt, yoksa canlı site.
// Birden çok adres virgülle verilebilir; her biri sırayla aynı testten geçer (önce/sonra karşılaştırması için).
const dosya = new URL("./hedef.txt", import.meta.url);
const HEDEFLER = (process.env.HEDEF || (existsSync(dosya) ? readFileSync(dosya, "utf8").trim() : "") || "https://firsat-paneli.vercel.app")
  .split(",").map((h) => h.trim().replace(/\/$/, "")).filter(Boolean);
const SEVIYELER = (process.env.SEVIYELER || "10,25,50").split(",").map(Number);
const SURE = Number(process.env.SURE || 15);
const ILAN = process.env.ILAN || "a0d02dc6-33a2-42f0-ade8-865e12c9d689";
const SAYFALAR = [
  { ad: "Fırsatlar listesi", yol: "/firsatlar" },
  { ad: "İlan detayı", yol: `/firsat/${ILAN}` },
  { ad: "Tanıtım (statik)", yol: "/tanitim.html" },
  { ad: "Sayılar API (önbellekli)", yol: "/api/sayilar" },
];

async function tekIstek(HEDEF, yol) {
  const bas = performance.now();
  const yanit = await fetch(HEDEF + yol, { headers: { "accept-encoding": "identity" }, redirect: "manual" });
  const ilkBayt = performance.now() - bas;
  const govde = Buffer.from(await yanit.arrayBuffer());
  const toplam = performance.now() - bas;
  const sikistirilmis = await fetch(HEDEF + yol, { headers: { "accept-encoding": "br, gzip" }, redirect: "manual" })
    .then((r) => Number(r.headers.get("content-length")) || null).catch(() => null);
  return {
    durum: yanit.status, ilkBaytMs: Math.round(ilkBayt), toplamMs: Math.round(toplam), boyutKB: Math.round(govde.length / 1024),
    sikistirilmisKB: sikistirilmis ? Math.round(sikistirilmis / 1024) : null,
    onbellek: yanit.headers.get("x-vercel-cache") ?? "-", cacheControl: yanit.headers.get("cache-control") ?? "-",
  };
}

function calistir(url, baglanti) {
  return new Promise((coz, red) => {
    autocannon({ url, connections: baglanti, duration: SURE, headers: { "accept-encoding": "br, gzip" } }, (hata, s) => (hata ? red(hata) : coz(s)));
  });
}

for (const HEDEF of HEDEFLER) {
console.log(`\n=== ${HEDEF} ===`);
const sonuc = { hedef: HEDEF, zaman: new Date().toISOString(), sayfalar: [] };
for (const s of SAYFALAR) {
  const tek = [];
  for (let i = 0; i < 3; i++) tek.push(await tekIstek(HEDEF, s.yol)); // ilki soğuk başlangıç olabilir
  const yuk = [];
  for (const b of SEVIYELER) {
    const r = await calistir(HEDEF + s.yol, b);
    yuk.push({
      baglanti: b, istek: r.requests.total, istekSn: Math.round(r.requests.average),
      p50: r.latency.p50, p90: r.latency.p90, p99: r.latency.p99, max: r.latency.max,
      hata: r.errors + r.timeouts, non2xx: r.non2xx,
    });
    console.log(`${s.ad} · ${b} bağlantı · ${Math.round(r.requests.average)} istek/sn · p50 ${r.latency.p50} ms · p99 ${r.latency.p99} ms · hata ${r.errors + r.timeouts} · 2xx dışı ${r.non2xx}`);
  }
  sonuc.sayfalar.push({ ...s, tek, yuk });
  console.log(`${s.ad} · tek istek: ${JSON.stringify(tek)}`);
}
console.log("SONUC_JSON " + JSON.stringify(sonuc));
}
