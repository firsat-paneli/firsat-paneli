"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { TASIMA } from "@/components/profil/HesapKutusu";

const EN_AZ = 6;

/** Yalnızca site içi göreli adreslere dönülür. */
function guvenliAdres(a: string | null | undefined, yedek: string) {
  return a && a.startsWith("/") && !a.startsWith("//") ? a : yedek;
}

function hataMetni(m: string) {
  if (/already|registered|exists/i.test(m)) return "Bu e-postayla zaten bir hesap var. Oturum aç'ı kullan.";
  if (/invalid login|invalid credentials/i.test(m)) return "E-posta ya da şifre yanlış.";
  if (/password/i.test(m) && /(short|weak|least|characters)/i.test(m)) return `Şifre en az ${EN_AZ} karakter olmalı.`;
  if (/rate|too many|security purposes/i.test(m)) return "Çok fazla deneme yapıldı, biraz sonra tekrar dene.";
  if (/provider is not enabled|unsupported provider/i.test(m)) return "Google ile giriş henüz açılmadı.";
  return m;
}

/**
 * Giriş yapmadan kaydedilen ilanlar hesaba geçildikten sonra taşınsın diye tek kullanımlık kod saklanır
 * (taşımayı AnonimGiris yapar). Hesaptan sonra dönülecek sayfa da çereze yazılır (/auth/geri okur).
 */
async function hesabaGecisHazirla(hedef: string) {
  document.cookie = `giris_sonrasi=${encodeURIComponent(hedef)}; path=/; max-age=3600; samesite=lax`;
  const supabase = createClient();
  const { data: oturum } = await supabase.auth.getSession();
  if (!oturum.session?.user.is_anonymous) return;
  const { data } = await supabase.from("kayit_tasima").insert({}).select("kod").maybeSingle();
  try { if (data?.kod) localStorage.setItem(TASIMA, data.kod); } catch { /* yok say */ }
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.94l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  );
}

/**
 * Kayıt ol: e-posta + şifre (e-postadaki doğrulama bağlantısıyla hesap açılır) ya da Google.
 * Oturum aç: e-posta + şifre ya da Google.
 */
export function HesapFormu({ mod, sonra, durum }: { mod: "kayit" | "giris"; sonra?: string; durum?: string }) {
  const [eposta, setEposta] = useState("");
  const [sifre, setSifre] = useState("");
  const [sifre2, setSifre2] = useState("");
  const [goster, setGoster] = useState(false);
  const [bekliyor, setBekliyor] = useState(false);
  const [gonderildi, setGonderildi] = useState<string | null>(null);
  const [dogrulanmadi, setDogrulanmadi] = useState(false);
  // Kayıttan sonra profil bilgileri istenir (atlanabilir); girişten sonra gelinen sayfaya dönülür
  const hedef = mod === "kayit" ? "/baslangic" : guvenliAdres(sonra, "/");
  const donus = () => `${window.location.origin}/auth/geri`;

  useEffect(() => {
    if (durum === "baglanti") toast.error("Bağlantı geçersiz ya da süresi dolmuş. E-postan doğrulandıysa giriş yapabilirsin.");
  }, [durum]);

  async function google() {
    setBekliyor(true);
    await hesabaGecisHazirla(hedef);
    const { error } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: donus() } });
    if (error) { toast.error(hataMetni(error.message)); setBekliyor(false); }
  }

  async function dogrulamaGonder(adres: string) {
    const { error } = await createClient().auth.resend({ type: "signup", email: adres, options: { emailRedirectTo: donus() } });
    if (error) toast.error(hataMetni(error.message));
    else toast.success("Doğrulama e-postası tekrar gönderildi");
  }

  async function gonder(e: React.FormEvent) {
    e.preventDefault();
    const adres = eposta.trim().toLocaleLowerCase("tr");
    if (!/^\S+@\S+\.\S+$/.test(adres)) { toast.error("Geçerli bir e-posta yaz"); return; }
    if (sifre.length < EN_AZ) { toast.error(`Şifre en az ${EN_AZ} karakter olmalı`); return; }
    if (mod === "kayit" && sifre !== sifre2) { toast.error("Şifreler aynı değil"); return; }
    setBekliyor(true);
    setDogrulanmadi(false);
    try {
      await hesabaGecisHazirla(hedef);
      const supabase = createClient();
      if (mod === "kayit") {
        const { data, error } = await supabase.auth.signUp({ email: adres, password: sifre, options: { emailRedirectTo: donus() } });
        if (error) throw error;
        // E-posta zaten kayıtlıysa Supabase hata vermez, kimliği boş döner
        if (data.user && data.user.identities?.length === 0) throw new Error("already registered");
        if (data.session) { window.location.assign(hedef); return; } // doğrulama kapalıysa hesap hemen açılır
        setGonderildi(adres);
        setBekliyor(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: adres, password: sifre });
        if (error) {
          if (/not confirmed/i.test(error.message)) { setDogrulanmadi(true); setBekliyor(false); return; }
          throw error;
        }
        document.cookie = "giris_sonrasi=; path=/; max-age=0";
        document.cookie = "tanitim_goruldu=1; path=/; max-age=31536000";
        window.location.assign(hedef);
      }
    } catch (h) {
      toast.error(hataMetni((h as Error).message));
      setBekliyor(false);
    }
  }

  if (gonderildi) {
    return (
      <div className="flex flex-col items-center text-center">
        <span className="mb-3 flex size-14 items-center justify-center rounded-[18px] bg-[#2F5BEA]/10 text-[var(--vurgu)]">
          <MailCheck className="size-6" strokeWidth={1.9} aria-hidden />
        </span>
        <h2 className="text-lg font-semibold tracking-tight">E-postanı doğrula</h2>
        <p className="mt-1 text-[15px] text-[var(--ikincil)]">
          <b className="text-[var(--metin)]">{gonderildi}</b> adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıkladığında hesabın açılır.
        </p>
        <p className="mt-3 text-sm text-[var(--soluk)]">Gelmediyse gereksiz (spam) klasörüne de bak.</p>
        <button type="button" onClick={() => dogrulamaGonder(gonderildi)} className="cip mt-4">Tekrar gönder</button>
        <button type="button" onClick={() => setGonderildi(null)} className="mt-2 text-sm font-semibold text-[var(--ikincil)] hover:text-[var(--metin)]">E-postayı değiştir</button>
      </div>
    );
  }

  const digerSonra = sonra ? `?sonra=${encodeURIComponent(sonra)}` : "";
  const sifreAlani = (id: string, deger: string, degistir: (v: string) => void, yer: string, tamamla: string) => (
    <div className="relative">
      <Input id={id} type={goster ? "text" : "password"} value={deger} onChange={(e) => degistir(e.target.value)} required minLength={EN_AZ}
        autoComplete={tamamla} placeholder={yer} className="h-12 rounded-[14px] border-[var(--cizgi)] bg-white/70 pr-12 text-[15px]" />
      <button type="button" onClick={() => setGoster(!goster)} aria-label={goster ? "Şifreyi gizle" : "Şifreyi göster"}
        className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-[var(--soluk)] hover:bg-slate-900/5">
        {goster ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      <button type="button" onClick={google} disabled={bekliyor}
        className="flex h-12 w-full items-center justify-center gap-3 rounded-[14px] border border-[var(--cizgi)] bg-white font-semibold text-[var(--metin)] transition-colors hover:bg-slate-50 disabled:opacity-60">
        <GoogleLogo />Google ile {mod === "kayit" ? "kayıt ol" : "giriş yap"}
      </button>
      <div className="flex items-center gap-3 text-sm text-[var(--soluk)]" aria-hidden>
        <span className="h-px flex-1 bg-slate-900/10" />ya da e-posta ile<span className="h-px flex-1 bg-slate-900/10" />
      </div>
      <form onSubmit={gonder} className="space-y-3">
        <label className="block text-sm font-semibold" htmlFor="eposta">E-posta</label>
        <Input id="eposta" type="email" value={eposta} onChange={(e) => setEposta(e.target.value)} autoComplete="email" required
          placeholder="ornek@ogr.universite.edu.tr" className="h-12 rounded-[14px] border-[var(--cizgi)] bg-white/70 text-[15px]" />
        <label className="block pt-1 text-sm font-semibold" htmlFor="sifre">Şifre</label>
        {sifreAlani("sifre", sifre, setSifre, mod === "kayit" ? `En az ${EN_AZ} karakter` : "Şifren", mod === "kayit" ? "new-password" : "current-password")}
        {mod === "kayit" && (
          <>
            <label className="block pt-1 text-sm font-semibold" htmlFor="sifre2">Şifre (tekrar)</label>
            {sifreAlani("sifre2", sifre2, setSifre2, "Şifreni tekrar yaz", "new-password")}
          </>
        )}
        {dogrulanmadi && (
          <div className="rounded-[14px] bg-amber-500/10 p-3 text-sm text-[var(--turuncu)]">
            E-postan henüz doğrulanmamış. Gelen kutundaki bağlantıya tıkla.{" "}
            <button type="button" onClick={() => dogrulamaGonder(eposta.trim().toLocaleLowerCase("tr"))} className="font-semibold underline">Tekrar gönder</button>
          </div>
        )}
        <button type="submit" disabled={bekliyor} className="btn-vurgu !mt-5 h-12 w-full rounded-[14px] font-semibold disabled:opacity-60">
          {bekliyor ? "Bekle…" : mod === "kayit" ? "Kayıt ol" : "Oturum aç"}
        </button>
      </form>
      <p className="text-center text-sm text-[var(--ikincil)]">
        {mod === "kayit"
          ? <>Zaten hesabın var mı? <Link href={`/giris${digerSonra}`} className="font-semibold text-[var(--vurgu)]">Oturum aç</Link></>
          : <>Hesabın yok mu? <Link href={`/kayit${digerSonra}`} className="font-semibold text-[var(--vurgu)]">Kayıt ol</Link></>}
      </p>
      <p className="text-center text-sm">
        <Link href="/firsatlar" className="text-[var(--ikincil)] hover:text-[var(--metin)]">Giriş yapmadan fırsatlara göz at →</Link>
      </p>
    </div>
  );
}
