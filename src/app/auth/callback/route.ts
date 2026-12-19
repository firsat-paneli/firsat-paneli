import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// E-postadaki giriş bağlantısı buraya döner: kodu oturuma çevirip ana sayfaya yollar.
export async function GET(istek: NextRequest) {
  const { searchParams, origin } = new URL(istek.url);
  const kod = searchParams.get("code");
  if (kod) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(kod);
    if (!error) return NextResponse.redirect(`${origin}/`);
  }
  return NextResponse.redirect(`${origin}/tanitim?hata=baglanti`);
}
