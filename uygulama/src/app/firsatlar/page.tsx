import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { YalnizSite } from "@/components/konu/YalnizSite";
import { FirsatlarSayfasi } from "@/components/sayfa/FirsatlarSayfasi";
import { KartIskeleti, SayfaBasligi } from "@/components/tasarim/Sayfa";
export const metadata: Metadata = { title: "Fırsatlar", description: "Açık burs, staj, Erasmus, yarışma, sınav ve etkinlik ilanları." };
export default function Sayfa() {
  return <main className="sayfa-gir"><SayfaBasligi baslik="Fırsatlar" /><Suspense fallback={<KartIskeleti />}><FirsatlarSayfasi /></Suspense><YalnizSite><p className="mt-8 text-center"><Link href="/ilanlar/" prefetch={false} className="text-[15px] font-semibold text-[var(--vurgu)]">Konulara ve üniversitelere göre bak</Link></p></YalnizSite></main>;
}
