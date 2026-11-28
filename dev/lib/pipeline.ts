// Generative pipeline: beyin okumasından üretim reçetesi çıkar. Henüz hiçbir adım çalıştırılmaz.
// Model seçimi kasadaki bilgi/teknik/fal-modeller.md yargılarından.
import type { Beyin } from "./brain";

export type Adim = { ad: string; model: string; girdi: string };

const GORSEL = "bytedance/seedream/v5.5/text-to-image";
const REF_DUZENLE = "fal-ai/flux-2/klein/9b/edit";
const VIDEO = "kling/v4/image-to-video";

export function recete(b: Beyin): Adim[] | null {
  const k = b.kayit;
  if (!b.gun1) return null;
  const stil = k.format?.style ?? "";
  const kanca = k.hook_0_3s?.visual ?? k.concept;
  const adimlar: Adim[] = [];
  if (k.ref_kaynagi === "uretilen") {
    adimlar.push({ ad: "karakter ref'i", model: GORSEL, girdi: `${k.concept} Character sheet, neutral background, ${stil}.` });
    adimlar.push({ ad: "sahne kareleri", model: REF_DUZENLE, girdi: `ref + ${kanca}` });
  } else {
    adimlar.push({ ad: "açılış karesi", model: GORSEL, girdi: `${kanca} ${stil}, vertical 9:16.` });
  }
  adimlar.push({
    ad: "klip",
    model: VIDEO,
    girdi: `${kanca}${k.execution?.pacing ? `, ${k.execution.pacing.toLowerCase()} pacing` : ""}${k.format?.is_looped === "true" ? ", seamless loop" : ""}`,
  });
  if (k.hook_0_3s?.text) adimlar.push({ ad: "ekran yazısı", model: "kurgu", girdi: k.hook_0_3s.text });
  if (k.hook_0_3s?.audio) adimlar.push({ ad: "ses", model: "seçilmedi", girdi: k.hook_0_3s.audio });
  return adimlar;
}
