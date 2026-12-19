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

export const metadata: Metadata = {
  title: "Fırsat Radarı (geçici ad)",
  description: "Üniversite öğrencileri için fırsatlar",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <AnonimGiris />
        <HatirlatmaKontrol />
        <div className="mx-auto max-w-xl px-4 pt-4 pb-20">{children}</div>
        <Suspense fallback={null}>
          <AltMenu />
        </Suspense>
        <Toaster />
      </body>
    </html>
  );
}
