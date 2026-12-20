import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Profil } from "@/lib/tipler";

/**
 * Oturumdaki kullanıcı; aynı istek içinde bir kez sorulur (React cache).
 * Önceden sayfa ve profilGetir ayrı ayrı getUser() çağırıyordu: her sayfa açılışında Supabase Auth'a iki istek.
 */
export const oturumKullanicisi = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
});

export const profilGetir = cache(async (): Promise<Profil | null> => {
  const user = await oturumKullanicisi();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiller").select("*").eq("id", user.id).maybeSingle();
  return (data as Profil | null) ?? null;
});
