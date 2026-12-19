import { Suspense } from "react";
import { connection } from "next/server";
import { profilGetir } from "@/lib/profil";
import { createClient } from "@/lib/supabase/server";
import { HataKutusu, SayfaBasligi } from "@/components/tasarim/Sayfa";
import { BildirimDurumu } from "@/components/BildirimDurumu";
import { KaydettiklerimIstemci, type KayitliFirsat } from "@/components/kayit/KaydettiklerimIstemci";

async function Icerik({ searchParams }: { searchParams: Promise<{ gorunum?: string }> }) {
  const takvim = (await searchParams).gorunum === "takvim";
  await connection(); // Kalan gün bugünün tarihine bağlı: her istekte hesaplansın
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <KaydettiklerimIstemci kayitlar={[]} />;
  const { data, error } = await supabase.from("kaydedilenler").select("*, firsatlar(*)").eq("ogrenci_id", user.id);
  if (error) return <HataKutusu>Kayıtlar alınamadı: {error.message}</HataKutusu>;
  return <KaydettiklerimIstemci kayitlar={(data ?? []) as KayitliFirsat[]} ilkGorunum={takvim ? "takvim" : "liste"} />;
}

async function Bildirim() {
  await connection();
  const profil = await profilGetir();
  return <BildirimDurumu tercih={profil?.hatirlatma_tercihi ?? "tarayici"} />;
}

export default function Kaydettiklerim({ searchParams }: PageProps<"/kaydettiklerim">) {
  return (
    <main className="sayfa-gir">
      <SayfaBasligi baslik="Kaydettiklerim" />
      <Suspense fallback={null}><Bildirim /></Suspense>
      <Suspense fallback={<div className="cam h-64 animate-pulse rounded-[20px]" aria-label="Yükleniyor" />}>
        <Icerik searchParams={searchParams as Promise<{ gorunum?: string }>} />
      </Suspense>
    </main>
  );
}
