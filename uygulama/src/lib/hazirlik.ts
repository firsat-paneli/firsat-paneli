import type { FirsatTuru } from "./tipler";

export interface Hazirlik { ad: string; tamam: boolean }
export const EN_COK_HAZIRLIK = 20, EN_UZUN_HAZIRLIK = 80;

/** Bu türdeki başvurularda sık istenenler. İlanın kendi listesi yerine geçmez, öğrenci seçerek ekler. */
const SIK_ISTENEN: Partial<Record<FirsatTuru, string[]>> = {
  yukseklisans: ["Diploma ya da mezuniyet belgesi", "Transkript", "ALES sonucu", "Yabancı dil belgesi", "Fotoğraf"],
  erasmus: ["Transkript", "Öğrenci belgesi", "Yabancı dil belgesi", "Kabul ya da davet mektubu"],
  burs: ["Öğrenci belgesi", "Transkript", "Gelir belgesi", "Niyet mektubu"],
  staj: ["Özgeçmiş", "Öğrenci belgesi", "Transkript"],
  kadro: ["Özgeçmiş", "Transkript", "ALES sonucu", "Yabancı dil belgesi", "Diploma ya da mezuniyet belgesi"],
  hackathon: ["Takımı kur", "Başvuru formu", "Proje fikri"],
  yarisma: ["Şartnameyi oku", "Takımı kur", "Başvuru formu"],
  sinav: ["Sınav ücretini yatır", "Kimlik", "Sınav giriş belgesi"],
};
const GENEL = ["Öğrenci belgesi", "Transkript", "Başvuru formu"];

const ayni = (a: string, b: string) => a.toLocaleLowerCase("tr") === b.toLocaleLowerCase("tr");
export const onerilenler = (tur: FirsatTuru, liste: Hazirlik[]) => (SIK_ISTENEN[tur] ?? GENEL).filter((ad) => !liste.some((x) => ayni(x.ad, ad)));

/** Boş, çok uzun ya da listede olan madde eklenmez; liste aynı kalır. */
export function hazirlikEkle(liste: Hazirlik[], ad: string): Hazirlik[] {
  const temiz = ad.trim().replace(/\s+/g, " ").slice(0, EN_UZUN_HAZIRLIK);
  if (!temiz || liste.length >= EN_COK_HAZIRLIK || liste.some((x) => ayni(x.ad, temiz))) return liste;
  return [...liste, { ad: temiz, tamam: false }];
}
