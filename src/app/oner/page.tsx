import type { Metadata } from "next";
import { SayfaBasligi } from "@/components/tasarim/Sayfa";
import { OneriFormu } from "@/components/oner/OneriFormu";

export const metadata: Metadata = { title: "İlan öner · Fırsat Radarı" };

export default function OnerSayfasi() {
  return (
    <main className="sayfa-gir mx-auto max-w-[640px]">
      <SayfaBasligi baslik="İlan öner" alt="Kulübünün etkinliğini, bölümünün duyurusunu ya da gördüğün bir fırsatı ekle. Kontrol edildikten sonra herkese görünür." />
      <OneriFormu />
    </main>
  );
}
