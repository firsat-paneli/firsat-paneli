import { Suspense } from "react";
import type { Metadata } from "next";
import { IlanSayfasi } from "@/components/sayfa/IlanSayfasi";
import { KartIskeleti } from "@/components/tasarim/Sayfa";
export const metadata: Metadata = { title: "İlan", robots: { index: false } };
export default function Sayfa() {
  return <main className="ileri-gir mx-auto max-w-[760px] pb-24 md:pb-0"><Suspense fallback={<KartIskeleti adet={2} />}><IlanSayfasi /></Suspense></main>;
}
