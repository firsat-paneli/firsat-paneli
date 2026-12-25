import type { MetadataRoute } from "next";
import { ilanlariOku } from "@/lib/derleme";
import { konulariCikar } from "@/lib/konular";
export const dynamic = "force-static";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const kok = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const ilanlar = await ilanlariOku();
  const sayfalar = ["/", "/firsatlar/", "/ilanlar/", ...konulariCikar(ilanlar).map((k) => `/ilanlar/${k.yol}/`), "/gizlilik/"];
  return [...sayfalar.map((y) => ({ url: kok + y })), ...ilanlar.map((f) => ({ url: `${kok}/firsat/${f.id}/`, lastModified: f.son_kontrol_tarihi ?? undefined }))];
}
