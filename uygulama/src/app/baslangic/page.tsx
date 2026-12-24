import { Suspense } from "react";
import type { Metadata } from "next";
import { BaslangicFormu } from "@/components/sayfa/BaslangicFormu";
import { Logo } from "@/components/tasarim/Logo";
export const metadata: Metadata = { title: "Profilini oluştur", robots: { index: false } };
export default function Sayfa() {
  return (
    <main className="sayfa-gir mx-auto max-w-[560px] md:-mt-12">
      <Logo />
      <h1 className="buyuk-baslik mt-8">Sana uygun fırsatları bulalım</h1>
      <p className="mt-2 mb-6 text-[15px] text-[var(--ikincil)]">Üyelik yok. Bilgilerin yalnızca bu cihazda kalır, istediğin zaman değiştirebilirsin.</p>
      <Suspense><BaslangicFormu /></Suspense>
    </main>
  );
}
