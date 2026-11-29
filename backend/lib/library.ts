// Videos already made for fal (and earlier liked styles), shown on the brand's board as a library. Files stay in ciktilar/.
import { existsSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { BACKEND_ROOT } from "../config.mjs";

const ITEMS: [dir: string, title: string, template: string][] = [
  ["2026-11-28T14-09-51-hamam-baskin-gpu-shortage-everyone-is-fighting-for-th", "Last GPU raid", "Cockroach"],
  ["hamam-jensen-geri-donus", "The comeback", "Cockroach"],
  ["ajan-e5d96a82-c312-4bce-9c6a-99dfd42dbb83", "The school bus got away", "Cockroach"],
  ["ajan-f0d80c92-888e-4508-aa56-a94e0e268f72", "Antenna alarm", "Cockroach"],
  ["ajan-244270d9-7353-4d8f-a1bc-3b2ab9d6dcdb", "Squeaky clean banana", "Drama"],
  ["ajan-58a4aff2-439a-45eb-bdcc-7d83737aaa7d", "The dirty banana's secret", "Drama"],
  ["ajan-ceae92a1-d473-4585-ba27-b45e8f86c05b", "Banana man and the strawberry", "Drama"],
  ["muz-plan", "The banana plan", "Drama"],
  ["dede-plan", "Grandpa's plan", "Drama"],
  ["ajan-2c0f28de-c1c8-40fb-a520-7c38d6ba237a", "From rotten grapes to a yacht", "Drama"],
  ["ajan-4ac3ff0e-0fb4-42e0-abdb-4a148b0e1ef4", "From a trash kettle to a palace", "Drama"],
  ["ajan-93feee3e-0f51-4a55-a0c4-455a4fceee6f", "Cookie jar king", "Drama"],
  ["ajan-79c1b52e-79c3-49b8-9494-bd6508b4e535", "Sugar tree tea kettle", "Drama"],
  ["ajan-bf975575-8323-4a4d-8482-8976cee010b0", "The lemon tree cough", "Drama"],
  ["ajan-d0525380-3777-4f12-aeb0-ef329f97ae2a", "The lollipop tree", "Drama"],
  ["ajan-7b06ae34-b4c5-4948-84bf-5427582e285b", "The clawed waiter", "Animal story"],
  ["ajan-d51de323-11ec-48fc-933f-96af78dd818a", "The cat's paw", "Animal story"],
  ["panda-bao", "Bao the panda", "Animal story"],
  ["panda-bao2", "Bao the panda, part two", "Animal story"],
  ["ajan-bdb01773-fc6f-429e-80ff-55f7e90e0df4", "Giant hand appliances", "Animal story"],
];

export function libraryVideos(brandId: string, account: string) {
  return ITEMS.flatMap(([dir, title, template]) => {
    const file = path.join(BACKEND_ROOT, "ciktilar", "uretim", dir, "sonuc.mp4");
    if (!existsSync(file)) return [];
    const id = "vid_" + createHash("sha1").update(dir).digest("hex").slice(0, 12);
    return [{ id, brandId, ideaId: "", title, status: "approved" as const, stage: "render" as const, step: "done", estUsd: 0, file,
      postText: "", satire: false, account, createdAt: statSync(file).mtime.toISOString(), library: template }];
  });
}
