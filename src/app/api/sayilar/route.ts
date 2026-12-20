// Tanıtım sayfasındaki "açık ilan" sayıları: türe göre, son tarihi geçmemiş ilanlar.
import { createClient } from "@supabase/supabase-js";

export async function GET() {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  const bugun = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
  const { data, error } = await supabase.from("firsatlar").select("tur").or(`son_basvuru_tarihi.is.null,son_basvuru_tarihi.gte.${bugun}`);
  if (error) return Response.json({ hata: error.message }, { status: 500 });
  const turler: Record<string, number> = {};
  for (const { tur } of data ?? []) turler[tur] = (turler[tur] ?? 0) + 1;
  return Response.json({ toplam: data?.length ?? 0, turler }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } });
}
