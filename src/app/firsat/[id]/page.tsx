import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { profilGetir } from "@/lib/profil";
import { TurRozeti } from "@/components/TurRozeti";
import { KaydetButonu } from "@/components/KaydetButonu";
import { SonTarihKutusu } from "@/components/detay/SonTarihKutusu";
import { UygunlukKutusu } from "@/components/detay/UygunlukKutusu";
import { basvuruAcilisYazisi, konumYazisi, tarihYaz } from "@/lib/yardimcilar";
import type { Firsat } from "@/lib/tipler";

type Props = { params: Promise<{ id: string }> };

async function firsatGetir(id: string): Promise<Firsat | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("firsatlar").select("*").eq("id", id).maybeSingle();
  return data as Firsat | null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { id } = await params;
  const f = await firsatGetir(id);
  return { title: f?.baslik ?? "Fırsat bulunamadı" };
}

function Bilgi({ ad, deger }: { ad: string; deger: string }) {
  return <li><span className="text-muted-foreground">{ad}: </span>{deger}</li>;
}

async function Detay({ params }: Props) {
  await connection(); // Kalan gün ve başvuru durumu bugünün tarihine bağlı: her istekte hesaplansın
  const { id } = await params;
  const f = await firsatGetir(id);
  if (!f) notFound();
  const profil = await profilGetir();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  let kayitliMi = false;
  if (user) {
    const { data } = await supabase.from("kaydedilenler").select("firsat_id").eq("ogrenci_id", user.id).eq("firsat_id", f.id).maybeSingle();
    kayitliMi = !!data;
  }
  const siniflar = f.uygun_siniflar.length ? f.uygun_siniflar.map((n) => `${n}.`).join(", ").replace(/, ([^,]*)$/, " ve $1") + " sınıf" : "Herkes";
  const dil = !f.dil_sarti_dil ? "Yok" : `${f.dil_sarti_dil} (seviye: ${f.dil_sarti_seviye ?? "Belirsiz"})`;

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <TurRozeti tur={f.tur} />
        <h1 className="text-2xl font-bold">{f.baslik}</h1>
        {f.kurum && <p className="text-muted-foreground">{f.kurum}</p>}
      </div>
      <SonTarihKutusu tarih={f.son_basvuru_tarihi} />
      <section>
        <h2 className="mb-1 font-semibold">Bilgiler</h2>
        <ul className="space-y-1 text-sm">
          <Bilgi ad="Başvuru başlangıcı" deger={tarihYaz(f.basvuru_baslangic_tarihi) + (basvuruAcilisYazisi(f) ? ` (${basvuruAcilisYazisi(f)})` : "")} />
          {f.etkinlik_tarihi && <Bilgi ad={f.tur === "sinav" ? "Sınav tarihi" : "Etkinlik tarihi"} deger={tarihYaz(f.etkinlik_tarihi)} />}
          <Bilgi ad="Konum" deger={konumYazisi(f)} />
          <Bilgi ad="Yer" deger={f.yer ?? "Belirsiz"} />
          <Bilgi ad="Uygun bölümler" deger={f.uygun_bolumler.length ? f.uygun_bolumler.join(", ") : "Herkes"} />
          <Bilgi ad="Uygun sınıflar" deger={siniflar} />
          <Bilgi ad="Okul" deger={f.universite === "tumu" ? "Tüm üniversiteler" : f.universite} />
          <Bilgi ad="Dil şartı" deger={dil} />
        </ul>
      </section>
      <UygunlukKutusu firsat={f} profil={profil} />
      <section>
        <h2 className="mb-1 font-semibold">Açıklama</h2>
        <p className="text-sm">{f.aciklama ?? "Açıklama: Belirsiz"}</p>
      </section>
      <div className="flex flex-col gap-2">
        <KaydetButonu firsatId={f.id} kayitliMi={kayitliMi} gorunum="dugme" />
        <Button asChild variant="outline"><a href={f.detay_linki} target="_blank" rel="noopener noreferrer">Detaylar</a></Button>
        {f.basvuru_linki ? (
          <Button asChild><a href={f.basvuru_linki} target="_blank" rel="noopener noreferrer">Başvuruya git</a></Button>
        ) : (
          <p className="text-center text-sm text-muted-foreground">Başvuru adresi: Belirsiz</p>
        )}
      </div>
      <p className="text-xs text-muted-foreground">Kaynak: {f.kaynak_id ?? "Belirsiz"} · Son kontrol: {tarihYaz(f.son_kontrol_tarihi)}</p>
    </div>
  );
}

export default function FirsatSayfasi(props: Props) {
  return (
    <main className="space-y-4">
      <Link href="/" className="text-sm text-muted-foreground">← Geri</Link>
      <Suspense fallback={<p>Yükleniyor…</p>}>
        <Detay params={props.params} />
      </Suspense>
    </main>
  );
}
