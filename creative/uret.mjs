// node uret.mjs "prompt" [model] [boyut]
// model: fal-ai/z-image/turbo (varsayılan) | fal-ai/z-image/...
import { fal } from "@fal-ai/client";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const key = readFileSync(new URL("./fal.txt", import.meta.url), "utf8").trim();
if (!key) throw new Error("fal.txt boş");
fal.config({ credentials: key });

const [prompt, model = "fal-ai/z-image/turbo", image_size = "square"] = process.argv.slice(2);
if (!prompt) throw new Error('kullanım: node uret.mjs "prompt" [model] [boyut]');

const t = Date.now();
const { data, requestId } = await fal.subscribe(model, {
  input: { prompt, image_size, num_images: 1 },
});
const sn = ((Date.now() - t) / 1000).toFixed(1);

mkdirSync(new URL("./ciktilar/", import.meta.url), { recursive: true });
for (const [i, img] of data.images.entries()) {
  const buf = Buffer.from(await (await fetch(img.url)).arrayBuffer());
  const ad = `ciktilar/${requestId}-${i}.${img.content_type?.split("/")[1] ?? "png"}`;
  writeFileSync(new URL(`./${ad}`, import.meta.url), buf);
  console.log(`${ad}  ${img.width}x${img.height}  ${sn} sn`);
}
