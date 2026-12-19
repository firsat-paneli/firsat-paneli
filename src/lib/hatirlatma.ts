import { createClient } from "@/lib/supabase/client";
import { kalanGun } from "@/lib/yardimcilar";

type Satir = {
  firsat_id: string;
  hatirlatma_7g_gonderildi: boolean;
  hatirlatma_1g_gonderildi: boolean;
  firsatlar: { id: string; baslik: string; son_basvuru_tarihi: string | null } | null;
};

type Git = (yol: string) => void;

function bildir(baslik: string, firsatId: string, git: Git) {
  const n = new Notification(baslik, { body: "Başvurunu unutma. Detay için dokun.", tag: firsatId, icon: "/favicon.ico" });
  n.onclick = () => {
    window.focus();
    git("/firsat/" + firsatId);
  };
}

export async function hatirlatmalariKontrolEt(git: Git): Promise<number> {
  if (!("Notification" in window) || Notification.permission !== "granted") return 0;
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 0;

  const { data: profil } = await supabase.from("profiller").select("hatirlatma_tercihi").eq("id", user.id).maybeSingle();
  if ((profil?.hatirlatma_tercihi ?? "tarayici") !== "tarayici") return 0;

  const { data, error } = await supabase
    .from("kaydedilenler")
    .select("firsat_id, hatirlatma_7g_gonderildi, hatirlatma_1g_gonderildi, firsatlar(id, baslik, son_basvuru_tarihi)")
    .eq("ogrenci_id", user.id);
  if (error) throw error;

  let sayi = 0;
  for (const k of (data ?? []) as unknown as Satir[]) {
    const f = k.firsatlar;
    if (!f) continue;
    const kalan = kalanGun(f.son_basvuru_tarihi);
    if (kalan === null || kalan < 0) continue;
    let guncelleme: Partial<Pick<Satir, "hatirlatma_7g_gonderildi" | "hatirlatma_1g_gonderildi">> | null = null;
    if (kalan <= 1 && !k.hatirlatma_1g_gonderildi) {
      bildir(kalan === 0 ? `Bugün son gün: ${f.baslik}` : `Yarın son gün: ${f.baslik}`, f.id, git);
      guncelleme = { hatirlatma_1g_gonderildi: true, hatirlatma_7g_gonderildi: true };
    } else if (kalan <= 7 && !k.hatirlatma_7g_gonderildi) {
      bildir(`${kalan} gün kaldı: ${f.baslik}`, f.id, git);
      guncelleme = { hatirlatma_7g_gonderildi: true };
    }
    if (guncelleme) {
      sayi++;
      await supabase.from("kaydedilenler").update(guncelleme).eq("ogrenci_id", user.id).eq("firsat_id", k.firsat_id);
    }
  }
  return sayi;
}

export function testBildirimi() {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("Test bildirimi", { body: "Hatırlatmalar böyle görünecek." });
  }
}
