"use client";

import Link from "next/link";
import type { ReactNode } from "react";

/** Profil oluşturmaya götürür; tanıtımı bir daha göstermemek için çerez bırakır. */
export function BaslaLink({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Link href="/baslangic" className={className} onClick={() => { document.cookie = "tanitim_goruldu=1; path=/; max-age=31536000"; }}>
      {children}
    </Link>
  );
}
