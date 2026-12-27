// Fırsat toplayıcı: üniversite duyurularını ve hackathon sitelerini okur, fırsat bilgisini çıkarır, firsatlar tablosuna yazar.
//   node index.mjs           -> topla ve yaz (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY gerekir)
//   node index.mjs --kuru    -> topla, yazmadan sonuçları göster (anahtar gerekmez)
//   --sabit                  -> yalnızca elle tanımlı kaynaklar (src/lib/universiteler.json'daki otomatik üniversiteler atlanır)
//   TOPLA_PARALEL=12         -> aynı anda kaç kaynak taransın
//   --cikti x.json        -> kuru çalışmada sonuçları ekrana değil dosyaya yaz
//   --sinir 8                -> her kaynaktan en fazla kaç duyuru incelensin (varsayılan 12)
import { lookup } from "node:dns/promises";
import { appendFileSync, writeFileSync } from "node:fs";
import { EN_ESKI_GUN, KAYNAKLAR } from "./kaynaklar.mjs";
import { DOGRULAMA, detayAyristir, listeAyristir, sayfaGetir, tarayiciylaGetir } from "./banu.mjs";
import { GENEL_BASLIK, aciklamaMetni, baslikSec, baslikTemizle, birimAdiMi, genelDetay, genelListe, ingilizceyiCevir } from "./genel.mjs";
import { adresleriEsle, tekrarlariAyikla } from "./tekrar.mjs";
import { aktifIlanlar, veritabaniTemizle } from "./temizlik.mjs";
import { OTO_ALAKASIZ, OTO_FIRSAT, anilanOkul, baglantiOrnekleri, birimSiteleri, digerEnstituler, enstituluBaslik, gecmisDonem, listeSayfasiBul, okulunSehri, otomatikKaynak, sabitSayfaMi, sayfaninEnstitusu, siteninEnstitusu, universiteListesi } from "./otomatik.mjs";
import { ALAKASIZ_BASLIK, etkinlikGunuGercekMi, ilgiliMi, kuralIleAyristir, tarihleriBul, turkiyeMi, yaklasanDonem, yalnizPersonel } from "./kural.mjs";
import { belgeGetir, devamdanTarih } from "./belge.mjs";
import { yzAcik, yzIleAyristir } from "./yz.mjs";
import { istemci, kaydet } from "./kaydet.mjs";
import { satira as tubitakSatiri, tubitakTopla } from "./tubitak.mjs";

const arg = process.argv.slice(2);
const KURU = arg.includes("--kuru") || process.env.TOPLA_KURU === "1";
const SINIR = Number(arg[arg.indexOf("--sinir") + 1]) || 12;
const SADECE_SABIT = arg.includes("--sabit") || process.env.TOPLA_SABIT === "1"; // otomatik üniversiteleri atla
const PARALEL = Number(process.env.TOPLA_PARALEL) || 12;
const BIRIM_SINIRI = 6; // enstitü, Erasmus, kariyer ve öğrenci işleri sitelerinin her birinde açılacak en çok ilan
// Elle tanımlı kaynakları olan üniversitelerin alan adları (otomatik taramaya tekrar girmesin)
const ELLE_ALANLAR = new Set(["bandirma.edu.tr", "mcbu.edu.tr", "balikesir.edu.tr", "uludag.edu.tr"]);
const AYRINTI = arg.includes("--ayrinti") || process.env.TOPLA_AYRINTI === "1";
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const bugun = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
const gunFarki = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86_400_000);
const normal = (s) => s.toLocaleLowerCase("tr").replace(/[^a-zçğıöşü0-9]/g, "");

/** Üniversite ana sayfası: https://www. olmazsa www'siz, o da olmazsa http denenir. */
/** Bir birimin (enstitü, Erasmus…) sitesindeki ilan bağlantıları. Site açılmazsa boş döner. */
async function birimListesi(birim, kaynak) {
  for (const adres of birim.adresler) {
    try {
      if (birim.tahmin) await lookup(new URL(adres).hostname); // olmayan alt alan adına istek gönderilmez
      const html = await sayfaGetir(adres, { deneme: 0, sure: 10_000 });
      if (DOGRULAMA.test(html)) continue;
      const listeUrl = listeSayfasiBul(html, adres, kaynak.alan);
      // Birimin kendi sitesinden üniversitenin genel duyurularına giden bağlantı birimin listesi değildir
      const kendi = listeUrl && new URL(listeUrl).hostname === new URL(adres).hostname && listeUrl !== adres;
      const listeHtml = kendi ? await sayfaGetir(listeUrl, { deneme: 0, sure: 10_000 }).catch(() => null) : null;
      const topla = (desen) => [...(listeHtml ? genelListe(listeHtml, listeUrl, desen) : []), ...genelListe(html, adres, desen)]
        .filter((o, i, l) => l.findIndex((x) => x.url === o.url) === i);
      let ogeler = topla(kaynak.desen);
      if (ogeler.length < 2) ogeler = topla(kaynak.genisDesen);
      if (ogeler.length < 2) ogeler = topla(kaynak.serbestDesen).filter((o) => o.baslik.length >= 25);
      if (!ogeler.length) continue;
      const enstitu = !/enstit/i.test(birim.tur) ? null : birim.tur !== "enstitu" && !birim.tahmin ? birim.tur : sayfaninEnstitusu(html, adres);
      return { adres: kendi ? listeUrl : adres, ogeler, enstitu };
    } catch { /* bu adres yok ya da açılmıyor: sıradaki denenir */ }
  }
  return { adres: null, ogeler: [] };
}

async function anaSayfaGetir(ana) {
  const u = new URL(ana);
  const alan = u.hostname.replace(/^www\./, "");
  const hatalar = [];
  for (const aday of [`https://www.${alan}/`, `https://${alan}/`, `http://www.${alan}/`]) {
    try { return { html: await sayfaGetir(aday, { deneme: 0, sure: 15_000 }), url: aday }; } catch (e) { hatalar.push(e.message); }
  }
  // Bağlantı ayarı eski olan ya da bozuk yanıt başlığı gönderen siteyi tarayıcılar açabiliyor (sertifika denetimi açık kalır)
  if (hatalar.some((h) => /RENEGOTIATION|Invalid header|HTTP\/1\.1 protocol|LEAF_SIGNATURE/.test(h))) {
    const url = `https://www.${alan}/`, html = await tarayiciylaGetir(url);
    if (html && baglantiOrnekleri(html, url, 3).length === 3) return { html, url, tarayici: true };
  }
  throw new Error(hatalar.join(" | "));
}

/** Hackathon sitelerinde "duyuru"/"etkinlik" çıkan ilanlar sitenin varsayılan türünü alır. */
function turSec(kaynak, tur) {
  return kaynak.varsayilanTur && (tur === "duyuru" || tur === "etkinlik") ? kaynak.varsayilanTur : tur;
}

function satirYap(kaynak, d, k, yz) {
  const sec = (alan) => (yz && yz[alan] != null ? yz[alan] : k[alan] ?? null);
  const metin = d.aciklama || d.metin;
  const aciklama = yz?.aciklama || (metin ? (metin.length > 320 ? `${metin.slice(0, 320).replace(/\s+\S*$/, "")}…` : metin) : null);
  const satir = {
    baslik: kaynak.universite ? enstituluBaslik(d.baslik, d.enstitu ?? siteninEnstitusu(d.url)) : d.baslik,
    tur: turSec(kaynak, yz?.tur ?? k.tur),
    // Üniversite başka bir üniversitenin öğrenci alımını duyurmuşsa ilanın sahibi o üniversitedir
    kurum: (kaynak.universite && anilanOkul(d.baslik)) || kaynak.ad,
    aciklama,
    detay_linki: d.url,
    basvuru_linki: sec("basvuru_linki"),
    son_basvuru_tarihi: sec("son_basvuru_tarihi"),
    basvuru_baslangic_tarihi: sec("basvuru_baslangic_tarihi"),
    etkinlik_tarihi: sec("etkinlik_tarihi"),
    yer: sec("yer"),
    sehir: sec("sehir"),
    online: sec("online"),
    universite: yz?.universite ?? (kaynak.universite && (kaynak.okulaOzel || (kaynak.erasmusOkulaOzel && (d.birim === "erasmus" || turSec(kaynak, yz?.tur ?? k.tur) === "erasmus"))) ? kaynak.universite : "tumu"),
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
  if (yz?.min_gano != null) satir.min_gano = yz.min_gano;
  if (satir.basvuru_baslangic_tarihi && satir.son_basvuru_tarihi && satir.basvuru_baslangic_tarihi > satir.son_basvuru_tarihi) satir.basvuru_baslangic_tarihi = null;
  return satir;
}

/** Süresi geçmiş ya da artık güncel olmayan duyuruları ele. */
function guncelMi(s, yayin, kaynak) {
  if (s.son_basvuru_tarihi) return s.son_basvuru_tarihi >= bugun;
  if (s.etkinlik_tarihi && !yaklasanDonem(s.baslik, bugun)) return s.etkinlik_tarihi >= bugun;
  if (kaynak.kartSart) return true; // kartta "başvuruya açık" yazıyor
  if (s.tur === "etkinlik") return false; // günü bilinmeyen etkinlik geçmiş olabilir: gösterme
  if (kaynak.tarihZorunlu) return false; // haber ağırlıklı kaynak: tarihi olmayan duyuru fırsat sayılmaz
  if (yaklasanDonem(s.baslik, bugun) && (!yayin || gunFarki(bugun, yayin) <= EN_ESKI_GUN)) return true;
  if (!yayin) return kaynak.tip !== "genel"; // genel sitelerde yayın tarihi de yoksa güncelliği bilinemez: gösterme
  return gunFarki(bugun, yayin) <= 21; // tarihsiz duyuru: yalnızca son 3 hafta
}

const GECICI_HATA = /timeout|TIMEDOUT|ECONNRESET|ECONNREFUSED|EAI_AGAIN|HTTP 5\d\d/i;

async function main() {
  const sb = KURU ? null : istemci();
  if (!KURU && !sb) {
    console.log("SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY tanımlı değil; yazmadan (kuru) çalışılıyor.");
  }
  console.log(`Fırsat toplayıcı · ${bugun} · ${yzAcik() ? "yapay zekâ + kural" : "kural tabanlı"} ayrıştırma · kaynak başına ${SINIR} duyuru${sb ? "" : " · KURU"}`);

  const satirlar = [], basliklar = new Set(), adresler = new Set(), ozet = [];
  const ornekGosterildi = new Set();
  const ertelenen = [];
  /** Bir kaynağı tarar. Çıktı kaynak bitince toplu yazılır (kaynaklar paralel işlendiği için karışmasın). */
  async function kaynakIsle(kaynak, ikinci = false) {
    const cikti = [];
    // "Lisansüstü Öğrenci Alım İlanı" başlığını onlarca üniversite kullanır: aynı başlık yalnızca aynı kaynakta tekrardır,
    // farklı kurumların gerçekten aynı ilanını tekrarlariAyikla birleştirir
    // Bir üniversitenin iki enstitüsü de aynı başlığı kullanabilir: enstitü sitesi anahtara girer
    const baslikAnahtari = (o) => `${kaynak.id}|${o.enstitu ?? siteninEnstitusu(o.url) ?? ""}|${normal(o.baslik)}`;
    const yaz = (s) => cikti.push(s);
    const ele = (neden, baslik) => { if (AYRINTI) yaz(`  - ${neden}: ${baslik}`); };
    let tarayici = false; // içeriği tarayıcıda çizilen site: sayfalar Chrome ile okunur
    const getir = async (url, deneme = 0) => (tarayici && await tarayiciylaGetir(url)) || sayfaGetir(url, kaynak.otomatik ? { deneme, sure: 12_000 } : undefined);
    if (kaynak.tip === "tubitak") {
      let ogeler;
      try { ogeler = await tubitakTopla(getir, { bugun, bekle, yaz }); } catch (e) {
        yaz(`✗ ${kaynak.ad}: ${e.message}`);
        ozet.push([kaynak.ad, "hata", 0]);
        return cikti;
      }
      let alinan = 0;
      for (const o of ogeler) {
        if (adresler.has(o.url) || basliklar.has(normal(o.baslik))) { ele("tekrar", o.baslik); continue; }
        const satir = tubitakSatiri(o, bugun);
        adresler.add(o.url); basliklar.add(normal(o.baslik)); satirlar.push(satir); alinan++;
        yaz(`  + [${satir.tur}] ${satir.baslik} · son: ${satir.son_basvuru_tarihi ?? "Belirsiz"}${AYRINTI ? ` · ${o.url}` : ""}`);
      }
      yaz(`✓ ${kaynak.ad}: ${ogeler.length} program/duyuru, ${alinan} fırsat`);
      ozet.push([kaynak.ad, ogeler.length, alinan]);
      return cikti;
    }
    let liste;
    try {
      if (kaynak.otomatik) {
        // Ana sayfayı aç, duyuru listesini bul; bulunamazsa ana sayfadaki duyuru bağlantıları kullanılır
        let { html, url, tarayici: cizildi } = await anaSayfaGetir(kaynak.ana);
        if (cizildi) { tarayici = true; yaz("  · site tarayıcıyla açıldı"); }
        if (DOGRULAMA.test(html)) throw new Error("insan doğrulaması istiyor, atlandı");
        if (!baglantiOrnekleri(html, url, 1).length) {
          const cizilen = await tarayiciylaGetir(url);
          if (cizilen && baglantiOrnekleri(cizilen, url, 1).length) { html = cizilen; tarayici = true; yaz("  · sayfa tarayıcıyla okundu"); }
        }
        const listeUrl = listeSayfasiBul(html, url, kaynak.alan);
        let listeHtml = null;
        if (listeUrl) {
          try { listeHtml = await getir(listeUrl); } catch (e) { yaz(`  ! liste sayfası (${listeUrl}): ${e.message}`); }
        }
        // Önce dar desen (adresinde "duyuru" geçen), hiç bağlantı çıkmazsa geniş desen
        const topla = (desen) => {
          const l2 = listeHtml ? genelListe(listeHtml, listeUrl, desen) : [];
          const l1 = genelListe(html, url, desen);
          return [...l2, ...l1.filter((o) => !l2.some((x) => x.url === o.url))];
        };
        liste = topla(kaynak.desen);
        if (liste.length < 2) liste = topla(kaynak.genisDesen);
        // Adresinden anlaşılmıyorsa: duyuru sayfasındaki uzun başlıklı bağlantılar (menü bağlantıları kısadır)
        if (liste.length < 2) liste = topla(kaynak.serbestDesen).filter((o) => o.baslik.length >= 25);
        if (AYRINTI && liste.length < 2) yaz(`  · bağlantı örnekleri: ${baglantiOrnekleri(listeHtml ?? html, listeUrl ?? url).join(" ¦ ") || `yok (${html.length} harf: ${html.replace(/\s+/g, " ").slice(0, 500)})`}`);
        const birimler = birimSiteleri(html, url, kaynak.alan);
        for (const b of birimler) { // sıradaki enstitüler döngü sürerken eklenir
          const { adres, ogeler, enstitu } = await birimListesi(b, kaynak);
          const yeni = ogeler.filter((o) => !liste.some((x) => x.url === o.url));
          liste.push(...yeni.map((o) => ({ ...o, birim: b.tur, enstitu })));
          if (b.tur === "enstitu" && adres) birimler.push(...digerEnstituler(html, url, kaynak.alan, enstitu));
          if (AYRINTI && adres) yaz(`  · ${enstitu ?? b.tur}: ${adres} · ${yeni.length} ilan bağlantısı`);
        }
        if (AYRINTI) yaz(`  · liste: ${listeUrl ?? "(bulunamadı, ana sayfa)"} · ${liste.length} ilan bağlantısı`);
      } else {
        liste = kaynak.tip === "genel"
          ? genelListe(await getir(kaynak.liste), kaynak.liste, kaynak.desen)
          : listeAyristir(await getir(kaynak.liste), kaynak.liste);
      }
    } catch (e) {
      // Bağlantı kopması ve zaman aşımı geçici olabilir: tarama bitince bir kez daha denenir. Reddeden (HTTP 403) siteye yeniden gidilmez.
      if (!ikinci && GECICI_HATA.test(e.message)) { ertelenen.push(kaynak); return cikti; }
      yaz(`✗ ${kaynak.ad}: ${e.message}`);
      ozet.push([kaynak.ad, "hata", 0]);
      return cikti;
    }
    if (ikinci) yaz(`↻ ${kaynak.ad}: ikinci denemede açıldı`);
    let alinan = 0;
    // Numaralı adreslerde (…-101448) büyük numara daha yeni ilandır: önce onlara bakılır
    if (kaynak.siralama === "numara") liste.sort((x, y) => Number(/-(\d+)\/?$/.exec(y.url)?.[1] ?? 0) - Number(/-(\d+)\/?$/.exec(x.url)?.[1] ?? 0));
    // Sınır yalnızca açılan ilan sayfalarını sayar: menü bağlantıları ve ilgisiz başlıklar yer kaplamaz
    const incelenen = {}; // ana sayfa ve her birim için ayrı sayılır
    // Tarihi olan kartlar, sonra başlığında yıl ya da başvuru geçenler: sınır menü sayfalarıyla dolmasın
    if (kaynak.otomatik) {
      const oncelik = (o) => (o.yayin ? 0 : /20\d{2}|başvuru|ilan/i.test(o.baslik) ? 1 : 2);
      liste.sort((x, y) => oncelik(x) - oncelik(y));
    }
    let sayfaHatasi = 0;
    for (const oge of liste) {
      const grup = oge.birim ?? "ana";
      if ((incelenen[grup] ?? 0) >= (oge.birim ? BIRIM_SINIRI : kaynak.sinir ?? SINIR)) continue;
      if (adresler.has(oge.url)) { ele("tekrar (adres)", oge.baslik); continue; }
      if (oge.kapandi) { ele("başvurular kapandı", oge.baslik); continue; }
      if (oge.yayin && gunFarki(bugun, oge.yayin) > EN_ESKI_GUN) { ele("eski", oge.baslik); continue; }
      if (basliklar.has(baslikAnahtari(oge))) { ele("tekrar", oge.baslik); continue; }
      if (GENEL_BASLIK.test(oge.baslik.trim())) { ele("liste sayfası başlığı", oge.baslik); continue; }
      if (ALAKASIZ_BASLIK.test(oge.baslik.toLocaleLowerCase("tr"))) { ele("ilgisiz (başlık)", oge.baslik); continue; }
      if (kaynak.kartSart && !kaynak.kartSart.test(`${oge.baslik} ${oge.ozet}`)) { ele("başvuruya açık değil (kart)", oge.baslik); continue; }
      if ((kaynak.otomatik || kaynak.baslikSuz) && (oge.baslik.length < 12 || OTO_ALAKASIZ.test(oge.baslik) || !OTO_FIRSAT.test(oge.baslik))) { ele("fırsat değil (başlık)", oge.baslik); continue; }
      if (kaynak.otomatik && !oge.yayin && sabitSayfaMi(oge.baslik)) { ele("tanıtım sayfası (başlık)", oge.baslik); continue; }
      if (kaynak.otomatik && !oge.yayin && gecmisDonem(oge.baslik, bugun)) { ele("geçmiş dönem (başlık)", oge.baslik); continue; }
      incelenen[grup] = (incelenen[grup] ?? 0) + 1;
      let d;
      try {
        if (kaynak.tip === "genel") {
          const detay = genelDetay(await getir(oge.url, 1), oge.url, oge.baslik);
          if (AYRINTI && !ornekGosterildi.has(kaynak.id)) { ornekGosterildi.add(kaynak.id); yaz(`  · örnek metin (${oge.baslik}): ${detay.metin.slice(0, 400).replace(/\n/g, " ¶ ")}`); }
          if (detay.kapandi) { ele("başvurular kapandı (detay)", oge.baslik); continue; }
          // Listedeki başlık genellikle daha düzgündür; kısaltılmışsa sayfadakini kullan
          // Listede özet karışmış başlık temizlenince kısa kalmışsa ve sayfadaki başlık onunla başlıyorsa sayfadakini kullan
          const sayfadaki = detay.baslikBulundu ? baslikTemizle(detay.baslik) : "";
          const baslik = baslikSec(oge.baslik, sayfadaki || (oge.baslik.length < 10 ? baslikTemizle(detay.baslik) : ""));
          // Liste kartındaki metin (ör. "Son başvuru 20 Aralık") ilanın kendisine aittir, önce o okunur.
          // İlan başlığı sayfada bulunamadıysa sayfa metnine güvenilmez: kenar çubuğundaki başka ilanların tarihleri olabilir.
          const kart = oge.ozet && oge.ozet !== oge.baslik ? oge.ozet : "";
          const metin = [kart, detay.baslikBulundu ? detay.metin : ""].filter(Boolean).join("\n");
          if (!detay.baslikBulundu) ele("ilan başlığı sayfada yok, yalnızca kart metni kullanılıyor", oge.baslik);
          const sayfaMetni = detay.baslikBulundu ? aciklamaMetni(detay.metin, baslik) : "";
          d = { ...oge, baslik, metin: ingilizceyiCevir(metin), aciklama: sayfaMetni.length >= 60 ? sayfaMetni : aciklamaMetni(metin, baslik), baglantilar: detay.baslikBulundu ? detay.baglantilar : [], yayin: [oge.yayin, detay.yayin].find((y) => y && y <= bugun) ?? null }; // gelecekteki "yayın tarihi" etkinliğin ya da başka bir şeyin tarihidir
        } else {
          const detay = detayAyristir(await getir(oge.url), oge.url, oge.baslik);
          d = { ...oge, baslik: baslikTemizle(detay.baslik || oge.baslik), metin: detay.metin || oge.ozet, baglantilar: detay.baglantilar };
        }
      } catch (e) {
        yaz(`  ! ${oge.baslik}: ${e.message}`);
        if (++sayfaHatasi >= 4) { yaz("  ! art arda hata, kaynak bırakıldı"); break; }
        continue;
      }
      sayfaHatasi = 0;
      await bekle(400);
      // Eski sayfa her dönem yenilenmiş olabilir: metinde yılıyla yazılı, geçmemiş bir son başvuru varsa ilan günceldir
      const eskiSayfa = !!d.yayin && gunFarki(bugun, d.yayin) > EN_ESKI_GUN;
      if (eskiSayfa) d.yayin = null;
      if (birimAdiMi(d.baslik)) { ele("ilan değil (birim sayfası)", d.baslik); continue; }
      if (!kaynak.hepsiIlgili && !ilgiliMi(d.baslik, d.metin)) { ele("ilgisiz (detay)", d.baslik); continue; }
      if (yalnizPersonel(d.metin)) { ele("yalnızca personele açık", d.baslik); continue; }
      if (kaynak.yalnizTurkiye && !turkiyeMi(d.baslik, d.metin)) { ele("yurt dışı", d.baslik); continue; }
      // Yılı yazılmamış tarihler ("4 Ocak") yayın tarihine, o da yoksa bugüne göre tamamlanır
      const girdi = { baslik: d.baslik, metin: d.metin, yayin: d.yayin && d.yayin <= bugun ? d.yayin : bugun, yayinKesin: !!d.yayin || kaynak.tip !== "genel", baglantilar: d.baglantilar, kaynakId: kaynak.id, kaynakAd: kaynak.ad, sehir: (kaynak.universite && okulunSehri(anilanOkul(d.baslik))) || (kaynak.sehir ?? null), universite: kaynak.universite };
      const k = kuralIleAyristir(girdi);
      let yz = null;
      if (yzAcik()) {
        try { yz = await yzIleAyristir(girdi); } catch (e) { yaz(`  ! YZ: ${e.message} (kural sonucu kullanılıyor)`); }
        if (yz && !yz.ilgili) { ele("YZ: ilgisiz", d.baslik); continue; }
      }
      const satir = satirYap(kaynak, d, k, yz);
      if (!etkinlikGunuGercekMi(satir.baslik, satir.etkinlik_tarihi, d.yayin)) satir.etkinlik_tarihi = null;
      if (eskiSayfa && !(satir.son_basvuru_tarihi >= bugun)) { ele("eski (detay)", d.baslik); continue; }
      if (!satir.son_basvuru_tarihi && kaynak.tip === "genel") {
        const ek = await devamdanTarih({ ...d, yayin: girdi.yayin, yayinKesin: girdi.yayinKesin }, async (adres, baslik) => {
          const icerik = await getir(adres);
          if (/^\s*%PDF/.test(icerik)) return { metin: await belgeGetir({ url: adres, tur: "pdf" }) }; // uzantısı olmayan belge bağlantısı
          return genelDetay(icerik, adres, baslik);
        }, AYRINTI ? (m) => yaz(`    ~ ${m}`) : undefined);
        // Ek bu sefer açılmadıysa veritabanındaki önceki tarih silinmez (kaydet.mjs)
        if (ek?.okunamadi) satir._ekOkunamadi = true;
        if (ek?.son_basvuru_tarihi) {
          satir.son_basvuru_tarihi = ek.son_basvuru_tarihi;
          satir.basvuru_baslangic_tarihi = ek.basvuru_baslangic_tarihi ?? satir.basvuru_baslangic_tarihi;
          if (satir.basvuru_baslangic_tarihi > satir.son_basvuru_tarihi) satir.basvuru_baslangic_tarihi = null;
          if (AYRINTI) yaz(`  · tarih ekten okundu (${ek.son_basvuru_tarihi}): ${ek.kaynak} · "${ek.cumle}"`);
        } else if (AYRINTI && d.baglantilar?.length) yaz(`    ~ tarih bulunamadı, bağlantılar: ${d.baglantilar.slice(0, 8).map((b) => `${b.metin.slice(0, 40)} → ${b.url}`).join(" | ")}`);
      }
      // Sitenin kendi kategori etiketi (kartta "Meet-up", "Yetenek Programı"…) metindeki kelimelerden daha güvenilirdir
      const kartTuru = kaynak.kartTuru?.find(([desen]) => desen.test(oge.ozet ?? ""));
      if (kartTuru) satir.tur = kartTuru[1];
      if (kaynak.otomatik && /\s[|–]\s/.test(satir.baslik)) { ele("başlık yerine site adı geldi", satir.baslik); continue; }
      if (GENEL_BASLIK.test(satir.baslik.trim())) { ele("liste sayfası başlığı", satir.baslik); continue; }
      if (!guncelMi(satir, d.yayin, kaynak)) { ele(`güncel değil (son ${satir.son_basvuru_tarihi ?? "-"}, gün ${satir.etkinlik_tarihi ?? "-"}, yayın ${d.yayin})`, d.baslik); continue; }
      basliklar.add(baslikAnahtari(oge));
      adresler.add(oge.url);
      satirlar.push(satir);
      alinan++;
      if (AYRINTI && satir.son_basvuru_tarihi) { // denetim için tarihin geçtiği yer
        const hepsi = `${d.baslik}. ${d.metin}`;
        for (const t of tarihleriBul(hepsi, girdi.yayin, girdi.yayinKesin).filter((x) => x.iso === satir.son_basvuru_tarihi).slice(0, 2)) yaz(`    = ${hepsi.slice(Math.max(0, t.konum - 110), t.konum + 70).replace(/\s+/g, " ")}`);
      }
      if (AYRINTI && !satir.son_basvuru_tarihi) for (const m of d.metin.matchAll(/(?:[^\n]{1,60}\n)?[^\n]{0,90}\d{1,2}\s*(?:[./-]\s*\d{1,2}\s*[./-]\s*\d{4}|(?:ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık))[^\n]{0,60}/gi)) yaz(`    ? ${m[0].trim().replace(/\n/g, " ¶ ")}`);
      yaz(`  + [${satir.tur}] ${satir.baslik} · son: ${satir.son_basvuru_tarihi ?? "Belirsiz"} · gün: ${satir.etkinlik_tarihi ?? "-"}${AYRINTI ? ` · ${d.url}` : ""}`);
    }
    yaz(`✓ ${kaynak.ad}: ${liste.length} duyuru, ${alinan} fırsat`);
    ozet.push([kaynak.ad, liste.length, alinan]);
    return cikti;
  }

  // Sabit kaynaklar + listedeki bütün üniversiteler (elle tanımlı olanlar hariç); aynı anda PARALEL kaynak
  const elle = new Set(KAYNAKLAR.map((k) => k.universite).filter(Boolean));
  const otomatikler = SADECE_SABIT ? [] : universiteListesi().filter((u) => !elle.has(u.ad) && !ELLE_ALANLAR.has(u.alan)).map((u) => ({ ...otomatikKaynak(u), alan: u.alan }));
  const tumKaynaklar = [...KAYNAKLAR, ...otomatikler];
  console.log(`${KAYNAKLAR.length} sabit kaynak, ${otomatikler.length} üniversite (otomatik)`);
  const hepsiniIsle = async (kaynaklar, ikinci) => {
    let sira = 0;
    await Promise.all(Array.from({ length: PARALEL }, async () => {
      while (sira < kaynaklar.length) {
        const cikti = await kaynakIsle(kaynaklar[sira++], ikinci);
        if (cikti.length) console.log(cikti.join("\n"));
      }
    }));
  };
  await hepsiniIsle(tumKaynaklar);
  if (ertelenen.length) {
    console.log(`Geçici hata veren ${ertelenen.length} kaynak yeniden deneniyor`);
    await hepsiniIsle(ertelenen, true);
  }

  // Aynı ilan farklı kaynaklardan farklı başlıklarla gelebilir: hem bu turdakiler hem veritabanındakilerle karşılaştır
  let mevcut = [];
  if (sb) {
    try { mevcut = await aktifIlanlar(sb, bugun); } catch (e) { console.log(`! Mevcut ilanlar okunamadı, yalnızca bu turdaki tekrarlar ayıklanıyor: ${e.message}`); }
  }
  const { tut, ele: tekrarlar } = tekrarlariAyikla(adresleriEsle(satirlar, mevcut), mevcut);
  if (tekrarlar.length) {
    console.log(`Tekrar ayıklama: ${tekrarlar.length} ilan aynı fırsatın kopyası olduğu için yazılmadı`);
    for (const t of tekrarlar) console.log(`  = ${t.satir.baslik} (${t.satir.kurum}) → ${t.yerine}`);
  }
  satirlar.length = 0;
  satirlar.push(...tut);

  let sonuc = { yazilan: 0, atlanan: 0 };
  if (sb) {
    sonuc = await kaydet(sb, satirlar);
    console.log(`Veritabanı: ${sonuc.yazilan} satır eklendi/güncellendi, ${sonuc.atlanan} elle düzenlenmiş satır atlandı.`);
    try {
      const t = await veritabaniTemizle(sb, { bugun });
      console.log(`Temizlik: ${t.duzeltilen} başlık düzeltildi, ${t.silinen} tekrar/liste sayfası silindi.`);
    } catch (e) {
      console.log(`! Temizlik yapılamadı: ${e.message}`);
    }
  } else if (arg.includes("--cikti")) {
    writeFileSync(arg[arg.indexOf("--cikti") + 1], JSON.stringify(satirlar));
    console.log(`${satirlar.length} ilan dosyaya yazıldı`);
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
  if (ozet.filter((o) => o[1] !== "hata").length === 0) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
