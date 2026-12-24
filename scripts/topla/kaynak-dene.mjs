// Yeni bir kaynak eklemeden önce: sayfa açılıyor mu, robots.txt izin veriyor mu, hangi bağlantılar ilan?
//   node kaynak-dene.mjs https://ornek.gov.tr/duyurular [başka adres…]
import { sayfaGetir } from "./banu.mjs";
import { baglantiOrnekleri } from "./otomatik.mjs";

/** robots.txt'te bütün istemciler için bu yolu kapatan kural var mı? */
export function robotsKapaliMi(robots, yol) {
  let herkes = false, oncekiKural = false, enUzun = { uz: -1, izin: true };
  for (const satir of (robots ?? "").split(/\r?\n/)) {
    const m = /^\s*(user-agent|allow|disallow)\s*:\s*([^#]*)/i.exec(satir);
    if (!m) continue;
    const ad = m[1].toLowerCase(), deger = m[2].trim();
    if (ad === "user-agent") {
      if (oncekiKural) herkes = false;
      oncekiKural = false;
      if (deger === "*") herkes = true;
      continue;
    }
    oncekiKural = true;
    if (!herkes || !deger) continue;
    const desen = new RegExp(`^${deger.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$")}`);
    if (desen.test(yol) && deger.length > enUzun.uz) enUzun = { uz: deger.length, izin: ad === "allow" };
  }
  return !enUzun.izin;
}

async function main() {
  for (const url of process.argv.slice(2)) {
    const u = new URL(url);
    console.log(`\n== ${url}`);
    try {
      const robots = await sayfaGetir(`${u.origin}/robots.txt`, { deneme: 0, sure: 10_000 }).catch(() => "");
      if (robotsKapaliMi(robots, u.pathname)) { console.log("robots.txt bu sayfayı kapatıyor"); continue; }
      const html = await sayfaGetir(url, { deneme: 0, sure: 15_000 });
      const ornekler = baglantiOrnekleri(html, url, 400).filter((o) => /duyuru|haber|burs|başvuru|çağrı/i.test(o)).slice(0, 25);
      console.log(`${html.length} harf, ${ornekler.length} uzun bağlantı`);
      for (const o of ornekler) console.log(`  ${o}`);
    } catch (e) { console.log(`✗ ${e.message}`); }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
