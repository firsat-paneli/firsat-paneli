import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { FirsatKarti } from "@/components/akis/FirsatKarti";
import type { Firsat } from "@/lib/tipler";
import { Logo } from "@/components/tasarim/Logo";
import { TanitimButonlari } from "@/components/tanitim/TanitimButonlari";
import { Bell, CalendarClock, GraduationCap, Sparkles } from "lucide-react";

export const metadata: Metadata = { title: "Fırsat Radarı" };

const OZELLIKLER = [
  { ikon: Sparkles, baslik: "Tek akış", metin: "Burs, staj, Erasmus, yarışma ve hackathon ilanları bir arada." },
  { ikon: GraduationCap, baslik: "Sana göre", metin: "Okuluna, bölümüne ve sınıfına uyan ilanlar öne çıkar." },
  { ikon: CalendarClock, baslik: "Hep güncel", metin: "Türkiye'deki üniversitelerin ve hackathon sitelerinin duyuruları 6 saatte bir taranır." },
  { ikon: Bell, baslik: "Kaçırma", metin: "Kaydettiğin ilanların son tarihi yaklaşınca hatırlatılır." },
];

/** Gerçek veriden önizleme: ürünün ne gösterdiğini tek bakışta anlatır. */
async function Onizleme() {
  await connection();
  const bugun = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
  const supabase = await createClient();
  const [{ data }, { count }] = await Promise.all([
    supabase.from("firsatlar").select("*").gte("son_basvuru_tarihi", bugun).order("son_basvuru_tarihi").limit(2),
    supabase.from("firsatlar").select("id", { count: "exact", head: true }).or(`son_basvuru_tarihi.gte.${bugun},son_basvuru_tarihi.is.null`),
  ]);
  if (!data?.length) return null;
  return (
    <section className="mt-6" aria-label="Örnek ilanlar">
      <p className="kucuk-et mb-2">Şu an {count ?? data.length} açık fırsat · örnek</p>
      <div className="pointer-events-none grid grid-cols-2 gap-3 select-none" aria-hidden>
        {(data as Firsat[]).map((f, i) => <FirsatKarti key={f.id} firsat={f} sira={i} uyum={i === 0 ? "uygun" : null} kayitliMi={false} />)}
      </div>
    </section>
  );
}

export default function Tanitim() {
  return (
    <main className="sayfa-gir mx-auto max-w-[560px] md:-mt-12">
      <Logo href="/tanitim" />
      <h1 className="buyuk-baslik mt-8">Hiçbir fırsatı kaçırma</h1>
      <p className="mt-2 text-[15px] text-[var(--ikincil)]">Üniversite öğrencileri için fırsat radarı.</p>
      <ul className="mt-6 space-y-3">
        {OZELLIKLER.map(({ ikon: Ikon, baslik, metin }) => (
          <li key={baslik} className="cam flex items-start gap-3 rounded-[20px] p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-gradient-to-br from-[#2F5BEA] to-[#6366F1] text-white">
              <Ikon className="size-5" aria-hidden />
            </span>
            <div>
              <div className="font-semibold">{baslik}</div>
              <div className="text-sm text-[var(--ikincil)]">{metin}</div>
            </div>
          </li>
        ))}
      </ul>
      <Suspense fallback={null}><Onizleme /></Suspense>
      <TanitimButonlari />
    </main>
  );
}
