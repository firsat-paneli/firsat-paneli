"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { FirsatKarti } from "./FirsatKarti";
import { BOS_FILTRE, Filtreler, type FiltreDurumu } from "./Filtreler";
import { kalanGun, sanaUygunMu, suresiGectiMi } from "@/lib/yardimcilar";
import type { Firsat, Profil } from "@/lib/tipler";

function filtrele(liste: Firsat[], f: FiltreDurumu) {
  return liste.filter((x) => {
    if (f.turler.length && !f.turler.includes(x.tur)) return false;
    if (f.sehir && x.sehir !== f.sehir) return false;
    if (f.bicim === "online" && x.online !== true) return false;
    if (f.bicim === "yuz_yuze" && x.online !== false) return false;
    if (f.yaklasanlar) {
      const k = kalanGun(x.son_basvuru_tarihi);
      if (k === null || k < 0 || k > 14) return false;
    }
    return true;
  });
}

function sirala(liste: Firsat[]) {
  return [...liste].sort((a, b) => {
    if (!a.son_basvuru_tarihi) return b.son_basvuru_tarihi ? 1 : 0;
    if (!b.son_basvuru_tarihi) return -1;
    return a.son_basvuru_tarihi.localeCompare(b.son_basvuru_tarihi);
  });
}

export function AkisIstemci({ firsatlar, profil, kayitliIdler }: { firsatlar: Firsat[]; profil: Profil | null; kayitliIdler: string[] }) {
  const [filtre, setFiltre] = useState<FiltreDurumu>(BOS_FILTRE);
  const aktifler = useMemo(() => sirala(firsatlar.filter((f) => !suresiGectiMi(f))), [firsatlar]);
  const sehirler = useMemo(() => [...new Set(firsatlar.map((f) => f.sehir).filter((s): s is string => !!s))].sort((a, b) => a.localeCompare(b, "tr")), [firsatlar]);
  const kayitli = new Set(kayitliIdler);

  function liste(kaynak: Firsat[]) {
    const sonuc = filtrele(kaynak, filtre);
    if (!sonuc.length) {
      return (
        <div className="space-y-3 py-8 text-center">
          <p>Bu filtrelerle fırsat bulunamadı</p>
          <Button variant="outline" onClick={() => setFiltre(BOS_FILTRE)}>Filtreleri temizle</Button>
        </div>
      );
    }
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">{sonuc.length} fırsat</p>
        {sonuc.map((f) => (
          <FirsatKarti key={f.id} firsat={f} sanaUygun={sanaUygunMu(f, profil)} kayitliMi={kayitli.has(f.id)} />
        ))}
      </div>
    );
  }

  return (
    <Tabs defaultValue={profil ? "uygun" : "tumu"} className="space-y-3">
      <TabsList className="w-full">
        <TabsTrigger value="uygun">Sana uygun</TabsTrigger>
        <TabsTrigger value="tumu">Tümü</TabsTrigger>
      </TabsList>
      <Filtreler deger={filtre} degistir={setFiltre} sehirler={sehirler} />
      <TabsContent value="uygun">
        {profil ? (
          liste(aktifler.filter((f) => sanaUygunMu(f, profil)))
        ) : (
          <div className="space-y-3 py-8 text-center">
            <p>Sana uygun fırsatları görmek için profilini doldur</p>
            <Button asChild><Link href="/baslangic">Profilini doldur</Link></Button>
          </div>
        )}
      </TabsContent>
      <TabsContent value="tumu">
        {liste(aktifler)}
      </TabsContent>
    </Tabs>
  );
}
