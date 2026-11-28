// node karakter-sayfa.mjs  ->  karakter dramı için karakter sayfaları (önden, yandan, arkadan) seedream 5.5 ile.
// Var olan karakter görseli varsa edit ile ondan, yoksa metinden. Çıktı ciktilar/karakter/sayfa-<ad>.png
import "./config.mjs";
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";

const h = { Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" };
const KIYAFET = `black crew-neck t-shirt with a small white lowercase "fal" logo on the chest, black baseball cap with "gpu poor." embroidered in white stitched thread on the front`;
const SAYFA = `Character turnaround sheet on one canvas: the same character shown three times side by side at the same scale, full body: front view, side profile view, back view. Plain light grey seamless background, even soft studio light, Pixar-quality 3D render, no labels, no other text, no other logos.`;
const KARAKTER = {
  "cips-kiz": `A cute anthropomorphic girl character whose head is a crinkled yellow-and-red potato chip bag with big expressive brown eyes and a small worried mouth printed as her face, slim body with light golden skin, wearing a ${KIYAFET}, a simple beige skirt and white sneakers.`,
  brokoli: `The broccoli-headed character from the reference image: green broccoli floret head with a friendly cartoon face, slim body with green skin, wearing a ${KIYAFET}, black jeans, white sneakers.`,
  "altin-tencere": `The golden-pot-headed character from the reference image: shiny golden cooking pot head with a confident smug cartoon face, slim body with golden metallic skin, wearing a ${KIYAFET}, black trousers, black shoes, a thin gold chain.`,
};

const bakiye = async () => (await fetch("https://api.fal.ai/v1/account/billing?expand=credits", { headers: h }).then((r) => r.json())).credits?.current_balance;
async function calis(ep, input) {
  const q = await fetch(`https://queue.fal.run/${ep}`, { method: "POST", headers: h, body: JSON.stringify(input) }).then((r) => r.json());
  if (!q.status_url) throw new Error(JSON.stringify(q));
  for (;;) {
    await new Promise((r) => setTimeout(r, 1500));
    const s = await fetch(q.status_url, { headers: h }).then((r) => r.json());
    if (s.status === "COMPLETED") break;
    if (s.status === "FAILED" || s.error) throw new Error(JSON.stringify(s));
  }
  return fetch(q.response_url, { headers: h }).then((r) => r.json());
}

const once = await bakiye();
await Promise.all(
  Object.entries(KARAKTER).map(async ([ad, tarif]) => {
    const kaynak = `ciktilar/karakter/seedream-${ad}.png`;
    const prompt = `${SAYFA} ${tarif}`;
    const r = existsSync(kaynak)
      ? await calis("bytedance/seedream/v5.5/edit", {
          prompt,
          image_size: "landscape_16_9",
          image_urls: [`data:image/jpeg;base64,${execFileSync("ffmpeg", ["-v", "error", "-i", kaynak, "-vf", "scale=-2:1024", "-f", "image2", "-c:v", "mjpeg", "-q:v", "3", "pipe:1"]).toString("base64")}`],
        })
      : await calis("bytedance/seedream/v5.5/text-to-image", { prompt, image_size: "landscape_16_9" });
    const url = r.images?.[0]?.url;
    if (!url) throw new Error(`${ad} ${JSON.stringify(r)}`);
    writeFileSync(`ciktilar/karakter/sayfa-${ad}.png`, Buffer.from(await (await fetch(url)).arrayBuffer()));
    console.log(ad);
  }),
);
await new Promise((r) => setTimeout(r, 20000));
const sonra = await bakiye();
console.log(`harcama $${(once - sonra).toFixed(2)}`);
