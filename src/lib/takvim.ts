import type { Firsat } from "./tipler";

/** Takvime eklenecek günler: son başvuru ve (varsa) sınav/etkinlik günü. */
type Olay = { uid: string; tarih: string; baslik: string; aciklama: string; yer: string | null };

function gunSonra(tarih: string, n = 1) {
  const [y, a, g] = tarih.split("-").map(Number);
  return new Date(Date.UTC(y, a - 1, g + n)).toISOString().slice(0, 10);
}
const icsTarih = (t: string) => t.replaceAll("-", "");
// RFC 5545: virgül, noktalı virgül ve ters bölü kaçırılır; satır sonu \n olur
const kacir = (s: string) => s.replace(/[\\;,]/g, (c) => "\\" + c).replace(/\r?\n/g, "\\n");

function olaylar(f: Firsat, adres: string): Olay[] {
  const link = `${adres}/firsat/${f.id}`;
  const aciklama = [f.kurum, f.aciklama, `Detay: ${link}`, f.basvuru_linki ? `Başvuru: ${f.basvuru_linki}` : null].filter(Boolean).join("\n");
  const liste: Olay[] = [];
  if (f.son_basvuru_tarihi) liste.push({ uid: `${f.id}-son@firsat-radari`, tarih: f.son_basvuru_tarihi, baslik: `Son başvuru: ${f.baslik}`, aciklama, yer: null });
  if (f.etkinlik_tarihi) {
    const ne = f.tur === "sinav" || f.tur === "kadro" || f.tur === "yukseklisans" ? "Sınav" : "Etkinlik";
    liste.push({ uid: `${f.id}-gun@firsat-radari`, tarih: f.etkinlik_tarihi, baslik: `${ne}: ${f.baslik}`, aciklama, yer: f.yer ?? f.sehir });
  }
  return liste;
}

/** Bir ya da birden çok ilan için .ics içeriği. Her olaya 7 gün ve 1 gün önce hatırlatıcı eklenir. */
export function icsOlustur(firsatlar: Firsat[], adres: string): string {
  const damga = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const satirlar = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Firsat Radari//TR", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Fırsat Radarı"];
  for (const f of firsatlar) {
    for (const o of olaylar(f, adres)) {
      satirlar.push(
        "BEGIN:VEVENT", `UID:${o.uid}`, `DTSTAMP:${damga}`,
        `DTSTART;VALUE=DATE:${icsTarih(o.tarih)}`, `DTEND;VALUE=DATE:${icsTarih(gunSonra(o.tarih))}`,
        `SUMMARY:${kacir(o.baslik)}`, `DESCRIPTION:${kacir(o.aciklama)}`, `URL:${adres}/firsat/${f.id}`,
        ...(o.yer ? [`LOCATION:${kacir(o.yer)}`] : []),
        "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${kacir(o.baslik)}`, "TRIGGER:-P7D", "END:VALARM",
        "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${kacir(o.baslik)}`, "TRIGGER:-P1D", "END:VALARM",
        "END:VEVENT",
      );
    }
  }
  satirlar.push("END:VCALENDAR");
  return satirlar.join("\r\n");
}

export function takvimeEklenebilirMi(f: Firsat) {
  return !!(f.son_basvuru_tarihi || f.etkinlik_tarihi);
}

/** Google Takvim "etkinlik oluştur" bağlantısı (son başvuru günü, yoksa etkinlik günü). */
export function googleTakvimLinki(f: Firsat, adres: string): string | null {
  const o = olaylar(f, adres)[0];
  if (!o) return null;
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: o.baslik,
    dates: `${icsTarih(o.tarih)}/${icsTarih(gunSonra(o.tarih))}`,
    details: o.aciklama,
    ...(o.yer ? { location: o.yer } : {}),
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function icsIndir(firsatlar: Firsat[], dosyaAdi: string) {
  const icerik = icsOlustur(firsatlar, window.location.origin);
  const url = URL.createObjectURL(new Blob([icerik], { type: "text/calendar;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: dosyaAdi });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
