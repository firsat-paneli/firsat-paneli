import type { Metadata } from "next";
import { HesapSayfasi } from "@/components/HesapSayfasi";

export const metadata: Metadata = { title: "Kayıt ol · Fırsat Radarı" };

export default function Kayit({ searchParams }: PageProps<"/kayit">) {
  return <HesapSayfasi mod="kayit" searchParams={searchParams as Promise<{ sonra?: string; durum?: string }>} />;
}
