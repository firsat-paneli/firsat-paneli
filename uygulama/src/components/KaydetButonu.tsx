"use client";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { depo, useDepo } from "@/lib/depo";
import { izinIste } from "@/lib/hatirlatma";
import { uygulamaMi } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { Firsat } from "@/lib/tipler";

export function KaydetButonu({ firsat, gorunum = "simge" }: { firsat: Firsat; gorunum?: "simge" | "cam" }) {
  const kayitli = !!useDepo().kayitlar[firsat.id];

  function tikla(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (kayitli) {
      const eski = depo.al().kayitlar[firsat.id];
      depo.cikar(firsat.id);
      toast("Kaydedilenlerden çıkarıldı", { action: { label: "Geri al", onClick: () => depo.guncelle((d) => ({ ...d, kayitlar: { ...d.kayitlar, [firsat.id]: eski } })) } });
      return;
    }
    if (!depo.kaydet(firsat)) { depo.cikar(firsat.id); toast.error("Tarayıcı bu cihazda saklamaya izin vermiyor"); return; }
    toast.success("Kaydedildi");
    // İzin ilk kayıtta istenir: kullanıcı neden sorulduğunu bilir. İzin gelince plan yeniden kurulur.
    if (uygulamaMi() && depo.al().hatirlatma) void izinIste().then((v) => { if (v) depo.guncelle((d) => ({ ...d })); });
  }

  return (
    <button type="button" onClick={tikla} aria-pressed={kayitli} aria-label={`${kayitli ? "Kaydedilenlerden çıkar" : "Kaydet"}: ${firsat.baslik}`}
      className={cn("inline-flex items-center justify-center rounded-full transition-[transform,background] duration-200 active:scale-90",
        gorunum === "cam" ? "cam size-11 text-[var(--metin)]" : "size-11 text-[var(--ikincil)] hover:bg-slate-900/5",
        kayitli && "text-[var(--vurgu)]")}>
      <Bookmark className={cn("size-[19px]", kayitli && "fill-current")} strokeWidth={1.9} />
    </button>
  );
}
