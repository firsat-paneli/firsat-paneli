import { createClient } from "@/lib/supabase/client";

export async function kullaniciGarantile() {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) return data.user;
  const { data: giris, error } = await supabase.auth.signInAnonymously();
  if (error || !giris.user) throw new Error(error?.message ?? "Anonim giriş yapılamadı");
  return giris.user;
}

export async function profilSatiriGarantile(): Promise<string> {
  const user = await kullaniciGarantile();
  const supabase = createClient();
  const { error } = await supabase
    .from("profiller")
    .upsert({ id: user.id }, { onConflict: "id", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
  return user.id;
}
