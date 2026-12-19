import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { AnonimGiris } from "@/components/AnonimGiris";
import { HatirlatmaKontrol } from "@/components/HatirlatmaKontrol";
import { AltMenu } from "@/components/AltMenu";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "latin-ext"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin", "latin-ext"] });

export const viewport = { themeColor: "#F5F7FB", viewportFit: "cover" as const };

export const metadata: Metadata = {
  title: "Fırsat Radarı (geçici ad)",
  description: "Üniversite öğrencileri için fırsatlar",
  applicationName: "Fırsat Radarı",
  appleWebApp: { capable: true, title: "Fırsat Radarı", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <AnonimGiris />
        <HatirlatmaKontrol />
        <div className="alt-bosluk mx-auto max-w-[1120px] px-4 pt-6 md:px-6 md:pt-24">{children}</div>
        <Suspense fallback={null}>
          <AltMenu />
        </Suspense>
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
