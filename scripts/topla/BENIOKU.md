# Fırsat toplayıcı

Üniversite duyuru sayfalarını (BANÜ, Manisa Celal Bayar, Balıkesir, Bursa Uludağ) ve Türkiye'deki hackathon sitelerini (Coderspace, Techcareer, CompeteRadar) her 6 saatte bir tarar, öğrencilere yönelik fırsatları ayıklar ve `firsatlar` tablosuna yazar. GitHub Actions üzerinde çalışır (`.github/workflows/topla.yml`).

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

## Kaynaklar

| Kaynak | Birimler | Okuma yöntemi |
| --- | --- | --- |
| BANÜ | Duyurular, KAGEM, Erasmus, YDYO, LEE, SKS, Öğrenci İşleri | `banu.mjs` (BANÜ'ye özel) |
| Manisa Celal Bayar (MCBÜ) | Duyurular, İstihdam ve Kariyer, Uluslararası İlişkiler, Öğrenci İşleri, SKS | `genel.mjs` |
| Balıkesir Üniversitesi (BAÜN) | Duyurular, Kariyer, Uluslararası İlişkiler, Öğrenci İşleri, SKS | `genel.mjs` |
| Bursa Uludağ (BUÜ) | Ana sayfa, Öğrenci İşleri, Erasmus, SKS | `genel.mjs` |
| Hackathon siteleri | Coderspace, Techcareer.net, CompeteRadar | `genel.mjs` |

Üniversitelerin Erasmus, öğrenci işleri ve SKS ilanları o üniversiteye özel (`universite` = MCBÜ, BAÜN, BUÜ, BANÜ) yazılır; uygulamada yalnızca o okulun öğrencilerine "uygun" görünür. Diğer ilanlar `tumu`.

## Kaynak eklemek

Her kaynak `kaynaklar.mjs`'te bir satırdır.

**BANÜ birimi:**

```js
banu("banu-mdbf", "BANÜ Mühendislik ve Doğa Bilimleri Fakültesi", "https://mdbf.bandirma.edu.tr/tr/mdbf/Duyuru/Liste?k=-1"),
```

**Başka bir site (genel ayrıştırıcı):** siteye özel kod yazmak gerekmez. Duyuru listesinin adresi ve duyuru bağlantılarının deseni yeter:

```js
{ id: "ornek", ad: "Örnek Üniversitesi", liste: "https://ornek.edu.tr/duyurular", tip: "genel",
  universite: "ÖRNEK", sehir: "İzmir", desen: /^https:\/\/ornek\.edu\.tr\/duyuru\/[a-z0-9-]+$/ },
```

Genel ayrıştırıcı liste sayfasında desene uyan bağlantıları alır, her duyuru sayfasında en çok metin içeren bloğu ana içerik sayar (menüler ve alt bilgi dışarıda kalır). Yayın tarihini liste kartından, adresteki zaman damgasından ya da sayfadaki "Eklenme/Yayın tarihi"nden okur. Yayın tarihi de, gelecekte bir başvuru/etkinlik tarihi de bulunamayan ilanlar güncelliği bilinemediği için yazılmaz.

## Bütün üniversiteler (otomatik)

`src/lib/universiteler.json`'daki 195 devlet ve vakıf üniversitesi her çalışmada otomatik taranır (`otomatik.mjs`):

1. Ana sayfada "Duyurular" / "Tüm Duyurular" bağlantısı aranır.
2. Liste ve ana sayfada, adresinde "duyuru" geçen ilan bağlantıları alınır; hiç çıkmazsa daha geniş bir desen (notice, detay, icerik, `?id=`) denenir.
3. Yalnızca başlığında fırsat işareti olan duyurular (burs, staj, başvuru, yarışma, TÜBİTAK…) incelenir; sınav programı, lojman, müsabaka gibi rutin duyurular elenir.
4. Erasmus ilanları o üniversiteye özel, diğerleri herkese açık yazılır.

Kaynaklar 8'er paralel taranır (`TOPLA_PARALEL`). Bir çalışma yaklaşık 10 dakika sürer. Yalnızca elle tanımlı kaynaklar için `node index.mjs --sabit`.

İlk denemede (19 Aralık 2026) 195 üniversiteden yaklaşık 155'ine ulaşıldı ve 60 kadarından güncel fırsat çıktı. Bazı siteler bot erişimini engelliyor (403), bazılarının sertifika zinciri eksik ya da sayfası JavaScript ile yükleniyor. Önemli bir üniversite bu yüzden boş kalıyorsa `kaynaklar.mjs`'e elle tanımlanabilir (MCBÜ, Balıkesir, Uludağ örneklerindeki gibi).

Listeye üniversite eklemek için `universiteler.json`'a bir satır eklemek yeter. Elle tanımlanan bir üniversitenin kısa adını `src/lib/secenekler.ts` içindeki `UNIVERSITELER` listesine de ekleyin.
