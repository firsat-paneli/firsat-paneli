"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Compass, Home, User } from "lucide-react";
import { Logo } from "@/components/tasarim/Logo";
import { cn } from "@/lib/utils";

const OGELER = [
  { href: "/", etiket: "Keşfet", Simge: Compass },
  { href: "/bugun", etiket: "Bugün", Simge: Home },
  { href: "/kaydettiklerim", etiket: "Kaydettiklerim", Simge: Bookmark },
  { href: "/profil", etiket: "Profil", Simge: User },
];

function aktifMi(yol: string, href: string) {
  return href === "/" ? yol === "/" || yol.startsWith("/firsatlar") : yol.startsWith(href);
}

/** Masaüstünde üstte cam menü, telefonda altta yüzen sekme çubuğu. */
export function AltMenu() {
  const yol = usePathname();
  if (yol.startsWith("/baslangic") || yol.startsWith("/tanitim")) return null;
  const detay = yol.startsWith("/firsat/");
  return (
    <>
      <header className="cam-bar fixed inset-x-0 top-0 z-40 hidden border-b border-white/70 shadow-[0_1px_0_rgba(15,23,42,0.05)] md:block">
        <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between px-6">
          <Logo />
          <nav aria-label="Ana menü" className="flex gap-1">
            {OGELER.map(({ href, etiket }) => (
              <Link key={href} href={href} aria-current={aktifMi(yol, href) ? "page" : undefined}
                className={cn("rounded-full px-4 py-2 text-sm font-medium text-[var(--ikincil)] transition-colors hover:text-[var(--metin)]",
                  aktifMi(yol, href) && "bg-slate-900/[0.06] text-[var(--metin)]")}>
                {etiket === "Keşfet" ? "Fırsatlar" : etiket}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      {!detay && (
        <nav aria-label="Sekmeler"
          className="cam-bar fixed inset-x-3 bottom-[calc(10px+env(safe-area-inset-bottom,0px))] z-40 flex rounded-[26px] border border-white/80 p-1.5 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.35)] md:hidden">
          {OGELER.map(({ href, etiket, Simge }) => {
            const aktif = aktifMi(yol, href);
            return (
              <Link key={href} href={href} aria-current={aktif ? "page" : undefined}
                className={cn("flex flex-1 flex-col items-center gap-0.5 rounded-[20px] py-1.5 text-[11px] font-medium text-[var(--soluk)] transition-colors",
                  aktif && "text-[var(--vurgu)]")}>
                <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", aktif && "bg-[#2F5BEA]/10")}>
                  <Simge className="size-[21px]" strokeWidth={aktif ? 2.2 : 1.8} aria-hidden />
                </span>
                {etiket}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
