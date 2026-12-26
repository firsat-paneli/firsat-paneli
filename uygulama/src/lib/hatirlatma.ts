"use client";
import { App } from "@capacitor/app";
import { LocalNotifications } from "@capacitor/local-notifications";
import { depo } from "./depo";
import { haftalikPlan } from "./haftalikPlan";
import { hatirlatmaPlani } from "./hatirlatmaPlani";
import { ilanYolu, uygulamaMi } from "./site";
import { eldekiIlanlar } from "./veri";
import { bildirimIzniDegisti } from "./useBildirimIzni";
import { kalanGun } from "./yardimcilar";

type Git = (yol: string) => void;
let sira: Promise<void> = Promise.resolve();

/** Bildirim izni ister. İzin varsa true. */
export async function izinIste(): Promise<boolean> {
  if (uygulamaMi()) return (await LocalNotifications.requestPermissions()).display === "granted";
  if (!("Notification" in window)) return false;
  const s = await Notification.requestPermission();
  bildirimIzniDegisti();
  return s === "granted";
}

/** Telefonun bildirim takvimini kayıtlarla eşitler. Çağrılar sıraya girer, üst üste binmez. */
export function hatirlatmalariEsitle() {
  if (uygulamaMi()) sira = sira.then(esitle).catch((e) => console.warn("Hatırlatmalar kurulamadı", e));
  return sira;
}

async function esitle() {
  const d = depo.al();
  const { notifications } = await LocalNotifications.getPending();
  if (notifications.length) await LocalNotifications.cancel({ notifications: notifications.map(({ id }) => ({ id })) });
  if ((!d.hatirlatma && !d.haftalik) || (await LocalNotifications.checkPermissions()).display !== "granted") return;
  const simdi = new Date();
  const plan = [...(d.haftalik ? haftalikPlan(eldekiIlanlar(), d.profil, d.gizli, simdi) : []), ...(d.hatirlatma ? hatirlatmaPlani(Object.values(d.kayitlar), simdi) : [])];
  if (!plan.length) return;
  await LocalNotifications.schedule({
    notifications: plan.map((p) => ({ id: p.id, title: p.baslik, body: p.govde, schedule: { at: p.zaman, allowWhileIdle: true }, isExactNotification: false, extra: { firsatId: p.firsatId } })),
  });
}

/** Bildirime dokununca ilanı açar. Dinleyiciyi kaldıran işlevi döndürür. */
export function bildirimTiklamasi(git: Git) {
  if (!uygulamaMi()) return () => {};
  const kayit = LocalNotifications.addListener("localNotificationActionPerformed", (o) => {
    const id = o.notification.extra?.firsatId;
    if (typeof id === "string") git(id ? ilanYolu(id) : "/firsatlar/");
  });
  return () => { void kayit.then((k) => k.remove()); };
}

/** Android geri tuşu: önceki sayfa varsa oraya döner, yoksa uygulamadan çıkar. */
export function geriTusu() {
  if (!uygulamaMi()) return () => {};
  const kayit = App.addListener("backButton", ({ canGoBack }) => { if (canGoBack) window.history.back(); else void App.exitApp(); });
  return () => { void kayit.then((k) => k.remove()); };
}

/** Tarayıcıda site açıkken: yaklaşan kayıtları bir kez gösterir. Site kapalıyken bildirim gelmez (sunucu yok). */
export function tarayicidaHatirlat(git: Git) {
  const d = depo.al();
  if (uygulamaMi() || !d.hatirlatma || !("Notification" in window) || Notification.permission !== "granted") return;
  for (const k of Object.values(d.kayitlar)) {
    const kalan = kalanGun(k.firsat.son_basvuru_tarihi);
    if (k.durum !== "kaydedildi" || kalan === null || kalan < 0 || kalan > 7) continue;
    const esik = kalan <= 1 ? 1 : 7;
    if (k.bildirilen !== undefined && k.bildirilen <= esik) continue;
    try {
      const n = new Notification(`${kalan === 0 ? "Bugün son gün" : kalan === 1 ? "Yarın son gün" : `${kalan} gün kaldı`}: ${k.firsat.baslik}`, { body: "Başvurunu unutma.", tag: k.firsat_id, icon: "/icon-192.png" });
      n.onclick = () => { window.focus(); git(ilanYolu(k.firsat_id)); };
    } catch { return; } // Android Chrome sayfa içinden bildirime izin vermez
    depo.kayitDegistir(k.firsat_id, { bildirilen: esik });
  }
}
