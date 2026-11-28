// Template sound (Sude, 2026-11-28): videos without speech get the audio of a viral example of their template instead of
// generated music. Map: sablon-sesleri.json (committed). Audio: veri/sesler/<template>.m4a (built by sablon-ses.ts, not committed).
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { BACKEND_ROOT } from "../config.mjs";

export const SES_DIR = path.join(BACKEND_ROOT, "veri", "sesler");
export type SablonSesi = { video: string; url: string; music_id: string; music_name: string; source: string; why: string };
export function sesHaritasi(): Record<string, SablonSesi> {
  const j = JSON.parse(readFileSync(path.join(BACKEND_ROOT, "sablon-sesleri.json"), "utf-8")) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(j).filter(([k]) => !k.startsWith("_"))) as Record<string, SablonSesi>;
}
// The audio file for a template, or null (then production keeps its current sound and says so).
export function sablonSesi(templateId: string): string | null {
  const f = path.join(SES_DIR, `${templateId}.m4a`);
  if (existsSync(f)) return f;
  console.log(`template sound: none for ${templateId}, keeping the generated sound`);
  return null;
}
