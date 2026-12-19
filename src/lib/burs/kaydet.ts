// firsatlar tablosuna yazar. Yalnızca sunucuda, Supabase service_role (gizli) anahtarıyla çalışır; RLS'yi aşar.
// Şema: supabase/03-otomatik-toplama.sql (kaynak_url tekil, otomatik). Elle eklenen satırlara (otomatik = false) dokunmaz.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { BURSOO, type BursSatiri } from "./ayristir";

const YENI_ALANLAR = ["seviyeler", "kurum_tipi"] as const;

export function yoneticiIstemcisi(): SupabaseClient | null {
  // Panele yapıştırırken araya/sona satır sonu ya da boşluk girerse istek başlığı geçersiz olur; temizle.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anahtar = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/\s+/g, "");
  if (!url || !anahtar) return null;
  return createClient(url, anahtar, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Veritabanında zaten olan bursoo profilleri (bunlar her gün yeniden okunmaz). */
export async function mevcutBursooAdresleri(sb: SupabaseClient): Promise<Set<string>> {
  const { data, error } = await sb.from("firsatlar").select("kaynak_url").eq("kaynak_id", BURSOO.id);
  if (error) throw new Error(`Mevcut kayıtlar okunamadı: ${error.message}`);
  return new Set((data ?? []).map((d: { kaynak_url: string }) => d.kaynak_url));
}

export async function kaydet(sb: SupabaseClient, satirlar: BursSatiri[], log: (s: string) => void = console.log) {
  if (!satirlar.length) return { yazilan: 0, atlanan: 0 };

  // Adresler uzun olduğu için okuma 50'şerli parçalarla yapılır (tek GET isteğinin URL'si sınırı aşmasın).
  const elle = new Set<string>();
  const adresler = satirlar.map((s) => s.kaynak_url);
  for (let i = 0; i < adresler.length; i += 50) {
    const { data, error } = await sb.from("firsatlar").select("kaynak_url, otomatik").in("kaynak_url", adresler.slice(i, i + 50));
    if (error) {
      if (/kaynak_url|otomatik/.test(error.message)) throw new Error("Tabloda kaynak_url/otomatik sütunu yok: önce supabase/03-otomatik-toplama.sql dosyasını çalıştırın.");
      throw new Error(`Okuma hatası: ${error.message}`);
    }
    for (const m of data ?? []) if (m.otomatik === false) elle.add(m.kaynak_url);
  }

  let yazilacak: Record<string, unknown>[] = satirlar.filter((s) => !elle.has(s.kaynak_url)).map((s) => ({ ...s }));
  for (let deneme = 0; deneme < 3; deneme++) {
    const { error } = await sb.from("firsatlar").upsert(yazilacak, { onConflict: "kaynak_url" });
    if (!error) return { yazilan: yazilacak.length, atlanan: satirlar.length - yazilacak.length };
    if (YENI_ALANLAR.some((a) => error.message.includes(a))) {
      log("seviyeler/kurum_tipi sütunları yok (01 SQL çalıştırılmamış); bu alanlar atlanıyor");
      yazilacak = yazilacak.map((s) => Object.fromEntries(Object.entries(s).filter(([k]) => !(YENI_ALANLAR as readonly string[]).includes(k))));
    } else {
      throw new Error(`Yazma hatası: ${error.message}`);
    }
  }
  throw new Error("Yazma birkaç denemede başarısız oldu");
}
