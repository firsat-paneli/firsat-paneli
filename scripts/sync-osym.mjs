import { createClient } from "@supabase/supabase-js";
import { scrapeOsym } from "../src/lib/scrapers/osym.ts";
import { mapOsymItemsToFirsatlar } from "../src/lib/scrapers/osymMapper.ts";

// ÖSYM sınav takvimini okur ve firsatlar tablosuna yazar.
//   node scripts/sync-osym.mjs            -> topla ve yaz
//   node scripts/sync-osym.mjs --dry-run  -> yazmadan örnekleri göster
// Node 22.18+ .ts dosyalarını doğrudan çalıştırır (tip silme). GitHub Actions: .github/workflows/osym.yml (her gün).
// Yazma, diğer toplayıcılarla aynı düzende: kaynak_id = "osym", her sınav kaynak_url ile ayrılır
// (supabase/03-otomatik-toplama.sql'deki tekil indeks). Elle eklenmiş satırlara (otomatik = false) dokunulmaz.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const isDryRun = process.argv.includes("--dry-run") || process.env.TOPLA_KURU === "1" || !supabaseUrl || !supabaseKey;

async function main() {
  const result = await scrapeOsym({ onlyUpcoming: true });
  const rows = mapOsymItemsToFirsatlar(result.items, result.checked_at);

  console.log(
    `ÖSYM tarandı: ${result.total_table_rows} satır, ${result.matched_count} eşleşen, ${rows.length} aktarılacak kayıt.`
  );

  if (rows.length === 0) {
    console.log("Aktarılacak yaklaşan kayıt bulunamadı.");
    return;
  }

  if (isDryRun) {
    console.log(
      supabaseUrl && supabaseKey
        ? "Dry-run modu: veritabanına yazılmadı."
        : "Supabase adresi/anahtarı tanımlı değil: veritabanına yazılmadı (dry-run)."
    );
    console.log(
      "Örnekler:",
      rows.slice(0, 3).map((r) => ({
        kaynak_url: r.kaynak_url,
        baslik: r.baslik,
        son_basvuru_tarihi: r.son_basvuru_tarihi,
        etkinlik_tarihi: r.etkinlik_tarihi,
      }))
    );
    return;
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data: mevcut, error: okumaHatasi } = await supabase
    .from("firsatlar")
    .select("kaynak_url, otomatik")
    .in("kaynak_url", rows.map((r) => r.kaynak_url));
  if (okumaHatasi) {
    console.error("Supabase okuma hatası:", okumaHatasi.code, okumaHatasi.message);
    if (/kaynak_url|otomatik/.test(okumaHatasi.message)) {
      console.error("İpucu: önce Supabase SQL Editor'de supabase/03-otomatik-toplama.sql dosyasını çalıştırın.");
    }
    process.exitCode = 1;
    return;
  }
  const elle = new Set((mevcut ?? []).filter((m) => m.otomatik === false).map((m) => m.kaynak_url));
  const yazilacak = rows.filter((r) => !elle.has(r.kaynak_url));

  const { data, error } = await supabase
    .from("firsatlar")
    .upsert(yazilacak, { onConflict: "kaynak_url" })
    .select("id, kaynak_url, baslik");

  if (error) {
    console.error("Supabase upsert hatası:", error.code, error.message);
    if (error.code === "42P10") {
      console.error("İpucu: kaynak_url üzerindeki tekil indeks yok; supabase/03-otomatik-toplama.sql dosyasını çalıştırın.");
    }
    process.exitCode = 1;
    return;
  }

  if (elle.size) console.log(`${elle.size} elle düzenlenmiş satır atlandı.`);
  console.log(`Başarıyla eklendi/güncellendi: ${data?.length ?? 0} kayıt.`);
}

main().catch((err) => {
  console.error("Senkronizasyon hatası:", err);
  process.exitCode = 1;
});
