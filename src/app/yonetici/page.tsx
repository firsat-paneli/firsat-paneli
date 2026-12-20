import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { yoneticiIstemcisi } from "@/lib/burs/kaydet";
import { yoneticiAyarliMi, yoneticiMi } from "@/lib/yonetici/oturum";
import { kaynakOzeti, type YoneticiIlani } from "@/lib/yonetici/ozet";
import { HataKutusu, KartIskeleti, SayfaBasligi } from "@/components/tasarim/Sayfa";
import { GirisFormu } from "@/components/yonetici/GirisFormu";
import { YoneticiPaneli } from "@/components/yonetici/YoneticiPaneli";

export const metadata: Metadata = { title: "Yönetici · Fırsat Radarı", robots: { index: false, follow: false } };

const ALANLAR =
  "id, baslik, tur, kurum, aciklama, detay_linki, basvuru_linki, basvuru_baslangic_tarihi, son_basvuru_tarihi, etkinlik_tarihi, sehir, online, universite, kaynak_id, son_kontrol_tarihi, otomatik";

async function Panel() {
  await connection(); // oturum çerezi ve güncel veri: her istekte
  if (!yoneticiAyarliMi()) {
    return <HataKutusu>Yönetici paneli kapalı: Vercel ortam değişkenlerine YONETICI_SIFRE eklenmeli.</HataKutusu>;
  }
  if (!(await yoneticiMi())) return <GirisFormu />;

  const sb = yoneticiIstemcisi();
  if (!sb) return <HataKutusu>Sunucuda SUPABASE_SERVICE_ROLE_KEY tanımlı değil.</HataKutusu>;
  const { data, error } = await sb.from("firsatlar").select(ALANLAR).order("son_kontrol_tarihi", { ascending: false, nullsFirst: false }).limit(2000);
  if (error) return <HataKutusu>İlanlar alınamadı: {error.message}</HataKutusu>;
  const ilanlar = (data ?? []) as YoneticiIlani[];
  return <YoneticiPaneli ilanlar={ilanlar} ozet={kaynakOzeti(ilanlar)} />;
}

export default function YoneticiSayfasi() {
  return (
    <main className="sayfa-gir">
      <SayfaBasligi ust="Fırsat Radarı" baslik="Yönetici paneli" />
      <Suspense fallback={<KartIskeleti />}>
        <Panel />
      </Suspense>
    </main>
  );
}
