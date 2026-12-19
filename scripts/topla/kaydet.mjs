// firsatlar tablosuna yazar (service_role anahtarıyla; RLS'yi aşar, yalnızca sunucuda/CI'da kullanılır).
import { createClient } from "@supabase/supabase-js";

const YENI_ALANLAR = ["seviyeler", "kurum_tipi", "sinav_sarti"];

export function istemci() {
  const url = process.env.SUPABASE_URL;
  const anahtar = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anahtar) return null;
  return createClient(url, anahtar, { auth: { persistSession: false, autoRefreshToken: false } });
}

/**
 * Satırları kaynak_url'ye göre ekler/günceller. Elle eklenmiş (otomatik = false) satırlara dokunmaz.
 * Şema eksiklerine dayanıklıdır: 01 SQL çalıştırılmadıysa yeni alanları ve türleri atlayarak yazar.
 */
export async function kaydet(sb, satirlar, log = console.log) {
  if (!satirlar.length) return { yazilan: 0, atlanan: 0 };
  const { data: mevcut, error: okumaHatasi } = await sb.from("firsatlar").select("kaynak_url, otomatik").in("kaynak_url", satirlar.map((s) => s.kaynak_url));
  if (okumaHatasi) {
    if (/kaynak_url|otomatik/.test(okumaHatasi.message)) throw new Error("Tabloda kaynak_url/otomatik sütunu yok: önce supabase/03-otomatik-toplama.sql dosyasını çalıştırın.");
    throw new Error(`Okuma hatası: ${okumaHatasi.message}`);
  }
  const elle = new Set((mevcut ?? []).filter((m) => m.otomatik === false).map((m) => m.kaynak_url));
  let yazilacak = satirlar.filter((s) => !elle.has(s.kaynak_url));

  for (let deneme = 0; deneme < 4; deneme++) {
    const { error } = await sb.from("firsatlar").upsert(yazilacak, { onConflict: "kaynak_url" });
    if (!error) return { yazilan: yazilacak.length, atlanan: satirlar.length - yazilacak.length };
    const m = error.message ?? "";
    if (YENI_ALANLAR.some((a) => m.includes(a))) {
      log("  · kadro/yüksek lisans sütunları yok (01 SQL çalıştırılmamış); bu alanlar atlanıyor");
      yazilacak = yazilacak.map((s) => Object.fromEntries(Object.entries(s).filter(([k]) => !YENI_ALANLAR.includes(k))));
    } else if (/kadro|yukseklisans|invalid input value for enum|tur_check|violates check constraint/.test(m)) {
      log("  · 'kadro'/'yukseklisans' türü tanımlı değil; bu ilanlar 'duyuru' olarak yazılıyor");
      yazilacak = yazilacak.map((s) => (s.tur === "kadro" || s.tur === "yukseklisans" ? { ...s, tur: "duyuru" } : s));
    } else if (/kaynak_id|foreign key/.test(m)) {
      log("  · kaynak_id başka bir tabloya bağlı; kaynak bilgisi boş bırakılıyor");
      yazilacak = yazilacak.map((s) => ({ ...s, kaynak_id: null }));
    } else {
      throw new Error(`Yazma hatası: ${m}`);
    }
  }
  throw new Error("Yazma birkaç denemede başarısız oldu");
}
