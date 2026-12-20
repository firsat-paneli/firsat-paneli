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
son gun tarih tarihi tarihli tarihleri yeni guncel onemli dikkatine ogrenci ogrencileri ogrencilerimiz ogrencilerimizin
program programi programlari egitimi
`.split(/\s+/).filter(Boolean));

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
  return k.replace(/(larinin|lerinin|lari|leri|lar|ler)$/, "").replace(/(si|su|i|u)$/, (e, _m, i, tum) => (tum.length - e.length >= 4 ? "" : e));
}

/** Başlığın konu sözcükleri (kümesi). Yıllar ve tek harfler atılır; "1416", "t3" gibi ayırt edici sayılar kalır. */
export function konuAnahtari(baslik) {
  const set = new Set();
  for (const k of sozcukler(baslik)) {
    if (KALIP.has(k) || k.length < 2) continue;
    if (/^20\d\d$/.test(k) || /^\d{1,2}$/.test(k)) continue; // yıl, gün, sıra numarası
    const g = govde(k);
    if (!KALIP.has(g) && g.length >= 2) set.add(g);
  }
  return set;
}

function tarihUyumlu(a, b) {
  if (!a || !b) return true;
  return Math.abs(Date.parse(a) - Date.parse(b)) <= 3 * 86_400_000;
}

/** İki ilan aynı fırsatı mı anlatıyor? */
export function ayniIlanMi(x, y) {
  if (x.kaynak_url && x.kaynak_url === y.kaynak_url) return true;
  if (x.kaynak_id && x.kaynak_id === y.kaynak_id) return false; // aynı kaynağın iki ayrı ilanı
  if (!tarihUyumlu(x.son_basvuru_tarihi, y.son_basvuru_tarihi)) return false;
  const a = x._anahtar ?? konuAnahtari(x.baslik), b = y._anahtar ?? konuAnahtari(y.baslik);
  if (a.size < 2 || b.size < 2) return false;
  let ortak = 0;
  for (const k of a) if (b.has(k)) ortak++;
  const kucuk = Math.min(a.size, b.size);
  // Küçük küme tamamen diğerinin içindeyse ya da en az 3 ortak sözcük küçük kümenin %70'iyse
  return ortak === kucuk || (ortak >= 3 && ortak / kucuk >= 0.7);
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
