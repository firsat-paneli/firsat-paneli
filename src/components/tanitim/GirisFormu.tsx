"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const YIL = 60 * 60 * 24 * 365;

function cerez(ad: string) {
  document.cookie = `${ad}=1; path=/; max-age=${YIL}`;
}

export function GirisFormu() {
  const router = useRouter();
  const [eposta, setEposta] = useState("");
  const [sifre, setSifre] = useState("");
  const [goster, setGoster] = useState(false);
  const [hatirla, setHatirla] = useState(true);
  const [mesaj, setMesaj] = useState<{ tur: "hata" | "bilgi"; metin: string } | null>(null);
  const [bekliyor, setBekliyor] = useState<null | "sifre" | "baglanti">(null);

  async function girisYap(e: React.FormEvent) {
    e.preventDefault();
    if (!eposta || !sifre) return setMesaj({ tur: "hata", metin: "E-posta ve şifreni yaz." });
    setBekliyor("sifre");
    setMesaj(null);
    const { error } = await createClient().auth.signInWithPassword({ email: eposta, password: sifre });
    setBekliyor(null);
    if (error) return setMesaj({ tur: "hata", metin: "E-posta veya şifre hatalı." });
    if (hatirla) cerez("tanitim_goruldu");
    router.push("/");
    router.refresh();
  }

  async function baglantiGonder(sifremi = false) {
    if (!eposta) return setMesaj({ tur: "hata", metin: "Önce e-posta adresini yaz." });
    setBekliyor("baglanti");
    setMesaj(null);
    const supabase = createClient();
    const yonlendir = `${location.origin}/auth/callback`;
    const { error } = sifremi
      ? await supabase.auth.resetPasswordForEmail(eposta, { redirectTo: yonlendir })
      : await supabase.auth.signInWithOtp({ email: eposta, options: { emailRedirectTo: yonlendir } });
    setBekliyor(null);
    if (error) return setMesaj({ tur: "hata", metin: "Bağlantı gönderilemedi, biraz sonra tekrar dene." });
    cerez("tanitim_goruldu");
    setMesaj({ tur: "bilgi", metin: "Bağlantı gönderildi. E-postanı kontrol et." });
  }

  function devamEt(e: React.MouseEvent) {
    e.preventDefault();
    cerez("tanitim_goruldu");
    cerez("profil_atlandi");
    router.push("/firsatlar");
  }

  function profilOlustur() {
    cerez("tanitim_goruldu");
  }

  const girdi = "h-[50px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-[15px] outline-none transition focus:border-[var(--vurgu)] focus:ring-4 focus:ring-[rgba(47,91,234,0.12)]";

  return (
    <>
      <form onSubmit={girisYap} className="flex flex-col gap-3.5" noValidate>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          E-posta
          <input type="email" value={eposta} onChange={(e) => setEposta(e.target.value)} placeholder="adin@universite.edu.tr" autoComplete="email" className={girdi} />
        </label>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between">
            <label htmlFor="g-sifre" className="text-sm font-semibold">Şifre</label>
            <button type="button" onClick={() => baglantiGonder(true)} className="text-[13px] font-semibold text-[var(--vurgu)]">Şifremi unuttum</button>
          </div>
          <div className="relative">
            <input id="g-sifre" type={goster ? "text" : "password"} value={sifre} onChange={(e) => setSifre(e.target.value)} placeholder="••••••••" autoComplete="current-password" className={`${girdi} pr-20`} />
            <button type="button" onClick={() => setGoster(!goster)} aria-pressed={goster} className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-[var(--ikincil)]">
              {goster ? "Gizle" : "Göster"}
            </button>
          </div>
        </div>
        <label className="flex min-h-10 items-center gap-2.5 text-sm">
          <input type="checkbox" checked={hatirla} onChange={(e) => setHatirla(e.target.checked)} className="size-[18px] accent-[var(--vurgu)]" />
          Beni hatırla
        </label>
        {mesaj && (
          <p role="status" className={`rounded-xl px-3.5 py-2.5 text-sm ${mesaj.tur === "hata" ? "bg-red-50 text-red-700" : "bg-blue-50 text-blue-800"}`}>{mesaj.metin}</p>
        )}
        <button type="submit" disabled={bekliyor === "sifre"} className="btn-vurgu h-[52px] w-full rounded-full font-semibold disabled:opacity-70">
          {bekliyor === "sifre" ? "Giriş yapılıyor…" : "Giriş yap"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-[13px] text-[var(--soluk)]">
        <span className="h-px flex-1 bg-slate-200" />veya<span className="h-px flex-1 bg-slate-200" />
      </div>

      <div className="flex flex-col gap-2.5">
        <button type="button" onClick={() => baglantiGonder()} disabled={bekliyor === "baglanti"} className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white text-[15px] font-semibold disabled:opacity-70">
          <Mail className="size-[18px]" aria-hidden />E-postama giriş bağlantısı gönder
        </button>
        <a href="/firsatlar" onClick={devamEt} className="flex h-11 items-center justify-center text-[15px] font-semibold text-[var(--ikincil)]">Hesap açmadan devam et</a>
      </div>

      <p className="mt-6 text-center text-[var(--ikincil)]">
        Yeni misin?{" "}
        <Link href="/baslangic" onClick={profilOlustur} className="font-bold text-[var(--metin)] underline">Profilini oluştur</Link>
      </p>
    </>
  );
}
