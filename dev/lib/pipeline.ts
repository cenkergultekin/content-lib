// Storyboard katmanı: tür beyni + seçilen örnek -> sahne sahne storyboard ve her sahnenin kare prompt'u.
// Model seçimi kasadaki bilgi/teknik/fal-modeller.md yargılarından.
import type { Beyin } from "./brain";
import { beyinOku, beyinYaz } from "./beyin";
import { yaz, jsonAl, LLM } from "./llm";

export type Adim = { ad: string; model: string; girdi: string };

export type Sahne = {
  sure: number;
  ne_olur: string;
  kamera: string;
  ses: string;
  ekran_yazisi?: string;
  gorsel_prompt: string;
};
export type Storyboard = { baslik: string; kanca: string; sahneler: Sahne[]; model: string };

export const MODELLER = {
  gorsel: "bytedance/seedream/v5.5/text-to-image",
  video: "kling/v4/image-to-video",
} as const;

// Arayüzde gösterilen reçete (adım listesi).
export function recete(b: Beyin): Adim[] | null {
  const k = b.kayit;
  if (!b.gun1) return null;
  const kanca = k.hook_0_3s?.visual ?? k.concept;
  return [
    { ad: "storyboard", model: LLM.model, girdi: k.concept },
    { ad: "sahne kareleri", model: MODELLER.gorsel, girdi: kanca },
    { ad: "klip", model: MODELLER.video, girdi: kanca },
  ];
}

export async function storyboardYaz(b: Beyin): Promise<Storyboard> {
  const tur = b.kayit.kategori;
  const beyin = beyinOku(tur) ?? (await beyinYaz(tur)).md;
  const cevap = await yaz(
    `Kısa dikey video yönetmenisin. Tür beynine ve viral örneğe bakarak bu formatın yeni ve özgün bir varyasyonu için storyboard yaz.
Kurallar: toplam 8-15 saniye, 4-6 sahne; ilk sahne tür beynindeki kanca kuralına uyar; insan, el, ürün, marka yok; sahneler aynı nesne ve ortamla süreklilik taşır (aynı zemin, ışık, renk).
Her sahne için gorsel_prompt İngilizce ve tek başına üretilebilir olsun (${MODELLER.gorsel}, dikey 9:16): nesne, ortam, ışık, kamera açısı, malzeme; ekrandaki yazıyı prompt'a koyma.
Türkçe alanlar kısa olsun. Yalnız JSON:
{"baslik": "...", "kanca": "ilk 3 saniyede ne olur", "sahneler": [{"sure": 2, "ne_olur": "...", "kamera": "...", "ses": "...", "ekran_yazisi": "... ya da boş", "gorsel_prompt": "..."}]}`,
    `# Tür beyni\n${beyin}\n\n# Viral örnek\n${JSON.stringify({ izlenme: b.kayit.views, konsept: b.kayit.concept, kanca: b.kayit.hook_0_3s, format: b.kayit.format, tempo: b.kayit.execution })}`,
  );
  return { ...jsonAl<Omit<Storyboard, "model">>(cevap, "{", "}"), model: LLM.model };
}
