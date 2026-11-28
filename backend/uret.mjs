import "./config.mjs";
// node uret.mjs "prompt" [model] [boyut]
// model: fal-ai/z-image/turbo (varsayılan) | fal-ai/z-image/...
import { fal } from "@fal-ai/client";
import { writeFileSync, mkdirSync } from "node:fs";

// FAL_KEY kök .env içinden gelir, client kendisi okur.
if (!process.env.FAL_KEY) throw new Error("FAL_KEY yok, .env dosyasına bak");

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
