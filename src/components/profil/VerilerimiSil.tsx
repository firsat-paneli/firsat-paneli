"use client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { createClient } from "@/lib/supabase/client";

export function VerilerimiSil() {
  const router = useRouter();

  async function sil() {
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      const { error } = await supabase.from("profiller").delete().eq("id", data.user.id);
      if (error) { toast.error("Silinemedi: " + error.message); return; }
    }
    document.cookie = "profil_atlandi=; path=/; max-age=0";
    document.cookie = "tanitim_goruldu=; path=/; max-age=0";
    await supabase.auth.signOut();
    router.push("/baslangic");
    router.refresh();
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button type="button" className="flex h-12 w-full items-center px-4 text-left text-[15px] font-semibold text-[var(--kirmizi)] hover:bg-red-50/60">Verilerimi sil</button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Verilerini silmek istiyor musun?</AlertDialogTitle>
          <AlertDialogDescription>Profilin ve kaydettiğin tüm fırsatlar silinecek. Bu işlem geri alınamaz.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Vazgeç</AlertDialogCancel>
          <AlertDialogAction onClick={sil} className="bg-[var(--kirmizi)] text-white hover:bg-[var(--kirmizi)]/90">Verilerimi sil</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
