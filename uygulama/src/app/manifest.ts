import type { MetadataRoute } from "next";
export const dynamic = "force-static";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fırsat Radarı", short_name: "Fırsat Radarı", description: "Öğrenciler için burs, staj, Erasmus ve sınav duyuruları; sana uyanlar öne çıkar.",
    lang: "tr", id: "/", start_url: "/", scope: "/", display: "standalone", background_color: "#F5F7FB", theme_color: "#F5F7FB", categories: ["education", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
