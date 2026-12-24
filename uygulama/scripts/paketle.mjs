// next build'den sonra: çevrimdışı çalışma dosyasını (sw.js) bu derlemenin sayfalarıyla yazar.
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const sayfalar = ["/", "/firsatlar/", "/ilan/", "/kaydettiklerim/", "/profil/", "/baslangic/", "/gizlilik/"];
const varliklar = new Set();
for (const s of sayfalar) {
  const html = await readFile(`out${s}index.html`, "utf8");
  for (const m of html.matchAll(/\/_next\/static\/[^"'\\ )]+\.(?:js|css|woff2)/g)) varliklar.add(m[0]);
}
const liste = [...sayfalar, ...varliklar];
const surum = createHash("sha256").update(liste.join()).digest("hex").slice(0, 12);
const sw = (await readFile("src/sw.js", "utf8")).replace("__SURUM__", surum).replace("__LISTE__", JSON.stringify(liste));
await writeFile("out/sw.js", sw);
console.log(`sw.js: ${liste.length} dosya çevrimdışı hazır (${surum})`);
