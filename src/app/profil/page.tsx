import { Suspense } from "react";
import { connection } from "next/server";
import { profilGetir } from "@/lib/profil";
import { ProfilFormu } from "@/components/profil/ProfilFormu";
import { HatirlatmaAyari } from "@/components/profil/HatirlatmaAyari";
import { VerilerimiSil } from "@/components/profil/VerilerimiSil";

async function Icerik() {
  await connection(); // Supabase oturum kontrolü saat okur: her istekte çalışsın
  const profil = await profilGetir();
  return (
    <>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Profil bilgileri</h2>
        <ProfilFormu baslangic={profil} mod="duzenle" />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Hatırlatmalar</h2>
        <HatirlatmaAyari tercih={profil?.hatirlatma_tercihi ?? "tarayici"} />
      </section>
    </>
  );
}

export default function ProfilSayfasi() {
  return (
    <main className="space-y-8">
      <h1 className="text-2xl font-bold">Profil ve ayarlar</h1>
      <Suspense fallback={<p>Yükleniyor…</p>}>
        <Icerik />
      </Suspense>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Gizlilik</h2>
        <p className="text-sm text-muted-foreground">Profil bilgilerin yalnızca sana uygun fırsatları göstermek için kullanılır ve başkasıyla paylaşılmaz. Hesabın anonimdir; e-posta veya telefon istenmez.</p>
        <VerilerimiSil />
      </section>
      <section className="space-y-1">
        <h2 className="text-lg font-semibold">Hakkında</h2>
        <p className="text-sm text-muted-foreground">Fırsat Radarı (geçici ad) · sürüm 0.1 · Hackathon projesi</p>
      </section>
    </main>
  );
}
