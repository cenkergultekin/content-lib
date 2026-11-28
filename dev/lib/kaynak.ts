// Kaynak katmanı: viral kayıtlar nereden gelirse gelsin aynı biçime iner.
// Şu an tek kaynak vidIQ; aramalar creative/vidiq.mjs ile yapılır, havuz creative/havuz/viral.jsonl'de durur.
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

export type Kayit = {
  id: string;
  url: string;
  platform: "tiktok" | "instagram";
  creator: string;
  caption?: string;
  views: string;
  outlier?: number | null;
  tarih?: string;
  concept: string;
  niche?: string;
  hook_0_3s: { visual?: string; text?: string; audio?: string };
  format: { style?: string; template?: string; is_looped?: string };
  effort: { time?: string; barrier?: string };
  execution?: { pacing?: string; text_overlays?: string; visual_changes?: string };
  audio?: { audio_mix?: string; music_track?: string; sfx_present?: string };
  kategori: string;
  ref_kaynagi: "yok" | "uretilen" | "kullanici" | "cekim";
  ref_gerekce?: string;
  video_dosyasi?: string | null;
  insan?: boolean;
  gun1?: boolean;
  oncelik?: number;
};

export const CREATIVE = path.resolve(process.cwd(), "..", "creative");
const HAVUZ = path.join(CREATIVE, "havuz", "viral.jsonl");

export function havuz(): Kayit[] {
  if (!existsSync(HAVUZ)) return [];
  return readFileSync(HAVUZ, "utf-8")
    .split("\n")
    .filter((s) => s.trim())
    .map((s) => JSON.parse(s) as Kayit);
}

export function videoYolu(id: string) {
  const ad = path.basename(id).replace(/[^\w-]/g, "");
  for (const p of ["instagram", "tiktok"]) {
    const dosya = path.join(CREATIVE, "ciktilar", "havuz-video", `${p}-${ad}.mp4`);
    if (existsSync(dosya)) return dosya;
  }
  return null;
}
