import type { SupabaseClient } from "@supabase/supabase-js";
import type { Firsat } from "./tipler";

// Liste sayfalarının (Fırsatlar, Sana özel) ihtiyaç duyduğu kolonlar. select("*") yapay zekânın ham çıktısını (yz_ham)
// ve uzun açıklamaları da sayfaya gömüyordu: Fırsatlar sayfası 668 KB'a çıkmıştı.
const LISTE_ALANLARI = [
  "id", "baslik", "tur", "kurum", "aciklama", "detay_linki", "basvuru_linki", "son_basvuru_tarihi", "basvuru_baslangic_tarihi",
  "etkinlik_tarihi", "yer", "sehir", "online", "universite", "uygun_bolumler", "uygun_siniflar", "dil_sarti_dil", "dil_sarti_seviye",
  "kaynak_id", "son_kontrol_tarihi", "seviyeler", "kurum_tipi", "sinav_sarti", "min_gano", "eklenme_tarihi",
  "yz_ozet", "yz_guven", "yz_islendi", "yz_ilgili",
].join(", ");

// Listede açıklama yalnızca aramada kullanılır; tamamı ilan detayında okunur.
const ARAMA_ACIKLAMA_SINIRI = 400;

/** Liste için ilanlar. Bir kolon veritabanında yoksa (eski şema) tüm kolonlara düşer, sonra ağır alanları atar. */
export async function listeIlanlari(supabase: SupabaseClient) {
  let { data, error } = await supabase.from("firsatlar").select(LISTE_ALANLARI);
  if (error) ({ data, error } = await supabase.from("firsatlar").select("*"));
  const liste = ((data ?? []) as unknown as Record<string, unknown>[]).map((satir) => {
    const f = { ...satir } as unknown as Firsat & { yz_ham?: unknown; yz_hata?: unknown };
    delete f.yz_ham;
    delete f.yz_hata;
    if (f.aciklama && f.aciklama.length > ARAMA_ACIKLAMA_SINIRI) f.aciklama = f.aciklama.slice(0, ARAMA_ACIKLAMA_SINIRI);
    return f as Firsat;
  });
  return { data: liste as Firsat[], error };
}
