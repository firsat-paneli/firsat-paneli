import { createClient } from "@supabase/supabase-js";
import { scrapeTubitak } from "../src/lib/scrapers/tubitak.ts";
import { mapTubitakItemsToFirsatlar } from "../src/lib/scrapers/tubitakMapper.ts";

const isDryRun = process.argv.includes("--dry-run");
const includePast = process.argv.includes("--include-past");

async function main() {
  const result = await scrapeTubitak({ onlyUpcoming: !includePast });
  const rows = mapTubitakItemsToFirsatlar(result.items, result.checked_at);

  console.log(`TÜBİTAK tarandı: ${result.program_count} program, ${result.announcement_rows} duyuru, ${result.matched_count} eşleşen, ${result.skipped_past_count} geçmiş atlanan, ${rows.length} aktarılacak kayıt.`);
  if (rows.length === 0) return;

  if (isDryRun) {
    console.log("Dry-run modu: veritabanına yazılmadı.");
    console.log("Örnekler:", rows.slice(0, 8).map((r) => ({
      kaynak_id: r.kaynak_id, tur: r.tur, baslik: r.baslik,
      basvuru_baslangic_tarihi: r.basvuru_baslangic_tarihi,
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
