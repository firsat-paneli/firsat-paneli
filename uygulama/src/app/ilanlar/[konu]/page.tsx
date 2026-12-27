import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { KonuListesi } from "@/components/konu/KonuListesi";
import { SayfaBasligi } from "@/components/tasarim/Sayfa";
import { ilanlariOku } from "@/lib/derleme";
import { konulariCikar } from "@/lib/konular";
import { PAYLASIM_KARTI } from "@/lib/paylasimKarti";

export const dynamicParams = false;
export async function generateStaticParams() { return konulariCikar(await ilanlariOku()).map((k) => ({ konu: k.yol })); }

type Props = { params: Promise<{ konu: string }> };
const bul = async (p: Props["params"]) => { const { konu } = await p; return konulariCikar(await ilanlariOku()).find((k) => k.yol === konu); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const k = await bul(params);
  if (!k) return { title: "Sayfa bulunamadı" };
  return { title: k.baslik, description: k.aciklama, alternates: { canonical: `/ilanlar/${k.yol}/` }, openGraph: { ...PAYLASIM_KARTI, title: k.baslik, description: k.aciklama, type: "website" } };
}

export default async function Sayfa({ params }: Props) {
  const k = await bul(params);
  if (!k) notFound();
  return (
    <main className="sayfa-gir">
      <SayfaBasligi baslik={k.baslik} alt={k.aciklama} />
      <KonuListesi ilanlar={k.ilanlar} />
      <p className="mt-6 text-center"><Link href="/ilanlar/" className="text-[15px] font-semibold text-[var(--vurgu)]">Diğer konular ve üniversiteler</Link></p>
    </main>
  );
}
