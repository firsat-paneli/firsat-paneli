import type { FirsatTuru } from "@/lib/tipler";
import { TUR_ETIKET, TUR_RENK } from "@/lib/yardimcilar";
import { cn } from "@/lib/utils";

export function TurRozeti({ tur }: { tur: FirsatTuru }) {
  return <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", TUR_RENK[tur])}>{TUR_ETIKET[tur]}</span>;
}
