import { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { oturumKullanicisi, profilGetir } from "@/lib/profil";
import { listeIlanlari } from "@/lib/ilanlar";
import { profilDoluMu } from "@/lib/uygunluk";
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
  const supabase = await createClient();
  const user = await oturumKullanicisi();
  // Üyeye ve misafire açık (proxy). Profilini doldurmamış kişi önce bilgilerini girer;
  // misafire bu sayfa her zaman önce bilgilerini sorar (filtreleme bunlara göre yapılır).
  const misafir = !user || user.is_anonymous === true;
  if (!profilDoluMu(profil) && (misafir || (!profil && !cerezler.get("profil_atlandi")))) redirect("/baslangic?sonra=/bugun");

  // İlanlar ve kayıtlar aynı anda istenir
  const [{ data: firsatlar, error }, kayitSorgusu] = await Promise.all([
    listeIlanlari(supabase),
    user ? supabase.from("kaydedilenler").select("firsat_id, durum").eq("ogrenci_id", user.id) : Promise.resolve(null),
  ]);
  const kayitlar = (kayitSorgusu?.data ?? []) as { firsat_id: string; durum: KayitDurumu }[];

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
