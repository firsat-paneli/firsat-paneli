// Çalıştırma: npm run test:osym  (Node 22.18+ .ts dosyalarını doğrudan içe aktarır)
import { test } from "node:test";
import assert from "node:assert/strict";
import { mapOsymItemsToFirsatlar, OSYM_KAYNAK_ID } from "../src/lib/scrapers/osymMapper.ts";

const sinav = (title, ek = {}) => ({
  groupCode: "KPSS", groupName: "Kamu Personeli Seçme Sınavı", title,
  sourceUrl: "https://www.osym.gov.tr/TR,8797/2027-kpss.html",
  preApplicationStart: null, preApplicationEnd: null,
  applicationStart: "2027-03-10", applicationEnd: "2027-03-18",
  lateApplicationStart: null, lateApplicationEnd: null,
  examDate: "2027-05-15", examEndDate: null, preResultDate: null, resultDate: "2027-06-10",
  preferenceStart: null, preferenceEnd: null, note: null, rawApplicationText: null, rawExamDateText: null, ...ek,
});

test("ÖSYM: kaynak_id ortak ('osym'), her sınav kendi kaynak_url'siyle ayrılır", () => {
  const satirlar = mapOsymItemsToFirsatlar([sinav("2027-KPSS Lisans"), sinav("2027-KPSS Ön Lisans"), sinav("2027-KPSS Lisans")], "2026-12-19T13:00:00.000Z");
  assert.equal(satirlar.length, 2, "aynı sınav bir kez yazılır");
  assert.ok(satirlar.every((s) => s.kaynak_id === OSYM_KAYNAK_ID && s.otomatik === true));
  assert.deepEqual(satirlar.map((s) => s.kaynak_url), [
    "https://www.osym.gov.tr/Sayfa/SinavTakvimi#2027-kpss-lisans",
    "https://www.osym.gov.tr/Sayfa/SinavTakvimi#2027-kpss-on-lisans",
  ]);
});

test("ÖSYM: tarihler ve tür", () => {
  const [s] = mapOsymItemsToFirsatlar([sinav("2027-KPSS Lisans")], "2026-12-19T13:00:00.000Z");
  assert.equal(s.tur, "sinav");
  assert.equal(s.basvuru_baslangic_tarihi, "2027-03-10");
  assert.equal(s.son_basvuru_tarihi, "2027-03-18");
  assert.equal(s.etkinlik_tarihi, "2027-05-15");
  assert.equal(s.son_kontrol_tarihi, "2026-12-19");
});
