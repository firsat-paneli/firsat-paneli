import { test } from "node:test";
import assert from "node:assert/strict";
import { belgedenTarih, devamAdaylari } from "./belge.mjs";

const b = (metin, url) => ({ metin, url });

test("tarihi taşıyabilecek ekler seçilir, form ve kılavuzlar atlanır", () => {
  const l = [b("Başvuru Formu", "https://a.edu.tr/basvuru-formu.docx"), b("KVKK", "https://a.edu.tr/kvkk.pdf"), b("İlan metni için tıklayınız", "https://a.edu.tr/x.pdf"), b("Kontenjan ve başvuru takvimi", "https://a.edu.tr/y.pdf")];
  assert.deepEqual(devamAdaylari(l, "https://a.edu.tr/duyuru/1", "Kısa.").map((x) => x.url), ["https://a.edu.tr/y.pdf", "https://a.edu.tr/x.pdf"]);
});

test("devam sayfası yalnızca kısa ilanda ve aynı kurumun sitesinde açılır", () => {
  const l = [b("tıklayınız", "https://lee.a.edu.tr/duyurular/ilan"), b("tıklayınız", "https://baska.com/ilan")];
  assert.deepEqual(devamAdaylari(l, "https://www.a.edu.tr/duyuru/1", "Ayrıntılı bilgi için tıklayınız").map((x) => x.url), ["https://lee.a.edu.tr/duyurular/ilan"]);
  assert.equal(devamAdaylari(l, "https://www.a.edu.tr/duyuru/1", "u".repeat(800)).length, 0);
});

test("belgedeki takvimden son başvuru okunur, eski kanun tarihleri karışmaz", () => {
  const metin = "11/10/1983 tarihli ve 2914 sayılı Kanun\nBaşvuru Tarihleri 25 Aralık 2026 – 5 Ocak 2027 (Saat 17:00’a kadar)\nKesin Kayıt Tarihi 18 – 29 Ocak 2027";
  assert.deepEqual(belgedenTarih(metin, "2026-12-21"), { son_basvuru_tarihi: "2027-01-05", basvuru_baslangic_tarihi: "2026-12-25" });
  assert.equal(belgedenTarih("Genel şartlar", "2026-12-21"), null);
});
