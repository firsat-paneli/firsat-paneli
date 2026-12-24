import type { NextConfig } from "next";

// Site tamamen sabit dosyalardan oluşur: sunucu kodu yok, bu yüzden ziyaretçi sayısı maliyeti artırmaz.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: { root: import.meta.dirname, rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
};

export default nextConfig;
