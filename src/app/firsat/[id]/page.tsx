import { Suspense } from "react";
import { YzOzetKutusu } from "@/components/YzRozeti";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowUpRight, ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { profilGetir } from "@/lib/profil";
import { KaydetButonu } from "@/components/KaydetButonu";
import { SonTarihKutusu } from "@/components/detay/SonTarihKutusu";
import { UygunlukKutusu } from "@/components/detay/UygunlukKutusu";
import { DetayEylemleri } from "@/components/detay/DetayEylemleri";
import { TurEtiketi } from "@/components/tasarim/tur";
import { konumYazisi, tarihYaz } from "@/lib/yardimcilar";
import { KURUM_TIPI_ETIKET, SEVIYE_ETIKET } from "@/lib/seviye";
import type { Firsat } from "@/lib/tipler";

type Props = { params: Promise<{ id: string }> };

async function firsatGetir(id: string): Promise<Firsat | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("firsatlar").select("*").eq("id", id).maybeSingle();
  return data as Firsat | null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { id } = await params;
  const f = await firsatGetir(id);
  if (!f) return { title: "Fırsat bulunamadı" };
  const aciklama = [f.kurum, f.son_basvuru_tarihi ? `Son başvuru: ${tarihYaz(f.son_basvuru_tarihi)}` : null, f.aciklama].filter(Boolean).join(" · ").slice(0, 200);
  return { title: f.baslik, description: aciklama, openGraph: { title: f.baslik, description: aciklama, type: "article", siteName: "Fırsat Radarı" } };
}

/** Bilgisi olmayan satır gösterilmez (sayfada "Belirsiz" kalabalığı olmasın). */
function Bilgi({ ad, deger }: { ad: string; deger: string | null }) {
  if (!deger) return null;
  return (
    <li className="flex justify-between gap-4 px-4 py-3 text-[15px]">
      <span className="shrink-0 text-[var(--ikincil)]">{ad}</span>
      <span className="text-right font-medium">{deger}</span>
    </li>
  );
}

function GeriDugmesi() {
  return (
    <Link href="/firsatlar" aria-label="Fırsatlara dön" className="cam flex size-11 items-center justify-center rounded-full transition-transform active:scale-90">
      <ChevronLeft className="size-[22px]" />
    </Link>
  );
}

async function Detay({ params }: Props) {
  await connection(); // Kalan gün ve başvuru durumu bugünün tarihine bağlı: her istekte hesaplansın
  const { id } = await params;
  const f = await firsatGetir(id);
  if (!f) notFound();
  const profil = await profilGetir();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  let kayitliMi = false;
  if (user) {
    const { data } = await supabase.from("kaydedilenler").select("firsat_id").eq("ogrenci_id", user.id).eq("firsat_id", f.id).maybeSingle();
    kayitliMi = !!data;
  }
  const siniflar = f.uygun_siniflar.length ? f.uygun_siniflar.map((n) => `${n}.`).join(", ").replace(/, ([^,]*)$/, " ve $1") + " sınıf" : "Herkes";
  const dil = !f.dil_sarti_dil ? "Yok" : `${f.dil_sarti_dil} (seviye: ${f.dil_sarti_seviye ?? "Belirsiz"})`;
  const konum = konumYazisi(f);

  return (
    <>
      <div className="flex items-center justify-between">
        <GeriDugmesi />
        <KaydetButonu firsatId={f.id} kayitliMi={kayitliMi} gorunum="cam" baslik={f.baslik} />
      </div>

      <div className="mt-5">
        <TurEtiketi tur={f.tur} />
        <h1 className="mt-1.5 text-[26px] leading-tight font-bold tracking-tight md:text-[34px]">{f.baslik}</h1>
        {f.kurum && <p className="mt-1 text-[15px] text-[var(--ikincil)]">{f.kurum}</p>}
      </div>

      <DetayEylemleri firsat={f} />
      <SonTarihKutusu firsat={f} />
      <UygunlukKutusu firsat={f} profil={profil} uye={!!user && !user.is_anonymous} />
      <YzOzetKutusu firsat={f} />

      {f.aciklama && (
        <section className="mt-7">
          <h2 className="mb-2 text-lg font-semibold tracking-tight">Açıklama</h2>
          <p className="leading-relaxed text-slate-700">{f.aciklama}</p>
        </section>
      )}

      <section className="mt-7">
        <h2 className="mb-3 text-lg font-semibold tracking-tight">Bilgiler</h2>
        <ul className="cam divide-y divide-slate-900/5 overflow-hidden rounded-[20px]">
          <Bilgi ad="Konum" deger={konum.includes("elirsiz") ? null : konum} />
          <Bilgi ad="Yer" deger={f.yer} />
          {!!f.seviyeler?.length && <Bilgi ad="Öğrenim seviyesi" deger={f.seviyeler.map((s) => SEVIYE_ETIKET[s]).join(", ")} />}
          {(f.tur === "kadro" || f.tur === "yukseklisans") && <Bilgi ad="Sınav şartı" deger={f.sinav_sarti ?? null} />}
          {f.kurum_tipi && <Bilgi ad="Kurum tipi" deger={KURUM_TIPI_ETIKET[f.kurum_tipi]} />}
          <Bilgi ad="Uygun bölümler" deger={f.uygun_bolumler.length ? f.uygun_bolumler.join(", ") : "Herkes"} />
          <Bilgi ad="Uygun sınıflar" deger={siniflar} />
          <Bilgi ad="Okul" deger={f.universite === "tumu" ? "Tüm üniversiteler" : f.universite} />
          <Bilgi ad="Dil şartı" deger={dil} />
        </ul>
      </section>

      <p className="mt-5 text-xs text-[var(--soluk)]">
        {[f.kaynak_id && `Kaynak: ${f.kaynak_id}`, f.son_kontrol_tarihi && `Son kontrol: ${tarihYaz(f.son_kontrol_tarihi)}`].filter(Boolean).join(" · ")}
      </p>

      <div className="cam-bar fixed inset-x-0 bottom-0 z-30 border-t border-white/70 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))] md:static md:mt-8 md:rounded-[20px] md:border md:p-3 md:shadow-[0_10px_30px_-14px_rgba(15,23,42,0.3)]">
        <div className="mx-auto flex max-w-[760px] gap-3">
          <a href={f.detay_linki} target="_blank" rel="noopener noreferrer"
            className="cam flex h-12 flex-1 items-center justify-center rounded-[14px] font-semibold transition-transform active:scale-[0.98]">Detaylar</a>
          {f.basvuru_linki ? (
            <a href={f.basvuru_linki} target="_blank" rel="noopener noreferrer"
              className="btn-vurgu flex h-12 flex-[1.6] items-center justify-center gap-1.5 rounded-[14px] font-semibold">
              Başvuruya git<ArrowUpRight className="size-4" aria-hidden />
            </a>
          ) : (
            <span className="belirsiz flex h-12 flex-[1.6] items-center justify-center rounded-[14px] border border-dashed border-slate-300 text-sm">Başvuru adresi: Belirsiz</span>
          )}
        </div>
      </div>
    </>
  );
}

export default function FirsatSayfasi(props: Props) {
  return (
    <main className="ileri-gir mx-auto max-w-[760px] pb-24 md:pb-0">
      <Suspense fallback={<div className="flex items-center justify-between"><GeriDugmesi /></div>}>
        <Detay params={props.params} />
      </Suspense>
    </main>
  );
}
