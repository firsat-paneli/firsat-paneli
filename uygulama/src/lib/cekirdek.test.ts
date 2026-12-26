import test from "node:test";
import assert from "node:assert/strict";
import { aramayaUyar } from "./arama";
import { coz, depo, type YerelKayit } from "./depo";
import { firsatTamamla } from "./firsat";
import { hatirlatmaPlani, numara } from "./hatirlatmaPlani";
import { haftalikPlan } from "./haftalikPlan";
import { hazirlikEkle, onerilenler } from "./hazirlik";
import { benzerIlanlar } from "./benzer";
import { adresAdi, konulariCikar } from "./konular";
import { sanaUygunMu, uygunlukOzeti, uygunlukSatirlari } from "./uygunluk";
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
  assert.deepEqual(s.gizli, []); // bu alan eklenmeden önceki yedekler de açılır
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
test("lisans öğrencisinin listesi başkalarına yönelik ilanlarla dolmaz", () => {
  const p = (x = {}) => ({ universite: "Ege Üniversitesi", ogrenim_durumu: "lisans", ilgi_alanlari: [], sinif: 2, sehir: null, ...x }) as unknown as Profil;
  const i = (baslik: string, x = {}) => f({ son_basvuru_tarihi: null, tur: "duyuru", baslik, otomatik: true, ...x });
  const yl = i("Lisansüstü Programlara Başvurular Başladı", { tur: "yukseklisans" });
  assert.deepEqual([p(), p({ sinif: null }), p({ sinif: null, ilgi_alanlari: ["yukseklisans"] }), p({ sinif: 4 })].map((x) => sanaUygunMu(yl, x)), [false, false, true, true]);
  for (const ad of ["Bahar Yarıyılı Yabancı Uyruklu Öğrenci Alım İlanı", "Doktora Eğitiminde %100 Burs", "7592 Sayılı Kanun Kapsamında Yatay Geçiş", "Türkçe A1 Kursu Ön Kayıt"]) assert.equal(sanaUygunMu(i(ad), p({ sinif: 4 })), false, ad);
  assert.equal(sanaUygunMu(i("Ulusal (T.C. Uyruklu) Öğrenci Alım İlanı"), p()), true);
});
test("yüz yüze yerel etkinlik yalnızca o şehirdeki öğrenciye uygundur", () => {
  const p = (universite: string, sehir: string | null = null) => ({ universite, sehir, ogrenim_durumu: "lisans", ilgi_alanlari: [], sinif: 2 }) as unknown as Profil;
  const s = f({ son_basvuru_tarihi: null, tur: "etkinlik", baslik: "İnsan Tanıma Semineri", kurum: "Bartın Üniversitesi", sehir: "Bartın", online: false });
  assert.equal(sanaUygunMu(s, p("Ege Üniversitesi")), false);
  assert.equal(sanaUygunMu(s, p("Bartın Üniversitesi")), true);
  assert.equal(sanaUygunMu(s, p("Ege Üniversitesi", "Bartın")), true);
  assert.equal(sanaUygunMu({ ...s, online: true }, p("Ege Üniversitesi")), true);
  const kurs = f({ son_basvuru_tarihi: null, tur: "duyuru", baslik: "İstanbul Arel Üniversitesi İngilizce Kursları", kurum: "Necmettin Erbakan Üniversitesi", sehir: "Konya" });
  assert.equal(sanaUygunMu(kurs, p("İstanbul Üniversitesi")), true);
  assert.equal(sanaUygunMu(kurs, p("Selçuk Üniversitesi")), false);
  const banu = f({ son_basvuru_tarihi: null, tur: "etkinlik", baslik: "Kariyer Semineri", kurum: "BANÜ Duyurular" });
  assert.equal(sanaUygunMu(banu, p("BAÜN")), true); // Bandırma Balıkesir'in ilçesi
});
test("arama Türkçe harf, büyük harf ve sözcük sırası istemez", () => {
  const i = f({ baslik: "Yazılım Mühendisliği Stajı", tur: "staj", sehir: "İzmir", kurum: "TÜBİTAK", aciklama: "Başvurular açıldı" });
  for (const q of ["yazilim", "YAZILIM", "TUBITAK", "tübitak staj", "izmir staj", " ", "stajı izmir"]) assert.equal(aramayaUyar(i, q), true, q);
  for (const q of ["ankara", "staj ankara", "zilim"]) assert.equal(aramayaUyar(i, q), false, q);
  assert.equal(aramayaUyar(f({ baslik: "Çiftanadal/Yandal Başvuruları" }), "çift anadal"), true);
});
test("lisans destekleri ve lisans yatay geçişi mezuna önerilmez", () => {
  const p = (ogrenim_durumu: string) => ({ universite: "Ege Üniversitesi", ogrenim_durumu, ilgi_alanlari: [], sinif: 2 }) as unknown as Profil;
  const i = (baslik: string) => f({ son_basvuru_tarihi: null, baslik });
  assert.deepEqual(["onlisans", "lisans", "mezun"].map((x) => sanaUygunMu(i("2209-A Araştırma Projeleri"), p(x))), [true, true, false]);
  assert.deepEqual(["lisans", "yukseklisans"].map((x) => sanaUygunMu(i("Bahar Dönemi Yatay Geçiş Başvuruları"), p(x))), [true, false]);
});

test("sınav günü ve başvuru açılışı hatırlatılır, başvurana son tarih hatırlatılmaz", () => {
  const simdi = new Date("2026-12-24T00:00:00Z");
  const sinav = f({ tur: "sinav", basvuru_baslangic_tarihi: "2027-01-05", etkinlik_tarihi: "2027-02-14" });
  assert.deepEqual(hatirlatmaPlani([k({ firsat: sinav })], simdi).map((p) => `${p.zaman.toISOString().slice(0, 10)} ${p.baslik}`),
    ["2027-01-03 Son 7 gün: Burs", "2027-01-05 Başvurular bugün açılıyor: Burs", "2027-01-09 Yarın son gün: Burs", "2027-02-13 Yarın sınav var: Burs"]);
  assert.deepEqual(hatirlatmaPlani([k({ firsat: sinav, durum: "basvurdum" })], simdi).map((p) => p.kalan), [1]);
});
test("benzer ilanlar aynı türden ve açık olur", () => {
  const h = [f({ id: "b", baslik: "Burs 2", son_basvuru_tarihi: "2099-01-01" }), f({ id: "c", baslik: "Eski burs", son_basvuru_tarihi: "2020-01-01" }), f({ id: "d", baslik: "Staj", tur: "staj", son_basvuru_tarihi: null })];
  assert.deepEqual(benzerIlanlar(f(), h).map((x) => x.id), ["b"]);
});
test("konu sayfaları yalnızca açık ilanı olan tür ve okul için üretilir", () => {
  const h = [f({ id: "b", son_basvuru_tarihi: "2099-01-01", universite: "Ege Üniversitesi" }), f({ id: "c", tur: "staj", son_basvuru_tarihi: "2020-01-01" })];
  assert.deepEqual(konulariCikar(h).map((x) => x.yol), ["burs", "ege-universitesi"]);
  assert.equal(adresAdi("İstanbul Şişli Güzel Çağ"), "istanbul-sisli-guzel-cag");
});

test("başka kampüsteki buluşma yalnızca o şehirdeki öğrenciye önerilir", () => {
  const p = { id: "x", universite: "Ege Üniversitesi", sehir: "İzmir", bolum: null, sinif: 2, ogrenim_durumu: "lisans", ilgi_alanlari: [] } as unknown as Profil;
  const e = (baslik: string, x = {}) => uygunlukOzeti(f({ baslik, tur: "duyuru", otomatik: true, son_basvuru_tarihi: null, ...x }), p);
  assert.equal(e("TÜSİAD Bu Gençlikte İŞ Var! Sivas Bilim ve Teknoloji Üniversitesi'nde", { kurum: "Sivas Bilim ve Teknoloji Üniversitesi" }), "uygun_degil");
  assert.equal(e("Kariyer Buluşması", { sehir: "İzmir" }), "uygun");
  assert.equal(e("Fulbright Bursu Webinarı", { online: true, sehir: "Şırnak" }), "uygun");
});

test("hazırlık listesi boş ve tekrar maddeyi almaz, öneriler eklenince azalır", () => {
  const l = hazirlikEkle(hazirlikEkle([], "  Öğrenci   belgesi "), "öğrenci belgesi");
  assert.deepEqual(l, [{ ad: "Öğrenci belgesi", tamam: false }]);
  assert.equal(hazirlikEkle(l, "  "), l);
  assert.ok(!onerilenler("burs", l).includes("Öğrenci belgesi"));
  const s = coz(JSON.stringify({ surum: 1, kayitlar: { a: { ...k(), hazirlik: [{ ad: "CV", tamam: true }, { ad: 5 }, null], eskiTarih: "yarın" } } }))!;
  assert.deepEqual(s.kayitlar.a.hazirlik, [{ ad: "CV", tamam: true }]);
  assert.equal(s.kayitlar.a.eskiTarih, undefined);
});
test("kayıtlı ilanın son tarihi değişince eskisi hatırlanır, geri dönerse uyarı kalkar", () => {
  depo.guncelle((d) => ({ ...d, kayitlar: { a: k() } }));
  const gelen = (son: string | null) => { depo.ilanlariTazele([f({ son_basvuru_tarihi: son })]); return depo.al().kayitlar.a.eskiTarih; };
  assert.equal(gelen("2027-01-15"), "2027-01-10");
  assert.equal(gelen("2027-01-20"), "2027-01-10");
  assert.equal(gelen("2027-01-10"), undefined);
  assert.equal(gelen(null), undefined);
  assert.equal(gelen("2027-01-12"), undefined); // tarih ilk kez belli oldu
  const silinen = depo.kayitlariCikar(["a"]);
  assert.deepEqual(Object.keys(depo.al().kayitlar), []);
  depo.kayitlariGeriKoy(silinen);
  assert.deepEqual(Object.keys(depo.al().kayitlar), ["a"]);
});
test("haftalık özet pazartesi 10.00'da, yalnızca uyan ilan varsa", () => {
  const i = (id: string, son: string, x = {}) => f({ id, son_basvuru_tarihi: son, ...x });
  const h = [i("a", "2026-12-28"), i("b", "2027-01-03"), i("c", "2027-01-04"), i("d", "2026-12-30")];
  const ozet = (simdi: string, l = h, gizli: string[] = []) => haftalikPlan(l, null, gizli, new Date(simdi)).map((p) => `${p.zaman.toISOString()} ${p.baslik}`);
  assert.deepEqual(ozet("2026-12-27T12:00:00Z"), ["2026-12-28T07:00:00.000Z Bu hafta 3 başvuru bitiyor", "2027-01-04T07:00:00.000Z Bu hafta 1 başvuru bitiyor"]);
  assert.deepEqual(ozet("2026-12-28T06:00:00Z", h, ["a"])[0], "2026-12-28T07:00:00.000Z Bu hafta 2 başvuru bitiyor");
  assert.deepEqual(ozet("2026-12-28T08:00:00Z"), ["2027-01-04T07:00:00.000Z Bu hafta 1 başvuru bitiyor"]);
  assert.deepEqual(ozet("2026-12-27T12:00:00Z", []), []);
});
