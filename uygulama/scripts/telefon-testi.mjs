// Deneme APK'sını bağlı Android cihazda ya da emülatörde gerçek bir kullanıcı gibi dener.
//   node scripts/telefon-testi.mjs app-debug.apk    (adb ve playwright-core gerekir; cihazın saatini değiştirir)
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { _android } from "playwright-core";

const PAKET = "com.firsatradari.app";
const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 1 << 26 });
const kabuk = (k) => adb("shell", k);
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
async function olana(ad, f, sure = 30_000) {
  let neden = "";
  for (const son = Date.now() + sure; ; await bekle(1000)) {
    const v = await Promise.resolve().then(f).catch((e) => { neden = e.message; return null; });
    if (v) return v;
    if (Date.now() > son) throw new Error(`Olmadı: ${ad} ${neden}`);
  }
}
const onde = () => kabuk("dumpsys activity activities | grep -E 'topResumedActivity|mResumedActivity' || true").includes(PAKET);
/** Ekrandaki sistem penceresinde (uygulama dışı) düğme varsa dokunur. */
function varsaDokun(kimlik) {
  // Ekranda hiç pencere yokken döküm alınamaz: düğme de yoktur (eski döküm okunmasın diye önce silinir)
  const m = kabuk("rm -f /sdcard/pencere.xml; uiautomator dump /sdcard/pencere.xml; cat /sdcard/pencere.xml || true").match(new RegExp(`resource-id="${kimlik}"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`));
  if (!m) return false;
  const [x1, y1, x2, y2] = m.slice(1).map(Number);
  kabuk(`input tap ${(x1 + x2) / 2} ${(y1 + y2) / 2}`);
  return true;
}
/** Düğme gelene kadar bekler; önüne çıkan "yanıt vermiyor" penceresini kapatır. */
const dokun = (kimlik) => olana(`${kimlik} düğmesi`, () => { varsaDokun("android:id/aerr_close"); return varsaDokun(kimlik); }, 60_000);
const oldu = (ad) => console.log(`OK  ${ad}`);

mkdirSync("telefon-testi", { recursive: true });
const [cihaz] = await _android.devices();
if (!cihaz) throw new Error("Bağlı cihaz yok");
cihaz.setDefaultTimeout(30_000);
const cek = async (ad) => { await bekle(1200); writeFileSync(`telefon-testi/${ad}.png`, await cihaz.screenshot()); };
/** Şu an çalışan uygulamanın sayfası (kapatılan önceki açılışınki değil). */
const sayfaAl = () => olana("uygulama sayfası", async () => {
  const pid = Number(kabuk(`pidof ${PAKET}`));
  return cihaz.webViews().find((w) => w.pid() === pid)?.page();
});

try {
  // Emülatörün kendi ana ekranı yavaş makinede kilitlenip testin önüne pencere açıyor
  kabuk("settings put global hide_error_dialogs 1");
  kabuk("pm disable-user --user 0 com.google.android.apps.nexuslauncher || true");
  await bekle(2000);
  varsaDokun("android:id/aerr_close");
  adb("install", "-r", process.argv[2]);
  const ac = () => kabuk(`am start -W -n ${PAKET}/.MainActivity`);
  ac();
  let sayfa = await sayfaAl();
  await sayfa.waitForSelector("text=Son tarihi yaklaşanlar");
  oldu("uygulama açıldı");
  await cek("1-acilis");

  await sayfa.click("a[href='/firsatlar/']:visible");
  await sayfa.waitForSelector("article");
  const kart = sayfa.locator("article", { hasText: "TEKNOFEST Mavi Vatan" }).first();
  await kart.getByRole("button").click();
  await cek("2-kaydet-izin");
  if (kabuk(`dumpsys package ${PAKET}`).includes("android.permission.POST_NOTIFICATIONS: granted=false")) {
    await dokun("com.android.permissioncontroller:id/permission_allow_button");
  }
  await olana("bildirim izni", () => kabuk(`dumpsys package ${PAKET}`).includes("android.permission.POST_NOTIFICATIONS: granted=true"));
  oldu("bildirim izni istendi ve verildi");
  await olana("hatırlatma kurulması", () => kabuk("dumpsys alarm").includes(`${PAKET}/com.capacitorjs.plugins.localnotifications`));
  oldu("hatırlatma telefonun alarmına kuruldu");

  await kart.locator("a").first().click();
  await sayfa.waitForURL(/\/ilan\//);
  await sayfa.waitForSelector("h1:has-text('TEKNOFEST')");
  await cek("3-detay");
  kabuk("input keyevent KEYCODE_BACK");
  await sayfa.waitForURL(/\/firsatlar\//);
  if (!onde()) throw new Error("Geri tuşu uygulamadan çıkardı");
  oldu("geri tuşu listeye döndü");

  await sayfa.click("a[href='/profil/']:visible");
  const ozet = sayfa.getByRole("switch", { name: "Haftalık özet" });
  await ozet.click();
  await olana("haftalık özetin açılması", async () => (await ozet.getAttribute("aria-checked")) === "true");
  oldu("haftalık özet açıldı");
  await cek("4-haftalik");

  kabuk(`am force-stop ${PAKET}`);
  ac();
  sayfa = await sayfaAl();
  await sayfa.click("a[href='/kaydettiklerim/']:visible");
  await sayfa.waitForSelector("text=TEKNOFEST Mavi Vatan");
  oldu("kayıt, uygulama kapanınca kaybolmadı");
  await cek("5-kayitlar");
  await bekle(3000); // hatırlatmalar yeniden kurulsun

  kabuk("input keyevent KEYCODE_BACK"); await bekle(1500);
  if (onde()) { kabuk("input keyevent KEYCODE_BACK"); await bekle(1500); }
  if (onde()) throw new Error("Geri tuşu ilk sayfada uygulamadan çıkarmadı");
  oldu("ilk sayfada geri tuşu uygulamadan çıkardı");

  adb("root"); adb("wait-for-device"); await bekle(3000);
  kabuk("settings put global auto_time 0");
  // Saat, bildirimin geleceği günün 15.00'ine (İstanbul) alınır: 10.00 geçmiş olur
  const bugun = Date.parse(new Date().toISOString().slice(0, 10)), GUN = 86_400_000;
  const saatiAl = (gun) => { const t = new Date(gun).toISOString(); kabuk(`date -u ${t.slice(5, 7)}${t.slice(8, 10)}1200${t.slice(0, 4)}.00`); };
  const geldi = (metin) => olana(`"${metin}" bildirimi`, () => new RegExp(metin).test(kabuk("dumpsys notification --noredact")), 90_000);
  saatiAl(bugun + (((8 - new Date(bugun).getUTCDay()) % 7) || 7) * GUN); // sıradaki pazartesi
  await geldi("Bu hafta \\d+ başvuru bitiyor");
  oldu("pazartesi haftalık özet bildirimi geldi");
  saatiAl(bugun + 7 * GUN); // örnek listede TEKNOFEST'in son günü testten 14 gün sonradır
  await geldi("Son 7 gün: TEKNOFEST");
  oldu("uygulama kapalıyken hatırlatma bildirimi geldi");
  kabuk("cmd statusbar expand-notifications"); await bekle(5000); // sanal telefon paneli geç çiziyor
  await cek("6-bildirim");
} catch (e) {
  await cek("hata").catch(() => {});
  console.log(adb("logcat", "-d", "-t", "400").split("\n").filter((s) => /Capacitor|firsatradari|AndroidRuntime/i.test(s)).slice(-60).join("\n"));
  console.error(e);
  process.exitCode = 1;
} finally {
  await cihaz.close().catch(() => {});
}
