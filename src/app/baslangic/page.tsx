import { Suspense } from "react";
import { connection } from "next/server";
import { profilGetir } from "@/lib/profil";
import { ProfilFormu } from "@/components/profil/ProfilFormu";

async function Form() {
  await connection(); // Supabase oturum kontrolü saat okur: her istekte çalışsın
  const profil = await profilGetir();
  return <ProfilFormu baslangic={profil} mod="olustur" />;
}

export default function Baslangic() {
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-bold">Sana uygun fırsatları bulalım</h1>
      <p className="text-muted-foreground">Birkaç bilgi ver, sana uygun fırsatları öne çıkaralım. İstediğin zaman değiştirebilirsin.</p>
      <Suspense fallback={<p>Yükleniyor…</p>}>
        <Form />
      </Suspense>
    </main>
  );
}
