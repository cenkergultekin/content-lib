// Videos already made for fal (and earlier liked styles), shown on the brand's board as a library. Files stay in ciktilar/.
import { existsSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { BACKEND_ROOT } from "../config.mjs";

const ITEMS: [dir: string, title: string, template: string][] = [
  ["2026-11-28T14-09-51-hamam-baskin-gpu-shortage-everyone-is-fighting-for-th", "Last GPU raid", "Cockroach"],
  ["hamam-jensen-geri-donus", "The comeback", "Cockroach"],
  ["ajan-f0d80c92-888e-4508-aa56-a94e0e268f72", "Antenna alarm", "Cockroach"],
  ["ajan-244270d9-7353-4d8f-a1bc-3b2ab9d6dcdb", "Squeaky clean banana", "Drama"],
  ["dede-plan", "Grandpa's plan", "Drama"],
  ["ajan-2c0f28de-c1c8-40fb-a520-7c38d6ba237a", "From rotten grapes to a yacht", "Drama"],
  ["ajan-79c1b52e-79c3-49b8-9494-bd6508b4e535", "Sugar tree tea kettle", "Drama"],
  ["ajan-7b06ae34-b4c5-4948-84bf-5427582e285b", "The clawed waiter", "Animal story"],
  ["ajan-d51de323-11ec-48fc-933f-96af78dd818a", "The cat's paw", "Animal story"],
  ["panda-bao2", "Bao the panda", "Animal story"],
  ["ajan-bdb01773-fc6f-429e-80ff-55f7e90e0df4", "Giant hand appliances", "Animal story"],
];

export const libraryIds = () => new Set(libraryVideos("", "").map((v) => v.id));
export function libraryVideos(brandId: string, account: string) {
  return ITEMS.flatMap(([dir, title, template]) => {
    const file = path.join(BACKEND_ROOT, "ciktilar", "uretim", dir, "sonuc.mp4");
    if (!existsSync(file)) return [];
    const id = "vid_" + createHash("sha1").update(dir).digest("hex").slice(0, 12);
    return [{ id, brandId, ideaId: "", title, status: "approved" as const, stage: "render" as const, step: "done", estUsd: 0, file,
      postText: "", satire: false, account, createdAt: statSync(file).mtime.toISOString(), library: template }];
  });
}
