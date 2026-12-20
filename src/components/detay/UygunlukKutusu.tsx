import Link from "next/link";
import { profilDoluMu, uygunlukOzeti, uygunlukSatirlari, type Durum } from "@/lib/uygunluk";
import type { Firsat, Profil } from "@/lib/tipler";
import { cn } from "@/lib/utils";

const SIMGE: Record<Durum, { s: string; renk: string; okunur: string }> = {
  uygun: { s: "✓", renk: "bg-emerald-600/10 text-[var(--yesil)]", okunur: "Uygun: " },
  uygun_degil: { s: "✗", renk: "bg-red-600/10 text-[var(--kirmizi)]", okunur: "Uygun değil: " },
  sart_yok: { s: "–", renk: "bg-slate-900/5 text-[var(--soluk)]", okunur: "" },
  bilinmiyor: { s: "?", renk: "bg-amber-500/15 text-[var(--turuncu)]", okunur: "Bilinmiyor: " },
};

const OZET = {
  uygun: { metin: "Sana uygun görünüyor", renk: "text-[var(--yesil)]" },
  kontrol: { metin: "Bazı şartları kontrol et", renk: "text-[var(--turuncu)]" },
  uygun_degil: { metin: "Bazı şartları karşılamıyorsun", renk: "text-[var(--kirmizi)]" },
};

export function UygunlukKutusu({ firsat, profil, uye = true }: { firsat: Firsat; profil: Profil | null; uye?: boolean }) {
  if (!profilDoluMu(profil)) {
    return (
      <section className="mt-7">
        <h2 className="mb-3 text-lg font-semibold tracking-tight">Uygunluk</h2>
        <div className="cam rounded-[20px] p-5">
          {uye ? (
            <>
              <p className="text-[15px]">Bu fırsata uygun olup olmadığını görmek için profilini doldur.</p>
              <Link href="/baslangic" className="btn-vurgu mt-3 inline-flex h-10 items-center rounded-[12px] px-4 text-sm font-semibold">Profilini doldur</Link>
            </>
          ) : (
            <>
              <p className="text-[15px]">Kayıt ol, şartları senin bilgilerinle kontrol edelim.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href="/kayit" className="btn-vurgu inline-flex h-10 items-center rounded-[12px] px-4 text-sm font-semibold">Kayıt ol</Link>
                <Link href="/giris" className="cip h-10">Oturum aç</Link>
              </div>
            </>
          )}
        </div>
      </section>
    );
  }
  const satirlar = uygunlukSatirlari(firsat, profil);
  const ozet = uygunlukOzeti(firsat, profil)!;
  const profilEksik = satirlar.some((s) => s.durum === "bilinmiyor" && s.metin.includes("profilinde"));
  return (
    <section className="mt-7">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Uygunluk</h2>
        <span className={cn("text-right text-[13px] font-semibold", OZET[ozet].renk)}>{OZET[ozet].metin}</span>
      </div>
      <ul className="cam divide-y divide-slate-900/5 overflow-hidden rounded-[20px]">
        {satirlar.map((s) => (
          <li key={s.anahtar} className="flex items-center gap-3 px-4 py-3 text-[15px]">
            <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold", SIMGE[s.durum].renk)} aria-hidden>{SIMGE[s.durum].s}</span>
            <span><span className="sr-only">{SIMGE[s.durum].okunur}</span>{s.metin}</span>
          </li>
        ))}
      </ul>
      {profilEksik && (
        <p className="mt-2 text-sm text-[var(--ikincil)]">
          Eksik bilgileri <Link href="/profil" className="font-semibold text-[var(--vurgu)]">profiline ekle</Link>, sonucu kesinleştirelim.
        </p>
      )}
    </section>
  );
}
