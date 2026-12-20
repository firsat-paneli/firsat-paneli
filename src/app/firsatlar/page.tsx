import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { oturumKullanicisi, profilGetir } from "@/lib/profil";
import { listeIlanlari } from "@/lib/ilanlar";
import { AkisIstemci } from "@/components/akis/AkisIstemci";
import { HataKutusu, KartIskeleti, SayfaBasligi } from "@/components/tasarim/Sayfa";
import type { Firsat } from "@/lib/tipler";

export const metadata: Metadata = { title: "Fırsatlar · Fırsat Radarı" };

const TURLER = ["erasmus", "staj", "hackathon", "burs", "yarisma", "etkinlik", "sinav", "duyuru", "kadro", "yukseklisans"];

async function Akis({ searchParams }: { searchParams: Promise<{ siralama?: string; tur?: string }> }) {
  const { siralama, tur } = await searchParams;
  await connection(); // "X gün kaldı" bugünün tarihine bağlı: her istekte hesaplansın
  const supabase = await createClient();
  const user = await oturumKullanicisi();
  const uye = !!user && !user.is_anonymous;
  // Profil, ilanlar ve kayıtlar birbirini beklemeden aynı anda istenir
  const [profil, cerezler, { data: firsatlar, error }, kayitSorgusu] = await Promise.all([
    profilGetir(),
    cookies(),
    listeIlanlari(supabase),
    user ? supabase.from("kaydedilenler").select("firsat_id").eq("ogrenci_id", user.id) : Promise.resolve(null),
  ]);
  // Giriş yapmamış ziyaretçi fırsatları doğrudan görür; profilini hiç doldurmamış üye önce bilgilerini girer
  if (uye && !profil && !cerezler.get("profil_atlandi")) redirect("/baslangic");
  if (error) return <HataKutusu>Fırsatlar alınamadı: {error.message}</HataKutusu>;

  const kayitliIdler = (kayitSorgusu?.data ?? []).map((k) => k.firsat_id as string);
  return <AkisIstemci firsatlar={(firsatlar ?? []) as Firsat[]} profil={profil} uye={uye} kayitliIdler={kayitliIdler} ilkSiralama={siralama === "yeni" ? "yeni" : undefined} ilkTur={tur && TURLER.includes(tur) ? (tur as Firsat["tur"]) : undefined} />;
}

export default function FirsatlarSayfasi({ searchParams }: PageProps<"/firsatlar">) {
  return (
    <main className="sayfa-gir">
      <SayfaBasligi baslik="Fırsatlar" sag={<Link href="/oner" className="cip shrink-0"><Plus className="size-4" aria-hidden />İlan öner</Link>} />
      <Suspense fallback={<KartIskeleti />}>
        <Akis searchParams={searchParams as Promise<{ siralama?: string; tur?: string }>} />
      </Suspense>
    </main>
  );
}
