import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const UYE_SAYFALARI = ["/bugun", "/kaydettiklerim", "/profil", "/baslangic"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );
  // Oturumu yeniler. Arka plandaki anonim oturum "giriş yapılmış" sayılmaz.
  const { data } = await supabase.auth.getClaims();
  const uye = !!data?.claims && data.claims.is_anonymous !== true;
  const yol = request.nextUrl.pathname;
  if (uye) {
    // Giriş yapmış biri kayıt/giriş sayfasına gelirse ana sayfasına döner (yanlışlıkla e-postası değişmesin)
    if (yol === "/kayit" || yol === "/giris") {
      const yanit = NextResponse.redirect(new URL("/", request.url));
      response.cookies.getAll().forEach((c) => yanit.cookies.set(c));
      return yanit;
    }
    return response;
  }

  const cerezleriTasi = (yanit: NextResponse) => {
    response.cookies.getAll().forEach((c) => yanit.cookies.set(c));
    return yanit;
  };
  // Giriş yapmamış herkes ana adreste tanıtımı görür; fırsatlar /firsatlar adresinde herkese açık
  if (yol === "/") return cerezleriTasi(NextResponse.rewrite(new URL("/tanitim.html", request.url)));
  // Profil formu, Sana özel ve Kaydettiklerim misafire de açık (giriş sayfasına atılmaz): misafir bilgilerini girer,
  // kendine uyanları görür ve fırsat kaydeder. Oturumu yoksa (ör. tanıtım sayfasından doğrudan geldiyse) profil kaydedilirken
  // anonim oturum açılır (kullaniciGarantile). Kayıt olunca kayıtlar ve profil hesaba taşınır (kayitlari_tasi).
  if (["/baslangic", "/bugun", "/kaydettiklerim"].some((s) => yol === s || yol.startsWith(s + "/"))) return response;
  // Hesaba bağlı sayfalar giriş ister
  if (UYE_SAYFALARI.some((s) => yol === s || yol.startsWith(s + "/"))) {
    const hedef = new URL(yol.startsWith("/baslangic") ? "/kayit" : "/giris", request.url);
    if (!yol.startsWith("/baslangic")) hedef.searchParams.set("sonra", yol);
    return cerezleriTasi(NextResponse.redirect(hedef));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
