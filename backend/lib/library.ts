// Videos already made for fal (and earlier liked styles), shown on the brand's board as a library. Files stay in ciktilar/.
import { existsSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { BACKEND_ROOT } from "../config.mjs";

// silent: no dialogue, so the sound is muted and added on the platform when posting (Cenker, 2026-11-29).
const ITEMS: [dir: string, title: string, template: string, silent?: boolean][] = [
  ["ajan-f0d80c92-888e-4508-aa56-a94e0e268f72", "Antenna alarm", "Cockroach"],
  ["ajan-2c0f28de-c1c8-40fb-a520-7c38d6ba237a", "From rotten grapes to a yacht", "Drama", true],
  ["ajan-7b06ae34-b4c5-4948-84bf-5427582e285b", "The clawed waiter", "Animal story", true],
  ["ajan-d51de323-11ec-48fc-933f-96af78dd818a", "The cat's paw", "Animal story"],
  ["panda-bao2", "Bao the panda", "Animal story"],
  ["ajan-bdb01773-fc6f-429e-80ff-55f7e90e0df4", "Giant hand appliances", "Animal story", true],
  ["asmr/2026-11-29-05-41-opus-lemon-vs-cuts-one-bright-yellow-lemon-on", "Lemon vs 1000 cuts", "Cutting"],
  ["asmr/2026-11-29-05-41-opus-hydraulic-press-vs-a-cardboard-box-a-mat", "fal box vs the press", "Press"],
];

export const libraryIds = () => new Set(libraryVideos("", "").map((v) => v.id));
export function libraryVideos(brandId: string, account: string) {
  return ITEMS.flatMap(([dir, title, template, silent]) => {
    // Code-rendered ASMR lives in ciktilar/asmr (asmr.mp4, its cost in plan.json); story videos in ciktilar/uretim.
    const asmr = dir.startsWith("asmr/");
    const file = asmr ? path.join(BACKEND_ROOT, "ciktilar", dir, "asmr.mp4") : path.join(BACKEND_ROOT, "ciktilar", "uretim", dir, "sonuc.mp4");
    if (!existsSync(file)) return [];
    const id = "vid_" + createHash("sha1").update(dir).digest("hex").slice(0, 12);
    // Rough cost from what was made: 5 s clips per route, one storyboard still per FLUX clip, characters, script.
    const rotaF = path.join(BACKEND_ROOT, "ciktilar", "uretim", dir, "klip-rotalari.json");
    const routes: string[] = existsSync(rotaF) ? JSON.parse(readFileSync(rotaF, "utf-8")) : [];
    const chars = [1, 2, 3, 4].filter((n) => existsSync(path.join(BACKEND_ROOT, "ciktilar", "uretim", dir, `karakter-${n}-on.png`))).length;
    const plan = path.join(BACKEND_ROOT, "ciktilar", dir, "plan.json");
    const usd = asmr && existsSync(plan) ? Number(JSON.parse(readFileSync(plan, "utf-8")).usd) : +(0.046 + chars * 0.08 + routes.reduce((t, r) => t + (r.includes("omni") ? 0.082 * 5 : 0.1105 * 5 + 0.05), 0)).toFixed(2);
    return [{ id, brandId, ideaId: "", title, status: "approved" as const, stage: "render" as const, step: "done", file,
      postText: "", satire: false, account, createdAt: statSync(file).mtime.toISOString(), library: template, silent: Boolean(silent), estUsd: usd }];
  });
}
