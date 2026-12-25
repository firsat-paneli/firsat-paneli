import { test } from "node:test";
import assert from "node:assert/strict";
import { belgedenTarih, devamAdaylari, devamdanTarih, ikiOkumadaAyni } from "./belge.mjs";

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

test("büyük harfli Türkçe bağlantı yazısı ve adresin sorgusundaki belge adı tanınır", () => {
  const l = [b("TIKLAYINIZ", "https://lee.a.edu.tr/sayfa/ilan"), b("", "https://cdn.a.edu.tr/Indir.ashx?f=basvuru-kilavuzu.pdf")];
  assert.deepEqual(devamAdaylari(l, "https://www.a.edu.tr/duyuru/1", "Kısa.").map((x) => x.tur), ["pdf", "sayfa"]);
  assert.equal(devamAdaylari([b("İLAN METNİNE ULAŞMAK İÇİN TIKLAYINIZ", "https://lee.a.edu.tr/2026/bahar-kontenjan-ve-sartlari/")], "https://www.a.edu.tr/d/1", "Kısa.").length, 1);
});

test("devam sayfası yalnızca belgeye götürüyorsa o belgeye de bakılır, döngüye girilmez", async () => {
  const gezilen = [];
  const sayfa = async (u) => { gezilen.push(u); return { metin: "İlan için tıklayınız", baslikBulundu: true, baglantilar: [b("tıklayınız", "https://www.a.edu.tr/duyuru/2"), b("tıklayınız", u)] }; };
  assert.equal(await devamdanTarih({ baslik: "x", metin: "Kısa.", baglantilar: [b("tıklayınız", "https://www.a.edu.tr/ilan/2")], url: "https://www.a.edu.tr/duyuru/1", yayin: "2026-12-21" }, sayfa), null);
  assert.deepEqual(gezilen, ["https://www.a.edu.tr/ilan/2"]);
});

test("düz yazı olarak verilen adres de devam sayfası sayılır", () => {
  const a = devamAdaylari([], "https://www.ornek.edu.tr/duyuru/1", "Ayrıntılar için https://lisansustu.ornek.edu.tr/haberler/bahar-lisansustu-ogrenci-alim-ilani.");
  assert.deepEqual(a.map((x) => x.url), ["https://lisansustu.ornek.edu.tr/haberler/bahar-lisansustu-ogrenci-alim-ilani"]);
});

test("taranmış belgede tarih iki okumada da aynıysa kabul edilir", () => {
  const m = (gun) => `Başvuru Tarihleri: 28 Aralık 2026 - ${gun} Ocak 2027`;
  assert.equal(ikiOkumadaAyni(m("08"), m("08"), "2026-12-21").son_basvuru_tarihi, "2027-01-08");
  assert.equal(ikiOkumadaAyni(m("08"), m("06"), "2026-12-21"), null);
  assert.equal(ikiOkumadaAyni(m("08"), "okunamadı", "2026-12-21"), null);
});
