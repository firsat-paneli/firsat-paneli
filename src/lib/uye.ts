"use client";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

/** Gerçek (e-postayla doğrulanmış) hesap mı? Arka plandaki anonim oturum üye sayılmaz. */
export const uyeMi = (u: User | null | undefined) => !!u && !u.is_anonymous;

/** Bu tarayıcıdaki oturum üye mi? Ağa çıkmaz, yerel oturumu okur. */
export async function simdiUyeMi() {
  const { data } = await createClient().auth.getSession();
  return uyeMi(data.session?.user);
}

/** Bileşenlerde üyelik durumu: yüklenirken null. Giriş/çıkışta kendiliğinden güncellenir. */
export function useUye() {
  const [uye, setUye] = useState<boolean | null>(null);
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => setUye(uyeMi(data.session?.user)));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_olay, oturum) => setUye(uyeMi(oturum?.user)));
    return () => subscription.unsubscribe();
  }, []);
  return uye;
}

/** Giriş gerektiren bir işlemde "Kayıt ol / Oturum aç" penceresini açar (KayitPenceresi dinler). */
export function kayitIste(neden?: string) {
  window.dispatchEvent(new CustomEvent("kayit-iste", { detail: { neden } }));
}
