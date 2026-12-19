import { Suspense } from "react";
import { connection } from "next/server";
import { profilGetir } from "@/lib/profil";
import { ProfilFormu } from "@/components/profil/ProfilFormu";
import { HatirlatmaAyari } from "@/components/profil/HatirlatmaAyari";
import { VerilerimiSil } from "@/components/profil/VerilerimiSil";
import { Bolum } from "@/components/tasarim/Sayfa";

async function Icerik() {
  await connection(); // Supabase oturum kontrolü saat okur: her istekte çalışsın
  const profil = await profilGetir();
  const bas = profil?.ad?.trim()?.[0]?.toLocaleUpperCase("tr") ?? "?";
  const alt = profil ? [profil.universite, profil.bolum, profil.sinif ? `${profil.sinif}. sınıf` : null].filter(Boolean).join(" · ") : "";
  return (
    <>
      <header className="mb-6 flex items-center gap-4">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2F5BEA] to-[#6366F1] text-2xl font-bold text-white shadow-[0_8px_20px_-8px_rgba(47,91,234,0.6)]" aria-hidden>{bas}</span>
        <div className="min-w-0">
          <h1 className="text-[26px] leading-tight font-bold tracking-tight">{profil?.ad || "Profilin"}</h1>
          <p className="truncate text-[15px] text-[var(--ikincil)]">{alt || <span className="belirsiz">Henüz doldurulmadı</span>}</p>
        </div>
      </header>
      <Bolum baslik="Profil bilgileri" className="mt-0">
        <ProfilFormu baslangic={profil} mod="duzenle" />
      </Bolum>
      <Bolum baslik="Hatırlatmalar">
        <div className="cam rounded-[20px] p-5">
          <HatirlatmaAyari tercih={profil?.hatirlatma_tercihi ?? "tarayici"} />
        </div>
      </Bolum>
    </>
  );
}

export default function ProfilSayfasi() {
  return (
    <main className="sayfa-gir mx-auto max-w-[760px]">
      <Suspense fallback={<div className="cam h-72 animate-pulse rounded-[20px]" aria-label="Yükleniyor" />}>
        <Icerik />
      </Suspense>
      <Bolum baslik="Gizlilik">
        <div className="cam overflow-hidden rounded-[20px]">
          <p className="p-4 text-sm text-[var(--ikincil)]">Profil bilgilerin yalnızca sana uygun fırsatları göstermek için kullanılır ve başkasıyla paylaşılmaz. Hesabın anonimdir; e-posta veya telefon istenmez.</p>
          <div className="border-t border-slate-900/5"><VerilerimiSil /></div>
        </div>
      </Bolum>
      <p className="mt-8 text-center text-xs text-[var(--soluk)]">Fırsat Radarı (geçici ad) · sürüm 0.1 · Hackathon projesi</p>
    </main>
  );
}
