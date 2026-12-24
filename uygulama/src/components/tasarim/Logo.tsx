import Link from "next/link";

/** Radar halkaları ve dönen tarama ışını: tanıtım sayfasındaki logoyla aynı. */
export function LogoSimge() {
  return <span className="logo-radar" aria-hidden><i /></span>;
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 text-[17px] font-bold tracking-tight">
      <LogoSimge />
      Fırsat Radarı
    </Link>
  );
}
