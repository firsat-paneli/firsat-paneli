"use client";
import type { ReactNode } from "react";
import { useHazir } from "@/lib/depo";
import { uygulamaMi } from "@/lib/site";

/** Konu sayfaları siteye aittir; uygulamadaki kopyaları eskiyebileceği için bağlantıları orada gösterilmez. */
export function YalnizSite({ children }: { children: ReactNode }) {
  return useHazir() && uygulamaMi() ? null : children;
}
