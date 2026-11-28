// Builds veri/sesler/<template>.m4a from the local example listed in sablon-sesleri.json (ffmpeg, free).
// usage: npx tsx sablon-ses.ts
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { SES_DIR, sesHaritasi } from "./lib/sablon-ses";
import { BACKEND_ROOT } from "./config.mjs";

mkdirSync(SES_DIR, { recursive: true });
for (const [id, s] of Object.entries(sesHaritasi())) {
  const kaynak = path.join(BACKEND_ROOT, s.source);
  if (!existsSync(kaynak)) { console.log(`${id}: kaynak yok (${s.source})`); continue; }
  const hedef = path.join(SES_DIR, `${id}.m4a`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", kaynak, "-vn", "-t", "60", "-c:a", "aac", "-b:a", "192k", hedef]);
  console.log(`${id}: ${hedef}`);
}
