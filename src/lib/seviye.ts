import type { KurumTipi, OgrenimDurumu } from "./tipler";

export const SEVIYE_ETIKET: Record<OgrenimDurumu, string> = {
  onlisans: "Ön lisans", lisans: "Lisans", mezun: "Mezun", yukseklisans: "Yüksek lisans", doktora: "Doktora",
};
export const SEVIYE_SIRASI: OgrenimDurumu[] = ["onlisans", "lisans", "mezun", "yukseklisans", "doktora"];

export const KURUM_TIPI_ETIKET: Record<KurumTipi, string> = {
  devlet_universitesi: "Devlet üniversitesi", vakif_universitesi: "Vakıf üniversitesi", kamu: "Kamu kurumu",
  ozel_sektor: "Özel sektör", vakif_dernek: "Vakıf / dernek", diger: "Diğer",
};
