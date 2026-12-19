import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";
import { profilGetir } from "@/lib/profil";
import { ProfilFormu } from "@/components/profil/ProfilFormu";
import { HatirlatmaAyari } from "@/components/profil/HatirlatmaAyari";
import { VerilerimiSil } from "@/components/profil/VerilerimiSil";
import { HesapKutusu } from "@/components/profil/HesapKutusu";
import { TemaSecimi } from "@/components/profil/TemaSecimi";
import { Bolum } from "@/components/tasarim/Sayfa";

async function Icerik({ searchParams }: { searchParams: Promise<{ hesap?: string }> }) {
  const { hesap } = await searchParams;
  await connection(); // Supabase oturum kontrolü saat okur: her istekte çalışsın
  const profil = await profilGetir();
  const { data: yonetici } = await (await createClient()).rpc("yonetici_mi"); // 05 SQL yoksa hata döner, null kalır
  const bas = profil?.ad?.trim()?.[0]?.toLocaleUpperCase("tr") ?? "?";
  const alt = profil ? [profil.universite, profil.bolum_adi || profil.bolum, profil.universite ? (profil.sinif ? `${profil.sinif}. sınıf` : profil.ogrenim_durumu === "lisans" || profil.ogrenim_durumu === "onlisans" ? "Hazırlık" : null) : null].filter(Boolean).join(" · ") : "";
  return (
    <>
      <header className="mb-6 flex items-center gap-4">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2F5BEA] to-[#6366F1] text-2xl font-bold text-white shadow-[0_8px_20px_-8px_rgba(47,91,234,0.6)]" aria-hidden>{bas}</span>
        <div className="min-w-0">
          <h1 className="text-[26px] leading-tight font-bold tracking-tight">{profil?.ad || "Profilin"}</h1>
          <p className="truncate text-[15px] text-[var(--ikincil)]">{alt || <span className="belirsiz">Henüz doldurulmadı</span>}</p>
        </div>
      </header>
      {yonetici && (
        <Link href="/yonetim" className="cam mb-5 flex items-center justify-between rounded-[16px] px-4 py-3 text-[15px] font-semibold">
          Yönetim paneli<span className="text-sm text-[var(--vurgu)]">Aç</span>
        </Link>
      )}
      <Bolum baslik="Hesap" className="mt-0">
        <div className="cam rounded-[20px] p-5">
          <HesapKutusu sonuc={hesap === "tamam" || hesap === "hata" ? hesap : undefined} />
        </div>
      </Bolum>
      <Bolum baslik="Profil bilgileri">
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

export default function ProfilSayfasi({ searchParams }: PageProps<"/profil">) {
  return (
    <main className="sayfa-gir mx-auto max-w-[760px]">
      <Suspense fallback={<div className="cam h-72 animate-pulse rounded-[20px]" aria-label="Yükleniyor" />}>
        <Icerik searchParams={searchParams as Promise<{ hesap?: string }>} />
      </Suspense>
      <Bolum baslik="Görünüm">
        <div className="cam rounded-[20px] p-4"><TemaSecimi /></div>
      </Bolum>
      <Bolum baslik="Gizlilik">
        <div className="cam overflow-hidden rounded-[20px]">
          <p className="p-4 text-sm text-[var(--ikincil)]">E-posta bağlamazsan hesabın anonimdir. Bilgilerin kimseyle paylaşılmaz; yalnızca sana uygun ilanları bulmak için kullanılır.</p>
          <div className="border-t border-slate-900/5"><VerilerimiSil /></div>
        </div>
      </Bolum>
    </main>
  );
}
