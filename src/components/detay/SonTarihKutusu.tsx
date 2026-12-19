import { aciliyetRengi, sonTarihYazisi, tarihYaz } from "@/lib/yardimcilar";
import { cn } from "@/lib/utils";

const RENK = { normal: "bg-muted border-border", turuncu: "bg-orange-50 border-orange-300", kirmizi: "bg-red-50 border-red-300" };

export function SonTarihKutusu({ tarih }: { tarih: string | null }) {
  if (!tarih) return <div className="rounded-lg border bg-muted p-4 text-lg font-semibold">Son tarih: Belirsiz</div>;
  return (
    <div className={cn("rounded-lg border p-4", RENK[aciliyetRengi(tarih)])}>
      <p className="text-lg font-semibold">{tarihYaz(tarih)}</p>
      <p className="text-sm">{sonTarihYazisi(tarih)}</p>
    </div>
  );
}
