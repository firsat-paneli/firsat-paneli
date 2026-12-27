import { test } from "node:test";
import assert from "node:assert/strict";
import { OTO_ALAKASIZ, anilanOkul, baglantiOrnekleri, birimSiteleri, digerEnstituler, enstituluBaslik, gecmisDonem, ilanDeseni, listeSayfasiBul, otomatikKaynak, sabitSayfaMi, sayfaninEnstitusu, siteninEnstitusu, serbestDesen, universiteListesi } from "./otomatik.mjs";
import { genelListe } from "./genel.mjs";

test("üniversite listesi: tekrar yok, alanlar geçerli", () => {
  const l = universiteListesi();
  assert.ok(l.length > 150);
  assert.equal(new Set(l.map((u) => u.alan)).size, l.length);
  assert.equal(new Set(l.map((u) => u.ad)).size, l.length);
  for (const u of l) assert.match(u.alan, /^[a-z0-9.-]+\.(edu\.tr|edu)$/, u.ad);
  assert.equal(new Set(l.map((u) => otomatikKaynak(u).id)).size, l.length);
});

test("ilan deseni: yaygın adres biçimleri", () => {
  const d = ilanDeseni("ege.edu.tr");
  const uyar = [
    "https://ege.edu.tr/tr-1234/duyuru/erasmus-basvurulari-basladi.html",
    "https://www.ege.edu.tr/duyuru/2026-bahar-donemi-yatay-gecis-basvurulari",
    "https://muhendislik.ege.edu.tr/duyurular/staj-basvurulari-1234",
    "https://www.ege.edu.tr/Duyuru/Detay/4567",
    "https://www.ege.edu.tr/duyuru-detay/hackathon-2027",
    "https://www.ege.edu.tr/tr/www/d/Ulusal-Staj-Programi-96020",
    "https://www.ege.edu.tr/duyurular.aspx?id=8899",
  ];
  const uymaz = [
    "https://www.ege.edu.tr/duyurular",
    "https://www.ege.edu.tr/duyurular?page=2",
    "https://www.ege.edu.tr/haberler/rektor-ziyareti-1234",
    "https://www.baska.edu.tr/duyuru/erasmus-basvurulari",
    "https://www.ege.edu.tr/duyuru/",
  ];
  for (const u of uyar) assert.ok(d.test(u), `uymalı: ${u}`);
  for (const u of uymaz) assert.ok(!d.test(u), `uymamalı: ${u}`);
});

test("liste sayfası bulma", () => {
  const html = `<nav><a href="/">Ana Sayfa</a><a href="/haberler">Haberler</a><a href="https://www.facebook.com/duyurular">Facebook</a></nav>
    <section><h2>Duyurular</h2><a href="/duyuru/erasmus-basvurulari-basladi">Erasmus başvuruları başladı</a>
    <a href="/duyurular">Tüm Duyurular</a></section>
    <a href="https://mf.ornek.edu.tr/duyurular">Fakülte Duyuruları</a>`;
  assert.equal(listeSayfasiBul(html, "https://www.ornek.edu.tr/", "ornek.edu.tr"), "https://www.ornek.edu.tr/duyurular");
  assert.equal(listeSayfasiBul(`<a href="/haberler">Haberler</a>`, "https://www.ornek.edu.tr/", "ornek.edu.tr"), null);
});

test("otomatik kaynakla liste ayrıştırma", () => {
  const k = otomatikKaynak({ ad: "Örnek Üniversitesi", sehir: "İzmir", alan: "ornek.edu.tr" });
  const html = `<ul><li><a href="/duyuru/ulusal-staj-programi-basvurulari">Ulusal Staj Programı Başvuruları</a><span>14.12.2026</span></li>
    <li><a href="/duyurular?page=2">2</a></li><li><a href="/sayfa/iletisim">İletişim</a></li></ul>`;
  const l = genelListe(html, "https://www.ornek.edu.tr/duyurular", k.desen);
  assert.equal(l.length, 1);
  assert.equal(l[0].yayin, "2026-12-14");
});

test("geniş desen ve otomatik başlık süzgeci", async () => {
  const { genisDesen, OTO_FIRSAT, OTO_ALAKASIZ } = await import("./otomatik.mjs");
  const d = genisDesen("cu.edu.tr");
  assert.ok(d.test("https://www.cu.edu.tr/duyurudetay/erasmus-basvurulari-1234"));
  assert.ok(d.test("https://www.cu.edu.tr/Notice/Detail/5521"));
  assert.ok(d.test("https://www.cu.edu.tr/haberduyuru.aspx?id=4421"));
  assert.ok(!d.test("https://www.cu.edu.tr/tumduyurular"));
  assert.ok(!d.test("https://www.cu.edu.tr/tumduyurular?page=3"));
  const fir = (b) => OTO_FIRSAT.test(b) && !OTO_ALAKASIZ.test(b);
  assert.ok(fir("2026 Yılı 1416 Bursları Başvuru Süreci Devam Ediyor"));
  assert.ok(fir("TÜBİTAK 4008 Destekleme Programı 5. Çağrısı Başvuruları Başladı!"));
  assert.ok(!fir("Erkek Voleybol Takımımızın Müsabaka Programı"));
  assert.ok(!fir("2026-2027 Güz Dönemi Final Sınav Programları"));
  assert.ok(!fir("Kütüphane Güncel Çalışma Saatleri"));
  assert.ok(!fir("Lojman Başvuruları"));
});

test("serbest desen: aynı alandaki içerik sayfası uyar; dosya, ana sayfa ve başka site uymaz", () => {
  const d = serbestDesen("ornek.edu.tr");
  assert.ok(d.test("https://www.ornek.edu.tr/tr/bahar-donemi-basvurulari"));
  assert.ok(d.test("https://oidb.ornek.edu.tr/Sayfa.aspx?id=1234"));
  for (const u of ["https://www.ornek.edu.tr/", "https://www.ornek.edu.tr/tr/", "https://www.ornek.edu.tr/a/ilan.pdf", "https://baska.edu.tr/tr/basvuru"]) assert.ok(!d.test(u), u);
});
test("bağlantı örnekleri kısa menü adlarını atlar", () => {
  assert.deepEqual(baglantiOrnekleri('<a href="/a">Menü</a><a href="/b">Burs başvuruları başladı 2027</a>', "https://x.edu.tr/"), ["Burs başvuruları başladı 2027 → https://x.edu.tr/b"]);
});

test("birim siteleri ana sayfadan bulunur, haber başlığı birim sanılmaz", () => {
  const html = `<a href="https://erasmus.ege.edu.tr/">Erasmus Koordinatörlüğü</a><a href="/duyuru/erasmus-1">Erasmus başvuruları başladı</a>
    <a href="/tr/enstituler">Enstitüler</a><a href="https://lee.ege.edu.tr">Lisansüstü Eğitim Enstitüsü</a><a href="https://kariyer.baska.edu.tr">Kariyer Merkezi</a>`;
  const b = Object.fromEntries(birimSiteleri(html, "https://www.ege.edu.tr/", "ege.edu.tr").map((x) => [x.tur, x]));
  assert.deepEqual(b.erasmus, { tur: "erasmus", adresler: ["https://erasmus.ege.edu.tr/"], tahmin: false });
  assert.deepEqual(b.enstitu.adresler, ["https://lee.ege.edu.tr/"]);
  assert.equal(b.kariyer.tahmin, true);
  assert.deepEqual(b.ogrenci.adresler, ["https://oidb.ege.edu.tr/", "https://ogrenciisleri.ege.edu.tr/"]);
});

test("sbe adresinin Sosyal mi Sağlık mı olduğu sayfadan okunur", () => {
  const u = "https://sbe.ornek.edu.tr/";
  assert.equal(siteninEnstitusu(u), null);
  assert.equal(sayfaninEnstitusu("<title>T.Ü. Sağlık Bilimleri Enstitüsü</title><body>Sosyal Bilimler Enstitüsü", u), "Sağlık Bilimleri Enstitüsü");
  assert.equal(sayfaninEnstitusu("<title>Ana Sayfa</title><body>SOSYAL BİLİMLER ENSTİTÜSÜ</body>", u), "Sosyal Bilimler Enstitüsü");
  assert.equal(sayfaninEnstitusu("<title>Lisansüstü Eğitim Enstitüsü</title><body>Fen Bilimleri Enstitüsü</body>", "https://fbe.ornek.edu.tr/"), null);
  assert.equal(sayfaninEnstitusu("<title>Ana Sayfa</title><body>Duyurular</body>", u), null);
});

test("ayrı enstitüleri olan üniversitede ötekiler de taranır, tek çatıda olanda taranmaz", () => {
  const html = `<a href="https://sosyal.ege.edu.tr/">Sosyal Bilimler Enstitüsü</a><a href="/duyuru/1">Sağlık Bilimleri Enstitüsü başvuruları</a>`;
  const b = digerEnstituler(html, "https://www.ege.edu.tr/", "ege.edu.tr", "Fen Bilimleri Enstitüsü");
  assert.deepEqual(b.map((x) => x.tur), ["Sosyal Bilimler Enstitüsü", "Sağlık Bilimleri Enstitüsü", "Eğitim Bilimleri Enstitüsü"]);
  assert.deepEqual(b[0], { tur: "Sosyal Bilimler Enstitüsü", adresler: ["https://sosyal.ege.edu.tr/"], tahmin: false });
  assert.equal(b[1].adresler[0], "https://sabe.ege.edu.tr/");
  assert.deepEqual(digerEnstituler(html, "https://www.ege.edu.tr/", "ege.edu.tr", null), []);
});

test("tanıtım ve mevzuat sayfaları ilan sayılmaz, duyurular elenmez", () => {
  for (const b of ["Tezsiz Yüksek Lisans Programları", "Erasmus Politika Beyanı", "Girişimsel Olmayan Araştırmalar Etik Kurulu", "MGÜ Lisansüstü Eğitim-Öğretim Yönetmeliği (27.10.2018)", "Erasmus+ Öğrenci Hibesi Nedir?", "Öğrenci Hareketliliği"]) assert.ok(sabitSayfaMi(b), b);
  for (const b of ["Lisansüstü Başvuruları Başladı", "2026-2027 Bahar Dönemi Tezsiz Yüksek Lisans Programları", "Erasmus+ Staj Hareketliliği İlanı", "Burs Başvuruları", "Sosyal Bilimler Enstitüsü Lisansüstü Başvuruları 17 Haziran’a Kadar Uzatıldı!"]) assert.ok(!sabitSayfaMi(b), b);
});

test("öğrenciyi de kapsayan personel ilanı ve psikolojik danışmanlık programı elenmez", () => {
  for (const b of ["Erasmus KA131 Öğrenci Ve Personel Başvuruları Başlıyor", "Rehberlik ve Psikolojik Danışmanlık Yüksek Lisans Programı"]) assert.ok(!OTO_ALAKASIZ.test(b), b);
  for (const b of ["Doktora Savunma Sınavı AYŞE ÖRNEK", "Doktora Tik Rapor Sunumu Ayşe Örnek", "Doktora/Sanatta Yeterlik Tez İzleme Toplantıları", "Personel Hareketliliği Başvuruları", "Danışman Atamaları"]) assert.ok(OTO_ALAKASIZ.test(b), b);
});

test("başlığın başındaki üniversite ilanın sahibidir", () => {
  assert.equal(anilanOkul("Sinop üniversitesi 2026-2027 eğitim-öğretim yılı bahar yarıyılı lisansüstü öğrenci alım ilanı"), "Sinop Üniversitesi");
  assert.equal(anilanOkul("BAŞKENT ÜNİVERSİTESİ 2026-2027 Bahar Lisansüstü İlanı"), "Başkent Üniversitesi");
  assert.equal(anilanOkul("Lisansüstü Başvuruları Başladı"), null);
});

test("geçmiş dönemin tarihsiz ilanı açılmadan elenir", () => {
  const g = "2026-12-25";
  for (const b of ["2026-2027 Eğitim-Öğretim Yılı Güz Yarıyılı Lisansüstü Programlara Başvuru İlanı", "2023-2024 Bahar Lisansüstü Başvuruları", "2024 Yaz Stajı Başvuruları"]) assert.ok(gecmisDonem(b, g), b);
  for (const b of ["2026-2027 Bahar Dönemi Başvuruları", "2027-2028 Güz Erasmus İlanı", "2025 Projesi Erasmus+ Staj Hareketliliği", "Burs Başvuruları", "100/2000 YÖK Doktora Bursu", "2026-1-TR01-KA131 İlanı"]) assert.ok(!gecmisDonem(b, g), b);
});

test("iki enstitünün aynı başlıklı ilanı ayrı kalır, başlık enstitüyü söyler", async () => {
  const { ayniIlanMi } = await import("./tekrar.mjs");
  const i = (alt, son) => { const u = `https://${alt}.ornek.edu.tr/duyuru/1`; return { baslik: enstituluBaslik("Lisansüstü Programlara Yeni Öğrenci Alımı Başvuru İlanı", { fbe: "Fen Bilimleri Enstitüsü", sbe: "Sosyal Bilimler Enstitüsü" }[alt]), kaynak_url: u, kaynak_id: "oto-ornek", kurum: "Örnek Üniversitesi", tur: "yukseklisans", son_basvuru_tarihi: son }; };
  assert.equal(i("sbe").baslik, "Sosyal Bilimler Enstitüsü: Lisansüstü Programlara Yeni Öğrenci Alımı Başvuru İlanı");
  assert.equal(ayniIlanMi(i("sbe", "2026-12-30"), i("fbe", "2027-01-10")), false);
  assert.equal(ayniIlanMi(i("sbe", "2026-12-30"), i("fbe", "2026-12-30")), false);
  assert.equal(enstituluBaslik("Fen Bilimleri Enstitüsü Öğrenci Alımı", siteninEnstitusu("https://fbe.ornek.edu.tr/1")), "Fen Bilimleri Enstitüsü Öğrenci Alımı");
  assert.equal(enstituluBaslik("Bahar Şenliği", "Fen Bilimleri Enstitüsü"), "Bahar Şenliği");
  assert.equal(enstituluBaslik("Lisansüstü Başvuruları", siteninEnstitusu("https://lee.ornek.edu.tr/1")), "Lisansüstü Başvuruları");
});
