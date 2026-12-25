import type { Metadata } from "next";
import Link from "next/link";
import { Bolum, SayfaBasligi } from "@/components/tasarim/Sayfa";
import { ilanlariOku } from "@/lib/derleme";
import { konulariCikar, type Konu } from "@/lib/konular";

export const metadata: Metadata = {
  title: "Konular ve üniversiteler", alternates: { canonical: "/ilanlar/" },
  description: "Burs, staj, Erasmus ve yüksek lisans ilanları; üniversite üniversite öğrenci duyuruları.",
};

function Liste({ konular }: { konular: Konu[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {konular.map((k) => (
        <li key={k.yol}>
          <Link href={`/ilanlar/${k.yol}/`} prefetch={false} className="cam flex min-h-12 items-center justify-between gap-3 rounded-[14px] px-4 py-2.5 text-[15px] font-medium">
            <span>{k.ad}</span><span className="shrink-0 text-[13px] text-[var(--ikincil)]">{k.ilanlar.length} ilan</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function Sayfa() {
  const konular = konulariCikar(await ilanlariOku());
  return (
    <main className="sayfa-gir">
      <SayfaBasligi baslik="Konular ve üniversiteler" alt="Aradığın türü ya da okulunu seç." />
      <Bolum baslik="Türe göre"><Liste konular={konular.filter((k) => !k.okul)} /></Bolum>
      <Bolum baslik="Üniversiteye göre"><Liste konular={konular.filter((k) => k.okul)} /></Bolum>
    </main>
  );
}
