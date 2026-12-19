import type { OsymExamItem } from "./osym";
import type { Firsat } from "../tipler";

/** firsatlar tablosuna yazılacak satır; kaynak_url ve otomatik sütunları supabase/03-otomatik-toplama.sql ile gelir. */
export type FirsatInsert = Omit<Firsat, "id"> & { kaynak_url: string; otomatik: true };

/** Diğer toplayıcılarla aynı düzen: kaynak_id kaynağın adıdır, her ilanı kaynak_url ayırt eder. */
export const OSYM_KAYNAK_ID = "osym";

const TR_CHAR_MAP: Record<string, string> = {
  ç: "c",
  Ç: "c",
  ğ: "g",
  Ğ: "g",
  ı: "i",
  I: "i",
  İ: "i",
  ö: "o",
  Ö: "o",
  ş: "s",
  Ş: "s",
  ü: "u",
  Ü: "u",
};

function slugifyTr(value: string): string {
  return value
    .replace(/[çÇğĞıIİöÖşŞüÜ]/g, (ch) => TR_CHAR_MAP[ch] ?? ch)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function tarihYmd(value: string | null): string | null {
  if (!value) return null;
  const part = value.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(part) ? part : null;
}

function tarihGoster(value: string | null): string | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?/.exec(value);
  if (!m) return value;
  const [, yyyy, mm, dd, saat] = m;
  return saat ? `${dd}.${mm}.${yyyy} ${saat}` : `${dd}.${mm}.${yyyy}`;
}

function aralikSatiri(
  etiket: string,
  baslangic: string | null,
  bitis: string | null
): string | null {
  const b1 = tarihGoster(baslangic);
  const b2 = tarihGoster(bitis);
  if (!b1 && !b2) return null;
  if (b1 && b2 && b1 !== b2) return `${etiket}: ${b1} – ${b2}`;
  return `${etiket}: ${b1 ?? b2}`;
}

/** Her sınav için kalıcı ve tekil adres. ÖSYM'de bir sınavın kendi sayfası her zaman olmadığı için
 *  takvim adresine sınav adından üretilen bir parça eklenir (örn. ...SinavTakvimi#2027-kpss-lisans). */
export function buildOsymKaynakUrl(item: OsymExamItem): string {
  const slug = slugifyTr(item.title) || slugifyTr(item.groupCode);
  return `https://www.osym.gov.tr/Sayfa/SinavTakvimi#${slug}`;
}

function buildAciklama(item: OsymExamItem): string | null {
  const satirlar: string[] = [];

  if (item.groupName) {
    satirlar.push(`Sınav Grubu: ${item.groupName} (${item.groupCode})`);
  }

  const tarihSatirlari = [
    aralikSatiri("Ön Başvuru", item.preApplicationStart, item.preApplicationEnd),
    aralikSatiri("Başvuru", item.applicationStart, item.applicationEnd),
    aralikSatiri("Geç Başvuru", item.lateApplicationStart, item.lateApplicationEnd),
    aralikSatiri("Sınav Tarihi", item.examDate, item.examEndDate),
    aralikSatiri("Ön Başvuru Sonucu", item.preResultDate, null),
    aralikSatiri("Sonuç Açıklama", item.resultDate, null),
    aralikSatiri("Tercih Tarihleri", item.preferenceStart, item.preferenceEnd),
  ].filter((s): s is string => s !== null);

  satirlar.push(...tarihSatirlari);

  if (item.note) {
    satirlar.push("", item.note);
  }

  return satirlar.length > 0 ? satirlar.join("\n") : null;
}

export function mapOsymItemToFirsat(
  item: OsymExamItem,
  checkedAt: string
): FirsatInsert {
  const isEYds = item.groupCode.toLocaleUpperCase("tr-TR") === "E-YDS";

  // ÖSYM tarih önceliği: normal başvuru > ön başvuru > tercih > geç başvuru
  const basvuruBaslangic =
    item.applicationStart ??
    item.preApplicationStart ??
    item.preferenceStart ??
    item.lateApplicationStart;

  const sonBasvuru =
    item.applicationEnd ??
    item.preApplicationEnd ??
    item.preferenceEnd ??
    item.lateApplicationEnd;

  return {
    baslik: item.title,
    tur: "sinav",
    kurum: "ÖSYM",
    aciklama: buildAciklama(item),
    detay_linki: item.sourceUrl,
    basvuru_linki: null,
    basvuru_baslangic_tarihi: tarihYmd(basvuruBaslangic),
    son_basvuru_tarihi: tarihYmd(sonBasvuru),
    etkinlik_tarihi: tarihYmd(item.examDate),
    yer: isEYds ? "ÖSYM Elektronik Sınav Merkezleri (e-Sınav Binaları)" : null,
    sehir: "Türkiye Geneli",
    online: false,
    universite: "tumu",
    uygun_bolumler: [],
    uygun_siniflar: [],
    dil_sarti_dil: null,
    dil_sarti_seviye: null,
    kaynak_id: OSYM_KAYNAK_ID,
    son_kontrol_tarihi: tarihYmd(checkedAt),
    kaynak_url: buildOsymKaynakUrl(item),
    otomatik: true,
  };
}

export function mapOsymItemsToFirsatlar(
  items: OsymExamItem[],
  checkedAt: string
): FirsatInsert[] {
  const byKey = new Map<string, FirsatInsert>();
  for (const item of items) {
    const row = mapOsymItemToFirsat(item, checkedAt);
    const key = row.kaynak_url;
    if (!byKey.has(key)) {
      byKey.set(key, row);
    }
  }
  return [...byKey.values()];
}
