import { createClient } from "@/lib/supabase/server";
// Toplayıcının kullandığı aynı istem ve doğrulama: model yalnızca metinde yazanı doldurur, çıktı süzülür.
import { yzAcik, yzIleAyristir } from "../../../../scripts/topla/yz.mjs";

// İlan öner formundaki "YZ ile doldur" düğmesi: yapıştırılan ilan metninden form alanlarını çıkarır.
// Anahtar (DEEPSEEK_API_KEY) yalnızca sunucuda okunur; tarayıcıya gitmez.

const DAKIKA = 10;
const SINIR = 8; // kullanıcı başına 10 dakikada en fazla 8 istek (bakiye korunsun)
const istekler = new Map<string, number[]>();

function sinirAsildi(anahtar: string) {
  const simdi = Date.now();
  const son = (istekler.get(anahtar) ?? []).filter((t) => simdi - t < DAKIKA * 60_000);
  if (son.length >= SINIR) return true;
  istekler.set(anahtar, [...son, simdi]);
  return false;
}

export async function POST(request: Request) {
  if (!yzAcik()) return Response.json({ hata: "Yapay zekâ şu an kapalı; formu elle doldurabilirsin." }, { status: 503 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ hata: "Oturum bulunamadı; sayfayı yenileyip tekrar dene." }, { status: 401 });
  if (sinirAsildi(user.id)) return Response.json({ hata: `Çok sık denendi; ${DAKIKA} dakika sonra tekrar dene.` }, { status: 429 });

  let govde: { metin?: unknown; link?: unknown };
  try {
    govde = await request.json();
  } catch {
    return Response.json({ hata: "Geçersiz istek" }, { status: 400 });
  }
  const metin = typeof govde.metin === "string" ? govde.metin.trim().slice(0, 8000) : "";
  if (metin.length < 40) return Response.json({ hata: "İlan metni çok kısa; duyurunun tamamını yapıştır." }, { status: 400 });
  const link = typeof govde.link === "string" && /^https?:\/\/\S+$/.test(govde.link.trim()) ? govde.link.trim() : null;

  try {
    const yz = await yzIleAyristir({
      baslik: "(başlığı metinden çıkar)",
      metin,
      yayin: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date()),
      baglantilar: link ? [{ metin: "İlan bağlantısı", url: link }] : [],
      kaynakAd: "kullanıcı önerisi",
      universite: null,
    });
    return Response.json({
      ilgili: yz.ilgili,
      guven: yz.guven,
      baslik: yz.baslik,
      tur: yz.tur,
      aciklama: yz.aciklama,
      son_basvuru_tarihi: yz.son_basvuru_tarihi,
      etkinlik_tarihi: yz.etkinlik_tarihi,
      yer: yz.yer,
      sehir: yz.sehir,
      online: yz.online,
    });
  } catch (err) {
    console.error("yz-oner:", err instanceof Error ? err.message : err);
    return Response.json({ hata: "Yapay zekâ yanıt vermedi; formu elle doldurabilirsin." }, { status: 502 });
  }
}
