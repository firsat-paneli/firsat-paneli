// Derlenmiş siteyi (out/) iPhone ekranında, Safari'nin motoruyla (WebKit) gerçek bir kullanıcı gibi dener.
//   node scripts/safari-testi.mjs out    (playwright gerekir; TARAYICI=chromium ile başka motorda da çalışır)
import { createServer } from "node:http";
import { mkdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import * as playwright from "playwright";

const KOK = path.resolve(process.argv[2] ?? "out");
const TUR = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
const sunucu = createServer(async (istek, yanit) => {
  let yol = decodeURIComponent(new URL(istek.url, "http://x").pathname);
  if (yol.endsWith("/")) yol += "index.html";
  const govde = await readFile(path.join(KOK, yol)).catch(() => null);
  yanit.writeHead(govde ? 200 : 404, { "content-type": TUR[path.extname(yol)] ?? "application/octet-stream" });
  yanit.end(govde ?? "yok");
}).listen(0);
const SITE = `http://localhost:${sunucu.address().port}`;

mkdirSync("safari-testi", { recursive: true });
const tarayici = await playwright[process.env.TARAYICI ?? "webkit"].launch();
const baglam = await tarayici.newContext({ ...playwright.devices["iPhone 15"], locale: "tr-TR", timezoneId: "Europe/Istanbul" });
const s = await baglam.newPage();
const hatalar = [];
s.on("console", (m) => m.type() === "error" && hatalar.push(m.text()));
s.on("pageerror", (e) => hatalar.push(e.message));
const sina = (ad, dogru) => { if (!dogru) throw new Error(`Olmadı: ${ad}`); console.log(`OK  ${ad}`); };
const cek = async (ad) => {
  await s.waitForTimeout(800);
  // Giriş hareketi sürerken sayfa sağa kaymış durur: ölçmeden önce bitmesi beklenir (sonsuz dönen logo hariç)
  await s.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().endTime !== Infinity).map((a) => a.finished.catch(() => {}))));
  // Kaydırılabilen sekme şeritleri dışında hiçbir şey ekranın sağından çıkmamalı
  const tasan = await s.evaluate(() => [...document.querySelectorAll("a, button, input, select, textarea, p, h1, h2")].filter((e) => {
    for (let u = e.parentElement; u; u = u.parentElement) if (["auto", "scroll"].includes(getComputedStyle(u).overflowX) && u !== document.body && u !== document.documentElement) return false;
    const k = e.getBoundingClientRect();
    return k.width > 1 && k.right > innerWidth + 1;
  }).map((e) => (e.getAttribute("aria-label") ?? e.textContent.slice(0, 40)) + ` (+${Math.round(e.getBoundingClientRect().right - innerWidth)})`));
  sina(`${ad}: yana taşma yok ${tasan.join(" | ")}`, !tasan.length && await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await s.screenshot({ path: `safari-testi/${ad}.png` });
};

try {
  await s.goto(SITE); await s.waitForSelector("text=Son tarihi yaklaşanlar");
  await cek("1-bugun");

  await s.goto(`${SITE}/firsatlar/`); await s.waitForSelector("article");
  const arama = s.locator("input[type=search]").first();
  // iPhone, 16 pikselden küçük yazılı alana dokununca sayfayı büyütür
  sina("arama kutusunun yazısı 16 piksel", (await arama.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))) >= 16);
  await arama.fill("teknofest mavi");
  const kart = s.locator("article", { hasText: "TEKNOFEST Mavi Vatan" }).first();
  await kart.waitFor(); await s.waitForTimeout(500);
  sina("arama sonucu daraldı", (await s.locator("article").count()) < 4);
  await kart.getByRole("button").click();
  await cek("2-firsatlar");

  await kart.locator("a").first().click();
  await s.waitForSelector("h1:has-text('TEKNOFEST')"); await s.waitForSelector("text=Başvuru hazırlığın");
  await cek("3-detay");

  await s.goto(`${SITE}/kaydettiklerim/`); await s.waitForSelector("text=TEKNOFEST Mavi Vatan");
  await s.reload(); await s.waitForSelector("text=TEKNOFEST Mavi Vatan");
  sina("kayıt, sayfa yenilenince duruyor", true);
  await cek("4-kayitlar");
  await s.goto(`${SITE}/profil/`); await s.waitForSelector("h1");
  await cek("5-profil");
  sina(`tarayıcı hatası yok ${hatalar.join(" | ")}`, hatalar.length === 0);
} catch (e) {
  await s.screenshot({ path: "safari-testi/hata.png" }).catch(() => {});
  console.error(e, hatalar);
  process.exitCode = 1;
} finally {
  await tarayici.close();
  sunucu.close();
}
