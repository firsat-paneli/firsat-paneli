"use client";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { kullaniciGarantile } from "@/lib/kullanici";
import { TASIMA, bekleyenTasimayiTamamla } from "@/components/profil/HesapKutusu";

/** Yalnızca site içi göreli adreslere dönülür. */
function guvenliAdres(a: string | null | undefined, yedek: string) {
  return a && a.startsWith("/") && !a.startsWith("//") ? a : yedek;
}

/**
 * Kayıt ol: bu tarayıcıdaki anonim hesabı e-postaya bağlar (kimlik aynı kalır, varsa kayıtlar korunur).
 * Oturum aç: e-postaya kod gönderir; bu tarayıcıdaki anonim kayıtlar girişten sonra hesaba taşınır.
 * Şifre yok: e-postadaki kod ya da bağlantı ile doğrulanır.
 */
export function HesapFormu({ mod, sonra }: { mod: "kayit" | "giris"; sonra?: string }) {
  const [eposta, setEposta] = useState("");
  const [kod, setKod] = useState("");
  const [gonderildi, setGonderildi] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  // Kayıttan sonra profil bilgileri istenir (atlanabilir); girişten sonra gelinen sayfaya dönülür
  const hedef = mod === "kayit" ? "/baslangic" : guvenliAdres(sonra, "/");

  async function gonder(e: React.FormEvent) {
    e.preventDefault();
    const adres = eposta.trim().toLocaleLowerCase("tr");
    if (!/^\S+@\S+\.\S+$/.test(adres)) { toast.error("Geçerli bir e-posta yaz"); return; }
    setBekliyor(true);
    try {
      await kullaniciGarantile();
      const supabase = createClient();
      // E-postadaki bağlantıya dokunulursa /auth/geri bu adrese yönlendirir
      document.cookie = `giris_sonrasi=${encodeURIComponent(hedef)}; path=/; max-age=3600; samesite=lax`;
      const donus = `${window.location.origin}/auth/geri`;
      let hata: string | null = null;
      if (mod === "kayit") {
        hata = (await supabase.auth.updateUser({ email: adres }, { emailRedirectTo: donus })).error?.message ?? null;
      } else {
        const { data } = await supabase.from("kayit_tasima").insert({}).select("kod").maybeSingle();
        try { if (data?.kod) localStorage.setItem(TASIMA, data.kod); } catch { /* yok say */ }
        hata = (await supabase.auth.signInWithOtp({ email: adres, options: { shouldCreateUser: false, emailRedirectTo: donus } })).error?.message ?? null;
      }
      if (hata) {
        toast.error(/already|registered|exists/i.test(hata) ? "Bu e-postayla zaten bir hesap var. Oturum aç'ı kullan."
          : /signups not allowed|not found/i.test(hata) ? "Bu e-postaya bağlı hesap bulunamadı. Önce kayıt ol."
          : "Gönderilemedi: " + hata);
        return;
      }
      setGonderildi(adres);
    } catch (h) {
      toast.error("Gönderilemedi: " + (h as Error).message);
    } finally {
      setBekliyor(false);
    }
  }

  async function dogrula(e: React.FormEvent) {
    e.preventDefault();
    if (!gonderildi) return;
    setBekliyor(true);
    const { error } = await createClient().auth.verifyOtp({ email: gonderildi, token: kod.trim(), type: mod === "kayit" ? "email_change" : "email" });
    if (error) { setBekliyor(false); toast.error("Kod doğrulanamadı: " + error.message); return; }
    if (mod === "giris") {
      const n = await bekleyenTasimayiTamamla();
      if (n > 0) toast.success(`Bu cihazdaki ${n} kayıt hesabına taşındı`);
    }
    document.cookie = "giris_sonrasi=; path=/; max-age=0";
    document.cookie = "tanitim_goruldu=1; path=/; max-age=31536000";
    toast.success(mod === "kayit" ? "Hesabın oluşturuldu" : "Giriş yapıldı");
    window.location.assign(hedef);
  }

  if (gonderildi) {
    return (
      <form onSubmit={dogrula} className="space-y-3">
        <p className="text-[15px]"><b>{gonderildi}</b> adresine bir kod gönderdik. Kodu buraya yaz ya da e-postadaki bağlantıya dokun.</p>
        <Input value={kod} onChange={(e) => setKod(e.target.value)} inputMode="numeric" autoComplete="one-time-code" placeholder="6 haneli kod" autoFocus
          aria-label="Doğrulama kodu" className="h-12 rounded-[14px] border-[var(--cizgi)] bg-white/70 text-center text-lg tracking-[0.3em]" />
        <button type="submit" disabled={bekliyor || kod.trim().length < 6} className="btn-vurgu h-12 w-full rounded-[14px] font-semibold disabled:opacity-60">
          {bekliyor ? "Doğrulanıyor…" : "Doğrula"}
        </button>
        <button type="button" onClick={() => { setGonderildi(null); setKod(""); }} className="h-11 w-full rounded-[14px] text-sm font-semibold text-[var(--ikincil)] hover:bg-slate-900/5">
          E-postayı değiştir
        </button>
      </form>
    );
  }

  const digerSonra = sonra ? `?sonra=${encodeURIComponent(sonra)}` : "";
  return (
    <form onSubmit={gonder} className="space-y-3">
      <label className="block text-sm font-semibold" htmlFor="eposta">E-posta</label>
      <Input id="eposta" type="email" value={eposta} onChange={(e) => setEposta(e.target.value)} autoComplete="email" autoFocus
        placeholder="ornek@ogr.universite.edu.tr" className="h-12 rounded-[14px] border-[var(--cizgi)] bg-white/70 text-[15px]" />
      <button type="submit" disabled={bekliyor} className="btn-vurgu h-12 w-full rounded-[14px] font-semibold disabled:opacity-60">
        {bekliyor ? "Gönderiliyor…" : mod === "kayit" ? "Kayıt ol" : "Giriş kodu gönder"}
      </button>
      <p className="pt-2 text-center text-sm text-[var(--ikincil)]">
        {mod === "kayit"
          ? <>Zaten hesabın var mı? <Link href={`/giris${digerSonra}`} className="font-semibold text-[var(--vurgu)]">Oturum aç</Link></>
          : <>Hesabın yok mu? <Link href={`/kayit${digerSonra}`} className="font-semibold text-[var(--vurgu)]">Kayıt ol</Link></>}
      </p>
      <p className="text-center text-sm">
        <Link href="/firsatlar" className="text-[var(--ikincil)] hover:text-[var(--metin)]">Giriş yapmadan fırsatlara göz at →</Link>
      </p>
    </form>
  );
}
