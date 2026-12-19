"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// İlk açılışta oturum yoksa anonim kullanıcı oluşturur.
export function AnonimGiris() {
  const router = useRouter();
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        const { error } = await supabase.auth.signInAnonymously();
        if (!error) router.refresh();
      }
    });
  }, [router]);
  return null;
}
