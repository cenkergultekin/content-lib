// Prompt katmanı: tür beyni + seçilen örnek -> görsel ve video modeli için prompt.
// Model seçimi kasadaki bilgi/teknik/fal-modeller.md yargılarından.
import type { Beyin } from "./brain";
import { beyinOku, beyinYaz } from "./beyin";
import { yaz, jsonAl, MODEL } from "./llm";

export type Adim = { ad: string; model: string; girdi: string };
export type Promptlar = { gorsel: string; video: string; kaynak: string };

export const MODELLER = {
  gorsel: "bytedance/seedream/v5.5/text-to-image",
  video: "kling/v4/image-to-video",
} as const;

// Arayüzde gösterilen reçete (adım listesi).
export function recete(b: Beyin): Adim[] | null {
  const k = b.kayit;
  if (!b.gun1) return null;
  const kanca = k.hook_0_3s?.visual ?? k.concept;
  const adimlar: Adim[] = [
    k.ref_kaynagi === "uretilen"
      ? { ad: "karakter ref'i", model: MODELLER.gorsel, girdi: k.concept }
      : { ad: "açılış karesi", model: MODELLER.gorsel, girdi: kanca },
    { ad: "klip", model: MODELLER.video, girdi: kanca },
  ];
  if (k.hook_0_3s?.text) adimlar.push({ ad: "ekran yazısı", model: "kurgu", girdi: k.hook_0_3s.text });
  if (k.hook_0_3s?.audio) adimlar.push({ ad: "ses", model: "seçilmedi", girdi: k.hook_0_3s.audio });
  return adimlar;
}

function kuralli(b: Beyin): Promptlar {
  const k = b.kayit;
  const kanca = (k.hook_0_3s?.visual ?? k.concept).replace(/\.+$/, "");
  const stil = k.format?.style ? `${k.format.style}, ` : "";
  return {
    gorsel: `${kanca}. ${stil}vertical 9:16 frame, cinematic lighting, high detail, no people, no text.`,
    video: `${kanca}. ${k.execution?.pacing ? `${k.execution.pacing} pacing, ` : ""}${k.format?.is_looped === "true" ? "seamless loop, " : ""}smooth physical motion, camera holds on the subject.`,
    kaynak: "kuralli",
  };
}

export async function promptYaz(b: Beyin): Promise<Promptlar> {
  const tur = b.kayit.kategori;
  const beyin = beyinOku(tur) ?? (await beyinYaz(tur)).md;
  const llm = await yaz(
    `AI video prompt yazarısın. Tür beynine ve örneğe bakarak bu viral konseptin yeni ve özgün bir varyasyonu için iki İngilizce prompt yaz.
gorsel: ${MODELLER.gorsel} için açılış karesi (dikey 9:16, insan yok, ürün/marka yok, yazı yok).
video: ${MODELLER.video} için o kareden başlayan 5 saniyelik hareket (ne olur, kamera, tempo).
Yalnız JSON: {"gorsel": "...", "video": "..."}`,
    `# Tür beyni\n${beyin}\n\n# Örnek\n${JSON.stringify({ konsept: b.kayit.concept, kanca: b.kayit.hook_0_3s, format: b.kayit.format })}`,
    MODEL.hizli,
    1500,
  );
  if (llm === null) return kuralli(b);
  return { ...jsonAl<{ gorsel: string; video: string }>(llm, "{", "}"), kaynak: MODEL.hizli };
}
