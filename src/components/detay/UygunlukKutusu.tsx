import Link from "next/link";
import { Button } from "@/components/ui/button";
import { uygunluk, type Durum } from "@/lib/yardimcilar";
import type { Firsat, Profil } from "@/lib/tipler";
import { cn } from "@/lib/utils";

const SIMGE: Record<Durum, { s: string; renk: string }> = {
  uygun: { s: "✓", renk: "text-green-600" },
  uygun_degil: { s: "✗", renk: "text-red-600" },
  sart_yok: { s: "•", renk: "text-muted-foreground" },
  bilinmiyor: { s: "?", renk: "text-muted-foreground" },
};

function siniflarYazisi(s: number[]) {
  return s.map((n) => `${n}.`).join(", ").replace(/, ([^,]*)$/, " ve $1") + " sınıflar";
}

export function UygunlukKutusu({ firsat, profil }: { firsat: Firsat; profil: Profil | null }) {
  if (!profil) {
    return (
      <div className="space-y-2 rounded-lg border p-4">
        <p>Bu fırsata uygun olup olmadığını görmek için profilini doldur</p>
        <Button asChild size="sm"><Link href="/baslangic">Profilini doldur</Link></Button>
      </div>
    );
  }
  const u = uygunluk(firsat, profil);
  const dilSart = firsat.dil_sarti_seviye ? `${firsat.dil_sarti_seviye} ${firsat.dil_sarti_dil}` : `${firsat.dil_sarti_dil}, seviye belirsiz`;
  const satirlar: { durum: Durum; metin: string }[] = [
    { durum: u.okul, metin: { uygun: "Okulun uygun", uygun_degil: `Sadece ${firsat.universite} öğrencileri`, sart_yok: "Okul şartı yok", bilinmiyor: "Profilinde üniversite bilgisi yok" }[u.okul] },
    { durum: u.bolum, metin: { uygun: "Bölümün uygun", uygun_degil: `Bölümün uygun değil (${firsat.uygun_bolumler.join(", ")})`, sart_yok: "Bölüm şartı yok", bilinmiyor: "Profilinde bölüm bilgisi yok" }[u.bolum] },
    { durum: u.sinif, metin: { uygun: "Sınıfın uygun", uygun_degil: `Sınıfın uygun değil (${siniflarYazisi(firsat.uygun_siniflar)})`, sart_yok: "Sınıf şartı yok", bilinmiyor: "Profilinde sınıf bilgisi yok" }[u.sinif] },
    { durum: u.dil, metin: { uygun: `Dil şartı ${dilSart} karşılanıyor`, uygun_degil: `Dil şartı ${dilSart} (senin seviyen: ${profil.dil ?? "yok"} ${profil.dil_seviyesi ?? ""})`.trim(), sart_yok: "Dil şartı yok", bilinmiyor: `Dil şartı ${dilSart}; profilinde dil bilgisi yok` }[u.dil] },
  ];
  const uygunDegil = satirlar.some((s) => s.durum === "uygun_degil");
  return (
    <div className="space-y-2 rounded-lg border p-4">
      <p className="font-semibold">{uygunDegil ? "Bazı şartları karşılamıyorsun" : "Sana uygun görünüyor"}</p>
      <ul className="space-y-1 text-sm">
        {satirlar.map((s, i) => (
          <li key={i} className="flex gap-2"><span className={cn("w-4 font-bold", SIMGE[s.durum].renk)}>{SIMGE[s.durum].s}</span>{s.metin}</li>
        ))}
      </ul>
    </div>
  );
}
