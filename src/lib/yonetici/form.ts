// Yönetici formundaki alanları firsatlar satırına çevirir (saf fonksiyon; test edilir).
import type { FirsatTuru } from "@/lib/tipler";
import { TUR_ETIKET } from "@/lib/yardimcilar";

const TARIH = /^\d{4}-\d{2}-\d{2}$/;

function metin(form: FormData, ad: string) {
  const v = String(form.get(ad) ?? "").trim();
  return v === "" ? null : v;
}

function tarih(form: FormData, ad: string) {
  const v = metin(form, ad);
  return v && TARIH.test(v) ? v : null;
}

function linkMi(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function formuSatiraCevir(form: FormData) {
  const id = metin(form, "id");
  const baslik = metin(form, "baslik");
  const tur = metin(form, "tur") as FirsatTuru | null;
  const detay = metin(form, "detay_linki");
  const basvuru = metin(form, "basvuru_linki");
  if (!baslik) return { hata: "Başlık boş olamaz." } as const;
  if (!tur || !(tur in TUR_ETIKET)) return { hata: "Geçerli bir tür seç." } as const;
  if (!detay || !linkMi(detay)) return { hata: "Detay linki http(s):// ile başlayan geçerli bir adres olmalı." } as const;
  if (basvuru && !linkMi(basvuru)) return { hata: "Başvuru linki geçerli bir adres olmalı." } as const;

  const satir = {
    baslik,
    tur,
    kurum: metin(form, "kurum"),
    aciklama: metin(form, "aciklama"),
    detay_linki: detay,
    basvuru_linki: basvuru,
    basvuru_baslangic_tarihi: tarih(form, "basvuru_baslangic_tarihi"),
    son_basvuru_tarihi: tarih(form, "son_basvuru_tarihi"),
    etkinlik_tarihi: tarih(form, "etkinlik_tarihi"),
    sehir: metin(form, "sehir"),
    online: form.get("online") === "on",
    universite: metin(form, "universite") ?? "tumu",
    son_kontrol_tarihi: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date()),
    // Elle eklenen ya da düzenlenen ilan: toplayıcılar artık bu satırın üzerine yazmaz.
    otomatik: false,
  };
  return { id, satir } as const;
}
