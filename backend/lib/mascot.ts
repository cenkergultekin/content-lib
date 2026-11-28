// The brand's mascot picture: made with fal (one image per click) or uploaded by the brand.
// It is the reference image for the mascot character in every video (uret-plan --karakter "<name>=<file>").
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { BACKEND_ROOT } from "../config.mjs";
import { calis, indir } from "./klip";
import type { Brand } from "./studio";

export const MASCOT_DIR = path.join(BACKEND_ROOT, "veri", "studio", "mascots");
export const MASCOT_MODEL = "bytedance/seedream/v5.5/text-to-image"; // the repo's character-image model
export const MASCOT_USD = 0.05; // per image (beyin/modeller/seedream-5-5.md)
const FAKE = process.env.STUDIO_FAKE_FAL === "1";

export const mascotFile = (brandId: string) => path.join(MASCOT_DIR, `${brandId}.png`);
// The picture counts only for the current choice: an uploaded one for "own", a made one for the same animal.
export function mascotImage(b: Brand): string | null {
  const img = b.mascot.image;
  if (!img || b.mascot.kind === "none") return null;
  if (b.mascot.kind === "own" ? img.source !== "uploaded" : img.source !== "generated" || img.animal !== b.mascot.animal) return null;
  const f = mascotFile(b.id);
  return existsSync(f) ? f : null;
}

export function mascotPrompt(b: Brand) {
  const [c0, c1, c2] = b.colors;
  return `A cute brand mascot: a ${b.mascot.animal} character for "${b.name}", soft 3D animated style like a Pixar or Duolingo mascot, chubby rounded body, big friendly expressive eyes, `
    + `main body color ${c0}, belly and face color ${c1}, a small ${c2} scarf as its signature detail. `
    + "Full body, standing, exact front view, centered, plain light gray seamless background, soft studio light. One character only, no text, no logo, no props.";
}

export async function createMascot(b: Brand) {
  mkdirSync(MASCOT_DIR, { recursive: true });
  const out = mascotFile(b.id), part = `${out}.${randomUUID()}.part`;
  if (FAKE) {
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `color=c=${(b.colors[2] || "#ff6a4d").replace("#", "0x")}:s=768x1024`, "-frames:v", "1", "-f", "image2", "-c:v", "png", part]);
  } else {
    const r = await calis(MASCOT_MODEL, { prompt: mascotPrompt(b), image_size: "portrait_4_3", num_images: 1, output_format: "png" });
    if (!r.images?.[0]?.url) throw new Error("The image model returned no picture.");
    await indir(r.images[0].url, part);
  }
  renameSync(part, out);
  return { source: "generated" as const, animal: b.mascot.animal, at: new Date().toISOString() };
}

// Uploaded picture (data URL, PNG/JPEG/WebP), stored as PNG.
export function saveUpload(b: Brand, dataUrl: string) {
  const m = dataUrl.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error("Upload a PNG, JPEG or WebP picture.");
  const buf = Buffer.from(m[2], "base64");
  if (buf.length > 6_000_000) throw new Error("That picture is too big (max 6 MB).");
  mkdirSync(MASCOT_DIR, { recursive: true });
  const src = `${mascotFile(b.id)}.${randomUUID()}.${m[1]}`, out = mascotFile(b.id);
  writeFileSync(src, buf);
  try { execFileSync("ffmpeg", ["-v", "error", "-y", "-i", src, "-vf", "scale='min(1024,iw)':-2", "-frames:v", "1", `${out}.tmp.png`]); renameSync(`${out}.tmp.png`, out); }
  finally { try { execFileSync("rm", ["-f", src]); } catch { /* ignore */ } }
  return { source: "uploaded" as const, at: new Date().toISOString() };
}
