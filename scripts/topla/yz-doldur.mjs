// Veritabanındaki ilanları yapay zekâyla bir kez okuyup boş kalan şart alanlarını doldurur.
// Şema: supabase/06-yapay-zeka.sql. Sağlayıcı: DEEPSEEK_API_KEY (ya da ANTHROPIC_API_KEY), bkz. yz.mjs.
//
// Kullanım (GitHub Actions "Yapay zekâ ile doldur" iş akışı ya da yerelde):
//   YZ_SINIR=5 YZ_KURU=1 node yz-doldur.mjs   -> 5 ilanı dene, veritabanına yazma
//   node yz-doldur.mjs                        -> işlenmemiş tüm ilanlar
//   YZ_YENIDEN=1 node yz-doldur.mjs           -> daha önce işlenenleri de yeniden işle
//
// Kurallar:
// - Yalnızca BOŞ alanlar doldurulur; elle ya da toplayıcı tarafından girilmiş değerler ezilmez.
// - Tür, başlık, açıklama ve okul alanlarına dokunulmaz. Modelin özeti yz_ozet'e yazılır.
// - Model ilanı "öğrenciye yönelik değil" sayarsa satır silinmez; yz_ilgili = false işaretlenir.
import { istemci } from "./kaydet.mjs";
import { sayfaGetir } from "./banu.mjs";
import { genelDetay } from "./genel.mjs";
import { yzAcik, yzIleAyristir, yzSaglayici } from "./yz.mjs";

const SINIR = Number(process.env.YZ_SINIR || 1000);
const KURU = process.env.YZ_KURU === "1";
const YENIDEN = process.env.YZ_YENIDEN === "1";
const ESZAMANLI = Number(process.env.YZ_ESZAMANLI || 4);

const ALANLAR = "id, baslik, tur, kurum, aciklama, detay_linki, universite, kaynak_id, son_basvuru_tarihi, basvuru_baslangic_tarihi, etkinlik_tarihi, yer, sehir, online, uygun_bolumler, uygun_siniflar, dil_sarti_dil, dil_sarti_seviye, seviyeler, kurum_tipi, sinav_sarti, min_gano, basvuru_linki";

const bos = (v) => v == null || (Array.isArray(v) && v.length === 0) || v === "";

/** Modelin çıktısından, satırda boş olan alanlar için güncelleme üretir (saf fonksiyon; test edilir). */
export function guncellemeYap(satir, yz, simdi = new Date().toISOString()) {
  const g = {};
  const doldur = (alan, deger) => { if (bos(satir[alan]) && !bos(deger)) g[alan] = deger; };
  for (const alan of ["son_basvuru_tarihi", "basvuru_baslangic_tarihi", "etkinlik_tarihi", "yer", "sehir", "uygun_bolumler", "uygun_siniflar",
    "dil_sarti_dil", "dil_sarti_seviye", "seviyeler", "kurum_tipi", "sinav_sarti", "min_gano", "basvuru_linki"]) doldur(alan, yz[alan]);
  if (satir.online == null && typeof yz.online === "boolean") g.online = yz.online;
  // Dil şartı yarım kalmasın: seviye yalnız dil de varsa
  if (g.dil_sarti_seviye && !(satir.dil_sarti_dil || g.dil_sarti_dil)) delete g.dil_sarti_seviye;
  return {
    ...g,
    yz_ozet: yz.aciklama || null,
    yz_guven: yz.guven,
    yz_ilgili: yz.ilgili,
    yz_ham: yz,
    yz_hata: null,
    yz_islendi: simdi,
  };
}

/** İlanın kaynak sayfasını okur; okunamazsa veritabanındaki açıklamayla yetinir. */
async function girdiHazirla(satir) {
  let metin = satir.aciklama ?? "";
  let baglantilar = [];
  let yayin = null;
  let sayfa = false;
  if (/^https?:\/\//.test(satir.detay_linki ?? "")) {
    try {
      const d = genelDetay(await sayfaGetir(satir.detay_linki, { deneme: 1, sure: 15_000 }), satir.detay_linki, satir.baslik);
      if (d.metin && d.metin.length > metin.length) { metin = `${d.metin}\n\n${satir.aciklama ?? ""}`.trim(); sayfa = true; }
      baglantilar = d.baglantilar;
      yayin = d.yayin;
    } catch { /* sayfa açılmadı: açıklamayla devam */ }
  }
  const baslik = `${satir.baslik}${satir.kurum ? ` (${satir.kurum})` : ""}`;
  return { girdi: { baslik, metin, yayin, baglantilar, kaynakAd: satir.kaynak_id ?? "elle eklenen", universite: satir.universite !== "tumu" ? satir.universite : null }, sayfa };
}

async function main() {
  if (!yzAcik()) { console.error("DEEPSEEK_API_KEY (ya da ANTHROPIC_API_KEY) tanımlı değil."); process.exit(1); }
  const sb = istemci();
  if (!sb) { console.error("SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli."); process.exit(1); }

  let sorgu = sb.from("firsatlar").select(ALANLAR).order("son_kontrol_tarihi", { ascending: false }).limit(SINIR);
  if (!YENIDEN) sorgu = sorgu.is("yz_islendi", null);
  const { data: satirlar, error } = await sorgu;
  if (error) {
    if (/yz_islendi/.test(error.message)) console.error("yz_* sütunları yok: önce supabase/06-yapay-zeka.sql dosyasını Supabase SQL Editor'de çalıştırın.");
    else console.error("Okuma hatası:", error.message);
    process.exit(1);
  }

  console.log(`${satirlar.length} ilan işlenecek · ${yzSaglayici()}${KURU ? " · KURU (yazılmayacak)" : ""}`);
  let basarili = 0, hatali = 0, sayfadan = 0;
  const sayac = { bolum: 0, sinif: 0, seviye: 0, gano: 0, tarih: 0, ilgisiz: 0 };

  const isle = async (satir) => {
    let son;
    for (let deneme = 1; deneme <= 3; deneme++) {
      try {
        const { girdi, sayfa } = await girdiHazirla(satir);
        const yz = await yzIleAyristir(girdi);
        const g = guncellemeYap(satir, yz);
        if (sayfa) sayfadan++;
        if (g.uygun_bolumler) sayac.bolum++;
        if (g.uygun_siniflar) sayac.sinif++;
        if (g.seviyeler) sayac.seviye++;
        if (g.min_gano) sayac.gano++;
        if (g.son_basvuru_tarihi) sayac.tarih++;
        if (yz.ilgili === false) sayac.ilgisiz++;
        const doldurulan = Object.keys(g).filter((k) => !k.startsWith("yz_"));
        console.log(`✓ ${satir.baslik.slice(0, 70)} · güven ${yz.guven}${yz.ilgili ? "" : " · İLGİSİZ"}${doldurulan.length ? ` · ${doldurulan.join(", ")}` : ""}`);
        if (KURU) console.log("   ", JSON.stringify(Object.fromEntries(Object.entries(g).filter(([k]) => k !== "yz_ham"))));
        else {
          const { error: e } = await sb.from("firsatlar").update(g).eq("id", satir.id);
          if (e) throw new Error(`Yazma: ${e.message}`);
        }
        basarili++;
        return;
      } catch (e) {
        son = e;
        // 401/402: anahtar ya da bakiye sorunu; tekrar denemenin anlamı yok
        if (/HTTP 40[12]/.test(e.message)) break;
        await new Promise((r) => setTimeout(r, 2000 * deneme));
      }
    }
    hatali++;
    console.error(`✗ ${satir.baslik.slice(0, 70)}: ${son.message}`);
    if (/HTTP 401/.test(son.message)) throw new Error("API anahtarı geçersiz (401). DEEPSEEK_API_KEY secret'ını kontrol edin.");
    if (/HTTP 402/.test(son.message)) throw new Error("Bakiye yetersiz (402).");
    if (!KURU) await sb.from("firsatlar").update({ yz_hata: String(son.message).slice(0, 500) }).eq("id", satir.id);
  };

  // Birkaç ilanı aynı anda işle (194 ilan ~5 dakika)
  const kuyruk = [...satirlar];
  await Promise.all(Array.from({ length: Math.min(ESZAMANLI, kuyruk.length) }, async () => {
    while (kuyruk.length) await isle(kuyruk.shift());
  }));

  console.log(`\nBitti: ${basarili} başarılı, ${hatali} hatalı · ${sayfadan} ilanın kaynak sayfası okundu`);
  console.log(`Doldurulan: bölüm şartı ${sayac.bolum}, sınıf şartı ${sayac.sinif}, öğrenim seviyesi ${sayac.seviye}, ortalama ${sayac.gano}, son tarih ${sayac.tarih} · öğrenciye yönelik görülmeyen ${sayac.ilgisiz}`);
  if (hatali && !basarili) process.exit(1);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
