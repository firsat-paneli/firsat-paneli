import Link from "next/link";
import { BosDurum } from "@/components/tasarim/Sayfa";
export default function Bulunamadi() {
  return <main className="sayfa-gir mx-auto max-w-[560px] pt-10"><BosDurum baslik="Bu sayfa artık yok" aciklama="İlanın süresi dolmuş ya da adres değişmiş olabilir."><Link href="/firsatlar/" className="btn-vurgu inline-flex h-11 items-center rounded-[14px] px-5 font-semibold">Açık fırsatlara bak</Link></BosDurum></main>;
}
