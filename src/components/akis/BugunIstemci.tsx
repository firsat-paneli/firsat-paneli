import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { FirsatKarti } from "./FirsatKarti";
import { Bolum, BosDurum } from "@/components/tasarim/Sayfa";
import { kalanGun, kisaKonum, suresiGectiMi } from "@/lib/yardimcilar";
import { ilgiAlaninaUyarMi, profilDoluMu, sanaUygunMu, uygunlukOzeti } from "@/lib/uygunluk";
import type { Firsat, FirsatTuru, KayitDurumu, Profil } from "@/lib/tipler";
import { YeniIlanSayaci } from "./YeniIlanSayaci";
import { HaftalikOzet } from "./HaftalikOzet";

function tarihParca(t: string) {
  const [y, a, g] = t.split("-").map(Number);
  const d = new Date(Date.UTC(y, a - 1, g));
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("tr-TR", { ...o, timeZone: "UTC" }).format(d);
  return { ay: f({ month: "short" }), gun: g, haftaGunu: f({ weekday: "long" }) };
}

/** Bu türlerde etkinlik_tarihi gerçekten bir sınav ya da etkinlik günüdür. */
const TARIH_TURU: Partial<Record<FirsatTuru, string>> = {
  sinav: "Sınav", etkinlik: "Etkinlik", hackathon: "Hackathon", yarisma: "Yarışma",
  kadro: "Giriş sınavı", yukseklisans: "Sınav / mülakat",
};

const DURUM_AD: Record<KayitDurumu, string> = { kaydedildi: "Kaydedildi", basvurdum: "Başvurdum", sonuc_bekliyor: "Sonuç bekliyor" };

export function BugunIstemci({ firsatlar, profil, kayitlar }: { firsatlar: Firsat[]; profil: Profil | null; kayitlar: { firsat_id: string; durum: KayitDurumu }[] }) {
  const aktif = firsatlar.filter((f) => !suresiGectiMi(f));
  const kayitli = new Set(kayitlar.map((k) => k.firsat_id));
  const profilDolu = profilDoluMu(profil);
  // Fırsatlar > Sana uygun sekmesiyle aynı kural: şartlar ve profildeki ilgi alanları
  const uygun = profilDolu ? aktif.filter((f) => sanaUygunMu(f, profil) && ilgiAlaninaUyarMi(f, profil)) : [];
  const kesinUygun = uygun.filter((f) => uygunlukOzeti(f, profil) === "uygun").length;
  const yakin = (profilDolu ? uygun : aktif)
    .filter((f) => { const k = kalanGun(f.son_basvuru_tarihi); return k !== null && k >= 0 && k <= 14; })
    .sort((a, b) => a.son_basvuru_tarihi!.localeCompare(b.son_basvuru_tarihi!));
  // Kadro ve yüksek lisans sınavları yalnızca profili uyan öğrenciye gösterilir; duyuru/burs/staj tarihleri buraya girmez.
  const etkinlikler = firsatlar
    .filter((f) => !!TARIH_TURU[f.tur])
    .filter((f) => (f.tur === "kadro" || f.tur === "yukseklisans") ? profilDolu && sanaUygunMu(f, profil) : uygunlukOzeti(f, profil) !== "uygun_degil")
    .filter((f) => { const k = kalanGun(f.etkinlik_tarihi); return k !== null && k >= 0; })
    .sort((a, b) => a.etkinlik_tarihi!.localeCompare(b.etkinlik_tarihi!))
    .slice(0, 4);
  const sayac: Record<KayitDurumu, number> = { kaydedildi: 0, basvurdum: 0, sonuc_bekliyor: 0 };
  for (const k of kayitlar) sayac[k.durum]++;

  return (
    <>
      <YeniIlanSayaci ilanlar={aktif.map((f) => ({ id: f.id, eklenme: f.eklenme_tarihi ?? null }))} />
      {profilDolu ? (
        <Link href="/firsatlar" className="cam group flex items-center gap-4 rounded-[20px] p-5 transition-transform active:scale-[0.99]">
          <div className="flex-1">
            <div className="text-[28px] font-bold tracking-tight">{uygun.length} fırsat</div>
            <div className="text-sm text-[var(--ikincil)]">
              sana uygun{uygun.length > kesinUygun && <> · <span className="text-[var(--turuncu)]">{uygun.length - kesinUygun} tanesinde kontrol gerekli</span></>}
            </div>
          </div>
          <ChevronRight className="size-5 text-[var(--soluk)] transition-transform group-hover:translate-x-0.5" />
        </Link>
      ) : (
        <BosDurum baslik="Sana uygun fırsatları gör" aciklama="Okul ve bölümünü ekle, uyanları öne çıkaralım.">
          <Link href="/baslangic?sonra=/bugun" className="btn-vurgu inline-flex h-11 items-center rounded-[14px] px-5 font-semibold">Profilini doldur</Link>
        </BosDurum>
      )}

      <div className="mt-4"><HaftalikOzet uygun={profilDolu ? uygun : aktif} tumu={aktif} kayitli={kayitli} /></div>

      <Bolum baslik="Son tarihi yaklaşanlar" sag={<Link href="/firsatlar" className="text-sm font-semibold text-[var(--vurgu)]">Tümü</Link>}>
        {yakin.length ? (
          <div className="flex flex-col gap-2.5">
            {yakin.slice(0, 6).map((f, i) => (
              <FirsatKarti key={f.id} firsat={f} sira={i} uyum={uygunlukOzeti(f, profil)} kayitliMi={kayitli.has(f.id)} />
            ))}
          </div>
        ) : (
          <BosDurum baslik="14 gün içinde biten fırsat yok" aciklama="Yeni ilanlar eklendikçe burada görünecek." />
        )}
      </Bolum>

      <div className="md:grid md:grid-cols-[1.4fr_1fr] md:gap-6">
        <Bolum baslik="Sınav ve etkinlikler" sag={<Link href="/kaydettiklerim?gorunum=takvim" className="text-sm font-semibold text-[var(--vurgu)]">Takvimim</Link>}>
          {etkinlikler.length ? (
            <ul className="cam divide-y divide-slate-900/5 overflow-hidden rounded-[20px]">
              {etkinlikler.map((f) => {
                const t = tarihParca(f.etkinlik_tarihi!);
                const yer = f.yer ?? kisaKonum(f);
                return (
                  <li key={f.id}>
                    <Link href={`/firsat/${f.id}`} className="flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-white/50">
                      <div className="w-11 shrink-0 text-center">
                        <div className="text-[11px] font-medium text-[var(--soluk)] uppercase">{t.ay}</div>
                        <div className="text-xl leading-tight font-bold">{t.gun}</div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[var(--ikincil)]">{TARIH_TURU[f.tur]} günü</div>
                        <div className="truncate font-semibold">{f.baslik}</div>
                        <div className="truncate text-[13px] text-[var(--ikincil)]">
                          {t.haftaGunu}{yer && ` · ${yer}`}
                        </div>
                      </div>
                      <ChevronRight className="size-[18px] shrink-0 text-[var(--soluk)]" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <BosDurum baslik="Yaklaşan sınav ya da etkinlik yok" />
          )}
        </Bolum>

        <Bolum baslik="Başvuru takibin">
          <Link href="/kaydettiklerim" className="cam grid grid-cols-3 rounded-[20px] px-2 py-5 text-center">
            {(Object.keys(DURUM_AD) as KayitDurumu[]).map((d) => (
              <div key={d}>
                <div className="text-2xl font-bold">{sayac[d]}</div>
                <div className="text-xs text-[var(--ikincil)]">{DURUM_AD[d]}</div>
              </div>
            ))}
          </Link>
        </Bolum>
      </div>
    </>
  );
}
