import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FirsatDetayi } from "@/components/detay/FirsatDetayi";
import { YalnizSite } from "@/components/konu/YalnizSite";
import { ilanlariOku } from "@/lib/derleme";
import { konulariCikar } from "@/lib/konular";
import { tarihYaz } from "@/lib/yardimcilar";

// Her ilan için hazır bir HTML: arama motorları ve paylaşım önizlemeleri bunu görür.
export const dynamicParams = false;
export async function generateStaticParams() { return (await ilanlariOku()).map((f) => ({ id: f.id })); }

type Props = { params: Promise<{ id: string }> };
const bul = async (p: Props["params"]) => { const { id } = await p; return (await ilanlariOku()).find((f) => f.id === id); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = await bul(params);
  if (!f) return { title: "Fırsat bulunamadı" };
  const description = [f.kurum, f.son_basvuru_tarihi ? `Son başvuru: ${tarihYaz(f.son_basvuru_tarihi)}` : null, f.yz_ozet ?? f.aciklama].filter(Boolean).join(" · ").slice(0, 200);
  return { title: f.baslik, description, alternates: { canonical: `/firsat/${f.id}/` }, openGraph: { title: f.baslik, description, type: "article", images: [{ url: "/paylasim.png", width: 1200, height: 630, alt: "Fırsat Radarı" }] } };
}

export default async function Sayfa({ params }: Props) {
  const f = await bul(params);
  if (!f) notFound();
  const konular = konulariCikar(await ilanlariOku()).filter((k) => k.ilanlar.some((x) => x.id === f.id));
  return (
    <main className="ileri-gir mx-auto max-w-[760px] pb-24 md:pb-0">
      <FirsatDetayi firsat={f} />
      {konular.length > 0 && (
        <YalnizSite>
          <nav aria-label="İlgili listeler" className="mt-7 flex flex-wrap gap-2">
            {konular.map((k) => <Link key={k.yol} href={`/ilanlar/${k.yol}/`} prefetch={false} className="cip">{k.ad} ilanları</Link>)}
          </nav>
        </YalnizSite>
      )}
    </main>
  );
}
