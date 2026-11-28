// Anahtarların tek evi creative/.env; dev tarafı eksik olanı oradan okur.
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

const dosya = path.resolve(process.cwd(), "..", "creative", ".env");
if (existsSync(dosya)) {
  for (const satir of readFileSync(dosya, "utf-8").split(/\r?\n/)) {
    const m = satir.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

export const anahtar = (ad: "FAL_KEY" | "ANTHROPIC_API_KEY" | "VIDIQ_KEY" | "SC_KEY") => process.env[ad] || null;
