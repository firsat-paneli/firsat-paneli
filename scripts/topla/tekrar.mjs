// Aynı ilanın farklı kaynaklardan farklı başlıklarla gelmesini ayıklar.
// Örnek: "1416 Bursları 2026 Başvuruları Hakkında" (YTÜ), "2026 Yılı 1416 Bursları Başvuru ve Tercih Kılavuzu Duyurusu" (Fırat)
// ve "1416 Bursları 2026 Yılı Başvuruları Başladı" (Medeniyet) tek ilandır.
//
// Yöntem: başlıktan konu sözcükleri çıkarılır (yıl, "başvuru", "başladı", "hakkında" gibi kalıp sözcükler atılır).
// İki ilan farklı kaynaktan geliyorsa, konu sözcüklerinin çoğu ortaksa ve son başvuru tarihleri çelişmiyorsa aynı sayılır.
// Aynı kaynaktaki iki ilan hiçbir zaman birleştirilmez (ör. aynı şirketin iki ayrı staj pozisyonu).

const KALIP = new Set(`
yil yili donem donemi akademik egitim ogretim guz bahar yariyil yariyili
basvuru basvurusu basvurulari basvurular basvuruya basvuruda basvuruyu
basladi basliyor baslamistir baslamaktadir basladik baslayacak
acildi acilmistir acilacak acik uzatildi uzatilmistir devam ediyor suruyor
hakkinda hakkindaki duyuru duyurusu duyurulari ilan ilani ilanlari ilanimiz bilgilendirme bilgilendirmesi
kapsaminda kapsamindaki universitemize universitemiz universitemizde universitemizin universite universitesi
tahsis edilen kontenjan kontenjanlari kontenjanlar kilavuzu kilavuz tercih tercihleri sureci surec
ve ile icin olan olarak bir bu da de ya veya mi
son gun kadar tarihine tarih tarihi tarihli tarihleri suresi sure uzatimi uzatma yeni guncel onemli dikkatine ogrenci ogrencileri ogrencilerimiz ogrencilerimizin
program programi programlari egitimi rektorlugu sona eriyor erdi eriyor eren
`.split(/\s+/).filter(Boolean));

// Birçok farklı ilanda geçen genel konu sözcükleri. İki ilanın aynı sayılması için bunların dışında da
// ortak, ayırt edici sözcükleri olmalı (ör. "Erasmus Öğrenim Hareketliliği" her üniversitede ayrı bir ilandır).
const GENEL_KONU = new Set(`
erasmus ka131 ka171 ka152 ka220 ogrenim hareketlilik hareketliligi hareketliligin
staj stajyer staji stajlari lisansustu yuksek lisans doktora alim alimi uluslararasi
burs bursu burslari sinav sinavi ingilizce yabanci dil yeterlik seviye tespit teknoloj yarisma yarismalari
egitim kurs kursu sertifika etkinlik etkinligi seminer konferans webinar kariyer is personel
ogretim uyesi elemani gorevlisi gorevli arastirma tesvik odenegi universite
`.split(/\s+/).filter(Boolean));
// Gövdelenmiş halleri de (ör. "uluslararasi" -> "uluslarara") karşılaştırmaya girsin
const GENEL_GOVDE = new Set([...GENEL_KONU].map(govde));
const genelMi = (k) => GENEL_KONU.has(k) || GENEL_GOVDE.has(k);

/** Türkçe harfleri ve şapkalı harfleri düzleştirip sözcüklere ayırır. */
function sozcukler(s) {
  return (s ?? "")
    .toLocaleLowerCase("tr")
    .replace(/[âà]/g, "a").replace(/[îì]/g, "i").replace(/[ûù]/g, "u")
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[’'`]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** Kaba gövdeleme: çoğul ve iyelik ekleri ("burslari" -> "burs", "programlari" -> "program"). */
function govde(k) {
  if (/^\d+$/.test(k)) return k;
  return k.replace(/(larinin|lerinin|lari|leri|lar|ler)$/, "").replace(/(si|su|i|u)$/, (e, _m, i, tum) => (tum.length - e.length >= 4 ? "" : tum.length > 4 ? e.slice(0, -1) : e)); // "bursu" -> "burs"
}

/** Başlığın konu sözcükleri (kümesi). Yıllar ve tek harfler atılır; "1416", "t3" gibi ayırt edici sayılar kalır. */
export function konuAnahtari(baslik) {
  const set = new Set();
  // Başlıktaki takvim günü ("11 Ocak 2027'de Sona Eriyor", "28 Şubat") konu değildir
  const gunsuz = (baslik ?? "").replace(/(?<!\d)\d{1,2}\s+(ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)(\s+20\d\d)?(['’](de|da|te|ta|e|a|ye|ya))?(?![a-zçğıöşü])/giu, " ");
  for (const k of sozcukler(gunsuz)) {
    if (KALIP.has(k) || (k.length < 2 && !/^\d$/.test(k))) continue; // tek harf atılır, tek rakam (sınav sıra no) kalır
    if (/^20\d\d$/.test(k)) continue; // yıl (sıra numaraları kalır: "e-YDS 2027/6" ile "2027/2" ayrı sınavdır)
    const g = govde(k);
    if (!KALIP.has(g) && (g.length >= 2 || /^\d$/.test(g))) set.add(g);
  }
  return set;
}

/** Başlıkta adı geçen üniversite ("Selçuk Üniversitesi Rektörlüğü-Lisansüstü…" -> "selcuk"); yoksa null. */
function anilanUniversite(baslik) {
  const m = /^\s*((?:\p{L}+\s+){1,4})üniversitesi/iu.exec(baslik ?? "");
  return m ? sozcukler(m[1]).join(" ") : null;
}

function tarihUyumlu(a, b) {
  if (!a || !b) return true;
  return Math.abs(Date.parse(a) - Date.parse(b)) <= 3 * 86_400_000;
}

/** Okulun kendi işlemi olan konular: başka kurumun aynı başlıklı ilanı ayrı ilandır (ulusal burslar hariç). */
const OKULUN_ISLEMI = /lisansüstü|yüksek lisans|doktora|enstitüsü|yatay geçiş|dikey geçiş|çift ?ana ?dal|yan ?dal|yemek bursu|kısmi zamanlı|özel öğrenci|erasmus|tömer|iş ?kur/i;
const ULUSAL = /1416|ylsy|tübitak|yök |teknofest|mundus/i;

/** Adresin değişmeyen kısmı: site aynı sayfayı bir "www" ile bir onsuz verebilir. */
export const adresAnahtari = (url) => String(url ?? "").replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");

/** Veritabanındaki ilan başka yazılışlı adresle geldiyse eski adresini korur; yoksa ilan ikinci kez eklenir ve kaydedenler onu kaybeder. */
export function adresleriEsle(satirlar, mevcut) {
  const eski = new Map(mevcut.filter((m) => m.kaynak_url).map((m) => [adresAnahtari(m.kaynak_url), m.kaynak_url]));
  const ayni = new Set(mevcut.map((m) => m.kaynak_url));
  return satirlar.map((s) => (ayni.has(s.kaynak_url) ? s : { ...s, kaynak_url: eski.get(adresAnahtari(s.kaynak_url)) ?? s.kaynak_url }));
}

const sunucu = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
/** Üniversitenin ana sitesiyle biriminin sitesinde ("munzur.edu.tr" ve "lee.munzur.edu.tr") aynı konulu ilan mı? */
function ikiSitedeAyni(x, y) {
  const a = sunucu(x.kaynak_url ?? x.detay_linki), b = sunucu(y.kaynak_url ?? y.detay_linki);
  if (!a || !b || !(a.endsWith(`.${b}`) || b.endsWith(`.${a}`)) || !tarihUyumlu(x.son_basvuru_tarihi, y.son_basvuru_tarihi)) return false;
  const konu = (s) => [...(s._anahtar ?? konuAnahtari(s.baslik))].filter((k) => !k.startsWith("enstit")).sort().join(" ");
  return konu(x).length > 5 && konu(x) === konu(y);
}

/** İki ilan aynı fırsatı mı anlatıyor? */
export function ayniIlanMi(x, y) {
  if (x.kaynak_url && y.kaynak_url && adresAnahtari(x.kaynak_url) === adresAnahtari(y.kaynak_url)) return true;
  if (x.kaynak_id && x.kaynak_id === y.kaynak_id) return ikiSitedeAyni(x, y); // aynı kaynağın iki ayrı ilanı birleşmez
  if (!tarihUyumlu(x.son_basvuru_tarihi, y.son_basvuru_tarihi)) return false;
  // Yılda bir açılan tek ulusal program; her okul başka cümleyle duyurur ("… için 11 Ocak'a kadar vaktin var!")
  if ([x, y].every((s) => /ulusal staj program/i.test(s.baslik) && /başvuru/i.test(s.baslik))) return true;
  // Başka bir üniversitenin ilanını iki okul da duyurmuşsa duyuran kurumun farklı olması önemsizdir
  const anilan = anilanUniversite(x.baslik);
  const ayniUniversite = !!anilan && anilan === anilanUniversite(y.baslik);
  // Üniversiteye özgü ilan türleri: farklı kurumun ilanı farklı fırsattır
  if (!ayniUniversite && x.kurum && y.kurum && x.kurum !== y.kurum) {
    const turler = ["erasmus", "yukseklisans", "kadro"];
    if (turler.includes(x.tur) && turler.includes(y.tur) || turler.includes(x.tur ?? y.tur)) return false;
    if ([x, y].some((s) => OKULUN_ISLEMI.test(s.baslik)) && ![x, y].some((s) => ULUSAL.test(s.baslik))) return false;
  }
  const a = x._anahtar ?? konuAnahtari(x.baslik), b = y._anahtar ?? konuAnahtari(y.baslik);
  if (a.size < 2 || b.size < 2) return false;
  // Sayılar (1416, 2205, sınav sıra no) iki tarafta da varsa aynı olmalı
  const sayiA = [...a].filter((k) => /^\d+$/.test(k)).sort().join(), sayiB = [...b].filter((k) => /^\d+$/.test(k)).sort().join();
  if (sayiA && sayiB && sayiA !== sayiB) return false;
  let ortak = 0;
  for (const k of a) if (b.has(k)) ortak++;
  const kucuk = Math.min(a.size, b.size);
  // Küçük küme tamamen diğerinin içindeyse ya da en az 3 ortak sözcük küçük kümenin %70'iyse
  if (!(ortak === kucuk || (ortak >= 3 && ortak / kucuk >= 0.7))) return false;
  // Ayırt edici ortak sözcük şartı: en az 2 tane ya da 3+ haneli bir program numarası (1416, 2205)
  const ayirici = [...a].filter((k) => b.has(k) && !genelMi(k));
  if (ayniUniversite && ortak >= 2 && ortak === kucuk) return true;
  if (ayirici.length >= 2 || ayirici.some((k) => /^\d{3,}$/.test(k))) return true;
  // Tek ayırt edici sözcük ("Ulusal Staj Programı") yalnızca kısa başlık uzun olanın içinde kalıyorsa ve
  // uzun başlıkta en fazla bir ayırt edici sözcük fazlaysa yeter ("TEV Bursu" ile "TEV-Garring Danimarka Bursu" ayrıdır)
  if (ayirici.length === 1 && ortak === kucuk) {
    const [buyuk, kucukKume] = a.size >= b.size ? [a, b] : [b, a];
    const fazla = [...buyuk].filter((k) => !kucukKume.has(k) && !genelMi(k));
    return fazla.length <= 1;
  }
  return false;
}

/** Bir grup içinde tutulacak ilan: elle girilmiş > daha çok bilgi > genel (tüm üniversiteler) > kısa ve temiz başlık. */
export function puan(s) {
  let p = 0;
  if (s.otomatik === false) p += 100;
  if (s.son_basvuru_tarihi) p += 8;
  if (s.basvuru_linki) p += 4;
  if (s.etkinlik_tarihi) p += 2;
  if (s.aciklama && s.aciklama.length > 80) p += 2;
  if (s.universite === "tumu") p += 1;
  p -= Math.max(0, (s.baslik?.length ?? 0) - 90) / 30; // çok uzun başlık hafif ceza
  return p;
}

/**
 * Satırları gruplar. Döner: { tut: [...], ele: [{ satir, yerine }] }.
 * mevcut: veritabanında zaten duran satırlar; bunlarla çakışan yeni satır eklenmez (mevcut satır kalır).
 */
export function tekrarlariAyikla(satirlar, mevcut = []) {
  // Aynı adresteki satır, veritabanındaki ilanın güncellemesidir: eski kaydın yerine geçer ve her zaman yazılır
  const yeniAdresler = new Set(satirlar.map((s) => s.kaynak_url));
  const eski = mevcut.filter((m) => !yeniAdresler.has(m.kaynak_url)).map((s) => ({ ...s, _mevcut: true }));
  const mevcutAdresler = new Set(mevcut.map((m) => m.kaynak_url));
  const yeni = satirlar.map((s) => (mevcutAdresler.has(s.kaynak_url) ? { ...s, _guncelleme: true } : s));
  const hepsi = [...eski, ...yeni].map((s) => ({ ...s, _anahtar: konuAnahtari(s.baslik) }));
  const gruplar = [];
  for (const s of hepsi) {
    const g = gruplar.find((gr) => gr.some((x) => ayniIlanMi(x, s)));
    if (g) g.push(s); else gruplar.push([s]);
  }
  const tut = [], ele = [];
  for (const g of gruplar) {
    // Veritabanında zaten olan satır varsa o kalır (kaydedenlerin bağlantısı kopmasın); yoksa en yüksek puanlı
    const mevcutlar = g.filter((s) => s._mevcut || s._guncelleme);
    const kazanan = (mevcutlar.length ? mevcutlar : g).reduce((a, b) => (puan(b) > puan(a) ? b : a));
    for (const s of g) {
      if (s._mevcut) continue; // veritabanındaki satıra burada dokunulmaz (temizlik adımı karar verir)
      if (s === kazanan || s._guncelleme) { tut.push(temizle(s)); continue; }
      ele.push({ satir: temizle(s), yerine: kazanan.baslik });
    }
  }
  return { tut, ele };
}

function temizle(s) {
  const { _anahtar, _mevcut, _guncelleme, ...geri } = s;
  return geri;
}
