"use client";
import { ThemeProvider } from "next-themes";

export function TemaSaglayici({ children }: { children: React.ReactNode }) {
  return <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} storageKey="tema" disableTransitionOnChange>{children}</ThemeProvider>;
}
