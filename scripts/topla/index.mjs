// Fırsat toplayıcı: üniversite duyurularını ve hackathon sitelerini okur, fırsat bilgisini çıkarır, firsatlar tablosuna yazar.
//   node index.mjs           -> topla ve yaz (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY gerekir)
//   node index.mjs --kuru    -> topla, yazmadan sonuçları göster (anahtar gerekmez)
//   --sinir 8                -> her kaynaktan en fazla kaç duyuru incelensin (varsayılan 12)
import { appendFileSync } from "node:fs";
import { EN_ESKI_GUN, KAYNAKLAR } from "./kaynaklar.mjs";
import { detayAyristir, listeAyristir, sayfaGetir } from "./banu.mjs";
import { genelDetay, genelListe, ingilizceyiCevir } from "./genel.mjs";
import { ALAKASIZ_BASLIK, ilgiliMi, kuralIleAyristir } from "./kural.mjs";
import { yzAcik, yzIleAyristir } from "./yz.mjs";
import { istemci, kaydet } from "./kaydet.mjs";

const arg = process.argv.slice(2);
const KURU = arg.includes("--kuru") || process.env.TOPLA_KURU === "1";
const SINIR = Number(arg[arg.indexOf("--sinir") + 1]) || 12;
const AYRINTI = arg.includes("--ayrinti") || process.env.TOPLA_AYRINTI === "1";
const ele = (neden, baslik) => { if (AYRINTI) console.log(`  - ${neden}: ${baslik}`); };
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const bugun = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
const gunFarki = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86_400_000);
const normal = (s) => s.toLocaleLowerCase("tr").replace(/[^a-zçğıöşü0-9]/g, "");

/** Hackathon sitelerinde "duyuru"/"etkinlik" çıkan ilanlar sitenin varsayılan türünü alır. */
function turSec(kaynak, tur) {
  return kaynak.varsayilanTur && (tur === "duyuru" || tur === "etkinlik") ? kaynak.varsayilanTur : tur;
}

function satirYap(kaynak, d, k, yz) {
  const sec = (alan) => (yz && yz[alan] != null ? yz[alan] : k[alan] ?? null);
  const aciklama = yz?.aciklama || (d.metin ? d.metin.slice(0, 320).replace(/\s+\S*$/, "") + (d.metin.length > 320 ? "…" : "") : null);
  const satir = {
    baslik: d.baslik,
    tur: turSec(kaynak, yz?.tur ?? k.tur),
    kurum: kaynak.ad,
    aciklama,
    detay_linki: d.url,
    basvuru_linki: sec("basvuru_linki"),
    son_basvuru_tarihi: sec("son_basvuru_tarihi"),
    basvuru_baslangic_tarihi: sec("basvuru_baslangic_tarihi"),
    etkinlik_tarihi: sec("etkinlik_tarihi"),
    yer: sec("yer"),
    sehir: sec("sehir"),
    online: sec("online"),
    universite: yz?.universite ?? (kaynak.okulaOzel && kaynak.universite ? kaynak.universite : "tumu"),
    uygun_bolumler: yz?.uygun_bolumler ?? [],
    uygun_siniflar: yz?.uygun_siniflar ?? [],
    dil_sarti_dil: yz?.dil_sarti_dil ?? null,
    dil_sarti_seviye: yz?.dil_sarti_seviye ?? null,
    kaynak_id: kaynak.id,
    son_kontrol_tarihi: bugun,
    kaynak_url: d.url,
    otomatik: true,
  };
  if (yz?.seviyeler?.length) satir.seviyeler = yz.seviyeler;
  if (yz?.kurum_tipi) satir.kurum_tipi = yz.kurum_tipi;
  if (yz?.sinav_sarti) satir.sinav_sarti = yz.sinav_sarti;
  if (satir.basvuru_baslangic_tarihi && satir.son_basvuru_tarihi && satir.basvuru_baslangic_tarihi > satir.son_basvuru_tarihi) satir.basvuru_baslangic_tarihi = null;
  return satir;
}

/** Süresi geçmiş ya da artık güncel olmayan duyuruları ele. */
function guncelMi(s, yayin, kaynak) {
  if (s.son_basvuru_tarihi) return s.son_basvuru_tarihi >= bugun;
  if (s.etkinlik_tarihi) return s.etkinlik_tarihi >= bugun;
  if (s.tur === "etkinlik") return false; // günü bilinmeyen etkinlik geçmiş olabilir: gösterme
  if (kaynak.tarihZorunlu) return false; // haber ağırlıklı kaynak: tarihi olmayan duyuru fırsat sayılmaz
  if (!yayin) return kaynak.tip !== "genel"; // genel sitelerde yayın tarihi de yoksa güncelliği bilinemez: gösterme
  return gunFarki(bugun, yayin) <= 21; // tarihsiz duyuru: yalnızca son 3 hafta
}

async function main() {
  const sb = KURU ? null : istemci();
  if (!KURU && !sb) {
    console.log("SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY tanımlı değil; yazmadan (kuru) çalışılıyor.");
  }
  console.log(`Fırsat toplayıcı · ${bugun} · ${yzAcik() ? "yapay zekâ + kural" : "kural tabanlı"} ayrıştırma · kaynak başına ${SINIR} duyuru${sb ? "" : " · KURU"}`);

  const satirlar = [], basliklar = new Set(), adresler = new Set(), ozet = [];
  const ornekGosterildi = new Set();
  for (const kaynak of KAYNAKLAR) {
    let liste;
    try {
      liste = kaynak.tip === "genel"
        ? genelListe(await sayfaGetir(kaynak.liste), kaynak.liste, kaynak.desen)
        : listeAyristir(await sayfaGetir(kaynak.liste), kaynak.liste);
    } catch (e) {
      console.log(`✗ ${kaynak.ad}: ${e.message}`);
      ozet.push([kaynak.ad, "hata", 0]);
      continue;
    }
    let alinan = 0;
    // Numaralı adreslerde (…-101448) büyük numara daha yeni ilandır: önce onlara bakılır
    if (kaynak.siralama === "numara") liste.sort((x, y) => Number(/-(\d+)\/?$/.exec(y.url)?.[1] ?? 0) - Number(/-(\d+)\/?$/.exec(x.url)?.[1] ?? 0));
    for (const oge of liste.slice(0, kaynak.sinir ?? SINIR)) {
      if (adresler.has(oge.url)) { ele("tekrar (adres)", oge.baslik); continue; }
      if (oge.kapandi) { ele("başvurular kapandı", oge.baslik); continue; }
      if (oge.yayin && gunFarki(bugun, oge.yayin) > EN_ESKI_GUN) { ele("eski", oge.baslik); continue; }
      if (basliklar.has(normal(oge.baslik))) { ele("tekrar", oge.baslik); continue; }
      if (ALAKASIZ_BASLIK.test(oge.baslik.toLocaleLowerCase("tr"))) { ele("ilgisiz (başlık)", oge.baslik); continue; }
      let d;
      try {
        if (kaynak.tip === "genel") {
          const detay = genelDetay(await sayfaGetir(oge.url), oge.url, oge.baslik);
          if (AYRINTI && !ornekGosterildi.has(kaynak.id)) { ornekGosterildi.add(kaynak.id); console.log(`  · örnek metin (${oge.baslik}): ${detay.metin.slice(0, 400).replace(/\n/g, " ¶ ")}`); }
          if (detay.kapandi) { ele("başvurular kapandı (detay)", oge.baslik); continue; }
          // Listedeki başlık genellikle daha düzgündür; kısaltılmışsa sayfadakini kullan
          const baslik = oge.baslik.length >= 10 && !/(\.\.\.|…)$/.test(oge.baslik) ? oge.baslik : detay.baslik || oge.baslik;
          // Liste kartındaki metin (ör. "Son başvuru 20 Aralık") ilanın kendisine aittir, önce o okunur.
          // İlan başlığı sayfada bulunamadıysa sayfa metnine güvenilmez: kenar çubuğundaki başka ilanların tarihleri olabilir.
          const kart = oge.ozet && oge.ozet !== oge.baslik ? oge.ozet : "";
          const metin = [kart, detay.baslikBulundu ? detay.metin : ""].filter(Boolean).join("\n");
          if (!detay.baslikBulundu) ele("ilan başlığı sayfada yok, yalnızca kart metni kullanılıyor", oge.baslik);
          d = { ...oge, baslik, metin: ingilizceyiCevir(metin), baglantilar: detay.baslikBulundu ? detay.baglantilar : [], yayin: oge.yayin ?? detay.yayin };
        } else {
          const detay = detayAyristir(await sayfaGetir(oge.url), oge.url, oge.baslik);
          d = { ...oge, baslik: detay.baslik || oge.baslik, metin: detay.metin || oge.ozet, baglantilar: detay.baglantilar };
        }
      } catch (e) {
        console.log(`  ! ${oge.baslik}: ${e.message}`);
        continue;
      }
      await bekle(400);
      if (d.yayin && gunFarki(bugun, d.yayin) > EN_ESKI_GUN) { ele("eski (detay)", d.baslik); continue; }
      if (!kaynak.hepsiIlgili && !ilgiliMi(d.baslik, d.metin)) { ele("ilgisiz (detay)", d.baslik); continue; }
      // Yılı yazılmamış tarihler ("4 Ocak") yayın tarihine, o da yoksa bugüne göre tamamlanır
      const girdi = { baslik: d.baslik, metin: d.metin, yayin: d.yayin ?? bugun, baglantilar: d.baglantilar, kaynakId: kaynak.id, kaynakAd: kaynak.ad, sehir: kaynak.sehir, universite: kaynak.universite };
      const k = kuralIleAyristir(girdi);
      let yz = null;
      if (yzAcik()) {
        try { yz = await yzIleAyristir(girdi); } catch (e) { console.log(`  ! YZ: ${e.message} (kural sonucu kullanılıyor)`); }
        if (yz && !yz.ilgili) { ele("YZ: ilgisiz", d.baslik); continue; }
      }
      const satir = satirYap(kaynak, d, k, yz);
      // Sitenin kendi kategori etiketi (kartta "Meet-up", "Yetenek Programı"…) metindeki kelimelerden daha güvenilirdir
      const kartTuru = kaynak.kartTuru?.find(([desen]) => desen.test(oge.ozet ?? ""));
      if (kartTuru) satir.tur = kartTuru[1];
      if (!guncelMi(satir, d.yayin, kaynak)) { ele(`güncel değil (son ${satir.son_basvuru_tarihi ?? "-"}, gün ${satir.etkinlik_tarihi ?? "-"}, yayın ${d.yayin})`, d.baslik); continue; }
      basliklar.add(normal(oge.baslik));
      adresler.add(oge.url);
      satirlar.push(satir);
      alinan++;
      console.log(`  + [${satir.tur}] ${satir.baslik} · son: ${satir.son_basvuru_tarihi ?? "Belirsiz"} · gün: ${satir.etkinlik_tarihi ?? "-"}${AYRINTI ? ` · ${d.url}` : ""}`);
    }
    console.log(`✓ ${kaynak.ad}: ${liste.length} duyuru, ${alinan} fırsat`);
    ozet.push([kaynak.ad, liste.length, alinan]);
  }

  let sonuc = { yazilan: 0, atlanan: 0 };
  if (sb) {
    sonuc = await kaydet(sb, satirlar);
    console.log(`Veritabanı: ${sonuc.yazilan} satır eklendi/güncellendi, ${sonuc.atlanan} elle düzenlenmiş satır atlandı.`);
  } else {
    console.log(JSON.stringify(satirlar, null, 2));
  }

  if (process.env.GITHUB_STEP_SUMMARY) {
    const md = [`### Fırsat toplayıcı · ${bugun}`, "", `Ayrıştırma: ${yzAcik() ? "yapay zekâ + kural" : "kural tabanlı"} · ${sb ? `${sonuc.yazilan} satır yazıldı` : "kuru çalıştırma (yazılmadı)"}`, "",
      "| Kaynak | Duyuru | Fırsat |", "| --- | --- | --- |", ...ozet.map((o) => `| ${o.join(" | ")} |`), "",
      "| Tür | Başlık | Son başvuru | Gün |", "| --- | --- | --- | --- |",
      ...satirlar.map((s) => `| ${s.tur} | [${s.baslik.replace(/\|/g, "/")}](${s.detay_linki}) | ${s.son_basvuru_tarihi ?? "Belirsiz"} | ${s.etkinlik_tarihi ?? "-"} |`)].join("\n");
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + "\n");
  }
  if (ozet.every((o) => o[1] === "hata")) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
