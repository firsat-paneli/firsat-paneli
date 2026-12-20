"use client";
import { createClient } from "@/lib/supabase/client";
import { profilSatiriGarantile } from "@/lib/kullanici";

/**
 * Web push: site kapalıyken de hatırlatma. NEXT_PUBLIC_VAPID_PUBLIC_KEY tanımlı değilse kullanılmaz;
 * o durumda yalnızca site açıkken çalışan bildirimler (lib/hatirlatma.ts) devrede kalır.
 */
const ANAHTAR = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export function pushKullanilabilir() {
  return !!ANAHTAR && typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function anahtarDizisi(b64: string) {
  const dolgu = "=".repeat((4 - (b64.length % 4)) % 4);
  const ham = atob((b64 + dolgu).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(ham, (c) => c.charCodeAt(0));
}

/** İzin verilmişse aboneliği oluşturur ve kaydeder. Başarılıysa true. */
export async function pushAboneOl(): Promise<boolean> {
  if (!pushKullanilabilir() || Notification.permission !== "granted") return false;
  try {
    const kayit = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const abonelik = (await kayit.pushManager.getSubscription())
      ?? (await kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: anahtarDizisi(ANAHTAR!) }));
    const j = abonelik.toJSON();
    const ogrenciId = await profilSatiriGarantile();
    const { error } = await createClient().from("push_abonelikleri")
      .upsert({ endpoint: abonelik.endpoint, ogrenci_id: ogrenciId, p256dh: j.keys?.p256dh, auth: j.keys?.auth }, { onConflict: "endpoint" });
    if (error) { console.warn("Push aboneliği kaydedilemedi", error.message); return false; }
    return true;
  } catch (e) {
    console.warn("Push aboneliği oluşturulamadı", e);
    return false;
  }
}

export async function pushAboneligiSil() {
  if (!pushKullanilabilir()) return;
  try {
    const kayit = await navigator.serviceWorker.getRegistration("/sw.js");
    const abonelik = await kayit?.pushManager.getSubscription();
    if (!abonelik) return;
    await createClient().from("push_abonelikleri").delete().eq("endpoint", abonelik.endpoint);
    await abonelik.unsubscribe();
  } catch (e) {
    console.warn("Push aboneliği silinemedi", e);
  }
}
