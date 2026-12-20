"use client";
import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { kullaniciGarantile } from "@/lib/kullanici";
import { TASIMA, bekleyenTasimayiTamamla } from "@/components/profil/HesapKutusu";

const EN_AZ = 6;

/** Yalnızca site içi göreli adreslere dönülür. */
function guvenliAdres(a: string | null | undefined, yedek: string) {
  return a && a.startsWith("/") && !a.startsWith("//") ? a : yedek;
}

function hataMetni(m: string) {
  if (/already|registered|exists/i.test(m)) return "Bu e-postayla zaten bir hesap var. Oturum aç'ı kullan.";
  if (/invalid login|invalid credentials/i.test(m)) return "E-posta ya da şifre yanlış.";
  if (/password/i.test(m) && /(short|weak|least|characters)/i.test(m)) return `Şifre en az ${EN_AZ} karakter olmalı.`;
  if (/rate|too many/i.test(m)) return "Çok fazla deneme yapıldı, biraz sonra tekrar dene.";
  return m;
}

/**
 * Kayıt ol: e-posta + şifre. Bu tarayıcıdaki anonim hesap e-postaya bağlanır (kimlik aynı kalır, varsa kayıtlar korunur).
 * Oturum aç: e-posta + şifre; bu tarayıcıdaki anonim kayıtlar girişten sonra hesaba taşınır.
 * E-postaya kod ya da bağlantı gönderilmez (Supabase'de "Confirm email" kapalı olmalı).
 */
export function HesapFormu({ mod, sonra }: { mod: "kayit" | "giris"; sonra?: string }) {
  const [eposta, setEposta] = useState("");
  const [sifre, setSifre] = useState("");
  const [goster, setGoster] = useState(false);
  const [bekliyor, setBekliyor] = useState(false);
  // Kayıttan sonra profil bilgileri istenir (atlanabilir); girişten sonra gelinen sayfaya dönülür
  const hedef = mod === "kayit" ? "/baslangic" : guvenliAdres(sonra, "/");

  async function gonder(e: React.FormEvent) {
    e.preventDefault();
    const adres = eposta.trim().toLocaleLowerCase("tr");
    if (!/^\S+@\S+\.\S+$/.test(adres)) { toast.error("Geçerli bir e-posta yaz"); return; }
    if (sifre.length < EN_AZ) { toast.error(`Şifre en az ${EN_AZ} karakter olmalı`); return; }
    setBekliyor(true);
    try {
      const supabase = createClient();
      if (mod === "kayit") {
        await kullaniciGarantile();
        const { data, error } = await supabase.auth.updateUser({ email: adres });
        if (error) throw error;
        if (data.user?.email !== adres) {
          // Supabase e-posta onayı istiyor: kod göndermeden ilerleyemeyiz
          throw new Error("Kayıt şu an tamamlanamıyor (e-posta onayı açık). Lütfen site yöneticisine bildir.");
        }
        const { error: sifreHata } = await supabase.auth.updateUser({ password: sifre });
        if (sifreHata) throw sifreHata;
        // Oturum anahtarı yenilensin: artık anonim değil (sunucu tarafı da üye olarak görsün)
        await supabase.auth.refreshSession();
        toast.success("Hesabın oluşturuldu");
      } else {
        // Bu tarayıcıdaki giriş yapılmadan yapılmış kayıtlar girişten sonra hesaba taşınsın
        const { data: oturum } = await supabase.auth.getSession();
        if (oturum.session?.user.is_anonymous) {
          const { data } = await supabase.from("kayit_tasima").insert({}).select("kod").maybeSingle();
          try { if (data?.kod) localStorage.setItem(TASIMA, data.kod); } catch { /* yok say */ }
        }
        const { error } = await supabase.auth.signInWithPassword({ email: adres, password: sifre });
        if (error) throw error;
        const n = await bekleyenTasimayiTamamla();
        if (n > 0) toast.success(`Bu cihazdaki ${n} kayıt hesabına taşındı`);
        toast.success("Giriş yapıldı");
      }
      document.cookie = "tanitim_goruldu=1; path=/; max-age=31536000";
      window.location.assign(hedef);
    } catch (h) {
      toast.error(hataMetni((h as Error).message));
      setBekliyor(false);
    }
  }

  const digerSonra = sonra ? `?sonra=${encodeURIComponent(sonra)}` : "";
  return (
    <form onSubmit={gonder} className="space-y-3">
      <label className="block text-sm font-semibold" htmlFor="eposta">E-posta</label>
      <Input id="eposta" type="email" value={eposta} onChange={(e) => setEposta(e.target.value)} autoComplete="email" autoFocus required
        placeholder="ornek@ogr.universite.edu.tr" className="h-12 rounded-[14px] border-[var(--cizgi)] bg-white/70 text-[15px]" />
      <label className="block pt-1 text-sm font-semibold" htmlFor="sifre">Şifre</label>
      <div className="relative">
        <Input id="sifre" type={goster ? "text" : "password"} value={sifre} onChange={(e) => setSifre(e.target.value)} required minLength={EN_AZ}
          autoComplete={mod === "kayit" ? "new-password" : "current-password"} placeholder={mod === "kayit" ? `En az ${EN_AZ} karakter` : "Şifren"}
          className="h-12 rounded-[14px] border-[var(--cizgi)] bg-white/70 pr-12 text-[15px]" />
        <button type="button" onClick={() => setGoster(!goster)} aria-label={goster ? "Şifreyi gizle" : "Şifreyi göster"}
          className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-[var(--soluk)] hover:bg-slate-900/5">
          {goster ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
        </button>
      </div>
      <button type="submit" disabled={bekliyor} className="btn-vurgu !mt-5 h-12 w-full rounded-[14px] font-semibold disabled:opacity-60">
        {bekliyor ? "Bekle…" : mod === "kayit" ? "Kayıt ol" : "Oturum aç"}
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
