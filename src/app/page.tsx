// Ana sayfa: Fırsatlar listesi. (/firsatlar adresi de aynı sayfayı gösterir; Bugün özeti /bugun adresinde.)
import FirsatlarSayfasi from "./firsatlar/page";

export { metadata } from "./firsatlar/page";

export default function AnaSayfa(props: PageProps<"/">) {
  return <FirsatlarSayfasi {...(props as unknown as PageProps<"/firsatlar">)} />;
}
