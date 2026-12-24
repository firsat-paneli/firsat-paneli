import { Suspense } from "react";
import type { Metadata } from "next";
import { FirsatlarSayfasi } from "@/components/sayfa/FirsatlarSayfasi";
import { KartIskeleti, SayfaBasligi } from "@/components/tasarim/Sayfa";
export const metadata: Metadata = { title: "Fırsatlar", description: "Açık burs, staj, Erasmus, yarışma, sınav ve etkinlik ilanları." };
export default function Sayfa() {
  return <main className="sayfa-gir"><SayfaBasligi baslik="Fırsatlar" /><Suspense fallback={<KartIskeleti />}><FirsatlarSayfasi /></Suspense></main>;
}
