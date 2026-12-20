"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { profilSatiriGarantile } from "@/lib/kullanici";
import { kayitIste, simdiUyeMi } from "@/lib/uye";
import { cn } from "@/lib/utils";

export function KaydetButonu({ firsatId, kayitliMi, gorunum = "simge", baslik }: { firsatId: string; kayitliMi: boolean; gorunum?: "simge" | "cam"; baslik?: string }) {
  const router = useRouter();
  const [kayitli, setKayitli] = useState(kayitliMi);
  const [bekliyor, setBekliyor] = useState(false);

  async function tikla(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const yeni = !kayitli;
    // Giriş yapmamış ziyaretçi kaydetmek isterse "Kayıt ol / Oturum aç" penceresi açılır
    if (yeni && !(await simdiUyeMi())) { kayitIste("Bu fırsatı kaydet"); return; }
    setKayitli(yeni);
    setBekliyor(true);
    try {
      const ogrenciId = await profilSatiriGarantile();
      const supabase = createClient();
      const { error } = yeni
        ? await supabase.from("kaydedilenler").insert({ ogrenci_id: ogrenciId, firsat_id: firsatId })
        : await supabase.from("kaydedilenler").delete().eq("ogrenci_id", ogrenciId).eq("firsat_id", firsatId);
      if (error) throw error;
      toast.success(yeni ? "Kaydedildi" : "Kaydedilenlerden çıkarıldı");
      router.refresh();
    } catch {
      setKayitli(!yeni);
      toast.error("Kaydedilemedi");
    } finally {
      setBekliyor(false);
    }
  }

  const etiket = (kayitli ? "Kaydedilenlerden çıkar" : "Kaydet") + (baslik ? `: ${baslik}` : "");
  return (
    <button type="button" onClick={tikla} disabled={bekliyor} aria-pressed={kayitli} aria-label={etiket}
      className={cn("inline-flex items-center justify-center rounded-full transition-[transform,background] duration-200 active:scale-90 disabled:opacity-60",
        gorunum === "cam" ? "cam size-11 text-[var(--metin)]" : "size-10 text-[var(--ikincil)] hover:bg-slate-900/5",
        kayitli && "text-[var(--vurgu)]")}>
      <Bookmark className={cn("size-[19px]", kayitli && "fill-current")} strokeWidth={1.9} />
    </button>
  );
}
