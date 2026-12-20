import { test } from "node:test";
import assert from "node:assert/strict";
import { ayniIlanMi, konuAnahtari, tekrarlariAyikla } from "./tekrar.mjs";

const s = (baslik, kaynak_id, son = "2026-12-22", ek = {}) => ({ baslik, kaynak_id, son_basvuru_tarihi: son, kaynak_url: `https://${kaynak_id}/${encodeURIComponent(baslik)}`, universite: "tumu", ...ek });

test("aynı ulusal ilan farklı üniversitelerden gelince tek kalır", () => {
  const l = [
    s("2026 Yılı 1416 Bursları Başvuru ve Tercih Kılavuzu Duyurusu", "firat"),
    s("1416 Bursları 2026 Başvuruları Hakkında", "ytu"),
    s("2026 Yılı 1416 Bursları Kapsamında Üniversitemize Tahsis Edilen Kontenjanlar", "medeniyet"),
    s("1416 Bursları 2026 Yılı Başvuruları Başladı", "medeniyet2", "2026-12-22", { basvuru_linki: "https://turkiye.gov.tr" }),
    s("2026 Yılı 1416 Bursları Başvuru Süreci Devam Ediyor", "istun"),
  ];
  const { tut, ele } = tekrarlariAyikla(l);
  assert.equal(tut.length, 1);
  assert.equal(ele.length, 4);
  assert.equal(tut[0].baslik, "1416 Bursları 2026 Yılı Başvuruları Başladı"); // başvuru bağlantısı olan seçilir
});

test("şapkalı harf, & ve sözcük sırası farkı", () => {
  assert.ok(ayniIlanMi(s("Millî Teknoloji Uzmanlık Programları Başlıyor", "estu"), s("Milli Teknoloji Uzmanlık Programları Başvuruları Başladı", "konya")));
  assert.ok(ayniIlanMi(s("Tech&Dev Talks Ankara 2026", "anbean", "2026-12-21"), s("Tech & Dev Talks 2026 - Ankara", "coderspace", "2026-12-21")));
  assert.ok(ayniIlanMi(s("T3 FPV Akademi FPV Dron Eğitim Programı Başvuruları Başladı!", "medeniyet", "2026-12-27"),
    s("T3 Vakfı, TÜBİTAK, SAHA İstanbul ve Sivil Havacılık Genel Müdürlüğü iş birliğiyle Düzenlenen FPV Dron Eğitim Programı Başvuruları Devam Ediyor!", "istun", "2026-12-27")));
});

test("farklı ilanlar birleşmez", () => {
  // Aynı kaynağın iki ayrı staj pozisyonu
  assert.ok(!ayniIlanMi(s("Döktaş Stajyer Öğrenci Talebi (Kalite Sistemleri Stajyeri)", "mcbu"), s("Döktaş Stajyer Öğrenci Talebi (Alüminyum İşleme Üretim Stajyeri)", "mcbu")));
  // Farklı Erasmus Mundus programları
  assert.ok(!ayniIlanMi(s("Erasmus Mundus EMPHID 2027 (Afetlerde Halk Sağlığı)", "a", "2026-12-31"), s("Erasmus Mundus PlantHealth 2027 (Sürdürülebilir Tarımda Bitki Sağlığı)", "b", "2026-12-31")));
  // Tarihleri çelişen
  assert.ok(!ayniIlanMi(s("1416 Bursları 2026 Başvuruları", "a", "2026-12-22"), s("1416 Bursları 2026 Başvuruları", "b", "2027-03-01")));
  // Genel tek sözcük benzerliği
  assert.ok(!ayniIlanMi(s("Yaz Okulu Başvuruları", "a"), s("Kış Okulu Başvuruları", "b")));
});

test("veritabanında duran ilan korunur, yenisi eklenmez", () => {
  const mevcut = [{ ...s("1416 Bursları 2026 Başvuruları Hakkında", "ytu"), id: "1", otomatik: true }];
  const { tut, ele } = tekrarlariAyikla([s("2026 Yılı 1416 Bursları Başvuru Süreci Devam Ediyor", "istun"), s("Ulusal Staj Programı 2027", "iskur")], mevcut);
  assert.deepEqual(tut.map((x) => x.baslik), ["Ulusal Staj Programı 2027"]);
  assert.equal(ele[0].yerine, "1416 Bursları 2026 Başvuruları Hakkında");
});

test("konu anahtarı kalıp sözcükleri atar", () => {
  assert.deepEqual([...konuAnahtari("2026 Yılı 1416 Bursları Başvuru ve Tercih Kılavuzu Duyurusu")].sort(), ["1416", "burs"]);
});

test("veritabanındaki ilanın güncellemesi tekrar sayılmaz", () => {
  const eski = { ...s("1416 Bursları 2026 Başvuruları Hakkında", "ytu"), id: "1", otomatik: true };
  const guncel = { ...eski, son_basvuru_tarihi: "2026-12-24" };
  delete guncel.id;
  const { tut, ele } = tekrarlariAyikla([guncel], [eski]);
  assert.equal(tut.length, 1);
  assert.equal(ele.length, 0);
});
