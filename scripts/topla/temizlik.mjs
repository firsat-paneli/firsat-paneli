// Veritabanındaki otomatik ilanları düzenler: bozuk başlıkları düzeltir, kategori sayfası başlıklarını ve
// farklı kaynaklardan gelmiş tekrarları siler. Yalnızca otomatik = true olan ve hiçbir öğrencinin kaydetmediği
// satırlar silinir; elle girilen ya da kaydedilen ilanlara dokunulmaz.
import { GENEL_BASLIK, baslikTemizle } from "./genel.mjs";
import { ayniIlanMi, konuAnahtari, puan } from "./tekrar.mjs";

// Ayrı iş akışlarıyla yazan toplayıcılar (burs, ÖSYM) silinen satırı bir sonraki çalışmada yeniden ekler.
// Bir tekrar grubunda bunların satırı tutulur; üniversite kopyası silinir ve toplayıcı onu bir daha eklemez.
const BAGIMSIZ_KAYNAK = new Set(["bursoo", "estk", "osym"]);

const ALANLAR = "id, baslik, tur, kurum, kaynak_id, kaynak_url, son_basvuru_tarihi, basvuru_linki, etkinlik_tarihi, aciklama, universite, otomatik";

/** Güncel (süresi geçmemiş ya da tarihsiz) ilanları sayfa sayfa okur. */
export async function aktifIlanlar(sb, bugun) {
  const sonuc = [];
  for (let bas = 0; ; bas += 1000) {
    const { data, error } = await sb.from("firsatlar").select(ALANLAR)
      .or(`son_basvuru_tarihi.gte.${bugun},son_basvuru_tarihi.is.null`).order("id").range(bas, bas + 999);
    if (error) throw new Error(`İlanlar okunamadı: ${error.message}`);
    sonuc.push(...data);
    if (data.length < 1000) return sonuc;
  }
}

async function kaydedilenIdler(sb) {
  const idler = new Set();
  for (let bas = 0; ; bas += 1000) {
    const { data, error } = await sb.from("kaydedilenler").select("firsat_id").range(bas, bas + 999);
    if (error) throw new Error(`Kayıtlar okunamadı: ${error.message}`);
    data.forEach((k) => idler.add(k.firsat_id));
    if (data.length < 1000) return idler;
  }
}

/** Saf karar fonksiyonu (test edilebilir): { duzelt: [{id, baslik}], sil: [{id, neden}] } */
export function temizlikKarari(ilanlar, kaydedilen = new Set()) {
  const duzelt = [], sil = [];
  const silinebilir = (s) => s.otomatik === true && !kaydedilen.has(s.id);
  const kalan = [];
  for (const s of ilanlar) {
    const yeni = s.otomatik === true ? baslikTemizle(s.baslik) : s.baslik;
    if (yeni !== s.baslik && yeni.length >= 8) duzelt.push({ id: s.id, baslik: yeni, eski: s.baslik });
    const t = { ...s, baslik: yeni.length >= 8 ? yeni : s.baslik };
    if (GENEL_BASLIK.test(t.baslik.trim()) && silinebilir(s)) { sil.push({ id: s.id, neden: "liste sayfası başlığı", baslik: t.baslik }); continue; }
    kalan.push({ ...t, _anahtar: konuAnahtari(t.baslik) });
  }
  const gruplar = [];
  for (const s of kalan) {
    const g = gruplar.find((gr) => gr.some((x) => ayniIlanMi(x, s)));
    if (g) g.push(s); else gruplar.push([s]);
  }
  for (const g of gruplar) {
    if (g.length < 2) continue;
    // Elle girilen > kaydedilmiş > bağımsız toplayıcı > en çok bilgili
    const deger = (s) => puan(s) + (kaydedilen.has(s.id) ? 50 : 0) + (BAGIMSIZ_KAYNAK.has(s.kaynak_id) ? 30 : 0);
    const kazanan = g.reduce((a, b) => (deger(b) > deger(a) ? b : a));
    for (const s of g) if (s !== kazanan && silinebilir(s)) sil.push({ id: s.id, neden: `tekrar: ${kazanan.baslik}`, baslik: s.baslik });
  }
  const silinen = new Set(sil.map((x) => x.id));
  return { duzelt: duzelt.filter((d) => !silinen.has(d.id)), sil };
}

export async function veritabaniTemizle(sb, { bugun, log = console.log }) {
  const [ilanlar, kaydedilen] = await Promise.all([aktifIlanlar(sb, bugun), kaydedilenIdler(sb)]);
  const { duzelt, sil } = temizlikKarari(ilanlar, kaydedilen);
  for (const d of duzelt) {
    const { error } = await sb.from("firsatlar").update({ baslik: d.baslik }).eq("id", d.id).eq("otomatik", true);
    if (error) log(`  ! başlık düzeltilemedi (${d.eski}): ${error.message}`);
    else log(`  ~ başlık: ${d.eski} → ${d.baslik}`);
  }
  for (let i = 0; i < sil.length; i += 100) {
    const parca = sil.slice(i, i + 100);
    const { error } = await sb.from("firsatlar").delete().in("id", parca.map((x) => x.id)).eq("otomatik", true);
    if (error) log(`  ! silinemedi: ${error.message}`);
    else parca.forEach((x) => log(`  − ${x.baslik} (${x.neden})`));
  }
  return { duzeltilen: duzelt.length, silinen: sil.length };
}
