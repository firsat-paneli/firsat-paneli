import type { Firsat, KurumTipi, OgrenimDurumu, Profil } from "./tipler";
import { sanaUygunMu, type Durum } from "./yardimcilar";

export const SEVIYE_ETIKET: Record<OgrenimDurumu, string> = {
  onlisans: "Ön lisans", lisans: "Lisans", mezun: "Mezun", yukseklisans: "Yüksek lisans", doktora: "Doktora",
};
export const SEVIYE_SIRASI: OgrenimDurumu[] = ["onlisans", "lisans", "mezun", "yukseklisans", "doktora"];

export const KURUM_TIPI_ETIKET: Record<KurumTipi, string> = {
  devlet_universitesi: "Devlet üniversitesi", vakif_universitesi: "Vakıf üniversitesi", kamu: "Kamu kurumu",
  ozel_sektor: "Özel sektör", vakif_dernek: "Vakıf / dernek", diger: "Diğer",
};

/** İlanın öğrenim seviyesi şartına göre uygunluk. Şart yoksa (ya da şema henüz eklenmediyse) "sart_yok". */
export function seviyeUygunlugu(f: Firsat, p: Profil | null): Durum {
  const s = f.seviyeler ?? [];
  if (!s.length) return "sart_yok";
  if (!p?.ogrenim_durumu) return "bilinmiyor";
  return s.includes(p.ogrenim_durumu) ? "uygun" : "uygun_degil";
}

/** sanaUygunMu + öğrenim seviyesi şartı. */
export function sanaUygunMuSeviyeli(f: Firsat, p: Profil | null): boolean {
  return sanaUygunMu(f, p) && seviyeUygunlugu(f, p) !== "uygun_degil";
}
