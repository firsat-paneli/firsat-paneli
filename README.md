# Fırsat Radarı 

Üniversite öğrencileri için burs, staj, Erasmus, sınav ve kampüs duyurularını tek yerde toplayan, **profiline uyanları öne çıkaran** web uygulaması. Türkiye genelinde yaklaşık 195 üniversitenin duyurularını otomatik toplar; pilot okul Bandırma Onyedi Eylül Üniversitesi (BANÜ).

**Canlı:** https://firsat-paneli.vercel.app · **Yedek demo videosu:** [YEDEK VİDEO BAĞLANTISI] (canlı demo aksarsa)

CampusHack 2026 (MCBÜ Veri Topluluğu, 18–20 Aralık 2026) için geliştirildi.

**Örnek kullanıcı:** canlı sitede **Oturum aç** ile `senasadik489@gmail.com` / `489277` bilgileriyle giriş yapabilirsiniz.

| Fırsatlar (masaüstü) | Bugün (mobil) |
| --- | --- |
| ![Fırsatlar listesi](docs/ekran/firsatlar.png) | ![Bugün ekranı, mobil](docs/ekran/bugun-mobil.png) |

## Sorun

Bir öğrenci için önemli fırsatlar onlarca yere dağılmış durumda: ÖSYM takvimi, fakülte duyuruları, Erasmus ofisi, vakıfların burs sayfaları, İŞKUR... Son başvuru tarihi kaçırılıyor, "bu bana uygun mu?" sorusu her ilanda yeniden soruluyor.

## Ne yapıyor?

- **Bugün:** profiline uyan fırsat sayısı, son ziyaretten beri eklenen ilanlar, 14 gün içinde biten başvurular, yaklaşan sınav ve etkinlikler, başvuru takibin.
- **Bu hafta:** Bugün ekranında önümüzdeki 7 günde biten başvurular, sınav/etkinlikler ve kaydettiğin ilanlardan bitenler; tek dokunuşla paylaşılabilen haftalık özet.
- **Fırsatlar:** kare kart ızgarası; arama, tür çipleri, şehir/biçim/“son tarihi yaklaşanlar”/“süresi geçenler” filtreleri; son tarihe, eklenme zamanına ya da uygunluğa göre sıralama; yeni ilanlarda “Yeni” etiketi. “Sana uygun” sekmesi okul, seviye, bölüm, sınıf, not ortalaması ve dil şartlarına göre süzer. Şartı bilinmeyen ilanlar “uygun” değil “kontrol gerekli” olarak işaretlenir.
- **İlan öner:** kulüpler ve öğrenciler etkinlik ya da fırsat önerir; yöneticiler `/yonetim` sayfasından yayınlar. Hata bildirimleri de aynı sayfada kapatılır.
- **Detay:** son başvuru ve sınav/etkinlik günü yan yana; okul, bölüm, sınıf ve dil şartı için tek tek **uygunluk kontrolü** (✓ / ✗ / şart yok / bilinmiyor). “Detaylar” ve “Başvuruya git” ayrı bağlantılardır.
- **Detay:** paylaş (WhatsApp/sistem paylaşımı), Google Takvim ya da .ics ile takvime ekle, “Hata bildir”.
- **Kaydettiklerim:** liste ve takvim görünümü; her ilan için durum (Kaydedildi, Başvurdum, Sonuç bekliyor) ve not; tümünü takvime aktarma. Son tarihten 7 gün ve 1 gün önce e-posta ya da (site kapalıyken de çalışan) tarayıcı bildirimi.
- **Profil:** okul, öğrenim durumu, bölüm, sınıf, not ortalaması, şehir, dil seviyesi, ilgi alanları; açık/koyu tema. Hesap anonim başlar; istenirse e-postaya bağlanır ve başka cihazlarda aynı kayıtlarla açılır (şifre yok). “Verilerimi sil” ile her şey silinir.
- **Mobil:** aynı uygulama telefonda alt sekme çubuklu mobil arayüze dönüşür; ana ekrana eklenebilir (PWA).

### İlkeler

- **Belirsizlik kuralı:** kaynakta olmayan bilgi tahmin edilmez, “Belirsiz” yazılır.
- **İki bağlantı kuralı:** ilan sayfası ile başvuru sayfası ayrı tutulur; başvuru adresi yoksa “Başvuru adresi: Belirsiz” görünür.
- Her ilanda kaynak ve son kontrol tarihi gösterilir.

## Teknoloji

| Katman | Kullanılan |
| --- | --- |
| Uygulama | Next.js 16 (App Router, Server Components, Partial Prerender), React 19, TypeScript |
| Arayüz | Tailwind CSS 4, shadcn/ui (Radix), lucide-react, sonner |
| Veri ve kimlik | Supabase (Postgres, Row Level Security, anonim oturum) |
| Yayın | Vercel |

Veri modeli: `firsatlar` (ilanlar), `profiller` (öğrenci profili), `kaydedilenler` (kayıtlar ve başvuru durumu), `ilan_bildirimleri`, `ilan_onerileri`. Uygunluk hesabı `src/lib/uygunluk.ts` içinde; tarih hesapları İstanbul saatine göre yapılır.

## Mimari

```mermaid
flowchart LR
  subgraph Kaynaklar
    U[195 üniversite<br/>duyuru sayfası]
    T[ÖSYM · TÜBİTAK]
    B[Burs siteleri<br/>estk · bursoo]
    H[Coderspace · Techcareer<br/>CompeteRadar]
  end
  subgraph GA[GitHub Actions · zamanlanmış]
    K[Toplayıcılar<br/>fetch + cheerio]
    A[Kural tabanlı ayrıştırma<br/>tarih · tür · şart<br/>+ isteğe bağlı yapay zekâ]
  end
  DB[(Supabase Postgres<br/>RLS · anonim oturum)]
  W[Next.js 16 · Vercel<br/>Partial Prerender]
  O((Öğrenci))
  U --> K
  T --> K
  B --> K
  H --> K
  K --> A -->|upsert, tekrar ayıklama| DB
  DB --> W --> O
  DB -.->|7 ve 1 gün kala| R[Hatırlatma: e-posta / push] -.-> O
```

## Neden bu çözüm? (optimizasyon)

| | Bugünkü yol | Fırsat Radarı |
| --- | --- | --- |
| Kaynak sayısı | Öğrenci tek tek 5–10 sayfayı gezer | Üniversiteler, ÖSYM, TÜBİTAK, burs ve hackathon siteleri tek akışta |
| Güncellik | Arkadaştan, WhatsApp grubundan geç duyulur | Zamanlanmış otomatik tarama (6 saatte bir) |
| Uygunluk | Her ilanda şartlar elle okunur | Profilden otomatik kontrol |
| Son tarih | Takvime elle yazılır | Kaydet → takvim + 7/1 gün kala hatırlatma |
| Maliyet | Öğrencinin zamanı | Öğrenciye ücretsiz; ücretsiz katmanlarda çalışıyor |

**Teknik tercihler:**

- **Zamanlanmış toplu tarama, istek başına değil.** Kaynak siteler belirli aralıklarla taranır; kullanıcı sayısı ne olursa olsun kaynak sitelere giden yük sabit kalır. 50 kullanıcı da 50.000 kullanıcı da aynı veritabanını okur.
- **Kural tabanlı ayrıştırma, yapay zekâ isteğe bağlı.** Tarih, tür ve şart çıkarımı düzenli ifadelerle yapılır; yapay zekâ yalnızca anahtar tanımlıysa devreye girer. Maliyet ve gecikme sıfıra yakın.
- **Tekrar önleme.** Aynı ilan farklı kaynaklardan gelse de tek kayıt olur, değişirse güncellenir.
- **Ücretsiz katmanlar.** GitHub Actions (public repo), Supabase ve Vercel ücretsiz katmanlarıyla çalışır.
- **Partial Prerender.** Sayfaların iskeleti önceden hazırlanır, yalnızca kişiye özel kısım istekte doldurulur; ilk açılış hızlıdır.
- **Dayanıklı tarama.** Erişilemeyen site (403, sertifika, zaman aşımı) diğerlerini durdurmaz.

## Kurulum

Gerekenler: Node.js 20+, ücretsiz bir [Supabase](https://supabase.com) projesi, (yayın için) Vercel hesabı.

### 1. Kodu indirin

```bash
git clone https://github.com/firsat-paneli/firsat-paneli.git
cd firsat-paneli
npm ci
```

### 2. Veritabanını kurun

1. Supabase'de yeni bir proje açın.
2. **Authentication > Sign In / Providers** altında **Allow anonymous sign-ins** seçeneğini açın (uygulama anonim oturumla başlar). E-posta ile giriş için **Email** sağlayıcısı açık kalsın.
3. **SQL Editor**'de `supabase/` klasöründeki dosyaları **sırayla** çalıştırın. Hepsini tekrar çalıştırmak güvenlidir:

| Sıra | Dosya | Ne yapar |
| --- | --- | --- |
| 1 | `00-temel-tablolar.sql` | `firsatlar`, `profiller`, `kaydedilenler` tabloları ve erişim (RLS) kuralları |
| 2 | `01-kadro-yukseklisans-sema.sql` | kadro / yüksek lisans türleri, öğrenim seviyesi alanları |
| 3 | `02-kadro-yukseklisans-veri.sql` | örnek kadro ve yüksek lisans ilanları |
| 4 | `03-otomatik-toplama.sql` | toplayıcı için `kaynak_url` (tekrar önleme) ve `otomatik` alanları |
| 5 | `04-kullanici-ozellikleri.sql` | not ortalaması, notlar, hata bildirimi ve ilan önerisi tabloları |
| 6 | `05-yonetim-ve-bildirim.sql` | yöneticiler, tarayıcı bildirimi abonelikleri, cihazlar arası kayıt taşıma |
| 7 | `06-yapay-zeka.sql` | yapay zekâ özet ve güven alanları |
| isteğe bağlı | `demo-verisi.sql` | ÖSYM 2027 sınavları ve BANÜ duyuruları ile örnek veri |

### 3. Ortam değişkenleri

Proje köküne `.env.local` dosyası oluşturun (bu dosyayı commit etmeyin). Değerler Supabase > **Project Settings > API** sayfasındadır:

```
NEXT_PUBLIC_SUPABASE_URL=https://<proje>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable / anon anahtar>
```

İsteğe bağlı (yalnızca sunucuda; Vercel > Settings > Environment Variables):

| Değişken | Ne için |
| --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | `/yonetici` paneli ve günlük burs taraması (`/api/burs-kazi`) |
| `YONETICI_SIFRE` | `/yonetici` paneline giriş şifresi |
| `CRON_SECRET` | Vercel zamanlanmış burs taramasını korur |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | tarayıcı bildirimleri |

### 4. Çalıştırın

```bash
npm run dev      # http://localhost:3000
npm run build    # üretim derlemesi
npm run lint
```

### 5. Otomatik veri toplamayı açın

GitHub > repo > **Settings > Secrets and variables > Actions** altına `SUPABASE_URL` ve `SUPABASE_SERVICE_ROLE_KEY` ekleyin (ayrıntı: [docs/VERITABANI-KURULUMU.md](docs/VERITABANI-KURULUMU.md)). Ardından **Actions > Fırsat toplayıcı > Run workflow**. Sonrasında her 6 saatte bir kendiliğinden çalışır.

> `service_role` anahtarı tablolara tam erişim verir: yalnızca GitHub Secrets ve Vercel ortam değişkenlerine girin; koda veya `.env.local` dışındaki dosyalara yazmayın.

### 6. Yayınlayın

Repoyu Vercel'e bağlayın, 3. adımdaki değişkenleri Vercel'e girin. `main`'e her birleştirmede site otomatik güncellenir.

## Sürekli güncel veri

`scripts/topla` içindeki toplayıcı, GitHub Actions ile **her 6 saatte bir** Türkiye'deki yaklaşık 195 üniversitenin duyuru sayfalarını, TÜBİTAK'ı ve hackathon sitelerini (Coderspace, Techcareer, CompeteRadar) tarar; ÖSYM takvimi ve burs siteleri ayrı zamanlanmış işlerle toplanır. Tarihleri ve türü çıkarıp `firsatlar` tablosunu günceller. `ANTHROPIC_API_KEY` tanımlıysa bölüm, sınıf, dil ve seviye şartlarını yapay zekâ ile çıkarır. Kurulum ve ayrıntılar: [scripts/topla/BENIOKU.md](scripts/topla/BENIOKU.md).

## Klasör yapısı

```
src/
  app/                 sayfalar: / (Bugün), /firsatlar, /firsat/[id], /kaydettiklerim, /profil, /baslangic
  components/
    akis/              kartlar, filtre paneli, Bugün ve Fırsatlar istemci bileşenleri
    detay/             tarih kutusu, uygunluk listesi
    kayit/             kayıt listesi ve takvim
    profil/            profil formu, hatırlatma, veri silme
    tasarim/           ortak tasarım parçaları (başlık, boş durum, tür etiketi, logo)
    ui/                shadcn/ui bileşenleri
  lib/                 Supabase istemcileri, tipler, uygunluk ve tarih yardımcıları
scripts/topla/          zamanlanmış duyuru toplayıcı (GitHub Actions)
supabase/              00 → 06 sırayla çalıştırılan şema dosyaları ve örnek veri
```

## Yol haritası

- **Kadro (araştırma görevlisi) ve yüksek lisans ilanları:** öğrenim seviyesi ve kurum tipi filtreleri.
- Afiş görsellerinden (OCR) ve diğer üniversitelerin sitelerinden ilan toplama.
- E-posta hatırlatmaları, diğer üniversitelere genişleme.

## Ekip

Xenon ekibi:

| Üye | Rol |
| --- | --- |
| Sena Sadık | Full-stack geliştirici (altyapı, veri toplama, yönetici paneli) |
| Zehra Polatdemir | Arayüz/UX tasarımı ve veri toplama geliştiricisi |
| Kevser Gazcı | Veri kazıma (scraper) geliştiricisi ve sunum |
| Fatma Zehra Genç | Araştırma, veri araştırması ve kaynak envanteri |
