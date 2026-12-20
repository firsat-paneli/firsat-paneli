// Hatırlatmalar: kaydedilen ilanın son başvurusundan 7 gün ve 1 gün önce
//  - tercihi "eposta" olan ve hesabını e-postaya bağlamış öğrencilere tek bir özet e-posta,
//  - tercihi "tarayici" olan ve push aboneliği bulunan öğrencilere telefon/tarayıcı bildirimi (site kapalıyken de) gönderir.
//
// Gerekli: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// E-posta için HATIRLATMA_GONDEREN (ör. "Fırsat Radarı <ekip@gmail.com>") ve iki yoldan biri:
//   - SMTP (ör. Gmail): SMTP_HOST, SMTP_KULLANICI, SMTP_SIFRE, isteğe bağlı SMTP_PORT (varsayılan 465)
//   - Resend: RESEND_API_KEY (doğrulanmış alan adı gerekir)
//   İkisi de tanımlıysa SMTP kullanılır.
// Push için: VAPID_PUBLIC_KEY (Vercel'deki NEXT_PUBLIC_VAPID_PUBLIC_KEY ile aynı), VAPID_PRIVATE_KEY, VAPID_KONU (ör. mailto:siz@ornek.com)
// İsteğe bağlı: SITE_ADRESI (varsayılan https://firsat-paneli.vercel.app), HATIRLAT_KURU=1 (göndermeden listeler)
import webpush from "web-push";
import nodemailer from "nodemailer";
import { istemci } from "./kaydet.mjs";

const SITE = process.env.SITE_ADRESI || "https://firsat-paneli.vercel.app";
const herKuru = process.env.HATIRLAT_KURU === "1";
const smtpVar = !!(process.env.SMTP_HOST && process.env.SMTP_KULLANICI && process.env.SMTP_SIFRE);
const epostaKuru = herKuru || !process.env.HATIRLATMA_GONDEREN || (!smtpVar && !process.env.RESEND_API_KEY);
const pushKuru = herKuru || !process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY;

const bugun = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
const gunNo = (t) => Math.round(Date.UTC(...t.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0))) / 86_400_000);
export const kalanGun = (t, b = bugun) => gunNo(t) - gunNo(b);

const kacir = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Bir öğrencinin bugün hatırlatılacak kayıtları: [{ kayit, kalan, alanlar }]. on: "eposta" ya da "hatirlatma" (push/tarayıcı) bayrakları. */
export function hatirlatilacaklar(kayitlar, b = bugun, on = "eposta") {
  const g7 = `${on}_7g_gonderildi`, g1 = `${on}_1g_gonderildi`;
  const sonuc = [];
  for (const k of kayitlar) {
    const t = k.firsatlar?.son_basvuru_tarihi;
    if (!t) continue;
    const kalan = kalanGun(t, b);
    if (kalan < 0) continue;
    if (kalan <= 1 && !k[g1]) sonuc.push({ kayit: k, kalan, alanlar: { [g1]: true, [g7]: true } });
    else if (kalan <= 7 && kalan > 1 && !k[g7]) sonuc.push({ kayit: k, kalan, alanlar: { [g7]: true } });
  }
  return sonuc.sort((a, b) => a.kalan - b.kalan);
}

export function epostaIcerigi(liste) {
  const satir = ({ kayit: { firsatlar: f }, kalan }) =>
    `<li style="margin:0 0 12px"><a href="${SITE}/firsat/${f.id}" style="color:#2F5BEA;font-weight:600">${kacir(f.baslik)}</a><br>` +
    `<span style="color:${kalan <= 1 ? "#DC2626" : "#64748B"}">${kalan === 0 ? "Bugün son gün" : kalan === 1 ? "Yarın son gün" : `${kalan} gün kaldı`}</span></li>`;
  const konu = liste.length === 1
    ? `${liste[0].kalan <= 1 ? (liste[0].kalan === 0 ? "Bugün son gün" : "Yarın son gün") : `${liste[0].kalan} gün kaldı`}: ${liste[0].kayit.firsatlar.baslik}`
    : `${liste.length} başvurunun son tarihi yaklaşıyor`;
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#0F172A;max-width:520px">
<p>Kaydettiğin fırsatların son başvuru tarihi yaklaşıyor:</p><ul style="padding-left:18px">${liste.map(satir).join("")}</ul>
<p style="color:#64748B;font-size:13px">Bu e-postayı Fırsat Radarı'nda hatırlatma tercihini "E-posta" seçtiğin için aldın. <a href="${SITE}/profil" style="color:#64748B">Tercihini değiştir</a></p></div>`;
  return { konu, html };
}

let smtp = null;
async function gonder(alici, { konu, html }) {
  if (smtpVar) {
    const port = Number(process.env.SMTP_PORT || 465);
    smtp ??= nodemailer.createTransport({
      host: process.env.SMTP_HOST, port, secure: port === 465,
      auth: { user: process.env.SMTP_KULLANICI, pass: process.env.SMTP_SIFRE.replace(/\s+/g, "") },
    });
    await smtp.sendMail({ from: process.env.HATIRLATMA_GONDEREN, to: alici, subject: konu, html });
    return;
  }
  const y = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.HATIRLATMA_GONDEREN, to: [alici], subject: konu, html }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!y.ok) throw new Error(`Resend HTTP ${y.status}: ${(await y.text()).slice(0, 200)}`);
}

const kalanYazi = (k) => (k === 0 ? "Bugün son gün" : k === 1 ? "Yarın son gün" : `${k} gün kaldı`);

async function epostaGonder(sb, id, gonder) {
  const { data: { user } } = await sb.auth.admin.getUserById(id);
  if (!user?.email || user.is_anonymous) return false;
  const { data: kayitlar, error } = await sb.from("kaydedilenler")
    .select("firsat_id, eposta_7g_gonderildi, eposta_1g_gonderildi, firsatlar(id, baslik, son_basvuru_tarihi)").eq("ogrenci_id", id);
  if (error) {
    if (/eposta_/.test(error.message)) throw new Error("kaydedilenler tablosunda eposta_* sütunları yok: önce supabase/04-kullanici-ozellikleri.sql çalıştırın");
    throw new Error(error.message);
  }
  const liste = hatirlatilacaklar(kayitlar ?? [], bugun, "eposta");
  if (!liste.length) return false;
  const icerik = epostaIcerigi(liste);
  console.log(`e-posta ${user.email.replace(/^(.).*@/, "$1***@")}: ${icerik.konu}`);
  if (epostaKuru) return false;
  await gonder(user.email, icerik);
  for (const { kayit, alanlar } of liste) await sb.from("kaydedilenler").update(alanlar).eq("ogrenci_id", id).eq("firsat_id", kayit.firsat_id);
  return true;
}

async function pushGonder(sb, id) {
  const { data: abonelikler, error } = await sb.from("push_abonelikleri").select("endpoint, p256dh, auth").eq("ogrenci_id", id);
  if (error) {
    if (/push_abonelikleri/.test(error.message)) throw new Error("push_abonelikleri tablosu yok: önce supabase/05-yonetim-ve-bildirim.sql çalıştırın");
    throw new Error(error.message);
  }
  if (!abonelikler?.length) return 0;
  const { data: kayitlar } = await sb.from("kaydedilenler")
    .select("firsat_id, hatirlatma_7g_gonderildi, hatirlatma_1g_gonderildi, firsatlar(id, baslik, son_basvuru_tarihi)").eq("ogrenci_id", id);
  const liste = hatirlatilacaklar(kayitlar ?? [], bugun, "hatirlatma");
  let sayi = 0;
  for (const { kayit, kalan, alanlar } of liste) {
    const f = kayit.firsatlar;
    const yuk = JSON.stringify({ baslik: `${kalanYazi(kalan)}: ${f.baslik}`, govde: "Başvurunu unutma. Detay için dokun.", url: `/firsat/${f.id}`, etiket: f.id });
    console.log(`push ${id.slice(0, 8)}: ${kalanYazi(kalan)}: ${f.baslik}`);
    if (pushKuru) continue;
    let ulasti = false;
    for (const a of abonelikler) {
      try {
        await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, yuk, { TTL: 86_400 });
        ulasti = true;
      } catch (e) {
        // Süresi dolmuş ya da silinmiş abonelik: kaldır
        if (e.statusCode === 404 || e.statusCode === 410) await sb.from("push_abonelikleri").delete().eq("endpoint", a.endpoint);
        else console.warn("  push gönderilemedi:", e.statusCode ?? e.message);
      }
    }
    if (ulasti) { sayi++; await sb.from("kaydedilenler").update(alanlar).eq("ogrenci_id", id).eq("firsat_id", kayit.firsat_id); }
  }
  return sayi;
}

async function main() {
  const sb = istemci();
  if (!sb) { console.log("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY yok; çıkılıyor"); return; }
  if (epostaKuru) console.log("E-posta kuru: gönderilmeyecek (HATIRLATMA_GONDEREN ya da SMTP_*/RESEND_API_KEY eksik, ya da HATIRLAT_KURU=1)");
  if (!epostaKuru) console.log(`E-posta yolu: ${smtpVar ? `SMTP (${process.env.SMTP_HOST})` : "Resend"}`);
  if (pushKuru) console.log("Push kuru: gönderilmeyecek (VAPID_PUBLIC_KEY veya VAPID_PRIVATE_KEY eksik ya da HATIRLAT_KURU=1)");
  else webpush.setVapidDetails(process.env.VAPID_KONU || "mailto:destek@firsat-radari.app", process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);

  const { data: profiller, error } = await sb.from("profiller").select("id, hatirlatma_tercihi").in("hatirlatma_tercihi", ["eposta", "tarayici"]);
  if (error) throw new Error(error.message);
  let eposta = 0, push = 0, pushHatasi = null;
  for (const { id, hatirlatma_tercihi } of profiller ?? []) {
    try {
      if (hatirlatma_tercihi === "eposta" && (await epostaGonder(sb, id, gonder))) eposta++;
      if (hatirlatma_tercihi === "tarayici") push += await pushGonder(sb, id);
    } catch (e) {
      if (/push_abonelikleri tablosu yok/.test(e.message)) { pushHatasi = e.message; continue; }
      if (/eposta_\* sütunları yok/.test(e.message)) throw e;
      console.warn(`  ${id.slice(0, 8)}: ${e.message}`);
    }
  }
  if (pushHatasi) console.warn(pushHatasi);
  console.log(`Bitti: ${eposta} e-posta, ${push} push bildirimi gönderildi`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
