"use client";
import { useRef } from "react";
import { toast } from "sonner";
import { depo } from "@/lib/depo";
import { dosyaVer } from "@/lib/cihaz";

/** Hesap olmadığı için cihaz değiştirirken kayıtlar bir dosyayla taşınır. */
export function VeriTasima() {
  const dosya = useRef<HTMLInputElement>(null);
  async function yukle(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const n = f.size > 5_000_000 ? null : depo.iceAktar(await f.text());
    if (n === null) toast.error("Bu bir Fırsat Radarı yedeği değil");
    else toast.success(`Profil ve ${n} kayıt eklendi`);
  }
  return (
    <div>
      <p className="text-[13px] text-[var(--ikincil)]">Telefonunu değiştiriyorsan bilgilerini dosyaya kaydet, yeni telefonda bu dosyayı yükle.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="cip" onClick={() => dosyaVer("firsat-radari-yedek.json", depo.disaAktar(), "application/json")}>Dosyaya kaydet</button>
        <button type="button" className="cip" onClick={() => dosya.current?.click()}>Dosyadan yükle</button>
        <input ref={dosya} type="file" accept="application/json,.json" onChange={yukle} className="hidden" aria-label="Yedek dosyası" />
      </div>
    </div>
  );
}
