# Fırsat Radarı

Türkiye'deki üniversite öğrencileri için burs, staj, Erasmus, hackathon, sınav ve kampüs duyurularını **tek akışta toplayan** ve **profiline uyanları öne çıkaran** web uygulaması.

**Canlı:** https://firsat-paneli.vercel.app · CampusHack 2026 (MCBÜ Veri Topluluğu, 18–20 Aralık 2026)

![Tanıtım sayfası](docs/ekran/tanitim.png)

## Problem

Bir öğrenci için önemli fırsatlar onlarca yere dağılmış durumda: fakülte ve birim duyuru sayfaları, Erasmus ofisi, kariyer merkezi, TÜBİTAK, ÖSYM takvimi, vakıfların burs sayfaları, hackathon siteleri. Sonuç:

- Son başvuru tarihi **geç fark ediliyor** ya da kaçırılıyor.
- "Bu ilana başvurabilir miyim?" sorusu (okul, bölüm, sınıf, dil şartı) **her ilanda yeniden** soruluyor.
- Kendi okulunun duyuru sayfası çoğu zaman haber, ihale ve personel ilanlarıyla dolu; öğrenciye yönelik fırsat bunların arasında kayboluyor.

Bunu kendi kampüsümüzde (MCBÜ, BANÜ) gözlemledik: aynı burs duyurusu birden fazla birimin sayfasında farklı tarihlerle yayımlanıyor, öğrenci toplulukları ilanları WhatsApp gruplarında elden ele taşıyor.

## Neden önemli? (etki)

| Ölçek | Veri | Kaynak |
| --- | --- | --- |
| Dünya | **269 milyon** yükseköğretim öğrencisi (2024); yükseköğretim çağındaki nüfusun **%43**'ü | [UNESCO, Higher Education Global Trends Report](https://thepienews.com/global-he-enrolment-reaches-269-million-as-student-mobility-triples/) |
| Türkiye | **6,72 milyon** yükseköğretim öğrencisi (3,71 milyonu örgün); dünyadaki öğrencilerin yaklaşık **%2,5**'i | [YÖK verileri, Kasım 2025](https://www.trthaber.com/haber/egitim/yuksekogretimde-67-milyon-ogrenci-egitim-goruyor-925192.html) |
| Türkiye | 15–24 yaş gençlerin **%23,3**'ü ne eğitimde ne istihdamda; genç işsizliği **%15,3** | [TÜİK, İstatistiklerle Gençlik 2025](https://www.dunya.com/ekonomik-veriler/genc-nufusta-dusus-egilimi-genclerin-yuzde-233u-ne-egitimde-ne-istihdamda-haberi-825105) |
| Davranış | Öğrencilerin **%68**'i "başvurabileceğimden daha fazla burs var ama enerjim yetmiyor" diyor; **%39**'u süreci tamamen tek başına yürütüyor | [Sallie Mae, Scholarship Slip Study (2026, n=625, ABD)](https://www.sallie.com/research/scholarship-slip-study) |

Staj, burs ve hackathon gibi fırsatlar tam da istihdama geçişi kolaylaştıran araçlar. Bilgiye erişimdeki küçük bir kazanç, 6,7 milyon öğrencilik bir kitlede büyük bir etkiye dönüşür.

## Ne yapıyor?

- **Tek akış:** 199 Türk üniversitesinin duyuru sayfaları, TÜBİTAK burs/staj programları ve Türkiye'deki hackathon siteleri (Coderspace, Techcareer, CompeteRadar) 6 saatte bir otomatik taranır.
- **Sana uygun:** okul, bölüm, sınıf, öğrenim seviyesi, ilgi alanları ve şehir şartlarına göre süzülür.
- **Başvurabilir misin?** Her ilanda okul, bölüm, sınıf ve dil şartı tek tek kontrol edilir (✓ / ✗ / şart yok / bilinmiyor).
- **Bu hafta:** önümüzdeki 7 günde biten başvurular, sınav/etkinlikler ve kaydettiğin ilanlardan bitenler; tek dokunuşla paylaşılabilir haftalık özet.
- **Kaydettiklerim:** liste ve takvim görünümü, başvuru durumu takibi (Kaydedildi → Başvurdum → Sonuç bekliyor), son tarihten 7 ve 1 gün önce hatırlatma.
- **Gizlilik:** hesap anonim olabilir; e-posta yalnızca giriş için kullanılır. "Verilerimi sil" ile her şey silinir.
- **Mobil:** aynı uygulama telefonda alt sekme çubuklu arayüze dönüşür; ana ekrana eklenebilir (PWA).

| Giriş | Mobil |
| --- | --- |
| ![Giriş ekranı](docs/ekran/giris.png) | ![Mobil tanıtım](docs/ekran/mobil.png) |

### İlkeler

- **Belirsizlik kuralı:** kaynakta olmayan bilgi tahmin edilmez, "Belirsiz" yazılır.
- **İki bağlantı kuralı:** ilan sayfası ile başvuru sayfası ayrı tutulur.
- Her ilanda kaynak ve son kontrol tarihi gösterilir.

## Mimari

```mermaid
flowchart LR
  subgraph Kaynaklar
    U[199 üniversite<br/>duyuru sayfası]
    T[TÜBİTAK]
    H[Coderspace · Techcareer<br/>CompeteRadar]
  end
  subgraph GA[GitHub Actions · 6 saatte bir]
    K[scripts/topla<br/>fetch + cheerio]
    A[Kural tabanlı ayrıştırma<br/>tarih · tür · şart]
  end
  DB[(Supabase Postgres<br/>RLS · anonim oturum)]
  W[Next.js 16 · Vercel<br/>Partial Prerender]
  O((Öğrenci))
  U --> K
  T --> K
  H --> K
  K --> A -->|upsert kaynak_url| DB
  DB --> W --> O
```

| Katman | Kullanılan |
| --- | --- |
| Uygulama | Next.js 16 (App Router, Server Components, Partial Prerender), React 19, TypeScript |
| Arayüz | Tailwind CSS 4, shadcn/ui (Radix), lucide-react |
| Veri ve kimlik | Supabase (Postgres, Row Level Security, anonim oturum + e-posta ile giriş) |
| Toplayıcı | Node 22, cheerio, GitHub Actions (cron), isteğe bağlı Claude API |
| Yayın | Vercel |

Veri modeli: `firsatlar` (ilanlar; `kaynak_url` tekil), `profiller` (öğrenci profili), `kaydedilenler` (kayıtlar ve başvuru durumu).

## Neden bu çözüm? (optimizasyon)

| | Bugünkü yol | Fırsat Radarı |
| --- | --- | --- |
| Kaynak sayısı | Öğrenci tek tek 5–10 sayfayı gezer | 199 üniversite + TÜBİTAK + hackathon siteleri tek akışta |
| Güncellik | Arkadaştan, WhatsApp grubundan geç duyulur | 6 saatte bir otomatik tarama |
| Uygunluk | Her ilanda şartlar elle okunur | Profilden otomatik kontrol |
| Son tarih | Takvime elle yazılır | Kaydet → takvim + 7/1 gün kala hatırlatma |
| Maliyet | Zaman | Öğrenciye ücretsiz; işletme maliyeti ~0 ₺ (aşağıda) |

**Teknik tercihler:**

- **Zamanlanmış toplu tarama, istek başına değil.** Kaynak siteler günde 4 kez taranır; kullanıcı sayısı ne olursa olsun kaynak sitelere giden yük sabit kalır. 50 kullanıcı da 50.000 kullanıcı da aynı veritabanını okur.
- **Kural tabanlı ayrıştırma, yapay zekâ isteğe bağlı.** Tarih, tür ve şart çıkarımı düzenli ifadelerle yapılır (39 birim testi); yapay zekâ yalnızca anahtar tanımlıysa devreye girer. Maliyet ve gecikme sıfıra yakın.
- **Tekrar önleme `kaynak_url` ile.** Aynı ilan ikinci kez eklenmez, değişirse güncellenir; elle eklenmiş kayıtlara dokunulmaz.
- **Ücretsiz katmanlar.** GitHub Actions (public repo), Supabase ve Vercel ücretsiz katmanlarıyla çalışır.
- **Partial Prerender.** Sayfaların iskeleti önceden hazırlanır, yalnızca kişiye özel kısım istekte doldurulur; ilk açılış hızlıdır.
- **Paralel ve dayanıklı tarama.** Kaynaklar 8'erli paralel taranır; erişilemeyen site (403, sertifika, zaman aşımı) diğerlerini durdurmaz.

## Kurulum

```bash
git clone https://github.com/firsat-paneli/firsat-paneli.git
cd firsat-paneli
npm ci
```

Proje köküne `.env.local` dosyası oluşturun (commit etmeyin):

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

```bash
npm run dev      # http://localhost:3000
npm run build    # üretim derlemesi
npm run lint
```

Veritabanı şeması ve toplayıcının GitHub secret'ları için adım adım rehber: [docs/VERITABANI-KURULUMU.md](docs/VERITABANI-KURULUMU.md).

### Toplayıcı

```bash
cd scripts/topla && npm ci
node index.mjs --kuru            # yazmadan sonuçları göster
node index.mjs --kuru --sabit    # yalnızca elle tanımlı kaynaklar
node --test *.test.mjs           # birim testleri
```

Ayrıntılar: [scripts/topla/BENIOKU.md](scripts/topla/BENIOKU.md).

## Klasör yapısı

```
src/
  app/                 sayfalar: /tanitim, /giris, / (Bugün), /firsatlar, /firsat/[id], /kaydettiklerim, /profil, /baslangic
  components/
    akis/              kartlar, filtreler, Bugün, haftalık özet
    detay/             tarih kutusu, uygunluk listesi
    kayit/             kayıt listesi ve takvim
    profil/            profil formu, hatırlatma, veri silme
    tanitim/           tanıtım sayfası ve giriş formu
    tasarim/           ortak tasarım parçaları
    ui/                shadcn/ui bileşenleri
  lib/                 Supabase istemcileri, tipler, uygunluk ve tarih yardımcıları, üniversite listesi
scripts/topla/         zamanlanmış toplayıcı (GitHub Actions)
supabase/              şema değişiklikleri ve örnek veri SQL'leri
docs/                  kurulum rehberi ve ekran görüntüleri
```

## Ekip

| Üye | GitHub | Rol |
| --- | --- | --- |
| Zehra Polatdemir | [@zehrapolatdemir](https://github.com/zehrapolatdemir) | [ROL] |
| Sena | [@senasd489](https://github.com/senasd489) | [ROL] |
| Kevser | [@KevserGAZCI](https://github.com/KevserGAZCI) | [ROL] |
| [AD SOYAD] | [GITHUB] | [ROL] |

## Yol haritası

- **Kampüste pilot (Ocak 2027):** MCBÜ ve BANÜ öğrenci topluluklarıyla 200 kişilik pilot; kariyer merkezleriyle doğrulanmış ilan akışı.
- **Kaynak genişletme:** ÖSYM sınav takvimi, vakıf bursları (KYK, TEV, Türkiye Bursları), afiş görsellerinden ilan okuma (OCR).
- **Bildirim:** e-posta ve anlık bildirim ile haftalık özet.
- **Kurumlar için panel:** üniversite birimlerinin ilanlarını doğrudan girebileceği ve kaç öğrenciye ulaştığını görebileceği ekran.
