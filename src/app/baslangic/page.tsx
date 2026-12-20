import { Suspense } from "react";
import { connection } from "next/server";
import { profilGetir } from "@/lib/profil";
import { ProfilFormu } from "@/components/profil/ProfilFormu";
import { Logo } from "@/components/tasarim/Logo";

/** Yalnızca site içi yollar kabul edilir (//baska-site.com gibi adreslere yönlendirme olmasın). */
function guvenliYol(deger: string | string[] | undefined) {
  return typeof deger === "string" && deger.startsWith("/") && !deger.startsWith("//") ? deger : undefined;
}

async function Form({ searchParams }: { searchParams: PageProps<"/baslangic">["searchParams"] }) {
  await connection(); // Supabase oturum kontrolü saat okur: her istekte çalışsın
  const profil = await profilGetir();
  const sonra = guvenliYol((await searchParams).sonra);
  return <ProfilFormu baslangic={profil} mod="olustur" sonra={sonra} />;
}

export default function Baslangic({ searchParams }: PageProps<"/baslangic">) {
  return (
    <main className="sayfa-gir mx-auto max-w-[560px] md:-mt-12">
      <Logo />
      <h1 className="buyuk-baslik mt-8">Sana uygun fırsatları bulalım</h1>
      <p className="mt-2 mb-6 text-[15px] text-[var(--ikincil)]">Birkaç bilgi yeter, istediğin zaman değiştirebilirsin.</p>
      <Suspense fallback={<div className="cam h-96 animate-pulse rounded-[20px]" aria-label="Yükleniyor" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
