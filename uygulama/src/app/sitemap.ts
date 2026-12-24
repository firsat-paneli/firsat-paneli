import type { MetadataRoute } from "next";
import { ilanlariOku } from "@/lib/derleme";
export const dynamic = "force-static";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const kok = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return [...["/", "/firsatlar/", "/gizlilik/"].map((y) => ({ url: kok + y })), ...(await ilanlariOku()).map((f) => ({ url: `${kok}/firsat/${f.id}/`, lastModified: f.son_kontrol_tarihi ?? undefined }))];
}
