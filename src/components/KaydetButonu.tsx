"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { profilSatiriGarantile } from "@/lib/kullanici";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function KaydetButonu({ firsatId, kayitliMi, gorunum = "simge" }: { firsatId: string; kayitliMi: boolean; gorunum?: "simge" | "dugme" }) {
  const router = useRouter();
  const [kayitli, setKayitli] = useState(kayitliMi);
  const [bekliyor, setBekliyor] = useState(false);

  async function tikla(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const yeni = !kayitli;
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

  if (gorunum === "dugme") {
    return (
      <Button type="button" variant="secondary" onClick={tikla} disabled={bekliyor}>
        <Bookmark className={cn("size-4", kayitli && "fill-current")} />
        {kayitli ? "Kaydedildi" : "Kaydet"}
      </Button>
    );
  }

  return (
    <button type="button" onClick={tikla} disabled={bekliyor} aria-label={kayitli ? "Kaydedilenlerden çıkar" : "Kaydet"}
      className="rounded-full p-1 hover:bg-muted disabled:opacity-50">
      <Bookmark className={cn("size-5", kayitli && "fill-current")} />
    </button>
  );
}
