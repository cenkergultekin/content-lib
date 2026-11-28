// node drama-kare.mjs [kare-adı ...]  ->  "Cips Kız ve Sonsuz Kızartma" storyboard'u: 8 çekim, 3 görselde (üçlü, üçlü, ikili panel).
// Seedream 5.5 edit, üç karakter sayfası referans. Aynı görseldeki paneller tek üretim olduğu için birbirine tutarlı.
// Çıktı ciktilar/deneme/drama-h3/kare-<ad>.png
import "./config.mjs";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const h = { Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" };
const K = "ciktilar/deneme/drama-h3";
mkdirSync(K, { recursive: true });

const ref = (ad) =>
  `data:image/jpeg;base64,${execFileSync("ffmpeg", ["-v", "error", "-i", `ciktilar/karakter/sayfa-${ad}.png`, "-vf", "scale=1280:-2", "-f", "image2", "-c:v", "mjpeg", "-q:v", "3", "pipe:1"]).toString("base64")}`;
const refler = [ref("cips-kiz"), ref("brokoli"), ref("altin-tencere")];

const KARAKTER = `Characters exactly as in the reference sheets: Chip Girl (Image 1) has a crinkled yellow-and-red potato chip bag as her head with big sad brown eyes, golden skin, beige skirt; Broccoli (Image 2) has a green broccoli floret head and green skin; Golden Pot (Image 3) has a shiny golden cooking pot head with lid and golden metallic skin. All three always wear the black t-shirt with the small white "fal" logo and the black cap embroidered "gpu poor.".`;
const STIL = `Pixar-quality 3D animation, giant kitchen world, cinematic lighting, characters act deadly serious like a soap opera while events are absurd. Background extras are only kitchen objects with cartoon faces (spoons, forks, eggs); no humans anywhere. No captions, no numbers, no text other than the clothing prints.`;
const panel = (n) => `A storyboard sheet of ${n} vertical 9:16 panels placed side by side in reading order, separated by thin white gutters, same characters and same art direction in every panel.`;

const KARELER = {
  a: {
    boyut: { width: 2160, height: 1280 },
    prompt: `${panel(3)} ${KARAKTER}
Left panel: extreme close-up, Chip Girl dramatically rips open the top of her own chip-bag head, golden chips pour out like rain into a giant bubbling soup pot below her.
Middle panel: rainy night at a kitchen back door, pale wilted Broccoli lies collapsed on the doorstep shivering, Chip Girl kneels and offers him one single chip, his eyes glow bright green.
Right panel: inside the kitchen, Broccoli has swollen into a muscular giant towering over the counter, his shadow covering tiny Chip Girl, who still smiles up at him with hope.
${STIL}`,
  },
  b: {
    boyut: { width: 2160, height: 1280 },
    prompt: `${panel(3)} ${KARAKTER}
Left panel: giant Broccoli coldly flicks tiny Chip Girl with one finger toward a huge sizzling frying pan full of oil; she flies through the air; in the corner Golden Pot peeks from behind a pepper grinder, horrified, lid trembling.
Middle panel: Chip Girl lies half-fried and crispy on the countertop crying; in the background giant Broccoli marries a giant egg bride under a wedding arch made of spaghetti, spoon-headed and fork-headed guests raise champagne glasses.
Right panel: soft warm flashback, Golden Pot hides behind a parsley tree holding a single red rose, gazing at Chip Girl from afar, his lid blushing red.
${STIL}`,
  },
  c: {
    boyut: { width: 1440, height: 1280 },
    prompt: `${panel(2)} ${KARAKTER}
Left panel: at the spaghetti-arch wedding, Golden Pot knocks over the tall wedding cake and leaps heroically onto the counter, lid bouncing on his head, while giant Broccoli and the egg bride freeze in shock.
Right panel: Golden Pot tilts his head and pours glowing liquid gold sauce over Chip Girl; she glows and transforms into a giant shiny perfect chip and opens her eyes, looking up at him.
${STIL}`,
  },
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

const secim = process.argv.slice(2);
const once = await bakiye();
await Promise.all(
  Object.entries(KARELER)
    .filter(([ad]) => !secim.length || secim.includes(ad))
    .map(async ([ad, { boyut, prompt }]) => {
      const r = await calis("bytedance/seedream/v5.5/edit", { prompt, image_urls: refler, image_size: boyut });
      const url = r.images?.[0]?.url;
      if (!url) throw new Error(`${ad} ${JSON.stringify(r)}`);
      writeFileSync(`${K}/kare-${ad}.png`, Buffer.from(await (await fetch(url)).arrayBuffer()));
      console.log(ad);
    }),
);
await new Promise((r) => setTimeout(r, 20000));
console.log(`harcama $${(once - (await bakiye())).toFixed(2)}`);
