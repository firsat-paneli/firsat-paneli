export type FirsatTuru = "erasmus" | "staj" | "hackathon" | "burs" | "yarisma" | "etkinlik" | "sinav" | "duyuru";
export type CefrSeviye = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type KayitDurumu = "kaydedildi" | "basvurdum" | "sonuc_bekliyor";

export interface Firsat {
  id: string; baslik: string; tur: FirsatTuru; kurum: string | null; aciklama: string | null;
  detay_linki: string; basvuru_linki: string | null; son_basvuru_tarihi: string | null;
  basvuru_baslangic_tarihi: string | null; etkinlik_tarihi: string | null; yer: string | null;
  sehir: string | null; online: boolean | null; universite: string;
  uygun_bolumler: string[]; uygun_siniflar: number[];
  dil_sarti_dil: string | null; dil_sarti_seviye: CefrSeviye | null;
  kaynak_id: string | null; son_kontrol_tarihi: string | null;
}

export interface Profil {
  id: string; ad: string | null; universite: string | null; bolum: string | null;
  sinif: number | null; sehir: string | null; ilgi_alanlari: FirsatTuru[];
  dil: string | null; dil_seviyesi: CefrSeviye | null;
  hatirlatma_tercihi: "eposta" | "tarayici" | "kapali";
}

export interface Kayit {
  ogrenci_id: string; firsat_id: string; kaydetme_tarihi: string; durum: KayitDurumu;
  hatirlatma_7g_gonderildi: boolean; hatirlatma_1g_gonderildi: boolean;
}
