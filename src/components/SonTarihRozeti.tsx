import { aciliyetRengi, sonTarihYazisi } from "@/lib/yardimcilar";
import { cn } from "@/lib/utils";

const RENK = { normal: "text-muted-foreground", turuncu: "text-orange-600", kirmizi: "text-red-600 font-semibold" };

export function SonTarihRozeti({ tarih }: { tarih: string | null }) {
  return <span className={cn("text-sm", RENK[aciliyetRengi(tarih)])}>{sonTarihYazisi(tarih)}</span>;
}
