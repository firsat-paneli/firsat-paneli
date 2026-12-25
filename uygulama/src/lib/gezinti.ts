/** Bu sekmede uygulama içinde açılan adresler. Geri düğmesinin siteden çıkarmaması için tutulur. */
const yigin: string[] = [];

export function gezildi(adres: string) {
  if (yigin.at(-1) === adres) return;
  if (yigin.at(-2) === adres) yigin.pop(); // geri dönüldü
  else yigin.push(adres);
}
export const geriVarMi = () => yigin.length > 1;
