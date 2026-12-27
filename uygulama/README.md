# Fırsat Radarı (site ve Android uygulaması)

Öğrencilere burs, staj, Erasmus, yarışma ve sınav duyurularını gösterir. Üyelik yoktur; profil, kayıtlar ve notlar yalnızca kullanıcının cihazında durur.

## Nasıl çalışır?

1. `scripts/topla` (deponun kökünde) ilanları toplayıp Supabase'e yazar.
2. `scripts/anlik.mjs` ilanları bir kez okur ve herkese giden tek dosyayı üretir: `public/veri/ilanlar.json`.
3. `next build` siteyi sabit dosyalara çevirir. Ziyaretçiler veritabanına hiç bağlanmaz.
4. Filtreleme, uygunluk hesabı, kaydetme ve hatırlatma cihazda yapılır.
5. Android uygulaması aynı dosyaları içinde taşır ve internet varken yeni listeyi siteden indirir.

## Komutlar

Node 24 gerekir (Capacitor aracı daha eskisinde çalışmaz).

```bash
npm ci
npm run veri -- --dosya scripts/ornek/ilanlar.json --kaydir 2026-12-27   # örnek ilanlarla
npm run dev          # geliştirme
npm test             # testler
npm run build        # out/ klasörüne site
npm run android      # siteyi Android projesine kopyalar
```

Gerçek ilanlar için `SUPABASE_URL` ve `SUPABASE_ANAHTAR` (herkese açık "publishable" anahtar) tanımlayıp `npm run veri` çalıştırın. Yönetici anahtarı burada kullanılmaz.

## Yayın

- **Denetim ve APK:** `.github/workflows/uygulama.yml`, her gönderimde çalışır ve deneme APK'sını üretir.
- **Site:** `.github/workflows/yayinla.yml`. Gereken ayarlar dosyanın başında yazar. `SITE_ADRESI` boşken çalışmaz.

`com.firsatradari.app` uygulama kimliği Google Play'de yayımlandıktan sonra değiştirilemez.
