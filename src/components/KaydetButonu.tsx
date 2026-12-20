"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { profilSatiriGarantile } from "@/lib/kullanici";
import { simdiUyeMi } from "@/lib/uye";
import { cn } from "@/lib/utils";

export function KaydetButonu({ firsatId, kayitliMi, gorunum = "simge", baslik }: { firsatId: string; kayitliMi: boolean; gorunum?: "simge" | "cam"; baslik?: string }) {
  const router = useRouter();
  const [kayitli, setKayitli] = useState(kayitliMi);
  const [bekliyor, setBekliyor] = useState(false);

  async function tikla(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const yeni = !kayitli;
    // Giriş yapmamış ziyaretçi de kaydedebilir: kayıt arka plandaki anonim oturuma yazılır, kayıt olunca hesaba taşınır
    const uye = await simdiUyeMi();
    setKayitli(yeni);
    setBekliyor(true);
    try {
      const ogrenciId = await profilSatiriGarantile();
      const supabase = createClient();
      const { error } = yeni
        ? await supabase.from("kaydedilenler").insert({ ogrenci_id: ogrenciId, firsat_id: firsatId })
        : await supabase.from("kaydedilenler").delete().eq("ogrenci_id", ogrenciId).eq("firsat_id", firsatId);
      if (error) throw error;
      if (yeni && !uye) {
        toast.success("Kaydedildi", {
          description: "Bu cihazda saklanıyor. Kaybetmemek ve hatırlatma almak için kayıt ol.",
          action: { label: "Kayıt ol", onClick: () => router.push("/kayit?sonra=/kaydettiklerim") },
        });
      } else toast.success(yeni ? "Kaydedildi" : "Kaydedilenlerden çıkarıldı");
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
