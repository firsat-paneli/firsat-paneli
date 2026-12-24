import type { MetadataRoute } from "next";
export const dynamic = "force-static";
export default function robots(): MetadataRoute.Robots {
  const kok = process.env.NEXT_PUBLIC_SITE_URL;
  // Adres belli olmadan yapılan derlemeler (deneme) arama motorlarına kapalıdır
  return kok ? { rules: { userAgent: "*", allow: "/" }, sitemap: `${kok}/sitemap.xml` } : { rules: { userAgent: "*", disallow: "/" } };
}
