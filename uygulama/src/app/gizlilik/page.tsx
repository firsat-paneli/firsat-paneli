import type { Metadata } from "next";
import { ILETISIM } from "@/lib/bildirim";
import { SayfaBasligi } from "@/components/tasarim/Sayfa";
export const metadata: Metadata = { title: "Gizlilik", description: "Fırsat Radarı kişisel bilgilerini toplamaz; hepsi kendi cihazında kalır." };
const B = ({ b, children }: { b: string; children: React.ReactNode }) => <section className="mt-6"><h2 className="mb-1.5 text-lg font-semibold tracking-tight">{b}</h2><p className="leading-relaxed text-[var(--ikincil)]">{children}</p></section>;
export default function Sayfa() {
  return (
    <main className="sayfa-gir mx-auto max-w-[760px]">
      <SayfaBasligi baslik="Gizlilik" alt="Taslak metin. Yayından önce hukuki kontrolden geçecek." />
      <div className="cam rounded-[20px] p-5 md:p-7">
        <p className="leading-relaxed">Fırsat Radarı&apos;nda üyelik yok. Adın, okulun, not ortalaman, kaydettiğin ilanlar, notların ve hazırlık listelerin yalnızca kendi cihazında durur; bize gönderilmez.</p>
        <B b="Eşleştirme nasıl çalışıyor?">Herkes aynı ilan listesini indirir. Sana uygun olanları seçme işi cihazında yapılır.</B>
        <B b="Hangi bilgi dışarı çıkıyor?">Siteyi açtığında, her sitede olduğu gibi, IP adresin barındırma şirketine ulaşır. Reklam, ölçüm aracı ve takip çerezi kullanılmaz.</B>
        <B b="Bildirimler">Android uygulaması hatırlatmaları telefonunun kendi takvimine kurar. Bunun için bir sunucuya telefon kimliği ya da bildirim anahtarı gönderilmez. İzni telefon ayarlarından geri alabilirsin.</B>
        <B b="Yedek dosyası">“Dosyaya kaydet” ile oluşturduğun dosyada profilin, kayıtların, notların ve hazırlık listelerin şifresiz durur. Dosyayı kiminle paylaştığına dikkat et.</B>
        <B b="Bağlantılar">Bir ilanın sayfasına ya da başvuru adresine gittiğinde o sitenin kendi kuralları geçerlidir.</B>
        <B b="Bilgilerimi nasıl silerim?">Profil sayfasındaki “Verilerimi sil” her şeyi siler. Uygulamayı kaldırmak da aynı işi görür. Sildiğin bilgiyi biz de geri getiremeyiz.</B>
        {ILETISIM && <B b="İletişim">Sorun ve isteklerin için <a className="font-medium text-[var(--vurgu)]" href={`mailto:${ILETISIM}`}>{ILETISIM}</a> adresine yazabilirsin. Yazdığında e-posta adresin ve mesajın bize ulaşır, yalnızca yanıtlamak için kullanılır.</B>}
      </div>
    </main>
  );
}
