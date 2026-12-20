"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { bekleyenTasimayiTamamla } from "@/components/profil/HesapKutusu";

// İlk açılışta oturum yoksa anonim kullanıcı oluşturur (giriş yapmamış ziyaretçi için).
export function AnonimGiris() {
  const router = useRouter();
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        const { error } = await supabase.auth.signInAnonymously();
        if (!error) router.refresh();
      } else if (!data.user.is_anonymous) {
        // E-postadaki bağlantıyla giriş yapıldıysa bu cihazdaki eski kayıtlar hesaba taşınır
        const n = await bekleyenTasimayiTamamla();
        if (n > 0) { toast.success(`Bu cihazdaki ${n} kayıt hesabına taşındı`); router.refresh(); }
      }
    });
  }, [router]);
  return null;
}
