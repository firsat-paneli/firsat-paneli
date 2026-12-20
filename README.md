# Fırsat Radarı 

Üniversite öğrencileri için burs, staj, Erasmus, sınav ve kampüs duyurularını tek yerde toplayan, **profiline uyanları öne çıkaran** web uygulaması. Pilot okul: Bandırma Onyedi Eylül Üniversitesi (BANÜ).

**Canlı:** https://firsat-paneli.vercel.app

CampusHack 2026 (MCBÜ Veri Topluluğu, 18–20 Aralık 2026) için geliştirildi.

**Örnek kullanıcı:** canlı sitede **Oturum aç** ile `senasadik489@gmail.com` / `489277` bilgileriyle giriş yapabilirsiniz.

**Yönetici paneli:** https://firsat-paneli.vercel.app/yonetici adresinde yönetici şifresi `Red.4892777` ile giriş yapılır.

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

```bash
git clone https://github.com/firsat-paneli/firsat-paneli.git
cd firsat-paneli
npm ci
```

Proje köküne `.env.local` dosyası oluşturun (bu dosyayı commit etmeyin):

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

```bash
npm run dev      # http://localhost:3000
npm run build    # üretim derlemesi
npm run lint
```

### Örnek veri

`supabase/demo-verisi.sql` dosyası ÖSYM 2027 sınavlarını (YDS, ALES, YÖKDİL, e-YDS, KPSS) ve BANÜ duyurularını ekler. Supabase > SQL Editor'de çalıştırılır; tekrar çalıştırmak güvenlidir.

## Sürekli güncel veri

`scripts/topla` içindeki toplayıcı, GitHub Actions ile **her 6 saatte bir** BANÜ birimlerinin duyuru sayfalarını (Rektörlük, Kariyer Merkezi, Erasmus, Yabancı Diller, Lisansüstü Enstitüsü, SKS, Öğrenci İşleri) tarar; tarihleri ve türü çıkarıp `firsatlar` tablosunu günceller. `ANTHROPIC_API_KEY` tanımlıysa bölüm, sınıf, dil ve seviye şartlarını yapay zekâ ile çıkarır. Kurulum ve ayrıntılar: [scripts/topla/BENIOKU.md](scripts/topla/BENIOKU.md).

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
supabase/              şema değişiklikleri ve örnek veri SQL'leri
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
