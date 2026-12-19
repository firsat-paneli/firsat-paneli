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
export const ALANLAR = ["Mühendislik", "Bilişim", "Teknoloji", "Fen Bilimleri", "Matematik", "Tıp", "Sağlık Bilimleri", "Hukuk", "Ekonomi", "İşletme", "Sosyal Bilimler", "İletişim", "Eğitim", "Denizcilik", "Güzel Sanatlar", "Diğer"];
export const SINIFLAR: { deger: number | null; etiket: string }[] = [
  { deger: null, etiket: "Hazırlık" },
  ...[1, 2, 3, 4].map((n) => ({ deger: n, etiket: `${n}. sınıf` })),
];
export const SEHIRLER = [
  "Bandırma",
  ...[...new Set(["Balıkesir", "Manisa", "Bursa", ...universiteler.map((u) => u.sehir)])].sort((a, b) => a.localeCompare(b, "tr")),
  "Diğer",
];
export const DILLER = ["İngilizce", "Almanca", "Fransızca", "Diğer"];
export const SEVIYELER: CefrSeviye[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const TURLER = (Object.keys(TUR_ETIKET) as FirsatTuru[]).map((t) => ({ deger: t, etiket: TUR_ETIKET[t] }));
