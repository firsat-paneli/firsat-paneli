import { Capacitor } from "@capacitor/core";

/** Yayındaki adres. Uygulama güncel ilanları buradan indirir, paylaşılan bağlantılar buraya gider. */
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
export const uygulamaMi = () => Capacitor.isNativePlatform();
/** Uygulama içi bağlantı: ilan cihazdaki listeden açılır, ağ gerekmez. */
export const ilanYolu = (id: string) => `/ilan/?id=${encodeURIComponent(id)}`;
/** Paylaşılan ve arama motorlarının gördüğü adres. */
export const paylasimAdresi = (id: string) => `${SITE || (typeof window === "undefined" ? "" : window.location.origin)}/firsat/${id}/`;
