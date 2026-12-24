import { Suspense } from "react";
import type { Metadata } from "next";
import { KayitlarSayfasi } from "@/components/sayfa/KayitlarSayfasi";
import { SayfaBasligi } from "@/components/tasarim/Sayfa";
export const metadata: Metadata = { title: "Kaydettiklerim", robots: { index: false } };
export default function Sayfa() { return <main className="sayfa-gir"><SayfaBasligi baslik="Kaydettiklerim" /><Suspense><KayitlarSayfasi /></Suspense></main>; }
