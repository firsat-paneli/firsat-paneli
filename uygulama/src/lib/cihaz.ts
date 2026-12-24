"use client";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { uygulamaMi } from "./site";

/** Metin paylaşır. "kopyalandi": paylaşım penceresi yoktu, panoya kopyalandı. */
export async function paylas(p: { title: string; text: string; url?: string }): Promise<"paylasildi" | "kopyalandi" | "vazgecildi"> {
  try {
    if (uygulamaMi()) { await Share.share(p); return "paylasildi"; }
    if (navigator.share) { await navigator.share(p); return "paylasildi"; }
  } catch { return "vazgecildi"; }
  await navigator.clipboard.writeText([p.text, p.url].filter(Boolean).join("\n"));
  return "kopyalandi";
}

/** Dosya verir: tarayıcıda indirir, uygulamada paylaşım penceresini açar (Dosyalar, Drive, Takvim…). */
export async function dosyaVer(ad: string, icerik: string, tur: string) {
  if (uygulamaMi()) {
    const { uri } = await Filesystem.writeFile({ path: ad, data: icerik, directory: Directory.Cache, encoding: Encoding.UTF8 });
    try { await Share.share({ title: ad, files: [uri] }); } catch { /* vazgeçildi */ }
    return;
  }
  const url = URL.createObjectURL(new Blob([icerik], { type: `${tur};charset=utf-8` }));
  const a = Object.assign(document.createElement("a"), { href: url, download: ad });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
