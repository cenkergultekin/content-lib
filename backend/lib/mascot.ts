// Canonical mascot reference and its turnaround sheet. New versions never overwrite old assets.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { BACKEND_ROOT } from "../config.mjs";
import { calis, indir, karakterCalis, refUri } from "./klip";
import { karakterSheetGirdisi } from "./karakter";
import type { Brand } from "./studio";

export const MASCOT_DIR = path.resolve(BACKEND_ROOT, process.env.STUDIO_MASCOT_DIR || "veri/studio/mascots");
export const MASCOT_MODEL = "bytedance/seedream/v5.5/text-to-image";
export const MASCOT_USD = 0.10;
const FAKE = process.env.STUDIO_FAKE_FAL === "1";
export const mascotFile = (brandId: string) => path.join(MASCOT_DIR, `${brandId}.png`);
const assetFile = (brandId: string, id: string, suffix: "front" | "sheet") => {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error("Invalid mascot asset ID.");
  return path.join(MASCOT_DIR, `${brandId}-${id}-${suffix}.png`);
};
function activeAsset(b: Brand, suffix: "front" | "sheet") {
  const img = b.mascot.image;
  if (!img || b.mascot.kind === "none") return null;
  if (b.mascot.kind === "own" ? img.source !== "uploaded" : img.source !== "generated" || img.animal !== b.mascot.animal) return null;
  const f = img.id ? assetFile(b.id, img.id, suffix) : suffix === "front" ? mascotFile(b.id) : null;
  return f && existsSync(f) ? f : null;
}
export const mascotImage = (b: Brand) => activeAsset(b, "front");
export const mascotSheet = (b: Brand) => activeAsset(b, "sheet");
export function mascotPrompt(b: Brand) {
  const [c0, c1, c2] = b.colors;
  return `A cute brand mascot: a ${b.mascot.animal} character for "${b.name}", soft 3D animated style, rounded body and friendly expressive eyes, `
    + `main body color ${c0}, belly and face color ${c1}, a small ${c2} scarf as its signature detail. `
    + "Full body, exact front view, centered, plain light gray seamless background, soft studio light. One character only, no text, logo or props.";
}
type Asset = { source: "generated" | "uploaded"; animal?: string; id: string; at: string; sheet: boolean };
async function buildSheet(front: string, sheet: string) {
  if (FAKE) { copyFileSync(front, sheet); return; }
  const input = karakterSheetGirdisi(MASCOT_MODEL, "Preserve the supplied character's identity, proportions, colors, material and accessories.", refUri(front));
  if (!input) throw new Error("Character sheet model is unavailable.");
  const result = await karakterCalis(input.endpoint, { ...input.input, output_format: "png" });
  if (!result.images?.[0]?.url) throw new Error("The character sheet model returned no picture.");
  await indir(result.images[0].url, sheet);
}
export async function createMascot(b: Brand): Promise<Asset> {
  mkdirSync(MASCOT_DIR, { recursive: true });
  const id = randomUUID(), front = assetFile(b.id, id, "front"), sheet = assetFile(b.id, id, "sheet");
  if (FAKE) execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "color=c=orange:s=96x128", "-frames:v", "1", front]);
  else {
    const result = await karakterCalis(MASCOT_MODEL, { prompt: mascotPrompt(b), image_size: "portrait_4_3", num_images: 1, output_format: "png" });
    if (!result.images?.[0]?.url) throw new Error("The image model returned no picture.");
    await indir(result.images[0].url, front);
  }
  await buildSheet(front, sheet);
  return { source: "generated", animal: b.mascot.animal, id, at: new Date().toISOString(), sheet: true };
}
export async function saveUpload(b: Brand, dataUrl: string): Promise<Asset> {
  const m = dataUrl.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error("Upload a PNG, JPEG or WebP picture.");
  const buf = Buffer.from(m[2], "base64");
  if (buf.length > 6_000_000) throw new Error("That picture is too big (max 6 MB).");
  mkdirSync(MASCOT_DIR, { recursive: true });
  const id = randomUUID(), front = assetFile(b.id, id, "front"), sheet = assetFile(b.id, id, "sheet");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", "pipe:0", "-vf", "scale='min(1024,iw)':-2", "-frames:v", "1", front], { input: buf });
  await buildSheet(front, sheet);
  return { source: "uploaded", id, at: new Date().toISOString(), sheet: true };
}

// Approve: the picture becomes the character asset (front/profile/back sheet) every video reference uses.
export async function approveMascot(b: Brand): Promise<Asset> {
  const img = b.mascot.image, front = mascotImage(b);
  if (!front || !img) throw new Error("No character picture to approve.");
  if (!img.id) return sheetForExisting(b); // older picture without an asset id
  const sheet = assetFile(b.id, img.id, "sheet");
  if (!existsSync(sheet)) await buildSheet(front, sheet);
  return { source: img.source, ...(img.animal ? { animal: img.animal } : {}), id: img.id, at: img.at, sheet: true };
}

// Upgrade an existing mascot without changing its identity or overwriting the old file.
export async function sheetForExisting(b: Brand): Promise<Asset> {
  const previous = mascotImage(b), image = b.mascot.image;
  if (!previous || !image) throw new Error("No existing character picture.");
  mkdirSync(MASCOT_DIR, { recursive: true });
  const id = randomUUID(), front = assetFile(b.id, id, "front"), sheet = assetFile(b.id, id, "sheet");
  copyFileSync(previous, front);
  await buildSheet(front, sheet);
  return { source: image.source, ...(image.animal ? { animal: image.animal } : {}), id, at: new Date().toISOString(), sheet: true };
}
