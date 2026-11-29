// The board's library of finished videos. Source of truth: the shareable media folder at the repo root
// (medya/kutuphane/kutuphane.json + mp4s, kept out of git, built with `npx tsx medya-paketle.ts`).
// Without that folder, the videos this machine made in ciktilar/ are used.
import { existsSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { BACKEND_ROOT } from "../config.mjs";

export const MEDYA_DIR = path.resolve(BACKEND_ROOT, "..", "medya");

// silent: no dialogue, so the sound is muted and added on the platform when posting (Cenker, 2026-11-29).
export const LIBRARY_ITEMS: [dir: string, title: string, template: string, silent?: boolean][] = [
  ["ajan-f0d80c92-888e-4508-aa56-a94e0e268f72", "Antenna alarm", "Cockroach"],
  ["ajan-2c0f28de-c1c8-40fb-a520-7c38d6ba237a", "From rotten grapes to a yacht", "Drama", true],
  ["ajan-7b06ae34-b4c5-4948-84bf-5427582e285b", "The clawed waiter", "Animal story", true],
  ["ajan-d51de323-11ec-48fc-933f-96af78dd818a", "The cat's paw", "Animal story"],
  ["panda-bao2", "Bao the panda", "Animal story"],
  ["ajan-bdb01773-fc6f-429e-80ff-55f7e90e0df4", "Giant hand appliances", "Animal story", true],
  ["asmr/2026-11-29-05-41-opus-lemon-vs-cuts-one-bright-yellow-lemon-on", "Lemon vs 1000 cuts", "Cutting"],
  ["asmr/2026-11-29-05-41-opus-hydraulic-press-vs-a-cardboard-box-a-mat", "fal box vs the press", "Press"],
];
// Code-rendered ASMR lives in ciktilar/asmr (asmr.mp4, cost in plan.json); story videos in ciktilar/uretim.
export const itemFile = (dir: string) => dir.startsWith("asmr/") ? path.join(BACKEND_ROOT, "ciktilar", dir, "asmr.mp4") : path.join(BACKEND_ROOT, "ciktilar", "uretim", dir, "sonuc.mp4");
// Rough cost from what was made: 5 s clips per route, one storyboard still per FLUX clip, characters, script.
export function itemUsd(dir: string) {
  const plan = path.join(BACKEND_ROOT, "ciktilar", dir, "plan.json");
  if (dir.startsWith("asmr/") && existsSync(plan)) return Number(JSON.parse(readFileSync(plan, "utf-8")).usd);
  const rotaF = path.join(BACKEND_ROOT, "ciktilar", "uretim", dir, "klip-rotalari.json");
  const routes: string[] = existsSync(rotaF) ? JSON.parse(readFileSync(rotaF, "utf-8")) : [];
  const chars = [1, 2, 3, 4].filter((n) => existsSync(path.join(BACKEND_ROOT, "ciktilar", "uretim", dir, `karakter-${n}-on.png`))).length;
  return +(0.046 + chars * 0.08 + routes.reduce((t, r) => t + (r.includes("omni") ? 0.082 * 5 : 0.1105 * 5 + 0.05), 0)).toFixed(2);
}

type Row = { file: string; title: string; template: string; silent?: boolean; usd?: number; sourceVideoId?: string };
function rows(): (Row & { path: string; key: string })[] {
  const json = path.join(MEDYA_DIR, "kutuphane", "kutuphane.json");
  if (existsSync(json)) return (JSON.parse(readFileSync(json, "utf-8")) as Row[]).map((r) => ({ ...r, path: path.join(MEDYA_DIR, "kutuphane", r.file), key: "medya/" + r.file }));
  return LIBRARY_ITEMS.map(([dir, title, template, silent]) => ({ file: dir, title, template, silent, usd: itemUsd(dir), path: itemFile(dir), key: dir }));
}

export const libraryIds = () => new Set(libraryVideos("", "").map((v) => v.id));
export function libraryVideos(brandId: string, account: string) {
  return rows().flatMap((r) => {
    if (!existsSync(r.path)) return [];
    const id = "vid_" + createHash("sha1").update(r.key).digest("hex").slice(0, 12);
    return [{ id, brandId, ideaId: "", title: r.title, status: "approved" as const, stage: "render" as const, step: "done", file: r.path,
      postText: "", satire: false, account, createdAt: statSync(r.path).mtime.toISOString(), library: r.template, silent: Boolean(r.silent),
      estUsd: r.usd ?? 0, sourceVideoId: r.sourceVideoId }];
  });
}
