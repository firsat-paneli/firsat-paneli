"use client";
import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { girisYap } from "@/app/yonetici/actions";

export function GirisFormu() {
  const [durum, gonder, bekliyor] = useActionState(girisYap, null);
  return (
    <form action={gonder} className="cam mx-auto max-w-sm space-y-4 rounded-[20px] p-6">
      <div className="space-y-1">
        <Label htmlFor="sifre">Yönetici şifresi</Label>
        <Input id="sifre" name="sifre" type="password" required autoComplete="current-password" autoFocus
          className="h-11 rounded-[12px] border-white/80 bg-white/70" />
      </div>
      {durum?.hata && <p role="alert" className="text-sm text-[var(--kirmizi)]">{durum.hata}</p>}
      <button type="submit" disabled={bekliyor} className="btn-vurgu h-11 w-full rounded-[14px] font-semibold disabled:opacity-60">
        {bekliyor ? "Kontrol ediliyor…" : "Giriş yap"}
      </button>
    </form>
  );
}
