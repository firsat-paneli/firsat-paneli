// Burs siteleri için ayrıştırıcılar: estk.org (açık burs ilanları, son tarihli) ve bursoo.com (her yıl açılan burs profilleri).
// İki site de ilan metinlerini kendi cümleleriyle yazıyor: metinleri kopyalamıyoruz, yalnızca başlık, kurum,
// tarih, kapsam ve bağlantı gibi olguları alıyor, kaynak sayfaya bağlantı veriyoruz.
import * as cheerio from "cheerio";

export const ESTK = { id: "estk", ad: "eSTK burs ilanları", liste: "https://estk.org/burs-basvurulari" } as const;
export const BURSOO = { id: "bursoo", ad: "Bursoo", sitemap: "https://bursoo.com/sitemap.xml" } as const;

export type Seviye = "onlisans" | "lisans" | "mezun" | "yukseklisans" | "doktora";
export type KurumTipi = "devlet_universitesi" | "vakif_universitesi" | "kamu" | "ozel_sektor" | "vakif_dernek" | "diger";

/** firsatlar tablosuna yazılacak satır (otomatik toplama sütunları dahil). */
export interface BursSatiri {
  baslik: string;
  tur: "burs";
  kurum: string | null;
  aciklama: string | null;
  detay_linki: string;
  basvuru_linki: string | null;
  son_basvuru_tarihi: string | null;
  basvuru_baslangic_tarihi: null;
  etkinlik_tarihi: null;
  yer: null;
  sehir: string | null;
  online: boolean | null;
  universite: "tumu";
  uygun_bolumler: string[];
  uygun_siniflar: number[];
  dil_sarti_dil: null;
  dil_sarti_seviye: null;
  kaynak_id: string;
  son_kontrol_tarihi: string;
  kaynak_url: string;
  otomatik: true;
  seviyeler: Seviye[];
  kurum_tipi: KurumTipi | null;
}

const temiz = (s: string | undefined | null) => (s ?? "").replace(/\s+/g, " ").trim();
const kucuk = (s: string | undefined | null) => (s ?? "").toLocaleLowerCase("tr");
const noktali = (s: string) => {
  const m = /(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(s);
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
};

/** "2026-12-19" + n gün -> ISO tarih */
export function gunEkle(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Bugünün tarihi, İstanbul saatine göre (YYYY-MM-DD). */
export const bugunIstanbul = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());

/**
 * estk rozetinden son başvuru tarihi.
 * "Son: 29.12.2026" -> tarih · "Son 4 gün" -> bugün + 4 · "Yarın son gün" -> yarın · "Bugün son gün" -> bugün
 * "Sürekli açık" ya da tanınmayan -> null (uygulamada "Belirsiz")
 */
export function estkSonTarih(rozet: string, bugun: string): string | null {
  const r = kucuk(temiz(rozet));
  const tarih = noktali(r);
  if (tarih) return tarih;
  if (/yarın son gün/.test(r)) return gunEkle(bugun, 1);
  if (/bugün son gün/.test(r)) return bugun;
  const m = /son\s+(\d+)\s+gün/.exec(r);
  return m ? gunEkle(bugun, Number(m[1])) : null;
}

/** Lisans öğrencisine uygun olmayan estk ilanları: sanat rezidansı, gazetecilik, doktora sonrası vb. */
export const ESTK_ALAKASIZ = /rezidans|residency|sanatçı|artist|yazar|şair|küratör|gazeteci|journalism|doktora sonrası|postdoc|post-doc|deneyimli uygulayıcı/;
export const estkAlakasiz = (baslik: string) => ESTK_ALAKASIZ.test(kucuk(baslik));

/** estk.org/burs-basvurulari liste sayfası -> satırlar (süzgeçsiz; süzgeç toplayıcıda uygulanır). */
export function estkAyristir(html: string, bugun: string): BursSatiri[] {
  const $ = cheerio.load(html);
  const satirlar: BursSatiri[] = [];
  const goruldu = new Set<string>();
  $("article.job").each((_, el) => {
    const a = $(el).find("h3 a").first();
    const href = a.attr("href");
    const baslik = temiz(a.text());
    if (!href || !baslik) return;
    const url = new URL(href, ESTK.liste).toString();
    if (goruldu.has(url)) return;
    goruldu.add(url);
    const etiketler = $(el).find(".tag").toArray().map((t) => temiz($(t).text()));
    if (!etiketler.includes("Burs")) return;
    const yerEtiketi = etiketler.find((t) => t !== "Burs" && t !== "Uzaktan");
    satirlar.push({
      baslik,
      tur: "burs",
      kurum: temiz($(el).find("h3").first().next("p").text()) || null,
      aciklama: null,
      detay_linki: url,
      basvuru_linki: null,
      son_basvuru_tarihi: estkSonTarih(temiz($(el).children("span").last().text()), bugun),
      basvuru_baslangic_tarihi: null,
      etkinlik_tarihi: null,
      yer: null,
      sehir: yerEtiketi ?? null,
      online: etiketler.includes("Uzaktan") ? true : null,
      universite: "tumu",
      uygun_bolumler: [],
      uygun_siniflar: [],
      dil_sarti_dil: null,
      dil_sarti_seviye: null,
      kaynak_id: ESTK.id,
      son_kontrol_tarihi: bugun,
      kaynak_url: url,
      otomatik: true,
      seviyeler: [],
      kurum_tipi: null,
    });
  });
  return satirlar;
}

/** bursoo sitemap.xml -> burs profili adresleri */
export function bursooAdresleri(xml: string): string[] {
  return [...new Set([...xml.matchAll(/<loc>\s*([^<\s]*\/burs\/[^<\s]+)\s*<\/loc>/g)].map((m) => m[1]))];
}

const SEVIYE: Record<string, Seviye> = { "önlisans": "onlisans", onlisans: "onlisans", lisans: "lisans", "yüksek lisans": "yukseklisans", doktora: "doktora" };
const KURUM_TIPI: Record<string, KurumTipi> = { devlet: "kamu", "vakıf": "vakif_dernek", dernek: "vakif_dernek", "şirket": "ozel_sektor", "üniversite": "diger" };

interface MonetaryGrant { "@type"?: string; name?: string; funder?: { name?: string }; educationalLevel?: string | string[] }

/** bursoo /burs/<ad> sayfası -> satır; okunamazsa null */
export function bursooAyristir(html: string, url: string, bugun: string): BursSatiri | null {
  const $ = cheerio.load(html);
  let hibe: MonetaryGrant | null = null;
  $('script[type="application/ld+json"]').each((_, s) => {
    try {
      const j = JSON.parse($(s).text());
      for (const o of (j["@graph"] ?? [j]) as MonetaryGrant[]) if (o?.["@type"] === "MonetaryGrant") hibe ??= o;
    } catch { /* bozuk JSON-LD */ }
  });
  const h = hibe as MonetaryGrant | null;
  if (!h?.name) return null;

  // "BİR BAKIŞTA" kutuları: büyük harf etiket + altındaki değer(ler)
  const kutu: Record<string, string[]> = {};
  $("span").each((_, s) => {
    const etiket = temiz($(s).text());
    if (!/^[A-ZÇĞİÖŞÜ /]{4,}$/.test(etiket) || kutu[etiket]) return;
    const degerler = $(s).parent().parent().children().slice(1).toArray().map((c) => temiz($(c).text())).filter(Boolean);
    if (degerler.length) kutu[etiket] = degerler;
  });

  const seviyeMetin = ([] as string[]).concat(h.educationalLevel ?? [], (kutu["EĞİTİM SEVİYESİ"]?.[0] ?? "").split(",")).map(temiz);
  const seviyeler = [...new Set(seviyeMetin.map((s) => SEVIYE[kucuk(s)]).filter(Boolean))];
  const seviyeAdlari = [...new Set(seviyeMetin.filter((s) => SEVIYE[kucuk(s)]))];
  const kapsam = kutu["ŞEHİR / KAPSAM"]?.[0] ?? null;
  const tekSehir = kapsam && !/genel|yurt dışı|,|\+/i.test(kapsam) ? kapsam : null;
  const kurumTuru = kutu["KURUM TÜRÜ"]?.[0] ?? null;
  const tutar = kutu["BURS TUTARI"]?.[0];
  const tutarVar = tutar && !/belirtilmemiş/i.test(tutar) ? tutar : null;
  const resmi = $("a").filter((_, a) => /resm[iî] başvuru/i.test($(a).text())).first().attr("href") || null;

  // Kendi kısa özetimiz: yalnızca alanlardan kurulur.
  const parcalar = [
    kurumTuru ? `${kurumTuru} bursu` : null,
    seviyeAdlari.length ? seviyeAdlari.join(", ") : null,
    kapsam,
    tutarVar ? tutarVar.slice(0, 120) : null,
    /her yıl/i.test(kutu["PROGRAM"]?.[0] ?? "") ? "Her yıl açılır, tarihleri kurumdan takip edin" : null,
  ].filter(Boolean);

  return {
    baslik: temiz(h.name),
    tur: "burs",
    kurum: temiz(h.funder?.name) || null,
    aciklama: parcalar.length ? parcalar.join(" · ") : null,
    detay_linki: url,
    basvuru_linki: resmi,
    son_basvuru_tarihi: noktali(kutu["SON BAŞVURU"]?.join(" ") ?? ""),
    basvuru_baslangic_tarihi: null,
    etkinlik_tarihi: null,
    yer: null,
    sehir: tekSehir,
    online: null,
    universite: "tumu",
    uygun_bolumler: [],
    uygun_siniflar: [],
    dil_sarti_dil: null,
    dil_sarti_seviye: null,
    kaynak_id: BURSOO.id,
    son_kontrol_tarihi: bugun,
    kaynak_url: url,
    otomatik: true,
    seviyeler,
    kurum_tipi: KURUM_TIPI[kucuk(kurumTuru)] ?? null,
  };
}

/** Lisans/önlisans öğrencisine açık mı? (bursoo) */
export const lisansaUygun = (seviyeler: Seviye[]) => seviyeler.includes("lisans") || seviyeler.includes("onlisans");
