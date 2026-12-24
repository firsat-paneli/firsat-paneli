import type { Metadata } from "next";
import { ProfilSayfasi } from "@/components/sayfa/ProfilSayfasi";
export const metadata: Metadata = { title: "Profil", robots: { index: false } };
export default function Sayfa() { return <main className="sayfa-gir mx-auto max-w-[760px]"><ProfilSayfasi /></main>; }
