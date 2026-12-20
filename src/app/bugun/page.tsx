import { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { profilGetir } from "@/lib/profil";
import { BugunIstemci } from "@/components/akis/BugunIstemci";
import { HataKutusu, KartIskeleti, SayfaBasligi } from "@/components/tasarim/Sayfa";
import type { Firsat, KayitDurumu } from "@/lib/tipler";

function bugunYazisi() {
  return new Intl.DateTimeFormat("tr-TR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Istanbul" }).format(new Date());
}

async function Bugun() {
  await connection(); // "X gün kaldı" bugünün tarihine bağlı: her istekte hesaplansın
  const profil = await profilGetir();
  const cerezler = await cookies();
  // Üyeye ve arka plandaki anonim oturumla gelen misafire açık (proxy); profilini hiç doldurmamış kişi önce bilgilerini girer
  if (!profil && !cerezler.get("profil_atlandi")) redirect("/baslangic?sonra=/bugun");

  const supabase = await createClient();
  const { data: firsatlar, error } = await supabase.from("firsatlar").select("*");

  const { data: { user } } = await supabase.auth.getUser();
  let kayitlar: { firsat_id: string; durum: KayitDurumu }[] = [];
  if (user) {
    const { data } = await supabase.from("kaydedilenler").select("firsat_id, durum").eq("ogrenci_id", user.id);
    kayitlar = (data ?? []) as typeof kayitlar;
  }

  return (
    <>
      <SayfaBasligi ust={bugunYazisi()} baslik={profil?.ad ? `Merhaba ${profil.ad}` : "Merhaba"} />
      {error ? <HataKutusu>Fırsatlar alınamadı: {error.message}</HataKutusu>
        : <BugunIstemci firsatlar={(firsatlar ?? []) as Firsat[]} profil={profil} kayitlar={kayitlar} />}
    </>
  );
}

export const metadata: Metadata = { title: "Sana özel · Fırsat Radarı" };

export default function BugunSayfasi() {
  return (
    <main className="sayfa-gir">
      <Suspense fallback={<><SayfaBasligi baslik="Merhaba" /><KartIskeleti adet={3} /></>}>
        <Bugun />
      </Suspense>
    </main>
  );
}
