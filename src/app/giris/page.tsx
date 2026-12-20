import type { Metadata } from "next";
import { HesapSayfasi } from "@/components/HesapSayfasi";

export const metadata: Metadata = { title: "Oturum aç · Fırsat Radarı" };

export default function Giris({ searchParams }: PageProps<"/giris">) {
  return <HesapSayfasi mod="giris" searchParams={searchParams as Promise<{ sonra?: string; durum?: string }>} />;
}
