import { createClient } from "@supabase/supabase-js";
import { scrapeBanu } from "../src/lib/scrapers/banu.ts";
import { mapBanuItemsToFirsatlar } from "../src/lib/scrapers/banuMapper.ts";

const isDryRun = process.argv.includes("--dry-run");

async function main() {
  const result = await scrapeBanu({ maxAgeDays: 45, fetchDetails: true });
  const rows = mapBanuItemsToFirsatlar(result.items, result.checked_at);

  console.log(`BANÜ tarandı: ${result.total_cards} kart, ${result.matched_count} eşleşen, ${rows.length} aktarılacak kayıt.`);
  if (rows.length === 0) return;

  if (isDryRun) {
    console.log("Dry-run modu: veritabanına yazılmadı.");
    console.log("Örnekler:", rows.slice(0, 6).map((r) => ({
      kaynak_id: r.kaynak_id, tur: r.tur, baslik: r.baslik,
      son_basvuru_tarihi: r.son_basvuru_tarihi, basvuru_linki: r.basvuru_linki,
    })));
    return;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !supabaseKey) {
    console.error("Eksik ortam değişkeni: .env.local içinde NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SECRET_KEY (veya SUPABASE_SERVICE_ROLE_KEY) tanımlı olmalı.");
    process.exitCode = 1;
    return;
  }

  const supabase = createClient(supabaseUrl, supabaseKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.from("firsatlar").upsert(rows, { onConflict: "kaynak_id" }).select("id, kaynak_id, baslik");
  if (error) {
    console.error("Supabase upsert hatası:", error.code, error.message);
    if (error.code === "42P10") console.error("İpucu: firsatlar.kaynak_id üzerinde UNIQUE indeks gerekiyor.");
    process.exitCode = 1;
    return;
  }
  console.log(`Başarıyla eklendi/güncellendi: ${data?.length ?? 0} kayıt.`);
}

main().catch((err) => {
  console.error("Senkronizasyon hatası:", err);
  process.exitCode = 1;
});
