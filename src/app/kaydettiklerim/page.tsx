import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { BildirimDurumu } from "@/components/BildirimDurumu";
import { KaydettiklerimIstemci, type KayitliFirsat } from "@/components/kayit/KaydettiklerimIstemci";

async function Icerik() {
  await connection(); // Kalan gün bugünün tarihine bağlı: her istekte hesaplansın
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <KaydettiklerimIstemci kayitlar={[]} />;
  const { data, error } = await supabase.from("kaydedilenler").select("*, firsatlar(*)").eq("ogrenci_id", user.id);
  if (error) return <p className="text-red-600">Kayıtlar alınamadı: {error.message}</p>;
  return <KaydettiklerimIstemci kayitlar={(data ?? []) as KayitliFirsat[]} />;
}

export default function Kaydettiklerim() {
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-bold">Kaydettiklerim</h1>
      <BildirimDurumu />
      <Suspense fallback={<p>Yükleniyor…</p>}>
        <Icerik />
      </Suspense>
    </main>
  );
}
