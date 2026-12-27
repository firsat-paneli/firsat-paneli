// firsatlar tablosuna yazar (service_role anahtarıyla; RLS'yi aşar, yalnızca sunucuda/CI'da kullanılır).
import { createClient } from "@supabase/supabase-js";

const YENI_ALANLAR = ["seviyeler", "kurum_tipi", "sinav_sarti"];
const GANO_ALANI = "min_gano"; // supabase/04-kullanici-ozellikleri.sql

export function istemci() {
  const url = process.env.SUPABASE_URL;
  const anahtar = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anahtar) return null;
  return createClient(url, anahtar, { auth: { persistSession: false, autoRefreshToken: false } });
}

// yz-doldur.mjs'nin doldurduğu şart alanları
export const YZ_ALANLARI = ["son_basvuru_tarihi", "basvuru_baslangic_tarihi", "etkinlik_tarihi", "yer", "sehir", "online", "uygun_bolumler", "uygun_siniflar",
  "dil_sarti_dil", "dil_sarti_seviye", "seviyeler", "kurum_tipi", "sinav_sarti", "min_gano", "basvuru_linki"];
const bosMu = (v) => v == null || (Array.isArray(v) && v.length === 0) || v === "";

/**
 * Yapay zekânın daha önce doldurduğu alanları korur: toplayıcı aynı ilanı tekrar yazarken bir alanı boş
 * getirirse (yapay zekâsız kural tabanlı sonuç), veritabanındaki dolu değer silinmesin.
 */
export function yzDegerleriniKoru(satirlar, mevcut) {
  const eski = new Map(mevcut.filter((m) => m.yz_islendi).map((m) => [m.kaynak_url, m]));
  return satirlar.map((s) => {
    const m = eski.get(s.kaynak_url);
    if (!m) return s;
    const y = { ...s };
    for (const a of YZ_ALANLARI) if (a in y && bosMu(y[a]) && !bosMu(m[a])) y[a] = m[a];
    return y;
  });
}

/** Tarihi ekten okunan ilanın eki bu taramada açılmadıysa önceki taramadaki tarih korunur. İç işaretler ("_") yazılmaz. */
export function tarihleriKoru(satirlar, mevcut) {
  const eski = new Map(mevcut.map((m) => [m.kaynak_url, m]));
  return satirlar.map((s) => {
    const m = eski.get(s.kaynak_url);
    const y = Object.fromEntries(Object.entries(s).filter(([a]) => !a.startsWith("_")));
    if (s._ekOkunamadi && !s.son_basvuru_tarihi && m?.son_basvuru_tarihi) {
      y.son_basvuru_tarihi = m.son_basvuru_tarihi;
      y.basvuru_baslangic_tarihi = s.basvuru_baslangic_tarihi ?? m.basvuru_baslangic_tarihi ?? null;
    }
    return y;
  });
}

/** Aynı kaynak_url'ye sahip satırlardan yalnızca ilkini bırakır. */
export function tekillestir(satirlar) {
  const gorulen = new Set();
  return satirlar.filter((s) => (gorulen.has(s.kaynak_url) ? false : (gorulen.add(s.kaynak_url), true)));
}

/**
 * Satırları kaynak_url'ye göre ekler/günceller. Elle eklenmiş (otomatik = false) satırlara dokunmaz.
 * Şema eksiklerine dayanıklıdır: 01 SQL çalıştırılmadıysa yeni alanları ve türleri atlayarak yazar.
 */
export async function kaydet(sb, satirlar, log = console.log) {
  // Aynı ilan iki kaynaktan gelebilir; tek upsert'te aynı kaynak_url iki kez olursa Postgres
  // "ON CONFLICT DO UPDATE command cannot affect row a second time" hatası verir. İlkini tut.
  satirlar = tekillestir(satirlar);
  if (!satirlar.length) return { yazilan: 0, atlanan: 0 };
  // Adresler uzun: okumayı 50'şerli parçalarla yap ki tek GET isteğinin URL'si sınırı aşmasın.
  const mevcut = [];
  for (let i = 0; i < satirlar.length; i += 50) {
    const parca = satirlar.slice(i, i + 50).map((s) => s.kaynak_url);
    let { data, error: okumaHatasi } = await sb.from("firsatlar").select(`kaynak_url, otomatik, son_basvuru_tarihi, basvuru_baslangic_tarihi, yz_islendi, ${YZ_ALANLARI.join(", ")}`).in("kaynak_url", parca);
    // 06 SQL çalıştırılmadıysa (yz_* yok) ya da eski şemada eksik sütun varsa yalnızca temel alanları oku
    if (okumaHatasi && !/kaynak_url|otomatik/.test(okumaHatasi.message)) ({ data, error: okumaHatasi } = await sb.from("firsatlar").select("kaynak_url, otomatik, son_basvuru_tarihi, basvuru_baslangic_tarihi").in("kaynak_url", parca));
    if (okumaHatasi) {
      if (/kaynak_url|otomatik/.test(okumaHatasi.message)) throw new Error("Tabloda kaynak_url/otomatik sütunu yok: önce supabase/03-otomatik-toplama.sql dosyasını çalıştırın.");
      throw new Error(`Okuma hatası: ${okumaHatasi.message}`);
    }
    mevcut.push(...(data ?? []));
  }
  const elle = new Set(mevcut.filter((m) => m.otomatik === false).map((m) => m.kaynak_url));
  let yazilacak = tarihleriKoru(yzDegerleriniKoru(satirlar.filter((s) => !elle.has(s.kaynak_url)), mevcut), mevcut);

  for (let deneme = 0; deneme < 4; deneme++) {
    const { error } = await sb.from("firsatlar").upsert(yazilacak, { onConflict: "kaynak_url" });
    if (!error) return { yazilan: yazilacak.length, atlanan: satirlar.length - yazilacak.length };
    const m = error.message ?? "";
    if (m.includes(GANO_ALANI)) {
      log("  · min_gano sütunu yok (04 SQL çalıştırılmamış); not ortalaması şartı atlanıyor");
      yazilacak = yazilacak.map((s) => Object.fromEntries(Object.entries(s).filter(([k]) => k !== GANO_ALANI)));
    } else if (YENI_ALANLAR.some((a) => m.includes(a))) {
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
