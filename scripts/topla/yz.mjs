// İsteğe bağlı yapay zekâ ayrıştırması: DeepSeek (DEEPSEEK_API_KEY) ya da Anthropic (ANTHROPIC_API_KEY).
// İkisi de yoksa hiç çağrılmaz; toplayıcı kural tabanlı sonuçla devam eder.
// Model yalnızca metinde açıkça yazanı doldurur; çıktısı ayrıca doğrulanır (tarih biçimi, izinli değerler, bağlantılar).

const ALANLAR = ["Mühendislik", "Bilişim", "Teknoloji", "Fen Bilimleri", "Matematik", "Tıp", "Sağlık Bilimleri", "Hukuk", "Ekonomi", "İşletme", "Sosyal Bilimler", "İletişim", "Eğitim", "Denizcilik", "Güzel Sanatlar", "Diğer"];
const TURLER = ["erasmus", "staj", "hackathon", "burs", "yarisma", "etkinlik", "sinav", "duyuru", "kadro", "yukseklisans"];
const SEVIYELER = ["onlisans", "lisans", "mezun", "yukseklisans", "doktora"];
const KURUM = ["devlet_universitesi", "vakif_universitesi", "kamu", "ozel_sektor", "vakif_dernek", "diger"];
const CEFR = ["A1", "A2", "B1", "B2", "C1", "C2"];

const tarih = { type: ["string", "null"], description: "YYYY-AA-GG; metinde açıkça yoksa null" };
const ARAC = {
  name: "firsat_kaydet",
  description: "Duyurudan çıkarılan fırsat bilgisini kaydeder.",
  input_schema: {
    type: "object",
    properties: {
      ilgili: { type: "boolean", description: "Öğrenciler için başvurulabilir/katılınabilir bir fırsat, sınav, etkinlik veya önemli duyuru mu? İhale, personel (4/B), iptal, taziye, tebrik, haber niteliğinde geçmiş etkinlik ise false." },
      tur: { type: "string", enum: TURLER },
      baslik: { type: "string", description: "Kısa, sade başlık (en fazla 90 karakter)." },
      aciklama: { type: "string", description: "Kendi cümlelerinle 1-3 cümlelik özet: ne, kimler için, nasıl. En fazla 400 karakter." },
      son_basvuru_tarihi: tarih,
      basvuru_baslangic_tarihi: tarih,
      etkinlik_tarihi: { ...tarih, description: "Sınav, mülakat veya etkinlik günü; YYYY-AA-GG ya da null" },
      yer: { type: ["string", "null"] },
      sehir: { type: ["string", "null"] },
      online: { type: ["boolean", "null"] },
      universite: { type: "string", description: "Yalnızca kaynağın üniversitesinin öğrencilerine açıksa o üniversitenin kısa adı (kullanıcı mesajında verilir), aksi halde tumu" },
      uygun_bolumler: { type: "array", items: { type: "string", enum: ALANLAR }, description: "Metinde bölüm şartı yoksa boş dizi" },
      uygun_siniflar: { type: "array", items: { type: "integer", minimum: 1, maximum: 6 }, description: "Metinde sınıf şartı yoksa boş dizi" },
      dil_sarti_dil: { type: ["string", "null"] },
      dil_sarti_seviye: { type: ["string", "null"], enum: [...CEFR, null] },
      seviyeler: { type: "array", items: { type: "string", enum: SEVIYELER }, description: "Başvurabilecek öğrenim seviyeleri; şart yoksa boş dizi" },
      kurum_tipi: { type: ["string", "null"], enum: [...KURUM, null] },
      sinav_sarti: { type: ["string", "null"], description: "ör. 'ALES en az 70, YDS en az 50'; yoksa null" },
      min_gano: { type: ["number", "null"], description: "4'lük sistemde en düşük not ortalaması şartı (ör. 2.5). 100'lük verildiyse null. Yoksa null." },
      basvuru_linki: { type: ["string", "null"], description: "Yalnızca verilen bağlantı listesinden ya da metinde geçen bir adres" },
      guven: { type: "string", enum: ["yuksek", "orta", "dusuk"], description: "Bilgiler metinde net yazıyorsa yuksek, kısmen çıkarımsa orta, metin çok belirsiz ya da kısaysa dusuk" },
    },
    required: ["ilgili", "tur", "baslik", "aciklama", "son_basvuru_tarihi", "basvuru_baslangic_tarihi", "etkinlik_tarihi", "universite", "uygun_bolumler", "uygun_siniflar", "seviyeler"],
  },
};

const SISTEM = `Üniversite duyurularından ve hackathon/etkinlik sitelerinden öğrenci fırsatı bilgisi çıkarıyorsun.
Kurallar:
- Yalnızca metinde açıkça yazanı doldur. Emin değilsen null ya da boş dizi bırak; ASLA tahmin etme.
- Tarihleri YYYY-AA-GG biçiminde yaz. Yılı yazmayan tarihlerde yayın tarihine en yakın gelecek yılı kullan.
- "X tarihine kadar", "son başvuru", "son gün" -> son_basvuru_tarihi. Sınav/etkinlik günü -> etkinlik_tarihi.
- Etkinliğin günü, mekânı ve şehri metinde geçiyorsa etkinlik_tarihi, yer, sehir ve online alanlarını mutlaka doldur; açıklamada yazıp bu alanları boş bırakma.
- "Öncelik verilir", "tercih sebebidir" gibi ifadeler şart değildir; uygun_siniflar/uygun_bolumler'e yazma, açıklamada belirt.
- Yüksek lisans/doktora programları, araştırma görevlisi ve öğretim elemanı ilanları için diploma şartını seviyeler alanına yaz (ör. yüksek lisans programı: lisans, mezun).
- Açıklamayı kendi cümlelerinle yaz, metni kopyalama.`;

export const yzSaglayici = () => (process.env.DEEPSEEK_API_KEY ? "deepseek" : process.env.ANTHROPIC_API_KEY ? "anthropic" : null);
export const yzAcik = () => yzSaglayici() !== null;

function dogrula(g, { baglantilar, metin, universite }) {
  const tarihMi = (s) => (typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : null);
  const izinliLink = (u) => {
    if (typeof u !== "string" || !/^https?:\/\//.test(u)) return null;
    return baglantilar.some((b) => b.url === u) || metin.includes(u) ? u : null;
  };
  const dizi = (x, izin) => (Array.isArray(x) ? [...new Set(x.filter((v) => izin.includes(v)))] : []);
  return {
    ilgili: g.ilgili === true,
    tur: TURLER.includes(g.tur) ? g.tur : null,
    baslik: typeof g.baslik === "string" ? g.baslik.slice(0, 140) : null,
    aciklama: typeof g.aciklama === "string" ? g.aciklama.slice(0, 600) : null,
    son_basvuru_tarihi: tarihMi(g.son_basvuru_tarihi),
    basvuru_baslangic_tarihi: tarihMi(g.basvuru_baslangic_tarihi),
    etkinlik_tarihi: tarihMi(g.etkinlik_tarihi),
    yer: typeof g.yer === "string" && g.yer.trim() ? g.yer.trim().slice(0, 120) : null,
    sehir: typeof g.sehir === "string" && g.sehir.trim() ? g.sehir.trim() : null,
    online: typeof g.online === "boolean" ? g.online : null,
    universite: universite && g.universite === universite ? universite : "tumu",
    uygun_bolumler: dizi(g.uygun_bolumler, ALANLAR),
    uygun_siniflar: Array.isArray(g.uygun_siniflar) ? [...new Set(g.uygun_siniflar.filter((n) => Number.isInteger(n) && n >= 1 && n <= 6))] : [],
    dil_sarti_dil: typeof g.dil_sarti_dil === "string" && g.dil_sarti_dil.trim() ? g.dil_sarti_dil.trim() : null,
    dil_sarti_seviye: CEFR.includes(g.dil_sarti_seviye) ? g.dil_sarti_seviye : null,
    seviyeler: dizi(g.seviyeler, SEVIYELER),
    kurum_tipi: KURUM.includes(g.kurum_tipi) ? g.kurum_tipi : null,
    sinav_sarti: typeof g.sinav_sarti === "string" && g.sinav_sarti.trim() ? g.sinav_sarti.trim().slice(0, 200) : null,
    basvuru_linki: izinliLink(g.basvuru_linki),
    min_gano: typeof g.min_gano === "number" && g.min_gano > 0 && g.min_gano <= 4 ? Math.round(g.min_gano * 100) / 100 : null,
    guven: ["yuksek", "orta", "dusuk"].includes(g.guven) ? g.guven : "dusuk",
  };
}

/**
 * @param {{ baslik: string; metin: string; yayin?: string | null; baglantilar?: { metin: string; url: string }[]; kaynakAd: string; universite?: string | null }} girdi
 */
export async function yzIleAyristir({ baslik, metin, yayin, baglantilar = [], kaynakAd, universite = null }) {
  const kullanici = `Kaynak: ${kaynakAd}\nKaynağın üniversitesi: ${universite ?? "yok (üniversite dışı site): universite her zaman tumu"}\nYayın tarihi: ${yayin ?? "bilinmiyor"}\nBaşlık: ${baslik}\n\nMetin:\n${metin.slice(0, 6000)}\n\nBağlantılar:\n${baglantilar.slice(0, 15).map((b) => `- ${b.metin || "(metinsiz)"}: ${b.url}`).join("\n") || "(yok)"}`;
  const girdi = yzSaglayici() === "deepseek" ? await deepseekCagir(kullanici) : await anthropicCagir(kullanici);
  return dogrula(girdi, { baglantilar, metin, universite });
}

async function anthropicCagir(kullanici) {
  const yanit = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
      max_tokens: 1024,
      system: SISTEM,
      tools: [ARAC],
      tool_choice: { type: "tool", name: ARAC.name },
      messages: [{ role: "user", content: kullanici }],
    }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!yanit.ok) throw new Error(`YZ HTTP ${yanit.status}: ${(await yanit.text()).slice(0, 200)}`);
  const veri = await yanit.json();
  const arac = veri.content?.find((c) => c.type === "tool_use");
  if (!arac) throw new Error("YZ yapılandırılmış yanıt vermedi");
  return arac.input;
}

/** DeepSeek (OpenAI uyumlu) JSON modu: şema sistem mesajında verilir, çıktı yine dogrula() ile süzülür. */
async function deepseekCagir(kullanici) {
  const sistem = `${SISTEM}\n\nYanıtın YALNIZCA aşağıdaki JSON şemasına uyan tek bir JSON nesnesi olsun (açıklama, markdown yok):\n${JSON.stringify(ARAC.input_schema)}`;
  const yanit = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}` },
    body: JSON.stringify({
      model: process.env.DEEPSEEK_MODEL || "deepseek-flash",
      temperature: 0,
      max_tokens: 1200,
      response_format: { type: "json_object" },
      messages: [{ role: "system", content: sistem }, { role: "user", content: kullanici }],
    }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!yanit.ok) throw new Error(`YZ HTTP ${yanit.status}: ${(await yanit.text()).slice(0, 200)}`);
  const veri = await yanit.json();
  const metin = veri.choices?.[0]?.message?.content ?? "";
  const eslesme = metin.match(/\{[\s\S]*\}/);
  if (!eslesme) throw new Error("YZ JSON döndürmedi");
  return JSON.parse(eslesme[0]);

}
