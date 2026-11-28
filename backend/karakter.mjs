// node karakter.mjs  ->  karakterleri seedream 5.5 ve z-image turbo ile üretir, ciktilar/karakter/<model>-<ad>.png
import "./config.mjs";
import { mkdirSync, writeFileSync } from "node:fs";

const h = { Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" };
const KIYAFET = `wearing a plain black crew-neck t-shirt with a small white lowercase "fal" logo printed on the chest, and a black baseball cap with the words "gpu poor." embroidered in white stitched thread on the front panel`;
const SON = `Full body, standing, facing camera, neutral light grey studio background, soft key light, Pixar-quality 3D render, clean silhouette, no other text, no other logos.`;
const KARAKTER = {
  "turuncu-kedi": `A small fluffy orange kitten character standing upright on two legs, big round amber eyes, ${KIYAFET}. ${SON}`,
  "beyaz-kedi": `A small fluffy white kitten character standing upright on two legs, big blue eyes, pink nose, ${KIYAFET}. ${SON}`,
  brokoli: `An anthropomorphic character whose head is a fresh green broccoli floret with a friendly cartoon face, slim human-like body with green skin, ${KIYAFET}, black jeans, white sneakers. ${SON}`,
  "altin-tencere": `An anthropomorphic character whose head is a shiny golden cooking pot with a confident cartoon face on its front, slim body with golden metallic skin, ${KIYAFET}, black trousers, black shoes. ${SON}`,
};
const MODEL = {
  seedream: "bytedance/seedream/v5.5/text-to-image",
  zimage: "fal-ai/z-image/turbo",
};

const bakiye = async () => (await fetch("https://api.fal.ai/v1/account/billing?expand=credits", { headers: h }).then((r) => r.json())).credits?.current_balance;

async function calis(ep, input) {
  const q = await fetch(`https://queue.fal.run/${ep}`, { method: "POST", headers: h, body: JSON.stringify(input) }).then((r) => r.json());
  for (;;) {
    await new Promise((r) => setTimeout(r, 1500));
    const s = await fetch(q.status_url, { headers: h }).then((r) => r.json());
    if (s.status === "COMPLETED") break;
    if (s.status === "FAILED" || s.error) throw new Error(JSON.stringify(s));
  }
  return fetch(q.response_url, { headers: h }).then((r) => r.json());
}

mkdirSync("ciktilar/karakter", { recursive: true });
const once = await bakiye();
await Promise.all(
  Object.entries(MODEL).flatMap(([m, ep]) =>
    Object.entries(KARAKTER).map(async ([ad, prompt]) => {
      const r = await calis(ep, { prompt, image_size: "portrait_4_3" });
      const url = r.images?.[0]?.url;
      if (!url) throw new Error(`${m} ${ad} ${JSON.stringify(r)}`);
      writeFileSync(`ciktilar/karakter/${m}-${ad}.png`, Buffer.from(await fetch(url).then((x) => x.arrayBuffer())));
      console.log(m, ad);
    }),
  ),
);
await new Promise((r) => setTimeout(r, 4000));
const sonra = await bakiye();
console.log(`bakiye ${once} -> ${sonra}  harcama $${(once - sonra).toFixed(2)}`);
