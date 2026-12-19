"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Home, User } from "lucide-react";
import { cn } from "@/lib/utils";

const OGELER = [
  { href: "/", etiket: "Akış", Simge: Home },
  { href: "/kaydettiklerim", etiket: "Kaydettiklerim", Simge: Bookmark },
  { href: "/profil", etiket: "Profil", Simge: User },
];

export function AltMenu() {
  const yol = usePathname();
  if (yol.startsWith("/baslangic")) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 border-t bg-background">
      <ul className="mx-auto flex max-w-xl justify-around">
        {OGELER.map(({ href, etiket, Simge }) => {
          const aktif = href === "/" ? yol === "/" : yol.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} className={cn("flex flex-col items-center gap-1 px-4 py-2 text-xs", aktif ? "text-foreground font-semibold" : "text-muted-foreground")}>
                <Simge className="size-5" />
                {etiket}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
