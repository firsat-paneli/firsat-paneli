import { Sparkles } from "lucide-react";
import type { Firsat } from "@/lib/tipler";

/** Şartları yapay zekâyla ilan metninden çıkarılmış ilanlarda küçük "YZ" etiketi. */
export function YzRozeti({ firsat }: { firsat: Pick<Firsat, "yz_islendi"> }) {
  if (!firsat.yz_islendi) return null;
  return (
    <span title="Şartlar ve tarihler ilan metninden yapay zekâyla çıkarıldı"
      className="relative z-[1] inline-flex shrink-0 items-center gap-0.5 rounded-full bg-violet-600/10 px-1.5 py-px text-[10px] font-bold tracking-wide text-violet-700 dark:text-violet-300">
      <Sparkles className="size-2.5" aria-hidden />YZ
    </span>
  );
}

/** Detay sayfasında yapay zekâ özeti ve "kaynaktan kontrol et" notu. */
export function YzOzetKutusu({ firsat }: { firsat: Pick<Firsat, "yz_islendi" | "yz_ozet" | "yz_guven"> }) {
  if (!firsat.yz_islendi || !firsat.yz_ozet) return null;
  const dusuk = firsat.yz_guven === "dusuk";
  return (
    <section className="cam mt-7 rounded-[20px] p-4">
      <h2 className="mb-1.5 flex items-center gap-1.5 text-[15px] font-semibold tracking-tight">
        <Sparkles className="size-4 text-violet-600" aria-hidden />Yapay zekâ özeti
      </h2>
      <p className="leading-relaxed">{firsat.yz_ozet}</p>
      <p className={dusuk ? "mt-2 text-sm font-medium text-[var(--turuncu)]" : "mt-2 text-[13px] text-[var(--soluk)]"}>
        {dusuk
          ? "İlan metni kısa ya da belirsiz; şartları ve tarihleri mutlaka kaynaktan kontrol et."
          : "Şartlar ve tarihler ilan metninden yapay zekâyla çıkarıldı; başvurmadan önce kaynaktan kontrol et."}
      </p>
    </section>
  );
}
