"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

export const TASIMA = "kayit_tasima_kodu";

/** Giriş sonrası: bu cihazdaki anonim kayıtları yeni hesaba taşır (supabase/05). */
export async function bekleyenTasimayiTamamla() {
  let kod: string | null = null;
  try { kod = localStorage.getItem(TASIMA); } catch { return 0; }
  if (!kod) return 0;
  const { data, error } = await createClient().rpc("kayitlari_tasi", { p_kod: kod });
  try { localStorage.removeItem(TASIMA); } catch { /* yok say */ }
  return error ? 0 : (data as number) ?? 0;
}

type Durum = { yukleniyor: true } | { yukleniyor: false; eposta: string | null; bekleyen: string | null };

/**
 * Anonim hesabı e-postaya bağlama ve başka cihazda giriş.
 * Bağlanan hesap aynı kalır (kimlik değişmez), böylece kayıtlar ve profil korunur.
 */
export function HesapKutusu({ sonuc }: { sonuc?: "tamam" | "hata" }) {
  const router = useRouter();
  const [durum, setDurum] = useState<Durum>({ yukleniyor: true });
  const [mod, setMod] = useState<"bagla" | "giris">("bagla");
  const [eposta, setEposta] = useState("");
  const [kod, setKod] = useState("");
  const [gonderildi, setGonderildi] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      const u = data.user;
      setDurum({ yukleniyor: false, eposta: u?.is_anonymous === false ? u.email ?? null : null, bekleyen: u?.new_email ?? null });
      if (u && u.is_anonymous === false) {
        bekleyenTasimayiTamamla().then((n) => { if (n > 0) { toast.success(`Bu cihazdaki ${n} kayıt hesabına taşındı`); router.refresh(); } });
      }
    });
  }, [router]);

  useEffect(() => {
    if (sonuc === "tamam") toast.success("E-posta doğrulandı");
    if (sonuc === "hata") toast.error("Bağlantı geçersiz ya da süresi dolmuş, tekrar dene");
  }, [sonuc]);

  const donus = () => `${window.location.origin}/auth/geri`;

  async function gonder(e: React.FormEvent) {
    e.preventDefault();
    const adres = eposta.trim().toLocaleLowerCase("tr");
    if (!/^\S+@\S+\.\S+$/.test(adres)) { toast.error("Geçerli bir e-posta yaz"); return; }
    setBekliyor(true);
    const supabase = createClient();
    if (mod === "giris") {
      // Bu cihazdaki anonim kayıtlar girişten sonra taşınabilsin diye tek kullanımlık kod üret
      const { data } = await supabase.from("kayit_tasima").insert({}).select("kod").maybeSingle();
      try { if (data?.kod) localStorage.setItem(TASIMA, data.kod); } catch { /* yok say */ }
    }
    const { error } = mod === "bagla"
      ? await supabase.auth.updateUser({ email: adres }, { emailRedirectTo: donus() })
      : await supabase.auth.signInWithOtp({ email: adres, options: { shouldCreateUser: false, emailRedirectTo: donus() } });
    setBekliyor(false);
    if (error) {
      const m = error.message;
      toast.error(/already|registered|exists/i.test(m) ? "Bu e-posta başka bir hesaba bağlı. 'Giriş yap' sekmesini kullan."
        : /signups not allowed|not found/i.test(m) ? "Bu e-postaya bağlı hesap bulunamadı"
        : "Gönderilemedi: " + m);
      return;
    }
    setGonderildi(adres);
  }

  async function koduDogrula(e: React.FormEvent) {
    e.preventDefault();
    if (!gonderildi) return;
    setBekliyor(true);
    const { error } = await createClient().auth.verifyOtp({ email: gonderildi, token: kod.trim(), type: mod === "bagla" ? "email_change" : "email" });
    setBekliyor(false);
    if (error) { toast.error("Kod doğrulanamadı: " + error.message); return; }
    toast.success(mod === "bagla" ? "Hesabın e-postana bağlandı" : "Giriş yapıldı");
    if (mod === "giris") {
      const n = await bekleyenTasimayiTamamla();
      if (n > 0) toast.success(`Bu cihazdaki ${n} kayıt hesabına taşındı`);
    }
    setGonderildi(null);
    router.refresh();
    window.location.reload();
  }

  async function cikis() {
    await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  }

  if (durum.yukleniyor) return <div className="h-24 animate-pulse" aria-label="Yükleniyor" />;

  if (durum.eposta) {
    return (
      <div className="space-y-3">
        <p className="text-[15px]">Hesabın <b>{durum.eposta}</b> adresine bağlı. Kayıtların ve profilin bu e-postayla giriş yaptığın her cihazda görünür.</p>
        <button type="button" onClick={cikis} className="cip">Bu cihazda çıkış yap</button>
      </div>
    );
  }

  if (gonderildi) {
    return (
      <form onSubmit={koduDogrula} className="space-y-3">
        <p className="text-[15px]"><b>{gonderildi}</b> adresine bir bağlantı gönderdik. Bağlantıya dokun ya da e-postadaki kodu buraya yaz.</p>
        <Input value={kod} onChange={(e) => setKod(e.target.value)} inputMode="numeric" autoComplete="one-time-code" placeholder="6 haneli kod"
          aria-label="Doğrulama kodu" className="h-11 rounded-[12px] border-[var(--cizgi)] bg-white/70" />
        <div className="flex gap-2">
          <button type="submit" disabled={bekliyor || kod.trim().length < 6} className="btn-vurgu h-11 flex-1 rounded-[12px] font-semibold disabled:opacity-60">Doğrula</button>
          <button type="button" onClick={() => setGonderildi(null)} className="cip h-11">Geri</button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-3">
      <div className="segment" role="tablist" aria-label="Hesap">
        <button type="button" role="tab" aria-selected={mod === "bagla"} onClick={() => setMod("bagla")}>E-postana bağla</button>
        <button type="button" role="tab" aria-selected={mod === "giris"} onClick={() => setMod("giris")}>Giriş yap</button>
      </div>
      <p className="text-sm text-[var(--ikincil)]">
        {mod === "bagla"
          ? "Şu an hesabın yalnızca bu tarayıcıda. E-postana bağlarsan kayıtların telefonunda ve bilgisayarında aynı olur, tarayıcı verisi silinse de kaybolmaz ve e-postayla hatırlatma alabilirsin. Şifre yok; e-postana gelen bağlantıyla doğrularsın."
          : "Başka bir cihazda e-postana bağladığın hesaba geç. Bu cihazda şu ana kadar kaydettiklerin de o hesaba taşınır."}
      </p>
      {durum.bekleyen && mod === "bagla" && <p className="text-sm text-[var(--turuncu)]">{durum.bekleyen} için onay bekleniyor. E-postanı kontrol et.</p>}
      <form onSubmit={gonder} className="flex gap-2">
        <Input type="email" value={eposta} onChange={(e) => setEposta(e.target.value)} autoComplete="email" placeholder="ornek@ogr.universite.edu.tr"
          aria-label="E-posta" className="h-11 flex-1 rounded-[12px] border-[var(--cizgi)] bg-white/70" />
        <button type="submit" disabled={bekliyor} className="btn-vurgu h-11 shrink-0 rounded-[12px] px-4 font-semibold disabled:opacity-60">
          {bekliyor ? "Gönderiliyor…" : "Gönder"}
        </button>
      </form>
    </div>
  );
}
