# Burs toplayıcı (Vercel Schedules)

Her sabah 07:00'de (İstanbul) iki burs sitesini tarar ve burs ilanlarını `firsatlar` tablosuna `tur = 'burs'` olarak yazar.

- **estk.org** · [burs-basvurulari](https://estk.org/burs-basvurulari): açık burs ilanları, son tarihleriyle. Yalnızca liste sayfası okunur, **günde tek istek**: site sık isteklerde IP adresini geçici olarak engelliyor. "Son: 29.12.2026", "Son 4 gün", "Yarın son gün" rozetleri tarihe çevrilir; "Sürekli açık" boş kalır. Sanat rezidansı, gazetecilik, doktora sonrası gibi ilanlar başlıktan elenir.
- **bursoo.com**: her yıl açılan burs profilleri. `sitemap.xml`'den adresler alınır, yalnızca veritabanında **olmayan** profiller okunur (istekler arası 2 sn, çalışma başına en fazla 40). Yalnızca lisans/önlisans öğrencisine açık profiller yazılır. Son tarihleri "tahmini dönem" olduğu için boş kalır ("Belirsiz").
- Sitelerin açıklama metinleri kopyalanmaz: `aciklama` alanı kurum türü, seviye, kapsam ve tutardan kurulan kısa bir özettir; ayrıntı için `detay_linki` kaynak sayfaya gider.
- Aynı ilan `kaynak_url` üzerinden güncellenir, ikinci kez eklenmez. Elle eklenmiş satırlara (`otomatik = false`) dokunulmaz.

## Dosyalar

- `ayristir.ts`: estk ve bursoo ayrıştırıcıları (Cheerio)
- `topla.ts`: siteleri okur, süzer
- `kaydet.ts`: Supabase'e yazar (service_role anahtarıyla, yalnızca sunucuda)
- `src/app/api/burs-kazi/route.ts`: Vercel'in her gün çağırdığı rota
- `vercel.json`: zamanlama (`schedules.burs-kazi`)

## Kurulum (bir kez)

1. Supabase > SQL Editor'de `supabase/03-otomatik-toplama.sql` çalıştırılmış olmalı (BANÜ toplayıcısı için zaten çalıştırıldıysa tekrar gerekmez).
2. Vercel > Project > Settings > Environment Variables (Production):
   - `SUPABASE_SERVICE_ROLE_KEY`: Supabase > Project Settings > API Keys > `service_role` / secret anahtar
   - `CRON_SECRET`: uzun, rastgele bir metin (örn. `openssl rand -hex 32`). Vercel zamanlanmış isteğe bunu ekler; rota bu olmadan çalışmaz.
   - `NEXT_PUBLIC_SUPABASE_URL` zaten tanımlı.
3. Deploy edin. Vercel > Observability > Schedules altında `burs-kazi` görünür; **Run Schedule** ile hemen çalıştırabilirsiniz.

> `service_role` anahtarı tablolara tam erişim verir: yalnızca Vercel ortam değişkenine girin; koda, GitHub'a veya sohbete yazmayın.

## Elle deneme

```bash
# yazmadan sonuçları görmek için (bursoo'dan en fazla 5 profil)
curl -H "Authorization: Bearer $CRON_SECRET" "https://<site>.vercel.app/api/burs-kazi?kuru=1"
```

Testler: `npm run test:burs`
