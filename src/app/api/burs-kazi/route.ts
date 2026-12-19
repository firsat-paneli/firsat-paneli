// Günlük burs toplayıcı. Vercel Schedules her sabah 07:00'de (İstanbul) bu adresi GET ile çağırır (vercel.json).
// Vercel, CRON_SECRET ortam değişkeni tanımlıysa isteğe "Authorization: Bearer <CRON_SECRET>" ekler; başka kimse tetikleyemez.
//   GET /api/burs-kazi          -> topla ve firsatlar tablosuna yaz
//   GET /api/burs-kazi?kuru=1   -> topla, yazmadan sonucu göster (yine CRON_SECRET gerekir)
import type { NextRequest } from "next/server";
import { bugunIstanbul } from "@/lib/burs/ayristir";
import { burslariTopla } from "@/lib/burs/topla";
import { kaydet, mevcutBursooAdresleri, yoneticiIstemcisi } from "@/lib/burs/kaydet";

// İlk çalışmada bursoo'dan 40 profil, istekler arası 2 sn: yaklaşık 1,5 dakika. Hobby planında üst sınır 300 sn.
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  const sir = process.env.CRON_SECRET;
  if (!sir) return Response.json({ hata: "CRON_SECRET tanımlı değil" }, { status: 500 });
  if (request.headers.get("authorization") !== `Bearer ${sir}`) return Response.json({ hata: "yetkisiz" }, { status: 401 });

  const kuru = request.nextUrl.searchParams.get("kuru") === "1";
  const sb = yoneticiIstemcisi();
  if (!kuru && !sb) return Response.json({ hata: "NEXT_PUBLIC_SUPABASE_URL veya SUPABASE_SERVICE_ROLE_KEY tanımlı değil" }, { status: 500 });

  const bugun = bugunIstanbul();
  try {
    const mevcutBursoo = sb ? await mevcutBursooAdresleri(sb) : new Set<string>();
    const { satirlar, ozet } = await burslariTopla({ bugun, mevcutBursoo, bursooSinir: kuru ? 5 : 40 });
    const sonuc = kuru || !sb ? { yazilan: 0, atlanan: 0 } : await kaydet(sb, satirlar);
    console.log(`Burs toplayıcı ${bugun}: ${JSON.stringify(ozet)} · yazılan ${sonuc.yazilan}`);
    const hepsiHata = ozet.every((o) => o.hata);
    return Response.json(
      { tarih: bugun, kuru, ozet, ...sonuc, ...(kuru ? { satirlar } : {}) },
      { status: hepsiHata ? 502 : 200 },
    );
  } catch (e) {
    console.error("Burs toplayıcı hatası:", e);
    return Response.json({ tarih: bugun, hata: (e as Error).message }, { status: 500 });
  }
}
