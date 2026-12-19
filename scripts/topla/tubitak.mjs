// TÜBİTAK lisans/önlisans burs ve staj programları + öğrenciye yönelik duyurular.
// İlk sürüm: KevserGAZCI (PR #9, src/lib/scrapers/tubitak.ts); toplayıcının satır biçimine uyarlandı.
import * as cheerio from "cheerio";

export const TUBITAK_TABAN = "https://tubitak.gov.tr";
export const TUBITAK_PROGRAMLAR = `${TUBITAK_TABAN}/tr/burslar/lisans-onlisans`;
export const TUBITAK_DUYURULAR = `${TUBITAK_TABAN}/tr/duyuru`;

const DAHIL = ["staj", "star", "lisans", "önlisans", "onlisans", "öğrenci", "ogrenci", "2205", "2209", "2247", "2248", "biçaba", "bicaba", "hackathon", "yarışma", "yarisma", "teknofest"];
const HARIC = ["sonuçları açıklandı", "sonuclari aciklandi", "2232", "2244", "doktora", "kobi", "1507", "1707", "1001-udap", "era4health", "erdera", "eup-ohamr", "futurefoods"];

const AYLAR = { ocak: "01", şubat: "02", subat: "02", mart: "03", nisan: "04", mayıs: "05", mayis: "05", haziran: "06", temmuz: "07", ağustos: "08", agustos: "08", eylül: "09", eylul: "09", ekim: "10", kasım: "11", kasim: "11", aralık: "12", aralik: "12" };
const AY = Object.keys(AYLAR).join("|");

const temiz = (s) => s.replace(/\s+/g, " ").trim();
const kucuk = (s) => s.toLocaleLowerCase("tr-TR");
const sonParca = (p) => p.split("?")[0].split("/").filter(Boolean).pop() || p;

function gecerliTarih(y, a, g) {
  const yy = Number(y), aa = Number(a), gg = Number(g);
  const t = new Date(Date.UTC(yy, aa - 1, gg));
  if (t.getUTCFullYear() !== yy || t.getUTCMonth() !== aa - 1 || t.getUTCDate() !== gg) return null;
  return `${yy}-${String(aa).padStart(2, "0")}-${String(gg).padStart(2, "0")}`;
}

/** "2 Kasım 2026 - 16 Kasım 2026", "2-16 Kasım 2026", "02.11.2026 - 16.11.2026", "son başvuru 16 Kasım 2026" */
export function basvuruTarihleri(metin) {
  const t = kucuk(metin);
  let m = new RegExp(`(\\d{1,2})\\s+(${AY})\\s+(\\d{4})\\s*(?:[-–—]|ile)\\s*(\\d{1,2})\\s+(${AY})\\s+(\\d{4})`).exec(t);
  if (m) return { bas: gecerliTarih(m[3], AYLAR[m[2]], m[1]), son: gecerliTarih(m[6], AYLAR[m[5]], m[4]) };
  m = new RegExp(`(\\d{1,2})\\s+(${AY})\\s*(?:[-–—]|ile)\\s*(\\d{1,2})\\s+(${AY})\\s+(\\d{4})`).exec(t);
  if (m) return { bas: gecerliTarih(m[5], AYLAR[m[2]], m[1]), son: gecerliTarih(m[5], AYLAR[m[4]], m[3]) };
  m = new RegExp(`(\\d{1,2})\\s*(?:[-–—]|ile)\\s*(\\d{1,2})\\s+(${AY})\\s+(\\d{4})`).exec(t);
  if (m) return { bas: gecerliTarih(m[4], AYLAR[m[3]], m[1]), son: gecerliTarih(m[4], AYLAR[m[3]], m[2]) };
  m = /(\d{1,2})[./](\d{1,2})[./](\d{4})\s*[-–—]\s*(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(t);
  if (m) return { bas: gecerliTarih(m[3], m[2], m[1]), son: gecerliTarih(m[6], m[5], m[4]) };
  m = new RegExp(`son\\s+başvuru[^\\d]{0,30}(\\d{1,2})\\s+(${AY})\\s+(\\d{4})`).exec(t);
  if (m) return { bas: null, son: gecerliTarih(m[3], AYLAR[m[2]], m[1]) };
  m = /son\s+başvuru[^\d]{0,30}(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(t);
  if (m) return { bas: null, son: gecerliTarih(m[3], m[2], m[1]) };
  return { bas: null, son: null };
}

/** Program listesindeki alt sayfa bağlantıları. */
export function programBaglantilari(html) {
  const $ = cheerio.load(html);
  const kok = $("main, .region-content").first().length ? $("main, .region-content").first() : $("body");
  const sonuc = [], gorulen = new Set();
  kok.find('a[href^="/tr/burslar/lisans-onlisans/"]').each((_, el) => {
    const href = $(el).attr("href")?.trim();
    const ad = temiz($(el).text());
    if (!href || !ad || href.split("?")[0].split("/").filter(Boolean).length < 5) return;
    const url = new URL(href, TUBITAK_TABAN).toString();
    if (!gorulen.has(url)) { gorulen.add(url); sonuc.push({ url, ad }); }
  });
  return sonuc;
}

/** Bir program sayfası: başlık, başvuru tarihleri, başvuru bağlantısı, kısa özet. */
export function programAyristir(html, url, yedekBaslik) {
  const $ = cheerio.load(html);
  $("script, style, nav, header, footer").remove();
  const kok = $("main, .region-content").first().length ? $("main, .region-content").first() : $("body");
  const baslik = temiz(kok.find("h1").first().text()) || yedekBaslik;
  const paragraflar = [];
  kok.find("p, li").each((_, el) => { const t = temiz($(el).text()); if (t.length >= 20) paragraflar.push(t); });
  const odak = paragraflar.filter((p) => /başvuru|basvuru|çağrı|cagri/.test(kucuk(p)));
  const kaynak = odak.length ? odak : paragraflar;
  const { bas, son } = basvuruTarihleri(kaynak.join(" "));
  let basvuru = null;
  kok.find("a[href]").each((_, el) => {
    if (basvuru) return;
    const href = ($(el).attr("href") || "").trim();
    if (!/tybs\.tubitak\.gov\.tr|e-?bideb\.tubitak\.gov\.tr/i.test(href)) return;
    try { basvuru = new URL(href, TUBITAK_TABAN).toString(); } catch { /* atla */ }
  });
  return { bolum: "program", baslik, url, basvuru, yayin: null, bas, son, ozet: kaynak.slice(0, 2).join(" ").slice(0, 400) || null, kod: sonParca(new URL(url).pathname) };
}

/** Duyuru listesinden öğrenciye yönelik olanlar. */
export function duyuruAyristir(html) {
  const $ = cheerio.load(html);
  const sonuc = [];
  $(".view-content .views-row").each((_, el) => {
    const satir = $(el);
    const a = satir.find(".views-field-title a").first();
    const href = a.attr("href")?.trim();
    const baslik = temiz(a.text());
    if (!href || !baslik) return;
    const ozet = temiz(satir.find(".views-field-field-ozet .field-content").text()) || null;
    const zaman = satir.find("time.datetime").attr("datetime") ?? null;
    const t = kucuk(`${baslik} ${ozet ?? ""}`);
    if (HARIC.some((k) => t.includes(k)) || !DAHIL.some((k) => t.includes(k))) return;
    sonuc.push({ bolum: "duyuru", baslik, url: new URL(href, TUBITAK_TABAN).toString(), basvuru: null, yayin: zaman && /^\d{4}-\d{2}-\d{2}/.test(zaman) ? zaman.slice(0, 10) : null, bas: null, son: null, ozet, kod: sonParca(href) });
  });
  return sonuc;
}

export function turSec(o) {
  const t = kucuk(`${o.baslik} ${o.kod} ${o.ozet ?? ""}`);
  if (t.includes("staj") || t.includes("2247-c") || /\bstar\b/.test(t)) return "staj";
  if (t.includes("hackathon")) return "hackathon";
  if (/yarışma|yarisma|teknofest/.test(t)) return "yarisma";
  if (o.bolum === "program" || /burs|2205|2209|2248|biçaba|bicaba/.test(t)) return "burs";
  return "duyuru";
}

/** Toplayıcının firsatlar satırına çevirir. */
export function satira(o, bugun) {
  return {
    baslik: o.baslik, tur: turSec(o), kurum: "TÜBİTAK",
    aciklama: o.ozet ? (o.ozet.length > 320 ? o.ozet.slice(0, 320).replace(/\s+\S*$/, "") + "…" : o.ozet) : null,
    detay_linki: o.url, basvuru_linki: o.basvuru,
    son_basvuru_tarihi: o.son, basvuru_baslangic_tarihi: o.bas && o.son && o.bas > o.son ? null : o.bas,
    etkinlik_tarihi: null, yer: null, sehir: null, online: true, universite: "tumu",
    uygun_bolumler: [], uygun_siniflar: [], dil_sarti_dil: null, dil_sarti_seviye: null,
    kaynak_id: "tubitak", son_kontrol_tarihi: bugun, kaynak_url: o.url, otomatik: true,
  };
}

/** Programları ve duyuruları tarar; süresi geçenleri ve 45 günden eski tarihsiz duyuruları atar. */
export async function tubitakTopla(getir, { bugun, bekle = () => Promise.resolve(), yaz = () => {} }) {
  const ogeler = [];
  for (const p of programBaglantilari(await getir(TUBITAK_PROGRAMLAR))) {
    try { ogeler.push(programAyristir(await getir(p.url), p.url, p.ad)); } catch (e) { yaz(`  ! ${p.ad}: ${e.message}`); }
    await bekle(250);
  }
  try { ogeler.push(...duyuruAyristir(await getir(TUBITAK_DUYURULAR))); } catch (e) { yaz(`  ! duyurular: ${e.message}`); }
  const gun = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86_400_000);
  return ogeler.filter((o) => (o.son ? o.son >= bugun : !o.yayin || gun(bugun, o.yayin) <= 45));
}
