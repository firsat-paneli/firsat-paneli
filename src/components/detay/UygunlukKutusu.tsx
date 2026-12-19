import Link from "next/link";
import { uygunluk, type Durum } from "@/lib/yardimcilar";
import { SEVIYE_ETIKET, seviyeUygunlugu } from "@/lib/seviye";
import type { Firsat, Profil } from "@/lib/tipler";
import { cn } from "@/lib/utils";

const SIMGE: Record<Durum, { s: string; renk: string; okunur: string }> = {
  uygun: { s: "✓", renk: "bg-emerald-600/10 text-[var(--yesil)]", okunur: "Uygun: " },
  uygun_degil: { s: "✗", renk: "bg-red-600/10 text-[var(--kirmizi)]", okunur: "Uygun değil: " },
  sart_yok: { s: "–", renk: "bg-slate-900/5 text-[var(--soluk)]", okunur: "" },
  bilinmiyor: { s: "?", renk: "bg-slate-900/5 text-[var(--soluk)]", okunur: "Bilinmiyor: " },
};

function siniflarYazisi(s: number[]) {
  return s.map((n) => `${n}.`).join(", ").replace(/, ([^,]*)$/, " ve $1") + " sınıflar";
}

export function UygunlukKutusu({ firsat, profil }: { firsat: Firsat; profil: Profil | null }) {
  if (!profil) {
    return (
      <section className="mt-7">
        <h2 className="mb-3 text-lg font-semibold tracking-tight">Uygunluk</h2>
        <div className="cam rounded-[20px] p-5">
          <p className="text-[15px]">Bu fırsata uygun olup olmadığını görmek için profilini doldur.</p>
          <Link href="/baslangic" className="btn-vurgu mt-3 inline-flex h-10 items-center rounded-[12px] px-4 text-sm font-semibold">Profilini doldur</Link>
        </div>
      </section>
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
  if (firsat.seviyeler?.length) {
    const sv = seviyeUygunlugu(firsat, profil);
    const istenen = firsat.seviyeler.map((s) => SEVIYE_ETIKET[s]).join(", ");
    satirlar.splice(1, 0, { durum: sv, metin: {
      uygun: `Öğrenim seviyen uygun (${SEVIYE_ETIKET[profil.ogrenim_durumu!]})`,
      uygun_degil: `Öğrenim seviyesi uygun değil (${istenen})`,
      sart_yok: "Seviye şartı yok",
      bilinmiyor: `Seviye şartı: ${istenen}; profilinde öğrenim durumu yok`,
    }[sv] });
  }
  const uygunDegil = satirlar.some((s) => s.durum === "uygun_degil");
  return (
    <section className="mt-7">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight">Uygunluk</h2>
        <span className={cn("text-[13px] font-semibold", uygunDegil ? "text-[var(--kirmizi)]" : "text-[var(--yesil)]")}>
          {uygunDegil ? "Bazı şartları karşılamıyorsun" : "Sana uygun görünüyor"}
        </span>
      </div>
      <ul className="cam divide-y divide-slate-900/5 overflow-hidden rounded-[20px]">
        {satirlar.map((s, i) => (
          <li key={i} className="flex items-center gap-3 px-4 py-3 text-[15px]">
            <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold", SIMGE[s.durum].renk)} aria-hidden>{SIMGE[s.durum].s}</span>
            <span><span className="sr-only">{SIMGE[s.durum].okunur}</span>{s.metin}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
