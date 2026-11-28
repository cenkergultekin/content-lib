// node drama-uret.mjs  ->  "Cips Kız ve Sonsuz Kızartma" iki 15 sn'lik yarı, MiniMax H3 reference-to-video, üç karakter sayfası referans.
// Ara sahne görseli yok. Sonra iki yarı birleşir ve altyazı basılır. Çıktı ciktilar/deneme/drama-h3/sonuc.mp4
import "./config.mjs";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const h = { Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" };
const K = "ciktilar/deneme/drama-h3";
mkdirSync(K, { recursive: true });

const ref = (ad) =>
  `data:image/jpeg;base64,${execFileSync("ffmpeg", ["-v", "error", "-i", `ciktilar/karakter/sayfa-${ad}.png`, "-vf", "scale=1280:-2", "-f", "image2", "-c:v", "mjpeg", "-q:v", "3", "pipe:1"]).toString("base64")}`;
const refler = [ref("cips-kiz"), ref("brokoli"), ref("altin-tencere")];

const ORTAK = `Vertical 9:16 Pixar-quality 3D animated absurd melodrama in a giant kitchen world. No humans. Characters from the reference sheets, identical in every shot: Chip Girl (Image 1) has a crinkled yellow-and-red potato chip bag as her head with big sad brown eyes, golden skin, beige skirt; Broccoli (Image 2) has a green broccoli floret head and green skin; Golden Pot (Image 3) has a shiny golden cooking pot head with a lid and golden metallic skin. All three always wear the black t-shirt with the small white "fal" logo and the black cap embroidered "gpu poor.". Characters act deadly serious like a soap opera while the events are absurd. Fast hard cuts. No speech, no lip movement.`;

const YARI = {
  1: `${ORTAK}
Shot 1 (0-2s): extreme close-up, Chip Girl rips open the top of her own chip-bag head with a dramatic serious face, golden chips pour out like rain into a giant bubbling soup pot.
Shot 2 (2-6s): hard cut, rainy night at a kitchen door. Pale, wilted Broccoli collapses on the doorstep, shivering. Chip Girl kneels and offers him a single chip; his eyes glow bright green.
Shot 3 (6-11s): wide shot, Broccoli swells with huge muscles and grows into a giant, towering over the kitchen counter, his shadow covering tiny Chip Girl, who still smiles up at him.
Shot 4 (11-15s): giant Broccoli flicks Chip Girl into a huge sizzling frying pan of oil; she spins through the air in slow motion. Reaction close-up: Golden Pot watches from behind a pepper grinder, horrified, lid trembling.
Sound: rain, chip-bag crinkle, bubbling soup, sizzling oil, overdramatic soap-opera strings.`,
  2: `${ORTAK}
Shot 1 (0-6s): Chip Girl lies half-fried and golden-crispy on the counter, crying. In the background, giant Broccoli marries a giant egg bride under a wedding arch made of spaghetti while spoon guests raise champagne glasses.
Shot 2 (6-9s): soft flashback, Golden Pot hides behind a parsley tree holding a single rose, watching Chip Girl; his lid blushes red.
Shot 3 (9-12s): back at the wedding, Golden Pot knocks over the tall wedding cake and leaps onto the counter like a hero, his lid bouncing on his head; Broccoli and the egg bride freeze in shock.
Shot 4 (12-15s): Golden Pot tips his head and pours glowing liquid gold sauce over Chip Girl; she glows and becomes a giant shiny perfect chip and opens her eyes. Final shot: camera looks out from inside the golden pot, where a tiny wedding cake floats in the gold sauce.
Sound: soft sobbing, wedding bells, champagne clinks, cake crash, heroic orchestral swell, warm golden shimmer.`,
};

const bakiye = async () => (await fetch("https://api.fal.ai/v1/account/billing?expand=credits", { headers: h }).then((r) => r.json())).credits?.current_balance;
async function calis(ep, input) {
  const q = await fetch(`https://queue.fal.run/${ep}`, { method: "POST", headers: h, body: JSON.stringify(input) }).then((r) => r.json());
  if (!q.status_url) throw new Error(JSON.stringify(q));
  for (;;) {
    await new Promise((r) => setTimeout(r, 3000));
    const s = await fetch(q.status_url, { headers: h }).then((r) => r.json());
    if (s.status === "COMPLETED") break;
    if (s.status === "FAILED" || s.error) throw new Error(JSON.stringify(s));
  }
  return fetch(q.response_url, { headers: h }).then((r) => r.json());
}

const once = await bakiye();
await Promise.all(
  Object.entries(YARI).map(async ([i, prompt]) => {
    const r = await calis("minimax/h3/reference-to-video", { prompt, reference_image_urls: refler, duration: 15, resolution: "768P", aspect_ratio: "9:16", prompt_expansion_mode: "disabled" });
    if (!r.video?.url) throw new Error(`yarı ${i} ${JSON.stringify(r)}`);
    writeFileSync(`${K}/yari-${i}.mp4`, Buffer.from(await (await fetch(r.video.url)).arrayBuffer()));
    console.log(`yarı ${i}`);
  }),
);
await new Promise((r) => setTimeout(r, 30000));
console.log(`harcama $${(once - (await bakiye())).toFixed(2)}`);

// Birleştir ve altyazı bas (mutlak zaman).
const FONT = "C\\:/Windows/Fonts/arialbd.ttf";
const ALT = [
  [0, 2, "I fed him everything."],
  [2, 6, "Just one chip."],
  [6, 11, "He got strong."],
  [11, 15, "Goodbye, snack."],
  [21, 24, "He loved her first."],
  [24, 27, "Not today."],
  [27, 30, "Crispy forever."],
];
const yazi = ALT.map(([a, b, t]) => `drawtext=fontfile='${FONT}':text='${t.replace(/'/g, "\u2019").replace(/:/g, "\\:")}':fontsize=64:fontcolor=white:borderw=5:bordercolor=black:x=(w-text_w)/2:y=h*0.78:enable='between(t,${a},${b})'`).join(",");
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `${K}/yari-1.mp4`, "-i", `${K}/yari-2.mp4`, "-filter_complex", `[0:v]scale=1080:1920,fps=30,setsar=1[a];[1:v]scale=1080:1920,fps=30,setsar=1[b];[a][0:a][b][1:a]concat=n=2:v=1:a=1[v][au];[v]${yazi}[vo]`, "-map", "[vo]", "-map", "[au]", "-c:v", "libx264", "-crf", "20", "-c:a", "aac", `${K}/sonuc.mp4`]);
console.log(`${K}/sonuc.mp4`);
