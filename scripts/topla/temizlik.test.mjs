import { test } from "node:test";
import assert from "node:assert/strict";
import { temizlikKarari } from "./temizlik.mjs";

const r = (id, baslik, kaynak_id, ek = {}) => ({ id, baslik, kaynak_id, kaynak_url: `https://${kaynak_id}/${id}`, son_basvuru_tarihi: "2026-12-22", universite: "tumu", otomatik: true, ...ek });

test("bozuk başlık düzeltilir, kategori sayfası ve tekrarlar silinir", () => {
  const ilanlar = [
    r("1", "Milli Teknoloji Uzmanlık Programları Başvuruları Başladı T.C. Sanayi ve Teknoloji Bakanlığı tarafından Milli Teknoloji Hamlesi kapsamında, teknoloji sektörünün ihtiyaç duyduğu nitelikli i... 01 Aralık 2026 239", "konya", { son_basvuru_tarihi: "2026-12-20" }),
    r("2", "Millî Teknoloji Uzmanlık Programları Başlıyor", "estu", { son_basvuru_tarihi: "2026-12-20" }),
    r("3", "Burs Duyuruları", "akdeniz"),
    r("4", "Burs Duyuruları", "akdeniz-2"),
    r("5", "1416 Bursları 2026 Başvuruları Hakkında", "ytu"),
    r("6", "2026 Yılı 1416 Bursları Başvuru Süreci Devam Ediyor 11 Aralık, 2026", "istun"),
    r("7", "Tech&Dev Talks Ankara 2026", "anbean", { otomatik: false, son_basvuru_tarihi: "2026-12-21" }),
    r("8", "Tech & Dev Talks 2026 - Ankara", "coderspace", { son_basvuru_tarihi: "2026-12-21" }),
    r("9", "Ulusal Staj Programı 2027", "iskur"),
  ];
  const { duzelt, sil } = temizlikKarari(ilanlar, new Set(["5"]));
  const silinen = sil.map((x) => x.id).sort();

  // Milli Teknoloji'den biri kalır, biri gider
  assert.equal(["1", "2"].filter((id) => silinen.includes(id)).length, 1);
  // Kategori sayfaları gider
  assert.ok(silinen.includes("3") && silinen.includes("4"));
  // 1416: kaydedilmiş olan (5) kalır, diğeri gider
  assert.ok(!silinen.includes("5") && silinen.includes("6"));
  // Tech&Dev: elle girilen (7) kalır, otomatik kopya gider
  assert.ok(!silinen.includes("7") && silinen.includes("8"));
  assert.ok(!silinen.includes("9"));
  // Kalan bozuk başlık düzeltilir
  const kalan1 = !silinen.includes("1");
  if (kalan1) assert.equal(duzelt.find((d) => d.id === "1").baslik, "Milli Teknoloji Uzmanlık Programları Başvuruları Başladı");
});

test("kaydedilmiş ve elle girilmiş ilanlar asla silinmez", () => {
  const { sil } = temizlikKarari([r("1", "Burs Duyuruları", "a"), r("2", "Burs Duyuruları", "b", { otomatik: false })], new Set(["1"]));
  assert.equal(sil.length, 0);
});
