# Fırsat toplayıcı

BANÜ birimlerinin duyuru sayfalarını her 6 saatte bir tarar, öğrencilere yönelik fırsatları ayıklar ve `firsatlar` tablosuna yazar. GitHub Actions üzerinde çalışır (`.github/workflows/topla.yml`).

## Nasıl çalışır?

1. **Topla:** `kaynaklar.mjs` içindeki her birimin duyuru listesini okur (son 45 gün), her duyurunun sayfasını açar.
2. **Ayıkla:** ihale, personel alımı (4/B), iptal, sonuç listesi gibi öğrenci fırsatı olmayan duyuruları eler.
3. **Ayrıştır:**
   - *Kural tabanlı* (her zaman): tür, son başvuru / başvuru başlangıcı / sınav-etkinlik günü, konum, yer, başvuru bağlantısı. Türkçe tarih kalıplarını tanır: "11 Şubat 2027 tarihine kadar", "3-17 Aralık 2026", "8 Ocak 2027 tarihinde sona erecektir", "29 Aralık'a uzatıldı".
   - *Yapay zekâ* (`ANTHROPIC_API_KEY` varsa): ek olarak bölüm, sınıf, dil şartı, öğrenim seviyesi, kurum tipi, sınav şartı ve kısa özet çıkarır. Model yalnızca metinde yazanı doldurur; çıktısı biçim ve izinli değerler açısından ayrıca doğrulanır.
   - Bulunamayan alan boş kalır, uygulamada **"Belirsiz"** görünür. Tahmin yapılmaz.
4. **Ele:** süresi geçmiş başvuruları ve günü bilinmeyen etkinlikleri yazmaz.
5. **Yaz:** `kaynak_url` üzerinden ekler/günceller; aynı ilan ikinci kez eklenmez. Elle eklenmiş satırlara (`otomatik = false`) dokunmaz.

## Kurulum (bir kez)

1. Supabase > SQL Editor'de `supabase/03-otomatik-toplama.sql` dosyasını çalıştırın.
2. GitHub > repo > **Settings > Secrets and variables > Actions > New repository secret**:
   - `SUPABASE_URL` — Supabase > Project Settings > API > Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` — Supabase > Project Settings > API > `service_role` anahtarı
   - `ANTHROPIC_API_KEY` — *isteğe bağlı*; yoksa kural tabanlı ayrıştırma kullanılır
3. GitHub > **Actions > Fırsat toplayıcı > Run workflow**. Önce "Kuru çalıştırma" kutusunu işaretleyip sonuçlara bakın, sonra işaretsiz çalıştırın.

> `service_role` anahtarı tablolara tam erişim verir: yalnızca GitHub Secrets'a girin; koda, `.env` dosyasına veya sohbete yazmayın.

Secret'lar girilmeden çalışırsa toplayıcı hata vermez; veritabanına yazmadan sonuçları gösterir.

## Yerelde çalıştırma

```bash
cd scripts/topla
npm ci
npm test                      # ayrıştırıcı testleri
node index.mjs --kuru --ayrinti   # yazmadan, elenme gerekçeleriyle
```

## Kaynak eklemek

BANÜ'nün bütün birimleri aynı içerik yönetim sistemini kullanır. Yeni birim için `kaynaklar.mjs`'e bir satır eklemek yeter:

```js
{ id: "banu-mdbf", ad: "BANÜ Mühendislik ve Doğa Bilimleri Fakültesi", liste: "https://mdbf.bandirma.edu.tr/tr/mdbf/Duyuru/Liste?k=-1" },
```

Başka bir sitenin yapısı farklıysa `banu.mjs`'e benzer bir ayrıştırıcı yazılması gerekir.
