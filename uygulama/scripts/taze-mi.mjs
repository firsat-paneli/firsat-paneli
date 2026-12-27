// Yayından sonra çalışır: toplayıcı durmuşsa iş akışı kırmızı olur ve GitHub depo sahibine e-posta atar.
//   node scripts/taze-mi.mjs
import { readFile } from "node:fs/promises";

const EN_ESKI_SAAT = 48;

/** İlanlar en son ne zaman kontrol edildi? Çok eskiyse uyarı metni, değilse null. */
export function bayatMi(ilanlar, simdi) {
  const son = ilanlar.reduce((a, s) => (s.otomatik && s.son_kontrol_tarihi > a ? s.son_kontrol_tarihi : a), "");
  if (!son) return "Hiçbir ilanın kontrol tarihi yok";
  // Tarih gün olarak tutulur: günün sonuna kadar taze sayılır
  const saat = (simdi - Date.parse(`${son.slice(0, 10)}T23:59:59+03:00`)) / 3_600_000;
  return saat > EN_ESKI_SAAT ? `İlanlar en son ${son.slice(0, 10)} günü kontrol edildi: toplayıcı çalışmıyor olabilir` : null;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const uyari = bayatMi(JSON.parse(await readFile("public/veri/ilanlar.json", "utf8")).ilanlar, Date.now());
  if (uyari) { console.log(`::error::${uyari}`); process.exit(1); }
  console.log("İlanlar taze");
}
