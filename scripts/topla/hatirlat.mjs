// E-posta hatırlatmaları: hatırlatma tercihi "eposta" olan ve hesabını e-postaya bağlamış öğrencilere,
// kaydettikleri ilanın son başvurusundan 7 gün ve 1 gün önce tek bir özet e-posta gönderir.
//
// Gerekli: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, HATIRLATMA_GONDEREN (ör. "Fırsat Radarı <hatirlatma@alanadi.com>")
// İsteğe bağlı: SITE_ADRESI (varsayılan https://firsat-paneli.vercel.app), HATIRLAT_KURU=1 (göndermeden listeler)
import { istemci } from "./kaydet.mjs";

const SITE = process.env.SITE_ADRESI || "https://firsat-paneli.vercel.app";
const kuru = process.env.HATIRLAT_KURU === "1" || !process.env.RESEND_API_KEY || !process.env.HATIRLATMA_GONDEREN;

const bugun = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
const gunNo = (t) => Math.round(Date.UTC(...t.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0))) / 86_400_000);
export const kalanGun = (t, b = bugun) => gunNo(t) - gunNo(b);

const kacir = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Bir öğrencinin bugün hatırlatılacak kayıtları: [{ kayit, kalan, alan }] */
export function hatirlatilacaklar(kayitlar, b = bugun) {
  const sonuc = [];
  for (const k of kayitlar) {
    const t = k.firsatlar?.son_basvuru_tarihi;
    if (!t) continue;
    const kalan = kalanGun(t, b);
    if (kalan < 0) continue;
    if (kalan <= 1 && !k.eposta_1g_gonderildi) sonuc.push({ kayit: k, kalan, alanlar: { eposta_1g_gonderildi: true, eposta_7g_gonderildi: true } });
    else if (kalan <= 7 && kalan > 1 && !k.eposta_7g_gonderildi) sonuc.push({ kayit: k, kalan, alanlar: { eposta_7g_gonderildi: true } });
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

async function gonder(alici, { konu, html }) {
  const y = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.HATIRLATMA_GONDEREN, to: [alici], subject: konu, html }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!y.ok) throw new Error(`Resend HTTP ${y.status}: ${(await y.text()).slice(0, 200)}`);
}

async function main() {
  const sb = istemci();
  if (!sb) { console.log("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY yok; çıkılıyor"); return; }
  if (kuru) console.log("Kuru çalıştırma: e-posta gönderilmeyecek (RESEND_API_KEY veya HATIRLATMA_GONDEREN eksik ya da HATIRLAT_KURU=1)");

  const { data: profiller, error } = await sb.from("profiller").select("id").eq("hatirlatma_tercihi", "eposta");
  if (error) throw new Error(error.message);
  let gonderilen = 0;
  for (const { id } of profiller ?? []) {
    const { data: { user } } = await sb.auth.admin.getUserById(id);
    if (!user?.email || user.is_anonymous) continue;
    const { data: kayitlar, error: e2 } = await sb.from("kaydedilenler")
      .select("firsat_id, eposta_7g_gonderildi, eposta_1g_gonderildi, firsatlar(id, baslik, son_basvuru_tarihi)").eq("ogrenci_id", id);
    if (e2) {
      if (/eposta_/.test(e2.message)) throw new Error("kaydedilenler tablosunda eposta_* sütunları yok: önce supabase/04-kullanici-ozellikleri.sql çalıştırın");
      throw new Error(e2.message);
    }
    const liste = hatirlatilacaklar(kayitlar ?? []);
    if (!liste.length) continue;
    const icerik = epostaIcerigi(liste);
    console.log(`${user.email.replace(/^(.).*@/, "$1***@")}: ${icerik.konu}`);
    if (kuru) continue;
    try {
      await gonder(user.email, icerik);
      gonderilen++;
      for (const { kayit, alanlar } of liste) {
        await sb.from("kaydedilenler").update(alanlar).eq("ogrenci_id", id).eq("firsat_id", kayit.firsat_id);
      }
    } catch (e) {
      console.warn("  gönderilemedi:", e.message);
    }
  }
  console.log(`Bitti: ${gonderilen} e-posta gönderildi`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
