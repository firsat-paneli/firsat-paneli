// Taranan kaynaklar.
//   tip "banu":  BANÜ'nün ortak içerik yönetim sistemi (banu.mjs). Liste /tr/<birim>/Duyuru/Liste, duyuru /tr/<birim>/d/<ad>-<no>.
//   tip "genel": diğer siteler (genel.mjs). "desen", liste sayfasındaki hangi bağlantıların ilan olduğunu söyler.
// Alanlar:
//   universite   kısa ad; profildeki üniversite seçimiyle aynı yazılmalı (src/lib/secenekler.ts)
//   sehir        kampüs/salon geçen duyurularda kullanılacak şehir
//   okulaOzel    true: bu birimin ilanları (Erasmus, öğrenci işleri…) yalnızca o üniversitenin öğrencilerine açıktır
//   hepsiIlgili  true: sitedeki her ilan öğrenciye yöneliktir (hackathon siteleri), anahtar kelime elemesi yapılmaz
//   varsayilanTur  ilan türü "duyuru"/"etkinlik" çıkarsa yerine kullanılacak tür
//   siralama     "numara": listedeki sıra yerine adresin sonundaki numaraya göre (yeniden eskiye) incele
//   tarihZorunlu true: son başvuru ya da etkinlik tarihi olmayan duyuru alınmaz (haber ağırlıklı siteler)
//   kartTuru     [desen, tür] çiftleri: liste kartındaki kategori etiketine göre tür
//   yalnizTurkiye true: yurt dışında düzenlenen / yabancı kurumların ilanları alınmaz (Türkiye işareti aranır)
//   kartSart     liste kartında bulunması gereken metin (ör. "Başvuru Aşaması")
//   baslikSuz    true: başlığında açık bir fırsat işareti olmayan duyuru alınmaz
//   sinir        kaynaktan en fazla kaç ilan incelensin (varsayılan --sinir, 12)

const banu = (id, ad, liste, ek = {}) => ({ id, ad, liste, tip: "banu", universite: "BANÜ", sehir: "Bandırma", ...ek });

const mcbu = (id, ad, liste, ek = {}) => ({
  id, ad, liste, tip: "genel", universite: "MCBÜ", sehir: "Manisa",
  desen: /^https:\/\/[a-z0-9-]+\.mcbu\.edu\.tr\/Duyuru\/[^/?#]+$/i, ...ek,
});

const baun = (id, ad, liste, ek = {}) => ({
  id, ad, liste, tip: "genel", universite: "BAÜN", sehir: "Balıkesir",
  desen: /^https:\/\/([a-z0-9-]+\.)?balikesir\.edu\.tr\/duyurular\/[a-z0-9-]+-\d{12}\/?$/i, ...ek,
});

const buu = (id, ad, liste, ek = {}) => ({
  id, ad, liste, tip: "genel", universite: "BUÜ", sehir: "Bursa", siralama: "numara", sinir: 20, tarihZorunlu: true,
  desen: /^https:\/\/(www\.)?uludag\.edu\.tr\/[a-z0-9]+\/[a-z0-9-]+-\d{4,}\/?$/i, ...ek,
});

export const KAYNAKLAR = [
  banu("banu-duyurular", "BANÜ Duyurular", "https://www.bandirma.edu.tr/tr/www/Duyuru/Liste?k=-1"),
  banu("banu-kagem", "BANÜ Kariyer Merkezi (KAGEM)", "https://kagem.bandirma.edu.tr/tr/kagem/Duyuru/Liste?k=-1"),
  banu("banu-erasmus", "BANÜ Erasmus Koordinatörlüğü", "https://erasmus.bandirma.edu.tr/tr/erasmus/Duyuru/Liste?k=-1", { okulaOzel: true }),
  banu("banu-ydyo", "BANÜ Yabancı Diller Yüksekokulu", "https://ydyo.bandirma.edu.tr/tr/ydyo/Duyuru/Liste?k=-1", { okulaOzel: true }),
  banu("banu-lee", "BANÜ Lisansüstü Eğitim Enstitüsü", "https://lee.bandirma.edu.tr/tr/lee/Duyuru/Liste?k=-1"),
  banu("banu-sksdb", "BANÜ Sağlık, Kültür ve Spor", "https://sksdb.bandirma.edu.tr/tr/sksdb/Duyuru/Liste?k=-1", { okulaOzel: true }),
  banu("banu-oidb", "BANÜ Öğrenci İşleri", "https://oidb.bandirma.edu.tr/tr/oidb/Duyuru/Liste?k=-1", { okulaOzel: true }),

  // Manisa Celal Bayar Üniversitesi: bütün birimler aynı sistem; duyuru adresi <birim>.mcbu.edu.tr/Duyuru/<ad>
  mcbu("mcbu-duyurular", "MCBÜ Duyurular", "https://www.mcbu.edu.tr/Arsiv/1/1"),
  mcbu("mcbu-ika", "MCBÜ İstihdam ve Kariyer", "https://ika.mcbu.edu.tr/", { okulaOzel: true }),
  mcbu("mcbu-uluslararasi", "MCBÜ Uluslararası İlişkiler (Erasmus)", "https://international.mcbu.edu.tr/", { okulaOzel: true }),
  mcbu("mcbu-oidb", "MCBÜ Öğrenci İşleri", "https://ogrenciisleri.mcbu.edu.tr/", { okulaOzel: true }),
  mcbu("mcbu-sks", "MCBÜ Sağlık, Kültür ve Spor", "https://sks.mcbu.edu.tr/", { okulaOzel: true }),

  // Balıkesir Üniversitesi: duyuru adresi <birim>.balikesir.edu.tr/duyurular/<ad>-<YYYYAAGGSSDD>
  baun("baun-duyurular", "Balıkesir Üniversitesi Duyurular", "https://balikesir.edu.tr/duyurular", { sinir: 15 }),
  baun("baun-kariyer", "Balıkesir Üniversitesi Kariyer Merkezi", "https://kariyer.balikesir.edu.tr/duyurular"),
  baun("baun-uluslararasi", "Balıkesir Üniversitesi Uluslararası İlişkiler (Erasmus)", "https://ulaum.balikesir.edu.tr/duyurular", { okulaOzel: true }),
  baun("baun-oidb", "Balıkesir Üniversitesi Öğrenci İşleri", "https://oidb.balikesir.edu.tr/duyurular", { okulaOzel: true }),
  baun("baun-sks", "Balıkesir Üniversitesi Sağlık, Kültür ve Spor", "https://sks.balikesir.edu.tr/duyurular", { okulaOzel: true }),

  // Bursa Uludağ Üniversitesi: duyuru adresi uludag.edu.tr/<birim>/<ad>-<numara>; listede tarih yok, duyuru sayfasından okunur
  buu("buu-duyurular", "Bursa Uludağ Üniversitesi Duyurular", "https://uludag.edu.tr/"),
  buu("buu-oidb", "Bursa Uludağ Üniversitesi Öğrenci İşleri", "https://uludag.edu.tr/oidb", { okulaOzel: true }),
  buu("buu-erasmus", "Bursa Uludağ Üniversitesi Erasmus", "https://uludag.edu.tr/erasmus", { okulaOzel: true }),
  buu("buu-sks", "Bursa Uludağ Üniversitesi Sağlık, Kültür ve Spor", "https://uludag.edu.tr/saglikkultur", { okulaOzel: true }),

  // TÜBİTAK lisans/önlisans bursları (2205, 2209, 2248), 2247-C STAR stajı ve öğrenci duyuruları (tubitak.mjs)
  { id: "tubitak", ad: "TÜBİTAK", liste: "https://tubitak.gov.tr/tr/burslar/lisans-onlisans", tip: "tubitak" },

  // TEKNOFEST: yalnızca başvurusu açık ve üniversitelilere yönelik yarışmalar ("Yıldızlar" kategorisi lise ve altı içindir)
  { id: "teknofest", ad: "TEKNOFEST", liste: "https://www.teknofest.org/tr/yarismalar/", tip: "genel", hepsiIlgili: true, varsayilanTur: "yarisma", sinir: 40,
    kartSart: /^(?!.*(yıldızlar|ortaokul|ilkokul|liseler arası)).*başvuru aşaması/is,
    desen: /^https:\/\/www\.teknofest\.org\/tr\/yarismalar\/[a-z0-9-]+\/?$/i },
  // Vakıflar Genel Müdürlüğü yükseköğrenim bursu; ihale ve kira duyuruları başlık süzgecinde elenir
  { id: "vgm", ad: "Vakıflar Genel Müdürlüğü", liste: "https://www.vgm.gov.tr/duyurular", tip: "genel", baslikSuz: true,
    desen: /^https:\/\/www\.vgm\.gov\.tr\/duyurular\/[a-z0-9-]+\/?$/i },

  // Türkiye'deki hackathon ve teknoloji etkinliği siteleri (her ilan öğrencilere yönelik; üniversite şartı yok)
  { id: "coderspace", ad: "Coderspace", liste: "https://coderspace.io/etkinlikler", tip: "genel", hepsiIlgili: true, sinir: 16,
    // kategori sayfaları (/etkinlikler/bootcamp, /hackathon…) ilan değil
    kartTuru: [[/hackathon|datathon/i, "hackathon"], [/hiring challenge|coding challenge|yarışma/i, "yarisma"], [/yetenek programı|internship|staj/i, "staj"], [/meet-up|bootcamp|zirve|summit/i, "etkinlik"]],
    desen: /^https:\/\/coderspace\.io\/etkinlikler\/(?!(bootcamp|hackathon|hackathon-datathon|datathon|meet-up|web3|yetenek-programi|hiring-challenge|coding-challenge)\/?$)[a-z0-9-]+\/?$/i },
  { id: "techcareer", ad: "Techcareer.net", liste: "https://www.techcareer.net/hackathon", tip: "genel", hepsiIlgili: true, varsayilanTur: "hackathon",
    desen: /^https:\/\/www\.techcareer\.net\/hackathon\/[a-z0-9-]+\/?$/i },
  { id: "competeradar", ad: "CompeteRadar", liste: "https://www.competeradar.com.tr/yarismalar/hackathon", tip: "genel", hepsiIlgili: true, varsayilanTur: "hackathon", sinir: 25, yalnizTurkiye: true,
    desen: /^https:\/\/www\.competeradar\.com\.tr\/yarisma\/[a-z0-9-]+\/?$/i },
];

/** Bir duyurunun yayın tarihinden kaç gün eskisine kadar bakılacağı. */
export const EN_ESKI_GUN = 45;
