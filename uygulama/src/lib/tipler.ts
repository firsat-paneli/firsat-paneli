export type FirsatTuru = "erasmus" | "staj" | "hackathon" | "burs" | "yarisma" | "etkinlik" | "sinav" | "duyuru" | "kadro" | "yukseklisans";
export type OgrenimDurumu = "onlisans" | "lisans" | "mezun" | "yukseklisans" | "doktora";
export type KurumTipi = "devlet_universitesi" | "vakif_universitesi" | "kamu" | "ozel_sektor" | "vakif_dernek" | "diger";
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
  // supabase/01-kadro-yukseklisans-sema.sql çalıştırılmadan bu alanlar gelmez
  seviyeler?: OgrenimDurumu[] | null; kurum_tipi?: KurumTipi | null; sinav_sarti?: string | null;
  // supabase/04-kullanici-ozellikleri.sql ile gelir
  min_gano?: number | null; eklenme_tarihi?: string | null;
  // supabase/06-yapay-zeka.sql ile gelir (scripts/topla/yz-doldur.mjs doldurur)
  yz_ozet?: string | null; yz_guven?: "yuksek" | "orta" | "dusuk" | null; yz_islendi?: string | null;
  otomatik?: boolean | null; // true: sayfadan otomatik okundu; bulunamayan şart "yok" sayılmaz
  yz_ilgili?: boolean | null; // false: model bunu öğrenciye yönelik bir fırsat saymadı
}

export interface Profil {
  id: string; ad: string | null; universite: string | null; bolum: string | null;
  sinif: number | null; /* 0: hazırlık, null: seçilmedi */ sehir: string | null; ilgi_alanlari: FirsatTuru[];
  dil: string | null; dil_seviyesi: CefrSeviye | null;
  hatirlatma_tercihi: "eposta" | "tarayici" | "kapali";
  ogrenim_durumu?: OgrenimDurumu | null;
  // supabase/04-kullanici-ozellikleri.sql ile gelir
  bolum_adi?: string | null; gano?: number | null;
}

export interface Kayit {
  ogrenci_id: string; firsat_id: string; kaydetme_tarihi: string; durum: KayitDurumu;
  hatirlatma_7g_gonderildi: boolean; hatirlatma_1g_gonderildi: boolean;
  notum?: string | null;
  eposta_7g_gonderildi?: boolean; eposta_1g_gonderildi?: boolean;
}
