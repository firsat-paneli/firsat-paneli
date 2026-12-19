"use client";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { KayitListesi } from "./KayitListesi";
import { KayitTakvimi } from "./KayitTakvimi";
import type { Firsat, Kayit } from "@/lib/tipler";

export type KayitliFirsat = Kayit & { firsatlar: Firsat };

export function KaydettiklerimIstemci({ kayitlar }: { kayitlar: KayitliFirsat[] }) {
  if (!kayitlar.length) {
    return (
      <div className="space-y-3 py-8 text-center">
        <p>Henüz fırsat kaydetmedin</p>
        <Button asChild><Link href="/">Fırsatlara göz at</Link></Button>
      </div>
    );
  }
  return (
    <Tabs defaultValue="liste" className="space-y-3">
      <TabsList className="w-full">
        <TabsTrigger value="liste">Liste</TabsTrigger>
        <TabsTrigger value="takvim">Takvim</TabsTrigger>
      </TabsList>
      <TabsContent value="liste"><KayitListesi kayitlar={kayitlar} /></TabsContent>
      <TabsContent value="takvim"><KayitTakvimi kayitlar={kayitlar} /></TabsContent>
    </Tabs>
  );
}
