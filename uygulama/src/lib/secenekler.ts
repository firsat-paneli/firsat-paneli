import type { CefrSeviye, FirsatTuru } from "./tipler";
import { TUR_ETIKET } from "./yardimcilar";
import universiteler from "./universiteler.json";

// Elle tanımlı kaynakları olan üniversiteler kısa adla, diğerleri tam adla (toplayıcının yazdığı değerle aynı).
// Tam liste: universiteler.json (scripts/topla de aynı dosyayı okur).
const KISA_ADLI = [
  { deger: "BANÜ", etiket: "Bandırma Onyedi Eylül Üniversitesi (BANÜ)" },
  { deger: "MCBÜ", etiket: "Manisa Celal Bayar Üniversitesi (MCBÜ)" },
  { deger: "BAÜN", etiket: "Balıkesir Üniversitesi (BAÜN)" },
  { deger: "BUÜ", etiket: "Bursa Uludağ Üniversitesi (BUÜ)" },
];
export const UNIVERSITELER = [
  ...[...KISA_ADLI, ...universiteler.map((u) => ({ deger: u.ad, etiket: u.ad }))].sort((a, b) => a.etiket.localeCompare(b.etiket, "tr")),
  { deger: "Diğer", etiket: "Diğer" },
];
/**
 * İlan bu üniversitenin mi? Okula özel ilanlarda universite alanı, diğerlerinde kurum adı
 * ("MCBÜ İstihdam ve Kariyer", "Ege Üniversitesi") bakılır.
 */
export function universiteninMi(f: { universite: string; kurum: string | null }, deger: string) {
  if (f.universite === deger) return true;
  const etiket = UNIVERSITELER.find((u) => u.deger === deger)?.etiket.replace(/\s*\([^)]*\)$/, "") ?? deger;
  return !!f.kurum && (f.kurum.startsWith(deger) || f.kurum.startsWith(etiket));
}

/** En az bir ilanı olan okullar. Her kurum adına bir kez bakar: binlerce ilanda da hızlıdır. */
export function ilaniOlanUniversiteler(ilanlar: { universite: string; kurum: string | null }[]) {
  const farkli = [...new Map(ilanlar.map((f) => [`${f.universite}|${f.kurum}`, f])).values()];
  return UNIVERSITELER.filter((u) => u.deger !== "Diğer" && farkli.some((f) => universiteninMi(f, u.deger)));
}

const KISA_ADLI_SEHIR: Record<string, string> = { BANÜ: "Bandırma", MCBÜ: "Manisa", BAÜN: "Balıkesir", BUÜ: "Bursa" };

/** Üniversitenin (ya da "MCBÜ Öğrenci İşleri" gibi biriminin) şehri; bilinmiyorsa null. */
export function universiteSehri(ad: string | null | undefined): string | null {
  if (!ad) return null;
  return universiteler.find((u) => u.ad === ad)?.sehir ?? KISA_ADLI_SEHIR[ad.split(" ")[0]] ?? null;
}

export const ALANLAR = ["Mühendislik", "Bilişim", "Teknoloji", "Fen Bilimleri", "Matematik", "Tıp", "Sağlık Bilimleri", "Hukuk", "Ekonomi", "İşletme", "Sosyal Bilimler", "İletişim", "Eğitim", "Denizcilik", "Güzel Sanatlar", "Diğer"];
export const SINIFLAR: { deger: number; etiket: string }[] = [
  { deger: 0, etiket: "Hazırlık" },
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ deger: n, etiket: `${n}. sınıf` })),
];
export const SEHIRLER = [
    ...[...new Set(["Bandırma", "Balıkesir", "Manisa", "Bursa", ...universiteler.map((u) => u.sehir)])].sort((a, b) => a.localeCompare(b, "tr")),
  "Diğer",
];
export const DILLER = ["İngilizce", "Almanca", "Fransızca", "Diğer"];
export const SEVIYELER: CefrSeviye[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const TURLER = (Object.keys(TUR_ETIKET) as FirsatTuru[]).map((t) => ({ deger: t, etiket: TUR_ETIKET[t] }));
