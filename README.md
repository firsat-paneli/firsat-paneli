# Fırsat Radarı (geçici ad)

Üniversite öğrencileri için burs, staj, Erasmus, sınav ve kampüs duyurularını tek yerde toplayan, **profiline uyanları öne çıkaran** web uygulaması. Pilot okul: Bandırma Onyedi Eylül Üniversitesi (BANÜ).

**Canlı:** https://firsat-paneli.vercel.app

CampusHack 2026 (MCBÜ Veri Topluluğu, 18–20 Aralık 2026) için geliştirildi.

## Sorun

Bir öğrenci için önemli fırsatlar onlarca yere dağılmış durumda: ÖSYM takvimi, fakülte duyuruları, Erasmus ofisi, vakıfların burs sayfaları, İŞKUR... Son başvuru tarihi kaçırılıyor, "bu bana uygun mu?" sorusu her ilanda yeniden soruluyor.

## Ne yapıyor?

- **Bugün:** profiline uyan fırsat sayısı, 14 gün içinde biten başvurular, yaklaşan sınav ve etkinlikler, başvuru takibin.
- **Fırsatlar:** kare kart ızgarası; arama, tür çipleri (Erasmus, Staj, Burs, Sınav, Duyuru…), şehir/biçim/“son tarihi yaklaşanlar” filtreleri. “Sana uygun” sekmesi okul, bölüm ve sınıf şartlarına göre süzer.
- **Detay:** son başvuru ve sınav/etkinlik günü yan yana; okul, bölüm, sınıf ve dil şartı için tek tek **uygunluk kontrolü** (✓ / ✗ / şart yok / bilinmiyor). “Detaylar” ve “Başvuruya git” ayrı bağlantılardır.
- **Kaydettiklerim:** liste ve takvim görünümü; her ilan için durum (Kaydedildi, Başvurdum, Sonuç bekliyor). Son tarihten 7 gün ve 1 gün önce tarayıcı bildirimi.
- **Profil:** okul, bölüm, sınıf, şehir, dil seviyesi, ilgi alanları. Hesap anonimdir; e-posta veya telefon istenmez. “Verilerimi sil” ile her şey silinir.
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

Veri modeli: `firsatlar` (ilanlar), `profiller` (öğrenci profili), `kaydedilenler` (kayıtlar ve başvuru durumu). Uygunluk hesabı `src/lib/yardimcilar.ts` içinde; tarih hesapları İstanbul saatine göre yapılır.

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
