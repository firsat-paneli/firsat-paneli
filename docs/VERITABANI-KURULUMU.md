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

## Sorun çıkarsa

| Logdaki hata | Çözüm |
| --- | --- |
| `Tabloda kaynak_url/otomatik sütunu yok` | 1. adımda `03-otomatik-toplama.sql` çalıştırılmamış. |
| `SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY tanımlı değil; yazmadan (kuru) çalışılıyor` | Secret adları birebir aynı olmalı. Büyük harf ve alt çizgiye dikkat et. |
| `Invalid API key` / `401` | Anon ya da publishable anahtar yapıştırılmış. `service_role` (secret) anahtarı gerekiyor. |
| `kadro/yüksek lisans sütunları yok` uyarısı | Hata değil. 01 SQL çalıştırılırsa kaybolur; o zamana kadar bu ilanlar "duyuru" olarak yazılır. |

## Güvenlik notu

Sohbete daha önce veritabanı şifresi yazılmıştı. Supabase → **Project Settings** → **Database** → **Reset database password** ile değiştirilmesi önerilir. Uygulamanın çalışması bu şifreye bağlı değildir.
