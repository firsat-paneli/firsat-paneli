"use client";
import { useRouter } from "next/navigation";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { depo } from "@/lib/depo";
import { hatirlatmalariEsitle } from "@/lib/hatirlatma";

export function VerilerimiSil() {
  const router = useRouter();

  async function sil() {
    await depo.sil();
    await hatirlatmalariEsitle();
    router.push("/baslangic/");
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button type="button" className="flex h-12 w-full items-center px-4 text-left text-[15px] font-semibold text-[var(--kirmizi)] hover:bg-red-50/60">Verilerimi sil</button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Verilerini silmek istiyor musun?</AlertDialogTitle>
          <AlertDialogDescription>Profilin ve kaydettiğin tüm fırsatlar bu cihazdan silinecek. Bu işlem geri alınamaz.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Vazgeç</AlertDialogCancel>
          <AlertDialogAction onClick={sil} className="bg-[var(--kirmizi)] text-white hover:bg-[var(--kirmizi)]/90">Verilerimi sil</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
