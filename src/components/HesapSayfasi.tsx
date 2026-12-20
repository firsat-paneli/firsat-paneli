import { Suspense } from "react";
import { Logo } from "@/components/tasarim/Logo";
import { HesapFormu } from "@/components/HesapFormu";

async function Form({ mod, searchParams }: { mod: "kayit" | "giris"; searchParams: Promise<{ sonra?: string; durum?: string }> }) {
  const { sonra, durum } = await searchParams;
  return <HesapFormu mod={mod} sonra={sonra} durum={durum} />;
}

/** Kayıt ol ve Oturum aç sayfalarının ortak düzeni. */
export function HesapSayfasi({ mod, searchParams }: { mod: "kayit" | "giris"; searchParams: Promise<{ sonra?: string; durum?: string }> }) {
  return (
    <main className="sayfa-gir mx-auto max-w-[440px] md:pt-6">
      <div className="md:hidden"><Logo /></div>
      <h1 className="buyuk-baslik mt-8 md:mt-0">{mod === "kayit" ? "Hesabını oluştur" : "Tekrar hoş geldin"}</h1>
      <p className="mt-2 mb-6 text-[15px] text-[var(--ikincil)]">
        {mod === "kayit"
          ? "Ücretsiz. Kaydettiklerin ve hatırlatmaların her cihazda seninle olsun."
          : "Google hesabınla ya da e-posta adresin ve şifrenle giriş yap."}
      </p>
      <div className="cam rounded-[22px] p-5">
        <Suspense fallback={<div className="h-48 animate-pulse" aria-label="Yükleniyor" />}>
          <Form mod={mod} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
