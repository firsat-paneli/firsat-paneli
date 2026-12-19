import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { BosDurum, HataKutusu, SayfaBasligi } from "@/components/tasarim/Sayfa";
import { YonetimIstemci, type Bildirim, type Oneri } from "@/components/yonetim/YonetimIstemci";

export const metadata: Metadata = { title: "Yönetim · Fırsat Radarı", robots: { index: false } };

async function Icerik() {
  await connection();
  const supabase = await createClient();
  const { data: yonetici, error: e0 } = await supabase.rpc("yonetici_mi");
  if (e0) return <HataKutusu>Yönetim paneli için supabase/05-yonetim-ve-bildirim.sql çalıştırılmalı.</HataKutusu>;
  if (!yonetici) return <BosDurum baslik="Bu sayfa yöneticiler içindir" aciklama="Yönetici eklemek için docs/VERITABANI-KURULUMU.md dosyasındaki adımlara bakın." />;

  const [oneriler, bildirimler] = await Promise.all([
    supabase.from("ilan_onerileri").select("*").eq("durum", "bekliyor").order("olusturma"),
    supabase.from("ilan_bildirimleri").select("*, firsatlar(id, baslik, son_basvuru_tarihi)").eq("durum", "yeni").order("olusturma"),
  ]);
  if (oneriler.error || bildirimler.error) return <HataKutusu>Veriler alınamadı: {(oneriler.error ?? bildirimler.error)!.message}</HataKutusu>;
  return <YonetimIstemci oneriler={(oneriler.data ?? []) as Oneri[]} bildirimler={(bildirimler.data ?? []) as Bildirim[]} />;
}

export default function YonetimSayfasi() {
  return (
    <main className="sayfa-gir mx-auto max-w-[860px]">
      <SayfaBasligi baslik="Yönetim" alt="Öğrencilerin önerdiği ilanlar ve hata bildirimleri" />
      <Suspense fallback={<div className="cam h-64 animate-pulse rounded-[20px]" aria-label="Yükleniyor" />}>
        <Icerik />
      </Suspense>
    </main>
  );
}
