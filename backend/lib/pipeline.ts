// Senaryo ve storyboard katmanı. Sıra: viral örneğin çözümlemesi + türün senaryo kalıbı -> senaryo (vuruşlar, süre, kesme dili)
// -> storyboard (senaryodan sahneler; kare prompt'u kare modelinin, klip prompt'u klip modelinin yapısında).
import type { Beyin } from "./brain";
import { beyinYaz } from "./beyin";
import { coz, baglam, denetle, tur as turMd, type Cozum } from "./beyinler";
import { yaz, jsonAl, LLM } from "./llm";
import { cozumle, type Analiz } from "./cozumle";
import { videoYolu } from "./kaynak";
import { KARAKTER_TASARIMI, karakterAbsurtizmi, seedreamEdit } from "./karakter";

export type Adim = { ad: string; model: string; girdi: string };

export type Sahne = {
  sure: number;
  ne_olur: string;
  kamera: string;
  ses: string;
  capa: string;
  ekran_yazisi?: string;
  vurus?: string;
  kesme?: string;
  kare_prompt: string;
  klip_prompt: string;
};
export type Vurus = { ad: string; bas: number; son: number; ne_olur: string; ekran_yazisi?: string; seslendirme?: string; kesme?: string };
export type Senaryo = {
  baslik: string;
  oncul: string;
  istek?: string;
  ihtiyac?: string;
  donus?: string;
  ilerleme: string;
  sure: number;
  vuruslar: Vurus[];
  model: string;
  kaynak_analiz?: string;
  uyarilar: string[];
};
export type Karakter = { ad: string; tarif: string; sheet_prompt: string };
export type Storyboard = {
  baslik: string;
  karakterler?: Karakter[];
  kanca: string;
  sahneler: Sahne[];
  model: string;
  senaryo?: Senaryo;
  rota: { kare: string; klip: string; ses?: string };
  tahmini_usd: number;
  uyarilar: string[];
};

// Arayüzde gösterilen reçete: türün rotası.
export function recete(b: Beyin): Adim[] | null {
  if (!b.gun1) return null;
  const t = turMd(b.kayit.kategori);
  if (!t) return null;
  const r = t.veri.rota;
  const kanca = b.kayit.hook_0_3s?.visual ?? b.kayit.concept;
  return [
    { ad: "storyboard", model: LLM.model, girdi: b.kayit.concept },
    { ad: "sahne kareleri", model: r.kare, girdi: kanca },
    { ad: "klip", model: r.klip, girdi: kanca },
    ...(r.ses ? [{ ad: "ses", model: r.ses, girdi: b.kayit.hook_0_3s?.audio ?? "" }] : []),
  ];
}

// Fiyat metninden saniye başı ilk sayıyı alır (ör. "0.05 $/sn sesli"); bilinmiyorsa 0.
export function saniyeFiyati(fiyat: string) {
  const m = fiyat.match(/([\d.]+)\s*\$\/sn/);
  return m ? Number(m[1]) : 0;
}
export function gorselFiyati(fiyat: string) {
  const m = fiyat.match(/([\d.]+)\s*\$\/görsel/);
  return m ? Number(m[1]) : 0;
}

// Kelime bütçesi (fal-script-writer): floor(sn x 2.8 x 0.9).
const butce = (sn: number) => Math.floor(sn * 2.8 * 0.9);
const kelime = (s = "") => s.split(/\s+/).filter(Boolean).length;

// ek: sabit karakterler, hedef süre gibi üretim kısıtları; kalıptan önce gelir.
export async function senaryoYaz(b: Beyin, c: Cozum, ek = ""): Promise<Senaryo> {
  const turAd = b.kayit.kategori;
  let analiz: Analiz | null = null;
  if (videoYolu(b.kayit.id)) analiz = await cozumle(b.kayit).catch(() => null);
  const kural = c.kurallar.find((k) => k.ad === "senaryo")?.govde ?? "";
  const cevap = await yaz(
    `Kısa dikey viral video senaristisin. Tür beynindeki "Senaryo kalıbı" bölümüne ve senaryo kurallarına uyarak, verilen viral örneğin yapısını koruyan ama konusu ve oyuncu kadrosu özgün bir senaryo yaz. Referanstaki kahramanın işlevini başka bir hayvan, gıda veya nesneyle kur.

${karakterAbsurtizmi(turAd)}

# Tür beyni (${turAd})
${c.tur.govde}

# Senaryo kuralları
${kural}

# Çıktı
- Önce dört cümle: oncul, istek, ihtiyac, donus (tırmanma türünde istek/ihtiyaç yerine "ne tırmanıyor" ve donus yerine ödül anı).
- ilerleme: kalıptaki tip ve bu senaryoda nasıl uygulandığı.
- sure: kalıptaki süre aralığında, saniye.
- vuruslar: kalıptaki sırayla; her biri bas/son (sn), ne_olur (kameranın gördüğü, tek değişim), ekran_yazisi (sayaç ya da altyazı; yoksa boş), seslendirme (yoksa boş), kesme (sonraki vuruşa geçiş türü ve nedeni).
- Ekran yazısı ve seslendirme kelime bütçesine sığar: floor(vuruş süresi x 2.8 x 0.9).
Türkçe. Yalnız JSON:
{"baslik": "", "oncul": "", "istek": "", "ihtiyac": "", "donus": "", "ilerleme": "", "sure": 0, "vuruslar": [{"ad": "", "bas": 0, "son": 0, "ne_olur": "", "ekran_yazisi": "", "seslendirme": "", "kesme": ""}]}`,
    `# Viral örnek
${JSON.stringify({ izlenme: b.kayit.views, konsept: b.kayit.concept, kanca: b.kayit.hook_0_3s, format: b.kayit.format })}${analiz ? `

# Bu örneğin çözümlemesi
${JSON.stringify(analiz)}` : ""}${ek ? `

# Üretim kısıtları (kalıptan önce gelir)
${ek}` : ""}`,
    10000,
  );
  const sn = jsonAl<Omit<Senaryo, "model" | "kaynak_analiz" | "uyarilar">>(cevap, "{", "}");
  const uyarilar: string[] = [];
  sn.vuruslar.forEach((v, i) => {
    const sure = Number(v.son) - Number(v.bas);
    const k = kelime(v.ekran_yazisi) + kelime(v.seslendirme);
    if (sure > 0 && k > butce(sure)) uyarilar.push(`vuruş ${i + 1}: ${k} kelime, bütçe ${butce(sure)} (${sure} sn)`);
  });
  if (/anlati/i.test(sn.ilerleme) && !sn.donus) uyarilar.push("anlatı türünde dönüş yok");
  return { ...sn, model: LLM.model, kaynak_analiz: analiz?.id, uyarilar };
}

export function sistemPromptu(c: Cozum, senaryo?: Senaryo) {
  const h3 = c.klip.veri.prompt_yapisi === "h3-uc-alan";
  const referans = c.klip.veri.girdi === "referans";
  return `Kısa dikey video yönetmenisin. Aşağıdaki tür beynine, model MD'lerine ve kurallara harfiyen uyarak bu formatın yeni ve özgün bir varyasyonu için storyboard yaz. ${KARAKTER_TASARIMI}

${baglam(c)}

${senaryo ? `# Senaryo (sahneler buradan çıkar)
${JSON.stringify({ baslik: senaryo.baslik, oncul: senaryo.oncul, donus: senaryo.donus, ilerleme: senaryo.ilerleme, sure: senaryo.sure, vuruslar: senaryo.vuruslar })}

` : ""}# Çıktı
${senaryo ? `Sahneler senaryonun seçtiği tuhaflığı ve sonuçlarını korur. Sahneler senaryodaki vuruşlardan çıkar ve toplam süre senaryonun süresine (${senaryo.sure} sn) yakındır. Bir vuruş klip modelinin süre sınırını aşıyorsa aynı kadrajda yeni durum olarak birden çok sahneye bölünür. Her sahne hangi vuruşa ait olduğunu (vurus) ve kendisinden sonraki kesmeyi (kesme) taşır; ekran_yazisi ve seslendirme senaryodan gelir.` : "4-6 sahne, toplam 8-15 sn."} Kare modeli: ${c.kare.ad}. Klip modeli: ${c.klip.ad}.
- kare_prompt: İngilizce, kare modelinin "Prompt yapısı" bölümündeki şablonda; sahnenin sabit durumu; yazı yok.
- klip_prompt: İngilizce, klip modelinin "Prompt yapısı" bölümündeki şablonda${h3 ? ` (üç alan, satır başlarında${referans ? ", preamble yok; karakterler karakterler dizisindeki sırayla Image 1, Image 2 diye anılır ve her sahnede mutlak tarifleriyle yeniden yazılır" : ", i2v preamble ile"})` : ""}; tek kesintisiz hareket.${referans ? `
- karakterler: 1-3 karakter; her biri için ad, kısa Türkçe tarif ve sheet_prompt (İngilizce karakter tarifi: tür veya nesne, yüz ve gövde malzemesi, oran, renk, kostüm, ayırt edici ayrıntılar; görünüşleri üretim katmanı kurar). kare_prompt ve klip_prompt her karakteri aynı ad ve malzemeyle tarif eder.` : ""}
- capa: sonraki sahneye taşınan süreklilik çapası, mutlak sözlerle.
- ekran_yazisi: kompozite gidecek yazı ya da sayaç (zaman damgasıyla) ya da boş.
- sure: klip modelinin süre kuralına uyan sayı.
Türkçe alanlar kısa. Yalnız JSON:
{"baslik": "...", "kanca": "ilk 3 saniyede ne olur",${referans ? ' "karakterler": [{"ad": "...", "tarif": "...", "sheet_prompt": "..."}],' : ""} "sahneler": [{"sure": 4, "ne_olur": "...", "kamera": "...", "ses": "...", "capa": "...", "ekran_yazisi": "", "vurus": "", "kesme": "", "kare_prompt": "...", "klip_prompt": "..."}]}`;
}

export async function storyboardYaz(b: Beyin, ezme: Parameters<typeof coz>[1] = {}, senaryo?: Senaryo, ek = ""): Promise<Storyboard> {
  const turAd = b.kayit.kategori;
  if (!/^#+ Neden izleniyor/m.test(turMd(turAd)?.govde ?? "")) await beyinYaz(turAd);
  const c = coz(turAd, ezme);
  const sn = senaryo ?? (await senaryoYaz(b, c, ek));
  const cevap = await yaz(
    sistemPromptu(c, sn),
    `# Viral örnek\n${JSON.stringify({ izlenme: b.kayit.views, konsept: b.kayit.concept, kanca: b.kayit.hook_0_3s, format: b.kayit.format, tempo: b.kayit.execution })}${ek ? `\n\n# Üretim kısıtları\n${ek}` : ""}`,
    12000,
  );
  const sb = jsonAl<{ baslik: string; kanca: string; karakterler?: Karakter[]; sahneler: Sahne[] }>(cevap, "{", "}");
  const saniye = sb.sahneler.reduce((a, s) => a + Number(s.sure || 0), 0);
  const tahmini =
    (sb.sahneler.length + (seedreamEdit(c.kare.veri.endpoint) ? 2 * (sb.karakterler?.length ?? 0) : 0)) * gorselFiyati(c.kare.veri.fiyat) +
    saniye * saniyeFiyati(c.klip.veri.fiyat) +
    (c.ses && c.ses.veri.gorev === "ses" ? saniye * saniyeFiyati(c.ses.veri.fiyat) : 0);
  return {
    ...sb,
    model: LLM.model,
    senaryo: sn,
    rota: { kare: c.kare.ad, klip: c.klip.ad, ses: c.ses?.ad },
    tahmini_usd: Math.round(tahmini * 100) / 100,
    uyarilar: [...sn.uyarilar.map((u) => `senaryo: ${u}`), ...denetle(sb.sahneler, c)],
  };
}
