import { ilaniOlanUniversiteler, universiteninMi } from "./secenekler";
import type { Firsat, FirsatTuru } from "./tipler";
import { suresiGectiMi } from "./yardimcilar";

/** Arama motorundan gelen öğrencinin doğrudan aradığı listeye indiği sayfalar: /ilanlar/burs/, /ilanlar/ege-universitesi/ */
export interface Konu { okul: boolean; yol: string; ad: string; baslik: string; aciklama: string; ilanlar: Firsat[] }

const TUR_KONULARI: { yol: string; ad: string; turler: FirsatTuru[]; ne: string }[] = [
  { yol: "burs", ad: "Burs", turler: ["burs"], ne: "burs ilanları" },
  { yol: "staj", ad: "Staj", turler: ["staj"], ne: "staj ilanları" },
  { yol: "erasmus", ad: "Erasmus", turler: ["erasmus"], ne: "Erasmus ve değişim programı ilanları" },
  { yol: "yarisma", ad: "Yarışma ve hackathon", turler: ["yarisma", "hackathon"], ne: "yarışma ve hackathon ilanları" },
  { yol: "etkinlik", ad: "Etkinlik", turler: ["etkinlik"], ne: "etkinlik ve eğitim ilanları" },
  { yol: "sinav", ad: "Sınav", turler: ["sinav"], ne: "sınav duyuruları" },
  { yol: "yuksek-lisans", ad: "Yüksek lisans", turler: ["yukseklisans"], ne: "yüksek lisans ve doktora ilanları" },
];

const HARF: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
export const adresAdi = (s: string) => s.toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, (h) => HARF[h]).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const tarihce = (a: Firsat, b: Firsat) => (a.son_basvuru_tarihi ?? "9").localeCompare(b.son_basvuru_tarihi ?? "9");

/** İlanı olan her tür ve üniversite için bir konu; boş sayfa üretilmez. */
export function konulariCikar(hepsi: Firsat[]): Konu[] {
  const acik = hepsi.filter((f) => !suresiGectiMi(f)).sort(tarihce);
  const turler = TUR_KONULARI.map((t) => ({
    okul: false, yol: t.yol, ad: t.ad, baslik: `Öğrenciler için ${t.ne}`,
    aciklama: `Üniversite öğrencilerine açık güncel ${t.ne} ve son başvuru tarihleri tek listede.`,
    ilanlar: acik.filter((f) => t.turler.includes(f.tur)),
  }));
  const okullar = ilaniOlanUniversiteler(acik).map((u) => {
    const ad = u.etiket.replace(/\s*\([^)]*\)$/, "");
    return {
      okul: true, yol: adresAdi(ad), ad, baslik: `${ad} öğrenci duyuruları`,
      aciklama: `${ad} öğrencileri için burs, staj, Erasmus, yatay geçiş ve yüksek lisans duyuruları ve son başvuru tarihleri.`,
      ilanlar: acik.filter((f) => universiteninMi(f, u.deger)),
    };
  });
  return [...turler, ...okullar].filter((k) => k.ilanlar.length);
}
