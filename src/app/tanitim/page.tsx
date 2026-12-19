import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Award, BookOpen, Briefcase, GraduationCap, Landmark, Plane, Trophy, type LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SonTarihRozeti } from "@/components/SonTarihRozeti";
import { GirisFormu } from "@/components/tanitim/GirisFormu";
import { TUR_ETIKET, TUR_RENK } from "@/lib/yardimcilar";
import type { FirsatTuru } from "@/lib/tipler";

export const metadata: Metadata = { title: "Giriş · Fırsat Radarı" };

type Mini = { id: string; baslik: string; tur: FirsatTuru; son_basvuru_tarihi: string | null; etiket?: string };

const IKON: Partial<Record<FirsatTuru, LucideIcon>> = {
  burs: Award, kadro: Landmark, yukseklisans: GraduationCap, staj: Briefcase,
  erasmus: Plane, hackathon: Trophy, yarisma: Trophy, sinav: BookOpen,
};

function gunSonra(n: number) {
  const d = new Date(Date.now() + n * 864e5);
  return d.toISOString().slice(0, 10);
}

// Veritabanı boşsa sağ paneldeki örnek kartlar
const ORNEK: Mini[] = [
  { id: "o1", tur: "kadro", baslik: "Araştırma görevlisi alım ilanı: Bilgisayar Mühendisliği", son_basvuru_tarihi: null, etiket: "16 gün kaldı" },
  { id: "o2", tur: "burs", baslik: "Lisans öğrenci bursu 2026–2027", son_basvuru_tarihi: null, etiket: "12 gün kaldı" },
  { id: "o3", tur: "yukseklisans", baslik: "2026–2027 Bahar dönemi yüksek lisans başvuruları", son_basvuru_tarihi: null, etiket: "27 gün kaldı" },
];

async function yaklasanlar(): Promise<Mini[]> {
  await connection();
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("firsatlar")
      .select("id, baslik, tur, son_basvuru_tarihi")
      .gte("son_basvuru_tarihi", gunSonra(3))
      .order("son_basvuru_tarihi")
      .limit(3);
    return data && data.length === 3 ? (data as Mini[]) : ORNEK;
  } catch {
    return ORNEK;
  }
}

function MiniKart({ f }: { f: Mini }) {
  const Ikon = IKON[f.tur] ?? Award;
  return (
    <div className="flex max-w-[440px] items-center gap-3 rounded-2xl bg-white px-4 py-3.5 text-[var(--metin)] shadow-[0_18px_40px_-24px_rgba(0,0,0,0.6)]">
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${TUR_RENK[f.tur]}`}><Ikon className="size-5" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <div className="text-xs text-[var(--soluk)]">{TUR_ETIKET[f.tur]}</div>
        <div className="line-clamp-2 font-semibold leading-snug">{f.baslik}</div>
      </div>
      {f.etiket ? <span className="kalan kalan-normal">{f.etiket}</span> : <SonTarihRozeti tarih={f.son_basvuru_tarihi} />}
    </div>
  );
}

const MOBIL_TURLER: FirsatTuru[] = ["burs", "kadro", "yukseklisans", "staj", "sinav"];
const TURLER = ["Burslar", "Akademik kadro", "Yüksek lisans", "Stajlar", "Erasmus", "Hackathonlar", "ALES · YDS", "Okul duyuruları"];

function MiniListe({ mini }: { mini: Mini[] }) {
  return (
    <div className="relative flex flex-col gap-3">
      {mini.map((f, i) => (
        <div key={f.id} style={{ marginLeft: i * 36 }}><MiniKart f={f} /></div>
      ))}
    </div>
  );
}

async function GercekMiniListe() {
  return <MiniListe mini={await yaklasanlar()} />;
}

export default function Tanitim() {
  return (
    <div className="fixed inset-0 z-50 flex flex-wrap overflow-y-auto bg-[#F8FAFC]">
      <main className="flex min-w-0 flex-[1_1_460px] flex-col px-5 py-6 md:px-10 md:py-8">
        <div className="inline-flex items-center gap-2 text-[19px] font-bold tracking-tight">
          <span className="grid size-8 place-items-center rounded-full bg-[var(--vurgu)] text-white">
            <span className="size-3 rounded-full border-2 border-white" aria-hidden />
          </span>
          <span>Fırsat <span className="text-[var(--vurgu)]">Radarı</span></span>
        </div>
        <div className="flex flex-1 items-center justify-center py-8 md:py-10">
          <div className="w-full max-w-[400px]">
            <div className="mb-4 flex flex-wrap gap-2 lg:hidden" aria-hidden>
              {MOBIL_TURLER.map((t) => (
                <span key={t} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${TUR_RENK[t]}`}>{TUR_ETIKET[t]}</span>
              ))}
            </div>
            <h1 className="mb-2.5 text-[32px] font-semibold leading-[1.1] tracking-[-0.025em] md:text-[40px]">
              Tekrar hoş geldin<span className="text-[var(--vurgu)]">.</span>
            </h1>
            <p className="mb-6 text-[15px] leading-relaxed text-[var(--ikincil)]">
              Burs, staj, hackathon ve sınav tarihlerini kaldığın yerden takip et.
            </p>
            <GirisFormu />
          </div>
        </div>
        <p className="text-xs text-[var(--soluk)]">© 2026 Fırsat Radarı · Hesabın anonim kalabilir; e-posta yalnızca giriş için kullanılır.</p>
      </main>

      <aside className="hidden min-w-0 flex-[1_1_520px] p-4 lg:block" aria-label="Fırsat Radarı ile neler takip edilir">
        <div className="relative flex h-full min-h-[560px] flex-col justify-between gap-9 overflow-hidden rounded-[28px] bg-[var(--metin)] px-12 py-14 text-[#F8FAFC]">
          <div className="pointer-events-none absolute -right-[120px] -top-[120px] size-[420px] rounded-full bg-[radial-gradient(circle,rgba(47,91,234,0.45)_0%,transparent_70%)]" />
          <div className="relative">
            <div className="mb-3.5 text-xs font-bold uppercase tracking-[0.08em] text-slate-400">Türkiye&apos;deki tüm üniversiteler</div>
            <h2 className="max-w-[520px] text-[44px] font-semibold leading-[1.08] tracking-[-0.025em]">
              Sıradaki fırsatın son tarihi geçmeden <em className="not-italic text-[#7C9CFF]">önünde.</em>
            </h2>
          </div>
          <Suspense fallback={<MiniListe mini={ORNEK} />}>
            <GercekMiniListe />
          </Suspense>
          <div className="relative flex flex-wrap gap-x-[18px] gap-y-2 text-sm text-slate-300">
            {TURLER.map((x) => <span key={x}>{x}</span>)}
          </div>
        </div>
      </aside>
    </div>
  );
}
