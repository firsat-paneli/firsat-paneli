import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { profilGetir } from "@/lib/profil";
import { AkisIstemci } from "@/components/akis/AkisIstemci";
import type { Firsat } from "@/lib/tipler";

async function Akis() {
  await connection(); // "X gün kaldı" bugünün tarihine bağlı: her istekte hesaplansın
  const profil = await profilGetir();
  const cerezler = await cookies();
  if (!profil && !cerezler.get("profil_atlandi")) redirect("/baslangic");

  const supabase = await createClient();
  const { data: firsatlar, error } = await supabase.from("firsatlar").select("*");
  if (error) return <p className="text-red-600">Fırsatlar alınamadı: {error.message}</p>;

  const { data: { user } } = await supabase.auth.getUser();
  let kayitliIdler: string[] = [];
  if (user) {
    const { data } = await supabase.from("kaydedilenler").select("firsat_id").eq("ogrenci_id", user.id);
    kayitliIdler = (data ?? []).map((k) => k.firsat_id as string);
  }
  return <AkisIstemci firsatlar={(firsatlar ?? []) as Firsat[]} profil={profil} kayitliIdler={kayitliIdler} />;
}

function Iskelet() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-lg bg-muted" />)}
    </div>
  );
}

export default function AnaSayfa() {
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-bold">Fırsatlar</h1>
      <Suspense fallback={<Iskelet />}>
        <Akis />
      </Suspense>
    </main>
  );
}
