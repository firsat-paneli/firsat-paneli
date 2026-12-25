"use client";
import Link from "next/link";
import { BugunIstemci } from "@/components/akis/BugunIstemci";
import { HataKutusu, KartIskeleti, SayfaBasligi } from "@/components/tasarim/Sayfa";
import { useDepo, useHazir } from "@/lib/depo";
import { profilDoluMu } from "@/lib/uygunluk";
import { ilanlariYenile, useGorunenIlanlar } from "@/lib/veri";

export function IlanHatasi() {
  return <HataKutusu>İlanlar yüklenemedi. İnternetini kontrol et. <button type="button" onClick={() => void ilanlariYenile(true)} className="font-semibold underline">Yeniden dene</button></HataKutusu>;
}

export function AnaSayfa() {
  const hazir = useHazir();
  const { profil, kayitlar } = useDepo();
  const veri = useGorunenIlanlar();
  const tanidik = hazir && (profilDoluMu(profil) || Object.keys(kayitlar).length > 0);
  return (
    <>
      {tanidik ? (
        <SayfaBasligi ust={new Intl.DateTimeFormat("tr-TR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Istanbul" }).format(new Date())} baslik={profil?.ad ? `Merhaba ${profil.ad}` : "Merhaba"} />
      ) : (
        <header className="mb-6 md:mb-8">
          <h1 className="buyuk-baslik max-w-[18ch]">Öğrenci fırsatlarını kaçırma</h1>
          <p className="mt-2 max-w-[52ch] text-[15px] text-[var(--ikincil)]">Burs, staj, Erasmus, yarışma ve sınavlar tek yerde. Üyelik yok, bilgilerin telefonunda kalır.</p>
          <Link href="/firsatlar/" className="mt-3 inline-block text-[15px] font-semibold text-[var(--vurgu)]">Tüm fırsatlara bak</Link>
        </header>
      )}
      {!hazir || veri.durum === "yukleniyor" ? <KartIskeleti adet={3} /> : veri.durum === "hata" ? <IlanHatasi />
        : <BugunIstemci firsatlar={veri.ilanlar} profil={profil} kayitlar={Object.values(kayitlar)} />}
    </>
  );
}
