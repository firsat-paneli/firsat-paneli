import { test } from "node:test";
import assert from "node:assert/strict";
import { ayniIlanMi, konuAnahtari, adresleriEsle, tekrarlariAyikla } from "./tekrar.mjs";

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

test("ilk canlı çalışmada yanlış birleşen ilanlar artık ayrı kalır", () => {
  const e = (baslik, kurum, ek = {}) => ({ ...s(baslik, kurum), kurum, ...ek });
  // Farklı üniversitelerin Erasmus ve lisansüstü ilanları
  assert.ok(!ayniIlanMi(e("Erasmus Öğrenim Hareketliliği Başvuruları Başladı!", "Gazi", { tur: "erasmus" }), e("Erasmus+ Öğrenim Hareketliliği (KA131)", "BANÜ", { tur: "erasmus" })));
  assert.ok(!ayniIlanMi(e("Erasmus Öğrenim Hareketliliği Başvuruları Başladı!", "Gazi"), e("Erasmus+ Öğrenim Hareketliliği (KA131)", "BANÜ")));
  assert.ok(!ayniIlanMi(e("Aksaray Üniversitesi Lisansüstü Öğrenci Alımı", "Aksaray", { tur: "yukseklisans" }), e("2026-2027 Akademik Yılı Bahar Yarıyılı II. Lisansüstü Uluslararası Öğrenci Alım İlanı", "Bartın", { tur: "yukseklisans" })));
  assert.ok(!ayniIlanMi(e("2026-2027 Eğitim-Öğretim Yılı Bahar Yarıyılı Lisansüstü Öğrenci Alım İlanı", "A"), e("2026-2027 Akademik Yılı Bahar Yarıyılı II. Lisansüstü Uluslararası Öğrenci Alım İlanı", "B")));
  // Ayrı sınavlar
  assert.ok(!ayniIlanMi(s("e-YDS 2027/6 İngilizce", "osym-a"), s("e-YDS 2027/2 İngilizce", "osym-b")));
  assert.ok(!ayniIlanMi(s("Kayıtlar Devam Ediyor - İngilizce YDS-YÖKDİL Hazırlık Kursu", "a"), s("e-YDS 2027/2 İngilizce", "osym")));
  // Aynı vakfın farklı bursları
  assert.ok(!ayniIlanMi(s("TEV Üniversite (Eğitim) Bursu", "bursoo"), s("TEV-Garring Vakfı Danimarka Bursu (DTU)", "tev")));
  // Doğru birleşenler korunur
  assert.ok(ayniIlanMi(s("2205 - Lisans Burs Programı", "a"), s("TÜBİTAK 2205 Yurt İçi Lisans Burs Programı", "tubitak")));
  assert.ok(ayniIlanMi(s("1416 Burs Başvuruları Başladı", "a"), s("2026 Yılı 1416 Bursları Kapsamında Üniversitemize Tahsis Edilen Kontenjanlar", "b")));
});

test("ulusal programın üniversite duyuruları birleşir", () => {
  for (const b of ["2027 Ulusal Staj Programı Başvuru Süresi Uzatıldı!", "2027 Ulusal Staj Programı’nın başvuru süresi uzatıldı", "Ulusal Staj Programı 2027 Yılı Başvuru Süresi Uzatıldı"]) {
    assert.ok(ayniIlanMi(s("Ulusal Staj Programı 2027", "iskur"), s(b, "uni")), b);
  }
  assert.ok(!ayniIlanMi(s("TEV Üniversite (Eğitim) Bursu", "bursoo"), s("TEV-Garring Vakfı Danimarka Bursu (DTU)", "tev")));
});

test("başka üniversitenin ilanını iki okul da duyurmuşsa tek kalır", () => {
  assert.ok(ayniIlanMi(s("Selçuk Üniversitesi Rektörlüğü-Lisansüstü Öğrenci Alım İlanı", "sinop", null, { tur: "yukseklisans", kurum: "Sinop Üniversitesi" }),
    s("Selçuk Üniversitesi Lisansüstü Öğrenci Alım İlanı", "erbakan", null, { tur: "yukseklisans", kurum: "Necmettin Erbakan Üniversitesi" })));
  assert.ok(!ayniIlanMi(s("Selçuk Üniversitesi Lisansüstü Öğrenci Alım İlanı", "sinop", null, { tur: "yukseklisans", kurum: "Sinop Üniversitesi" }),
    s("Hasan Kalyoncu Üniversitesi Lisansüstü Öğrenci Alım İlanı", "erbakan", null, { tur: "yukseklisans", kurum: "Necmettin Erbakan Üniversitesi" })));
});

test("başlıktaki gün konu sayılmaz", () => {
  assert.ok(ayniIlanMi(s("2027 Yılı Ulusal Staj Programı Başvuruları Uzatıldı", "adu", "2027-01-11"), s("Ulusal Staj Programı Başvuru Süresi 11 Ocak 2027’de Sona Eriyor", "afsu", "2027-01-11")));
  assert.ok(ayniIlanMi(s("30 Yıllık İz” Ulusal Kısa Film Yarışması", "erbakan", "2027-02-10"), s("\"Kayıt: 28 Şubat - 30 Yıllık İz\" Ulusal Kısa Film Yarışması Duyurusu", "kku", null)));
});

test("okulun kendi işlemi başka okulunkiyle birleşmez", () => {
  const a = (baslik, kurum) => s(baslik, kurum, null, { tur: "duyuru", kurum });
  assert.ok(!ayniIlanMi(a("Sağlık Bilimleri Enstitüsü 2026-2027 Bahar Yarıyılı Öğrenci Alımı", "Giresun Üniversitesi"), a("Sağlık Bilimleri Enstitüsü 2026-2027 Bahar Dönemi Başvuru Duyurusu", "Acıbadem Üniversitesi")));
  assert.ok(!ayniIlanMi(a("2026-2027 Bahar Dönemi Yatay Geçiş Başvuruları!", "Esenyurt Üniversitesi"), a("7592 Sayılı Af Kanunu Kapsamında Yatay Geçiş Başvuruları", "Uludağ Üniversitesi")));
  assert.ok(ayniIlanMi(a("2026 Yılı 1416 Yurt Dışı Lisansüstü Eğitim Bursu Başvuruları", "A Üniversitesi"), a("1416 Bursları Başvuruları Başladı", "B Üniversitesi")));
});

test("aynı sayfa www ile ve www'siz gelince tek ilan sayılır, veritabanındaki adres korunur", () => {
  const a = { baslik: "Kış Okulu", kaynak_id: "gsu", kaynak_url: "https://www.gsu.edu.tr/duyuru/1", universite: "tumu" };
  const b = { ...a, kaynak_url: "https://gsu.edu.tr/duyuru/1" };
  const baska = { ...a, baslik: "Yaz Okulu", kaynak_url: "https://gsu.edu.tr/duyuru/2" };
  const esli = adresleriEsle([b, baska], [a]);
  assert.deepEqual(esli.map((x) => x.kaynak_url), [a.kaynak_url, baska.kaynak_url]);
  assert.equal(tekrarlariAyikla(esli, [a]).tut.length, 2);
  assert.equal(tekrarlariAyikla([a, b]).tut.length, 1);
});

test("üniversitenin ana sitesi ile enstitü sitesindeki aynı ilan birleşir, iki enstitününki birleşmez", () => {
  const i = (baslik, sunucu) => ({ baslik, kaynak_id: "m", tur: "yukseklisans", son_basvuru_tarihi: "2027-01-05", kaynak_url: `https://${sunucu}/1` });
  const ana = i("Lisansüstü Eğitim Enstitüsü 2026-2027 Bahar Yarıyılı Tezsiz Yüksek Lisans Öğrenci Alım İlanı", "www.munzur.edu.tr");
  assert.equal(ayniIlanMi(ana, i("Lisansüstü Tezsiz Yüksek Lisans Öğrenci Alım İlanı (2026-2027 Bahar)", "lee.munzur.edu.tr")), true);
  assert.equal(ayniIlanMi(ana, i("Lisansüstü Tezli Yüksek Lisans Öğrenci Alım İlanı (2026-2027 Bahar)", "lee.munzur.edu.tr")), false);
  assert.equal(ayniIlanMi(i("Lisansüstü Öğrenci Alım İlanı", "fbe.munzur.edu.tr"), i("Lisansüstü Öğrenci Alım İlanı", "sbe.munzur.edu.tr")), false);
});

test("Ulusal Staj Programı hangi cümleyle duyurulursa duyurulsun tek ilandır", () => {
  const i = (baslik, kaynak_id, son = "2027-01-11") => ({ baslik, kaynak_id, son_basvuru_tarihi: son, tur: "staj" });
  assert.equal(ayniIlanMi(i("2027 Ulusal Staj Programı Başvurularını Tamamlamak İçin 11 Ocak’a Kadar Vaktin Var!", "a"), i("Ulusal Staj Programı Başvuruları Uzatılmıştır", "b", null)), true);
  assert.equal(ayniIlanMi(i("Ulusal Staj Programı Başvuruları Uzatıldı", "a"), i("Yaz Stajı Başvuruları", "b")), false);
});
