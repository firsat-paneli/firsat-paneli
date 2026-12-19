import { Suspense } from "react";
import { connection } from "next/server";
import { profilGetir } from "@/lib/profil";
import { ProfilFormu } from "@/components/profil/ProfilFormu";
import { Logo } from "@/components/tasarim/Logo";

async function Form() {
  await connection(); // Supabase oturum kontrolü saat okur: her istekte çalışsın
  const profil = await profilGetir();
  return <ProfilFormu baslangic={profil} mod="olustur" />;
}

export default function Baslangic() {
  return (
    <main className="sayfa-gir mx-auto max-w-[560px] md:-mt-12">
      <Logo />
      <h1 className="buyuk-baslik mt-8">Sana uygun fırsatları bulalım</h1>
      <p className="mt-2 mb-6 text-[15px] text-[var(--ikincil)]">Birkaç bilgi ver; burs, staj, Erasmus ve sınav tarihlerinden sana uyanları öne çıkaralım. İstediğin zaman değiştirebilirsin.</p>
      <Suspense fallback={<div className="cam h-96 animate-pulse rounded-[20px]" aria-label="Yükleniyor" />}>
        <Form />
      </Suspense>
    </main>
  );
}
