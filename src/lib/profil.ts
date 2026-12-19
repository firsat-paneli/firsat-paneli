import { createClient } from "@/lib/supabase/server";
import type { Profil } from "@/lib/tipler";

export async function profilGetir(): Promise<Profil | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiller").select("*").eq("id", user.id).maybeSingle();
  return (data as Profil | null) ?? null;
}
