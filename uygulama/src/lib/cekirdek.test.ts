import test from "node:test";
import assert from "node:assert/strict";
import { coz, type YerelKayit } from "./depo";
import { firsatTamamla } from "./firsat";
import { hatirlatmaPlani, numara } from "./hatirlatmaPlani";
import { uygunlukOzeti, uygunlukSatirlari } from "./uygunluk";
import type { Profil } from "./tipler";

const f = (x = {}) => firsatTamamla({ id: "a", baslik: "Burs", tur: "burs", detay_linki: "https://a.org", son_basvuru_tarihi: "2027-01-10", ...x });
const k = (x: Partial<YerelKayit> = {}): YerelKayit => ({ firsat_id: "a", kaydetme_tarihi: "", durum: "kaydedildi", notum: null, firsat: f(), ...x });

test("hatırlatma 7 ve 1 gün önce İstanbul saatiyle 10.00'da", () => {
  assert.deepEqual(hatirlatmaPlani([k()], new Date("2026-12-24T00:00:00Z")).map((p) => p.zaman.toISOString()), ["2027-01-03T07:00:00.000Z", "2027-01-09T07:00:00.000Z"]);
});
test("geçmiş zaman, başvurulan ve tarihsiz ilan için hatırlatma yok", () => {
  const simdi = new Date("2027-01-05T00:00:00Z");
  assert.equal(hatirlatmaPlani([k()], simdi).length, 1);
  assert.equal(hatirlatmaPlani([k({ durum: "basvurdum" }), k({ firsat: f({ son_basvuru_tarihi: null }) })], simdi).length, 0);
});
test("telefon sınırı aşılmaz, en yakın tarihler seçilir", () => {
  const cok = Array.from({ length: 100 }, (_, i) => k({ firsat_id: `x${i}` }));
  assert.equal(hatirlatmaPlani(cok, new Date("2026-12-24T00:00:00Z")).length, 60);
});
test("bildirim numarası 32 bit ve sabit", () => {
  assert.equal(numara("abc:7"), numara("abc:7"));
  for (let i = 0; i < 5000; i++) { const n = numara(`id-${i}:1`); assert.ok(Number.isInteger(n) && n >= 0 && n < 2 ** 31); }
});
test("yedek dosyası gidiş dönüş aynı kalır, bozuk ve zararlı kayıt atılır", () => {
  const d = { surum: 1, profil: { id: "x", universite: "Ege Üniversitesi" }, kayitlar: { a: k(), kotu: { firsat: { id: "kotu", baslik: "x", detay_linki: "javascript:1" } } }, hatirlatma: true };
  const s = coz(JSON.stringify(d))!;
  assert.deepEqual(Object.keys(s.kayitlar), ["a"]);
  assert.deepEqual(coz(JSON.stringify(s)), s);
  assert.equal(coz("{}"), null);
  assert.equal(coz("bozuk"), null);
});
test("okula özel ilan başka okula uygun değil", () => {
  const p = { universite: "Ege Üniversitesi", ilgi_alanlari: [] } as unknown as Profil;
  assert.equal(uygunlukOzeti(f({ universite: "BANÜ", son_basvuru_tarihi: null }), p), "uygun_degil");
  assert.equal(uygunlukOzeti(f({ son_basvuru_tarihi: null }), p), "uygun");
});
test("sınıfını seçmeyen öğrenci hazırlık sayılmaz", () => {
  const p = (sinif: number | null) => ({ universite: "Ege Üniversitesi", ogrenim_durumu: "lisans", ilgi_alanlari: [], sinif }) as unknown as Profil;
  const ilan = f({ son_basvuru_tarihi: null, uygun_siniflar: [3, 4] });
  assert.deepEqual([null, 0, 3].map((n) => uygunlukOzeti(ilan, p(n))), ["kontrol", "uygun_degil", "uygun"]);
  const yl = f({ son_basvuru_tarihi: null, tur: "yukseklisans" });
  assert.deepEqual([null, 2, 4].map((n) => uygunlukOzeti(yl, p(n))), ["kontrol", "uygun_degil", "uygun"]);
});
test("otomatik okunan ilanda bulunamayan şart için yok denmez", () => {
  const p = { universite: "Ege Üniversitesi", ilgi_alanlari: [] } as unknown as Profil;
  assert.match(uygunlukSatirlari(f(), p)[0].metin, /^Okul şartı yok$/);
  assert.ok(uygunlukSatirlari(f({ otomatik: true }), p).every((s) => /görünmüyor$/.test(s.metin)));
});
