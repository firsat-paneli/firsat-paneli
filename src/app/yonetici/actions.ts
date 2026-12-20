"use server";
// Yönetici işlemleri. Her işlem önce oturumu doğrular; veritabanına service_role anahtarıyla (sunucuda) yazar.
import { revalidatePath } from "next/cache";
import { yoneticiIstemcisi } from "@/lib/burs/kaydet";
import { oturumAc, oturumKapat, yoneticiMi } from "@/lib/yonetici/oturum";
import { formuSatiraCevir } from "@/lib/yonetici/form";

export type IslemSonucu = { hata?: string; tamam?: string } | null;

export async function girisYap(_onceki: IslemSonucu, form: FormData): Promise<IslemSonucu> {
  const ok = await oturumAc(String(form.get("sifre") ?? ""));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 800)); // kaba kuvvet denemelerini yavaşlat
    return { hata: "Şifre yanlış." };
  }
  revalidatePath("/yonetici");
  return { tamam: "Giriş yapıldı" };
}

export async function cikisYap() {
  await oturumKapat();
  revalidatePath("/yonetici");
}

async function istemciVeyaHata() {
  if (!(await yoneticiMi())) return { hata: "Oturum süresi doldu, yeniden giriş yap." } as const;
  const sb = yoneticiIstemcisi();
  if (!sb) return { hata: "Sunucuda SUPABASE_SERVICE_ROLE_KEY tanımlı değil." } as const;
  return { sb } as const;
}

export async function ilanKaydet(_onceki: IslemSonucu, form: FormData): Promise<IslemSonucu> {
  const s = await istemciVeyaHata();
  if ("hata" in s) return { hata: s.hata };
  const cevrim = formuSatiraCevir(form);
  if ("hata" in cevrim) return { hata: cevrim.hata };
  const { id, satir } = cevrim;
  const { error } = id
    ? await s.sb.from("firsatlar").update(satir).eq("id", id)
    : await s.sb.from("firsatlar").insert({ ...satir, uygun_bolumler: [], uygun_siniflar: [] });
  if (error) return { hata: `Kaydedilemedi: ${error.message}` };
  revalidatePath("/yonetici");
  return { tamam: id ? "İlan güncellendi" : "İlan eklendi" };
}

export async function ilanSil(id: string): Promise<IslemSonucu> {
  const s = await istemciVeyaHata();
  if ("hata" in s) return { hata: s.hata };
  const { error } = await s.sb.from("firsatlar").delete().eq("id", id);
  if (error) return { hata: `Silinemedi: ${error.message}` };
  revalidatePath("/yonetici");
  return { tamam: "İlan silindi" };
}
