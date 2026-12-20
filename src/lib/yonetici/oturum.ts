// Yönetici oturumu: tek ortak şifre (Vercel'de YONETICI_SIFRE). Şifre doğruysa imzalı, httpOnly bir çerez verilir.
// Çerez içeriği "bitis.imza"; imza = HMAC-SHA256(YONETICI_SIFRE, bitis). Şifre değişirse eski çerezler geçersiz olur.
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const CEREZ = "yonetici_oturum";
const SURE_SN = 60 * 60 * 12; // 12 saat

function sifre(): string | null {
  const s = process.env.YONETICI_SIFRE?.trim();
  return s ? s : null;
}

function imzala(bitis: string, anahtar: string) {
  return createHmac("sha256", anahtar).update(`yonetici:${bitis}`).digest("hex");
}

function esit(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function yoneticiAyarliMi() {
  return sifre() !== null;
}

/** Çerez değeri geçerli mi? (saf fonksiyon; test edilebilir) */
export function cerezGecerli(deger: string | undefined, anahtar: string | null, simdi = Date.now()) {
  if (!deger || !anahtar) return false;
  const [bitis, imza] = deger.split(".");
  if (!bitis || !imza || !/^\d+$/.test(bitis) || Number(bitis) < simdi) return false;
  return esit(imza, imzala(bitis, anahtar));
}

export function cerezUret(anahtar: string, simdi = Date.now()) {
  const bitis = String(simdi + SURE_SN * 1000);
  return `${bitis}.${imzala(bitis, anahtar)}`;
}

export async function yoneticiMi() {
  const deger = (await cookies()).get(CEREZ)?.value;
  return cerezGecerli(deger, sifre());
}

/** Şifre doğruysa oturumu açar. Yalnızca Server Action içinden çağrılır. */
export async function oturumAc(girilen: string) {
  const s = sifre();
  if (!s || !esit(girilen.trim(), s)) return false;
  (await cookies()).set(CEREZ, cerezUret(s), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: SURE_SN,
  });
  return true;
}

export async function oturumKapat() {
  (await cookies()).delete(CEREZ);
}
