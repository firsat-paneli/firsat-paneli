"use client";

import { useRouter } from "next/navigation";

const YIL = 60 * 60 * 24 * 365;

export function TanitimButonlari() {
  const router = useRouter();
  function git(hedef: string, atla: boolean) {
    document.cookie = `tanitim_goruldu=1; path=/; max-age=${YIL}`;
    if (atla) document.cookie = `profil_atlandi=1; path=/; max-age=${YIL}`;
    router.push(hedef);
  }
  return (
    <div className="mt-8 flex flex-col gap-2">
      <button type="button" onClick={() => git("/baslangic", false)} className="btn-vurgu h-12 rounded-[14px] font-semibold">
        Başla
      </button>
      <button type="button" onClick={() => git("/firsatlar", true)} className="h-12 rounded-[14px] font-semibold text-[var(--ikincil)]">
        Önce göz at
      </button>
    </div>
  );
}
