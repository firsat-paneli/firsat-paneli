# Fırsat Radarı: Veritabanı ve Toplayıcı Kurulumu

Bu adımlar yapılınca otomatik toplayıcı her 6 saatte bir 199 üniversitenin ve hackathon sitelerinin ilanlarını veritabanına yazar. Toplam süre yaklaşık 10 dakika.

**Gerekenler:** Supabase projesinde yetkili bir hesap ve GitHub'da `firsat-paneli/firsat-paneli` reposunda Settings erişimi (organizasyon sahibi ya da admin).

---

## 1. Supabase: SQL dosyalarını çalıştır

Supabase → projeyi aç → sol menüden **SQL Editor** → **New query**.

Aşağıdaki dosyaların içeriğini repodan kopyalayıp **sırayla, her birini ayrı bir sorguda** çalıştır (**Run**):

| Sıra | Dosya | Ne yapar | Zorunlu mu? |
| --- | --- | --- | --- |
| 1 | `supabase/03-otomatik-toplama.sql` | Tabloya `kaynak_url` ve `otomatik` sütunlarını ekler. Toplayıcı bunlar olmadan yazamaz. | **Evet** |
| 2 | `supabase/01-kadro-yukseklisans-sema.sql` | "Akademik kadro" ve "Yüksek lisans" türlerini ve alanlarını ekler. | Önerilir |
| 3 | `supabase/02-kadro-yukseklisans-veri.sql` | Örnek kadro ve yüksek lisans ilanları. 2. adımdan sonra çalıştırılmalı. | İsteğe bağlı |
| 4 | `supabase/demo-verisi.sql` | ÖSYM sınavları, BANÜ sınavları, İŞKUR gibi elle doğrulanmış ilanlar. | İsteğe bağlı |
| 5 | `supabase/04-kullanici-ozellikleri.sql` | "Yeni" etiketi, not ortalaması şartı, profilde bölüm adı ve ortalama, kayıt notları, "Hata bildir" ve "İlan öner" tabloları, e-posta hatırlatma alanları, bilinen veri düzeltmeleri. | **Evet** (bu özellikler için) |
| 6 | `supabase/05-yonetim-ve-bildirim.sql` | Yönetim paneli yetkileri, site kapalıyken bildirim (push) abonelikleri, başka cihazda girişte kayıt taşıma. 04'ten sonra. | **Evet** (bu özellikler için) |

Dosyalar: https://github.com/firsat-paneli/firsat-paneli/tree/main/supabase

Hepsi tekrar çalıştırılabilir; ikinci kez çalıştırmak bir şeyi bozmaz.

**Kontrol:** SQL Editor'de şunu çalıştır. İki satır dönmeli:

```sql
select column_name from information_schema.columns
where table_name = 'firsatlar' and column_name in ('kaynak_url', 'otomatik');
```

## 2. Supabase: anahtarları bul

Supabase → **Project Settings** → **API** (yeni arayüzde **Data API** ve **API Keys**):

- **Project URL**: `https://xxxx.supabase.co` biçiminde.
- **service_role** anahtarı (yeni arayüzde **secret key**, `sb_secret_...` ile başlar). **Reveal** ile göster ve kopyala.

> ⚠️ `service_role` anahtarı veritabanına tam erişim verir. Yalnızca 3. adımdaki GitHub Secrets alanına yapıştır. Sohbete, koda, `.env` dosyasına ya da ekran görüntüsüne koyma.

## 3. GitHub: iki gizli anahtar (secret) ekle

https://github.com/firsat-paneli/firsat-paneli/settings/secrets/actions adresini aç → **New repository secret**.

| Name | Secret |
| --- | --- |
| `SUPABASE_URL` | 2. adımdaki Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | 2. adımdaki service_role / secret anahtar |

İsteğe bağlı: `ANTHROPIC_API_KEY` eklenirse toplayıcı ilanlardan bölüm, sınıf ve dil şartlarını da yapay zekâyla çıkarır. Eklenmezse yalnızca tarih ve tür çıkarılır.

## 4. İlk çalıştırma

1. https://github.com/firsat-paneli/firsat-paneli/actions/workflows/topla.yml adresini aç.
2. **Run workflow** → "Kuru çalıştırma" kutusu **işaretsiz** → **Run workflow**.
3. Yaklaşık 10 dakika sürer. Bitince çalıştırmayı açıp **Summary** bölümünde bulunan ilanları gör. Logun sonunda `Veritabanı: N satır eklendi/güncellendi` yazmalı.
4. https://firsat-paneli.vercel.app adresinde yeni ilanların göründüğünü kontrol et.

Bundan sonra toplayıcı kendiliğinden her 6 saatte bir çalışır (İstanbul saatiyle 03:17, 09:17, 15:17, 21:17).

## 5. E-postayla hesap bağlama ve giriş (Supabase Auth)

Profil > Hesap bölümü anonim hesabı e-postaya bağlar ve başka cihazda giriş yaptırır. Bunun için:

1. Supabase → **Authentication** → **Sign In / Providers** → **Email** açık olmalı ("Confirm email" açık kalabilir).
2. **Authentication** → **URL Configuration**:
   - **Site URL:** `https://firsat-paneli.vercel.app`
   - **Redirect URLs:** `https://firsat-paneli.vercel.app/auth/geri` ve önizlemeler için `https://*-xenon-0850.vercel.app/auth/geri`
3. (Önerilir) **Authentication** → **Emails** → "Magic Link" ve "Change Email Address" şablonlarına `{{ .Token }}` ekleyin. Böylece e-postada bağlantının yanında 6 haneli kod da çıkar; öğrenci bağlantıyı başka cihazda açsa bile kodu yazarak devam eder.
4. Supabase'in yerleşik e-posta servisi saatte birkaç e-postayla sınırlıdır. Gerçek kullanımda **Authentication** → **Emails** → **SMTP Settings** ile kendi SMTP'nizi (ör. Gmail, bkz. 6. bölüm) bağlayın.

## 6. E-posta hatırlatmaları (isteğe bağlı)

`.github/workflows/hatirlat.yml` her sabah 08:43'te (İstanbul) çalışır ve hatırlatma tercihi "E-posta" olan öğrencilere son tarihi 7 ve 1 gün kalan kayıtlarını tek e-postada gönderir. Gönderim için iki yoldan biri yeterlidir.

**A) Gmail ile (alan adı gerekmez):** Ekip Gmail hesabında 2 Adımlı Doğrulama'yı açın, https://myaccount.google.com/apppasswords adresinden bir uygulama şifresi oluşturun ve şu secret'ları ekleyin:

| Name | Secret |
| --- | --- |
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_KULLANICI` | Gmail adresi |
| `SMTP_SIFRE` | 16 haneli uygulama şifresi (Gmail şifresi değil) |
| `HATIRLATMA_GONDEREN` | `Fırsat Radarı <gmail-adresi@gmail.com>` (adres SMTP_KULLANICI ile aynı olmalı) |

`SMTP_PORT` isteğe bağlıdır (varsayılan 465). Aynı bilgiler Supabase → **Authentication** → **Emails** → **SMTP Settings** ekranına da girilerek giriş/kayıt e-postaları bu hesaptan gönderilebilir. Gmail günde yaklaşık 500 e-postaya izin verir.

**B) Resend ile (doğrulanmış alan adı gerekir):** `RESEND_API_KEY` ve `HATIRLATMA_GONDEREN` (ör. `Fırsat Radarı <hatirlatma@alanadi.com>`). İkisi birden tanımlıysa SMTP kullanılır.

Bu secret'lar yoksa iş akışı hata vermez, kimlere e-posta gideceğini yalnızca loga yazar (kuru çalışma).

## 7. Site kapalıyken bildirim (web push, isteğe bağlı)

"Tarayıcı bildirimi" tercihini seçen öğrencilere hatırlatma, site kapalıyken de telefon/bilgisayar bildirimi olarak gider (iPhone'da site ana ekrana eklenmiş olmalı).

1. Bilgisayarınızda bir kez çalıştırın: `npx web-push generate-vapid-keys`. Çıkan iki anahtarı kimseyle paylaşmayın.
2. **Vercel** → proje → Settings → Environment Variables: `NEXT_PUBLIC_VAPID_PUBLIC_KEY` = Public Key. Ardından yeniden yayınlayın (Redeploy).
3. **GitHub** secrets: `VAPID_PUBLIC_KEY` = Public Key, `VAPID_PRIVATE_KEY` = Private Key, `VAPID_KONU` = `mailto:sizin@epostaniz.com`.

Anahtarlar yoksa uygulama eskisi gibi çalışır: bildirimler yalnızca site açıkken gelir.

## 8. Yönetim paneli

`/yonetim` sayfasında öğrencilerin önerdiği ilanları yayınlar ya da reddeder, hata bildirimlerini kapatırsınız. Kendinizi yönetici yapmak için:

1. Sitede Profil > Hesap'tan hesabınızı e-postanıza bağlayın.
2. Supabase SQL Editor'de (e-postayı değiştirerek) çalıştırın:

```sql
insert into public.yoneticiler (user_id)
select id from auth.users where email = 'siz@ornek.com'
on conflict do nothing;
```

Bundan sonra Profil sayfanızda "Yönetim paneli" bağlantısı görünür.

## Sorun çıkarsa

| Logdaki hata | Çözüm |
| --- | --- |
| `Tabloda kaynak_url/otomatik sütunu yok` | 1. adımda `03-otomatik-toplama.sql` çalıştırılmamış. |
| `SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY tanımlı değil; yazmadan (kuru) çalışılıyor` | Secret adları birebir aynı olmalı. Büyük harf ve alt çizgiye dikkat et. |
| `Invalid API key` / `401` | Anon ya da publishable anahtar yapıştırılmış. `service_role` (secret) anahtarı gerekiyor. |
| `kadro/yüksek lisans sütunları yok` uyarısı | Hata değil. 01 SQL çalıştırılırsa kaybolur; o zamana kadar bu ilanlar "duyuru" olarak yazılır. |

## Güvenlik notu

Sohbete daha önce veritabanı şifresi yazılmıştı. Supabase → **Project Settings** → **Database** → **Reset database password** ile değiştirilmesi önerilir. Uygulamanın çalışması bu şifreye bağlı değildir.
