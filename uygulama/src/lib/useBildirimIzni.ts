"use client";
import { useSyncExternalStore } from "react";

export type BildirimIzni = NotificationPermission | "desteklenmiyor";

const dinleyiciler = new Set<() => void>();

function abone(d: () => void) {
  dinleyiciler.add(d);
  return () => { dinleyiciler.delete(d); };
}

function oku(): BildirimIzni {
  return typeof window !== "undefined" && "Notification" in window ? Notification.permission : "desteklenmiyor";
}

// İzin değiştiğinde (requestPermission sonrası) çağırın.
export function bildirimIzniDegisti() {
  dinleyiciler.forEach((d) => d());
}

export async function bildirimIzniIste(): Promise<BildirimIzni> {
  if (oku() === "desteklenmiyor") return "desteklenmiyor";
  const sonuc = await Notification.requestPermission();
  bildirimIzniDegisti();
  return sonuc;
}

export function useBildirimIzni(): BildirimIzni {
  return useSyncExternalStore(abone, oku, () => "default");
}
