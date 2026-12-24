import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { AltMenu } from "@/components/AltMenu";
import { Baslatici } from "@/components/Baslatici";
import { TemaSaglayici } from "@/components/TemaSaglayici";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "latin-ext"] });

export const viewport = { themeColor: "#F5F7FB", viewportFit: "cover" as const };

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "Fırsat Radarı: burs, staj, Erasmus ve sınavlar tek yerde", template: "%s · Fırsat Radarı" },
  description: "Üniversite öğrencileri için burs, staj, Erasmus, yarışma ve sınav duyuruları. Sana uyanlar öne çıkar, son tarihi kaçırmazsın. Üyelik yok.",
  applicationName: "Fırsat Radarı",
  openGraph: { siteName: "Fırsat Radarı", locale: "tr_TR", type: "website", images: [{ url: "/paylasim.png", width: 1200, height: 630, alt: "Fırsat Radarı" }] },
  appleWebApp: { capable: true, title: "Fırsat Radarı", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${geistSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* İlan listesi kodla aynı anda inmeye başlasın; yoksa kod çalışana kadar bekler */}
        <link rel="preload" href="/veri/ilanlar.json" as="fetch" type="application/json" crossOrigin="anonymous" />
      </head>
      <body className="min-h-full">
        <TemaSaglayici>
          <Baslatici />
          <div className="alt-bosluk mx-auto max-w-[1120px] px-4 pt-[calc(24px+var(--safe-area-inset-top,env(safe-area-inset-top,0px)))] md:px-6 md:pt-24">{children}</div>
          <AltMenu />
          <Toaster position="top-center" />
        </TemaSaglayici>
      </body>
    </html>
  );
}
