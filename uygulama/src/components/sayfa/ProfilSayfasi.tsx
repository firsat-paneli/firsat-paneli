"use client";
import Link from "next/link";
import { HatirlatmaAyari } from "@/components/profil/HatirlatmaAyari";
import { ProfilFormu } from "@/components/profil/ProfilFormu";
import { TemaSecimi } from "@/components/profil/TemaSecimi";
import { VerilerimiSil } from "@/components/profil/VerilerimiSil";
import { VeriTasima } from "@/components/profil/VeriTasima";
import { Bolum, SayfaBasligi } from "@/components/tasarim/Sayfa";
import { ilanOnerAdresi } from "@/lib/bildirim";
import { depo, useDepo, useHazir } from "@/lib/depo";

export function ProfilSayfasi() {
  const { profil, gizli } = useDepo();
  const hazir = useHazir();
  const oner = ilanOnerAdresi();
  if (!hazir) return <><SayfaBasligi baslik="Profil" /><div className="cam h-96 animate-pulse rounded-[20px]" aria-label="Yükleniyor" /></>;
  return (
    <>
      <SayfaBasligi baslik={profil?.ad || "Profil"} alt="Bu bilgiler yalnızca bu cihazda durur." />
      <ProfilFormu key={JSON.stringify(profil)} baslangic={profil} mod="duzenle" />
      <Bolum baslik="Hatırlatmalar"><div className="cam rounded-[20px] p-5"><HatirlatmaAyari /></div></Bolum>
      <Bolum baslik="Görünüm"><div className="cam rounded-[20px] p-4"><TemaSecimi /></div></Bolum>
      <Bolum baslik="Başka cihaza taşı"><div className="cam rounded-[20px] p-5"><VeriTasima /></div></Bolum>
      {gizli.length > 0 && (
        <Bolum baslik="Gizlediğin ilanlar">
          <div className="cam flex items-center justify-between gap-4 rounded-[20px] p-5">
            <p className="text-[15px]">{gizli.length} ilanı listelerden çıkardın.</p>
            <button type="button" className="cip shrink-0" onClick={() => depo.goster()}>Hepsini geri getir</button>
          </div>
        </Bolum>
      )}
      {oner && (
        <Bolum baslik="Katkı">
          <div className="cam rounded-[20px]"><a href={oner} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center px-4 text-[15px] font-semibold">Eksik gördüğün bir ilanı öner</a></div>
        </Bolum>
      )}
      <Bolum baslik="Gizlilik">
        <div className="cam overflow-hidden rounded-[20px]">
          <Link href="/gizlilik/" className="flex h-12 items-center px-4 text-[15px] font-semibold">Gizlilik metni</Link>
          <div className="border-t border-slate-900/5"><VerilerimiSil /></div>
        </div>
      </Bolum>
    </>
  );
}
