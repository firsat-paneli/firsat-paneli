import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/**
 * E-postadaki bağlantının döndüğü adres: hesabı e-postaya bağlama onayı ve başka cihazdan giriş.
 * PKCE kodu (?code=) ya da token_hash (?token_hash=&type=) kabul edilir.
 */
export async function GET(istek: NextRequest) {
  const { searchParams, origin } = istek.nextUrl;
  const kod = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const tur = searchParams.get("type") as EmailOtpType | null;
  const supabase = await createClient();

  let hata: string | null = null;
  if (kod) hata = (await supabase.auth.exchangeCodeForSession(kod)).error?.message ?? null;
  else if (tokenHash && tur) hata = (await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tur })).error?.message ?? null;
  else hata = searchParams.get("error_description") ?? "Bağlantı eksik";

  const hedef = new URL("/profil", origin);
  hedef.searchParams.set("hesap", hata ? "hata" : "tamam");
  const yanit = NextResponse.redirect(hedef);
  // Giriş yapılan hesap dolu profile sahipse başlangıç ekranı tekrar açılmasın
  if (!hata) yanit.cookies.set("tanitim_goruldu", "1", { path: "/", maxAge: 31536000 });
  return yanit;
}
