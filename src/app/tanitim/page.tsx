import type { Metadata } from "next";
import Link from "next/link";
import {
  Award, Bell, BookOpen, Briefcase, CalendarDays, Check, GraduationCap, Heart, Landmark,
  LogIn, MessageCircle, Plane, Repeat2, ShieldCheck, Sparkles, Trophy, type LucideIcon,
} from "lucide-react";
import { Gorunur, Sayac } from "@/components/tanitim/Gorunur";
import { UygunMu } from "@/components/tanitim/UygunMu";
import { BaslaLink } from "@/components/tanitim/BaslaLink";

export const metadata: Metadata = { title: "Fırsat Radarı · Fırsat seni bulsun" };

const KAYNAKLAR = [
  "Bandırma Onyedi Eylül Üni.", "Manisa Celal Bayar Üni.", "Balıkesir Üni.", "Bursa Uludağ Üni.", "Coderspace",
  "TÜBİTAK", "Erasmus+", "Techcareer", "CompeteRadar", "ÖSYM", "Türkiye Bursları", "Teknofest",
  "Ege Üni.", "ODTÜ", "İTÜ", "Hacettepe Üni.", "Dokuz Eylül Üni.", "Ankara Üni.",
];

type Kart = { ikon: LucideIcon; renk: string; tur: string; baslik: string; kurum: string; kalan: string; acil?: boolean };
const AKIS: Kart[] = [
  { ikon: Award, renk: "bg-yellow-100 text-yellow-700", tur: "Burs", baslik: "Lisans öğrenci bursu 2026–2027", kurum: "BANÜ", kalan: "3 gün", acil: true },
  { ikon: Trophy, renk: "bg-purple-100 text-purple-700", tur: "Hackathon", baslik: "Yapay Zekâ Hackathonu", kurum: "Coderspace", kalan: "12 gün" },
  { ikon: Plane, renk: "bg-blue-100 text-blue-700", tur: "Erasmus", baslik: "Erasmus+ öğrenim hareketliliği", kurum: "MCBÜ", kalan: "16 gün" },
  { ikon: Briefcase, renk: "bg-green-100 text-green-700", tur: "Staj", baslik: "Ulusal Staj Programı 2027", kurum: "Cumhurbaşkanlığı", kalan: "21 gün" },
];

function MiniKart({ k }: { k: Kart }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.45)] ring-1 ring-slate-900/5">
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${k.renk}`}><k.ikon className="size-5" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] text-[var(--soluk)]">{k.tur} · {k.kurum}</div>
        <div className="truncate text-[13px] font-semibold">{k.baslik}</div>
      </div>
      <span className={`kalan ${k.acil ? "kalan-kirmizi" : "kalan-normal"}`}>{k.kalan}</span>
    </div>
  );
}

function Telefon() {
  return (
    <div className="relative mx-auto w-[290px] rounded-[44px] bg-[var(--metin)] p-2.5 shadow-[0_40px_80px_-30px_rgba(15,23,42,0.6)]">
      <div className="overflow-hidden rounded-[36px] bg-[#F4F6FB]">
        <div className="mx-auto mt-2.5 h-6 w-24 rounded-full bg-[var(--metin)]" />
        <div className="px-4 pb-5 pt-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--soluk)]">Cumartesi, 19 Aralık</div>
          <div className="mt-0.5 text-[22px] font-bold tracking-tight">Merhaba Zeynep</div>
          <div className="mt-3 rounded-2xl bg-gradient-to-br from-[#2F5BEA] to-[#7C3AED] p-4 text-white">
            <div className="text-[26px] font-bold leading-none">24 fırsat</div>
            <div className="mt-1 text-xs opacity-85">sana uygun</div>
          </div>
          <div className="mt-3 flex flex-col gap-2">
            {AKIS.map((k) => <MiniKart key={k.baslik} k={k} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

function Gonderi({ kurum, kisa, sure, baslik, gorsel, ikon: Ikon, begeni }: { kurum: string; kisa: string; sure: string; baslik: string; gorsel: string; ikon: LucideIcon; begeni: number }) {
  return (
    <article className="overflow-hidden rounded-3xl bg-white shadow-[0_20px_50px_-30px_rgba(15,23,42,0.5)] ring-1 ring-slate-900/5">
      <div className="flex items-center gap-3 p-4">
        <span className="grid size-11 place-items-center rounded-full bg-[var(--metin)] text-sm font-bold text-white">{kisa}</span>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{kurum}</div>
          <div className="text-xs text-[var(--soluk)]">{sure} · Fırsat Radarı ile paylaşıldı</div>
        </div>
      </div>
      <p className="px-4 pb-3 text-sm">{baslik}</p>
      <div className={`relative grid aspect-[16/9] place-items-center overflow-hidden ${gorsel}`}>
        <div className="absolute -left-10 -top-10 size-40 rounded-full bg-white/15" />
        <div className="absolute -bottom-12 right-6 size-48 rounded-full bg-white/10" />
        <Ikon className="relative size-16 text-white drop-shadow" strokeWidth={1.5} />
      </div>
      <div className="flex items-center justify-between px-4 py-3 text-xs text-[var(--soluk)]">
        <span className="flex items-center gap-1"><Heart className="size-4 fill-pink-500 text-pink-500" />{begeni} öğrenci kaydetti</span>
        <span className="flex gap-3"><MessageCircle className="size-4" /><Repeat2 className="size-4" /></span>
      </div>
    </article>
  );
}

function Bento({ baslik, alt, children, zemin = "bg-white", koyu = false }: { baslik: string; alt: string; children: React.ReactNode; zemin?: string; koyu?: boolean }) {
  return (
    <div className={`flex h-full flex-col overflow-hidden rounded-[28px] p-6 ring-1 ring-slate-900/5 ${koyu ? "bg-[var(--metin)] text-white" : zemin}`}>
      <div className="mb-5">
        <h3 className="text-xl font-semibold tracking-tight">{baslik}</h3>
        <p className={`mt-1 text-sm ${koyu ? "text-slate-300" : "text-[var(--ikincil)]"}`}>{alt}</p>
      </div>
      <div className="mt-auto">{children}</div>
    </div>
  );
}

export default function Tanitim() {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-[#F8FAFC] text-[var(--metin)]">
      {/* Üst çubuk */}
      <header className="sticky top-0 z-10 border-b border-slate-900/5 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between px-5">
          <span className="inline-flex items-center gap-2 text-[18px] font-bold tracking-tight">
            <span className="grid size-8 place-items-center rounded-full bg-[var(--vurgu)]"><span className="size-3 rounded-full border-2 border-white" /></span>
            <span>Fırsat <span className="text-[var(--vurgu)]">Radarı</span></span>
          </span>
          <nav className="flex items-center gap-2">
            <Link href="/giris" className="hidden h-10 items-center rounded-full px-4 text-sm font-semibold text-[var(--ikincil)] sm:inline-flex">Giriş yap</Link>
            <BaslaLink className="btn-vurgu inline-flex h-10 items-center rounded-full px-5 text-sm font-semibold">Ücretsiz başla</BaslaLink>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative">
        <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
          <div className="absolute -left-40 -top-40 size-[560px] rounded-full bg-[radial-gradient(circle,rgba(47,91,234,0.22),transparent_65%)]" />
          <div className="absolute -right-32 top-20 size-[520px] rounded-full bg-[radial-gradient(circle,rgba(236,72,153,0.16),transparent_65%)]" />
        </div>
        <div className="relative mx-auto grid max-w-[1180px] items-center gap-14 px-5 pb-16 pt-14 md:pt-20 lg:grid-cols-[1.1fr_1fr]">
          <div className="text-center lg:text-left">
            <div className="mb-6 inline-flex items-center gap-1.5 rounded-full bg-white p-1.5 text-xs font-semibold shadow-sm ring-1 ring-slate-900/5">
              {["Kaydedildi", "Başvurdum", "Kabul"].map((a, i) => (
                <span key={a} className="adim rounded-full px-3 py-1" style={{ animationDelay: `${i * 0.6}s` }}>{a}</span>
              ))}
            </div>
            <h1 className="text-[52px] font-bold leading-[0.95] tracking-[-0.04em] sm:text-[72px] lg:text-[88px]">
              Fırsat<br /><span className="yanar-yazi">seni bulsun.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-[460px] text-lg text-[var(--ikincil)] lg:mx-0">Burs, staj, Erasmus, hackathon. Tek akışta, sana göre.</p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:justify-start sm:justify-center">
              <BaslaLink className="btn-vurgu inline-flex h-14 items-center rounded-full px-8 text-base font-semibold">Ücretsiz başla</BaslaLink>
              <Link href="/giris" className="inline-flex h-14 items-center rounded-full px-6 font-semibold text-[var(--ikincil)]">Hesabım var</Link>
            </div>
          </div>
          <div className="relative mx-auto w-[290px]">
            <div className="suzul"><Telefon /></div>
            <div className="suzul-2 absolute -left-44 top-[300px] hidden w-56 rounded-2xl bg-white p-3 shadow-xl ring-1 ring-slate-900/5 md:block">
              <div className="flex items-center gap-2 text-xs font-semibold"><Bell className="size-4 text-[var(--vurgu)]" />Hatırlatma</div>
              <div className="mt-1 text-[13px]">Burs başvurusunun son günü <b>yarın</b>.</div>
            </div>
            <div className="suzul absolute -right-32 top-24 hidden rounded-2xl bg-white p-3 shadow-xl ring-1 ring-slate-900/5 md:block">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-green-700"><ShieldCheck className="size-4" />Başvurabilirsin</div>
              <div className="mt-1 text-xs text-[var(--soluk)]">3. sınıf · Bilgisayar Müh.</div>
            </div>
          </div>
        </div>

        {/* Kayan kaynak şeridi */}
        <div className="relative border-y border-slate-900/5 bg-white/60 py-5 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
          <div className="serit flex w-max gap-10 whitespace-nowrap text-[15px] font-semibold text-slate-400">
            {[...KAYNAKLAR, ...KAYNAKLAR].map((k, i) => <span key={i}>{k}</span>)}
          </div>
        </div>
      </section>

      {/* Sayılar */}
      <section className="mx-auto grid max-w-[1180px] grid-cols-2 gap-4 px-5 py-20 md:grid-cols-4">
        {[
          { s: 199, e: "üniversite taranıyor" },
          { s: 6, sonek: " saat", e: "de bir güncelleniyor" },
          { s: 10, e: "fırsat türü" },
          { s: 0, sonek: " ₺", e: "tamamen ücretsiz" },
        ].map((x, i) => (
          <Gorunur key={x.e} gecikme={i * 90}>
            <div className="rounded-[28px] bg-white p-6 ring-1 ring-slate-900/5">
              <div className="text-[44px] font-bold leading-none tracking-tight"><Sayac hedef={x.s} sonek={x.sonek} /></div>
              <div className="mt-2 text-sm text-[var(--ikincil)]">{x.e}</div>
            </div>
          </Gorunur>
        ))}
      </section>

      {/* Hepsi tek yerde */}
      <section className="mx-auto max-w-[1180px] px-5 pb-24">
        <Gorunur><h2 className="mb-10 text-center text-[40px] font-bold tracking-[-0.03em] md:text-[56px]">Hepsi tek yerde.</h2></Gorunur>
        <div className="grid gap-4 md:grid-cols-6">
          <Gorunur className="md:col-span-4">
            <Bento baslik="Tek akış" alt="Okulunun duyuruları ve ulusal fırsatlar bir arada.">
              <div className="relative h-[220px]">
                {AKIS.slice(0, 3).map((k, i) => (
                  <div key={k.baslik} className="absolute w-[88%] max-w-[460px]" style={{ top: i * 64, left: `${i * 6}%`, zIndex: 3 - i }}>
                    <MiniKart k={k} />
                  </div>
                ))}
              </div>
            </Bento>
          </Gorunur>
          <Gorunur className="md:col-span-2" gecikme={100}>
            <Bento baslik="Başvurabilir misin?" alt="Şartlar profiline göre kontrol edilir." zemin="bg-gradient-to-br from-[#ECFDF5] to-white">
              <ul className="flex flex-col gap-2 text-sm">
                {["Sınıf: 3", "Bölüm: Mühendislik", "GNO ≥ 2.50"].map((s) => (
                  <li key={s} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 ring-1 ring-green-900/10">
                    <span className="grid size-5 place-items-center rounded-full bg-green-600 text-white"><Check className="size-3.5" strokeWidth={3} /></span>{s}
                  </li>
                ))}
              </ul>
            </Bento>
          </Gorunur>
          <Gorunur className="md:col-span-2" gecikme={50}>
            <Bento baslik="Takvim" alt="Son tarihler tek bakışta.">
              <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
                {Array.from({ length: 28 }, (_, i) => i + 1).map((g) => {
                  const nokta = { 4: "bg-yellow-400", 9: "bg-purple-500", 15: "bg-blue-500", 21: "bg-green-500", 26: "bg-red-500" }[g];
                  return (
                    <div key={g} className={`relative grid aspect-square place-items-center rounded-lg ${g === 19 ? "bg-[var(--metin)] font-bold text-white" : "bg-slate-50"}`}>
                      {g}{nokta && <span className={`absolute bottom-1 size-1.5 rounded-full ${nokta}`} />}
                    </div>
                  );
                })}
              </div>
            </Bento>
          </Gorunur>
          <Gorunur className="md:col-span-2" gecikme={100}>
            <Bento baslik="Hatırlatma" alt="7 gün ve 1 gün kala haber verir." koyu>
              <div className="flex flex-col gap-2">
                {["Erasmus başvurusu · 7 gün kaldı", "Lisans bursu · yarın son gün"].map((m, i) => (
                  <div key={m} className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 text-sm backdrop-blur" style={{ marginLeft: i * 16 }}>
                    <span className="grid size-8 place-items-center rounded-full bg-[var(--vurgu)]"><Bell className="size-4" /></span>{m}
                  </div>
                ))}
              </div>
            </Bento>
          </Gorunur>
          <Gorunur className="md:col-span-2" gecikme={150}>
            <Bento baslik="Başvuru takibi" alt="Nerede kaldığını unutma.">
              <div className="flex items-end gap-2">
                {[["Kaydedildi", 8, "bg-slate-300"], ["Başvurdum", 5, "bg-[var(--vurgu)]"], ["Sonuç", 2, "bg-green-500"]].map(([a, n, r]) => (
                  <div key={a as string} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="text-lg font-bold">{n}</span>
                    <div className={`w-full rounded-xl ${r}`} style={{ height: (n as number) * 14 }} />
                    <span className="text-[11px] text-[var(--soluk)]">{a}</span>
                  </div>
                ))}
              </div>
            </Bento>
          </Gorunur>
        </div>
      </section>

      {/* Akıştan görüntüler */}
      <section className="overflow-hidden bg-white py-24">
        <div className="mx-auto max-w-[1180px] px-5">
          <Gorunur>
            <h2 className="text-center text-[40px] font-bold tracking-[-0.03em] md:text-[56px]">Duyurular <span className="yanar-yazi">akışında.</span></h2>
            <p className="mx-auto mt-3 max-w-[420px] text-center text-[var(--ikincil)]">Okul sitesinde kaybolmaz, önüne gelir.</p>
          </Gorunur>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <Gorunur><Gonderi kurum="Bandırma Onyedi Eylül Üniversitesi" kisa="BANÜ" sure="2 sa" baslik="2026–2027 lisans öğrenci bursu başvuruları açıldı." gorsel="bg-gradient-to-br from-amber-400 to-orange-500" ikon={Award} begeni={128} /></Gorunur>
            <Gorunur gecikme={120}><Gonderi kurum="Coderspace" kisa="CS" sure="5 sa" baslik="Yapay Zekâ Hackathonu: 48 saat, büyük ödül." gorsel="bg-gradient-to-br from-violet-500 to-fuchsia-500" ikon={Trophy} begeni={342} /></Gorunur>
            <Gorunur gecikme={240}><Gonderi kurum="Manisa Celal Bayar Üniversitesi" kisa="MCBÜ" sure="1 g" baslik="Erasmus+ öğrenim hareketliliği ilanı yayımlandı." gorsel="bg-gradient-to-br from-sky-500 to-indigo-600" ikon={Plane} begeni={96} /></Gorunur>
          </div>
        </div>
      </section>

      {/* Türler */}
      <section className="mx-auto max-w-[1180px] px-5 py-24">
        <Gorunur><h2 className="mb-10 text-center text-[40px] font-bold tracking-[-0.03em] md:text-[56px]">Ne arıyorsan.</h2></Gorunur>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {([
            [Award, "Burslar", "from-amber-100 to-amber-50 text-amber-700"],
            [Briefcase, "Stajlar", "from-green-100 to-green-50 text-green-700"],
            [Plane, "Erasmus", "from-blue-100 to-blue-50 text-blue-700"],
            [Trophy, "Hackathon", "from-purple-100 to-purple-50 text-purple-700"],
            [Landmark, "Akademik kadro", "from-violet-100 to-violet-50 text-violet-700"],
            [GraduationCap, "Yüksek lisans", "from-indigo-100 to-indigo-50 text-indigo-700"],
            [BookOpen, "ALES · YDS", "from-red-100 to-red-50 text-red-700"],
            [CalendarDays, "Etkinlikler", "from-teal-100 to-teal-50 text-teal-700"],
          ] as [LucideIcon, string, string][]).map(([Ikon, ad, renk], i) => (
            <Gorunur key={ad} gecikme={i * 60}>
              <div className={`group flex aspect-[4/3] flex-col justify-between rounded-[28px] bg-gradient-to-br p-5 transition-transform hover:-translate-y-1 ${renk}`}>
                <Ikon className="size-9 transition-transform group-hover:scale-110" strokeWidth={1.75} />
                <span className="text-lg font-semibold text-[var(--metin)]">{ad}</span>
              </div>
            </Gorunur>
          ))}
        </div>
      </section>

      {/* Bana uygun mu */}
      <section className="bg-white px-5 py-24">
        <Gorunur>
          <h2 className="mb-3 text-center text-[36px] font-bold tracking-[-0.03em] md:text-[48px]">Bana yardımcı olur mu?</h2>
          <p className="mb-10 text-center text-[var(--ikincil)]">Sana uyanları işaretle.</p>
          <UygunMu />
        </Gorunur>
      </section>

      {/* Kapanış */}
      <section className="px-5 py-24">
        <Gorunur>
          <div className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[40px] bg-[var(--metin)] px-6 py-20 text-center text-white">
            <div className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full bg-[radial-gradient(circle,rgba(47,91,234,0.55),transparent_70%)]" />
            <div className="pointer-events-none absolute -bottom-32 -left-20 size-[420px] rounded-full bg-[radial-gradient(circle,rgba(236,72,153,0.35),transparent_70%)]" />
            <Sparkles className="relative mx-auto mb-6 size-10 text-[#7C9CFF]" />
            <h2 className="relative text-[40px] font-bold leading-[1.02] tracking-[-0.03em] md:text-[64px]">Son tarihi<br />kaçırma.</h2>
            <div className="relative mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <BaslaLink className="inline-flex h-14 items-center rounded-full bg-white px-8 font-semibold text-[var(--metin)]">Ücretsiz başla</BaslaLink>
              <Link href="/giris" className="inline-flex h-14 items-center gap-2 rounded-full px-6 font-semibold text-slate-300"><LogIn className="size-4" />Giriş yap</Link>
            </div>
          </div>
        </Gorunur>
      </section>

      <footer className="border-t border-slate-900/5 px-5 py-8 text-center text-xs text-[var(--soluk)]">
        © 2026 Fırsat Radarı · CampusHack 2026
      </footer>
    </div>
  );
}
