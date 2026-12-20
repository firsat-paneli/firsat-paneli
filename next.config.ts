import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Tanıtım sayfası tek dosyalık, bağımsız bir HTML (public/tanitim.html); adres /tanitim olarak kalır
  async rewrites() {
    return [{ source: "/tanitim", destination: "/tanitim.html" }];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
