import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 text-[17px] font-bold tracking-tight">
      <i className="size-2 rounded-full bg-gradient-to-br from-[#2F5BEA] to-[#6366F1]" aria-hidden />
      Fırsat Radarı
    </Link>
  );
}
