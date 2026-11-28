// node drama-sade.mjs  ->  "Cips Kız" 15 sn tek H3 çağrısı, dört çekim. Referans yalnız 3 karakter sayfası (storyboard yok, Cenker kararı).
// Çıktı ciktilar/deneme/drama-h3/sonuc-sade.mp4
import "./config.mjs";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const h = { Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" };
const K = "ciktilar/deneme/drama-h3";
const jpg = (dosya, olcek) =>
  `data:image/jpeg;base64,${execFileSync("ffmpeg", ["-v", "error", "-i", dosya, "-vf", olcek, "-f", "image2", "-c:v", "mjpeg", "-q:v", "3", "pipe:1"]).toString("base64")}`;
const refler = ["cips-kiz", "brokoli", "altin-tencere"].map((a) => jpg(`ciktilar/karakter/sayfa-${a}.png`, "scale=1280:-2"));

const prompt = `Vertical 9:16 Pixar-quality 3D animated soap-opera melodrama in a giant kitchen, 15 seconds, four shots with hard cuts, one clear story told in order. Characters exactly as in the reference sheets and identical in every shot: Chip Girl (Image 1) has a yellow-and-red chip-bag head with big brown eyes, golden skin, beige skirt; Broccoli (Image 2) has a broccoli floret head and green skin; Golden Pot (Image 3) has a shiny golden pot head with a lid and golden skin. All three wear the black t-shirt with the small white "fal" logo and the black cap embroidered "gpu poor.". They act deadly serious; the events are absurd. No humans. No speech, no lip movement.
Shot 1 (0-4s): rainy night at the kitchen back door. Wilted, pale, small Broccoli shivers on the doorstep. Chip Girl kneels and gives him the last chip from her own bag; his eyes glow green.
Shot 2 (4-8s): the same kitchen, later. Broccoli is now a muscular giant. He looks down at tiny Chip Girl, then coldly flicks her with one finger into a sizzling frying pan of oil.
Shot 3 (8-11s): in the pan, Chip Girl starts to fry. Golden Pot leaps in from the counter like a hero, lid bouncing, and lifts her out of the oil.
Shot 4 (11-15s): Golden Pot tilts his head and pours glowing liquid gold sauce over her; she turns into a giant shiny perfect chip, opens her eyes and takes his golden hand. Giant Broccoli stares in shock in the background.
Sound: rain, chip-bag crinkle, sizzling oil, overdramatic soap-opera strings swelling to a heroic finish.`;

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
const r = await calis("minimax/h3/reference-to-video", { prompt, reference_image_urls: refler, duration: 15, resolution: "768P", aspect_ratio: "9:16", prompt_expansion_mode: "disabled" });
if (!r.video?.url) throw new Error(JSON.stringify(r));
writeFileSync(`${K}/ham-sade.mp4`, Buffer.from(await (await fetch(r.video.url)).arrayBuffer()));
await new Promise((r) => setTimeout(r, 30000));
console.log(`harcama $${(once - (await bakiye())).toFixed(2)}`);

const FONT = "C\\:/Windows/Fonts/arialbd.ttf";
const ALT = [
  [0, 4, "I gave him my last chip."],
  [4, 8, "Then he got strong."],
  [8, 11, "Not today."],
  [11, 15.2, "Crispy forever."],
];
const yazi = ALT.map(([a, b, t]) => `drawtext=fontfile='${FONT}':text='${t}':fontsize=64:fontcolor=white:borderw=5:bordercolor=black:x=(w-text_w)/2:y=h*0.78:enable='between(t,${a},${b})'`).join(",");
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `${K}/ham-sade.mp4`, "-vf", `scale=1080:1920,setsar=1,${yazi}`, "-c:v", "libx264", "-crf", "20", "-c:a", "aac", `${K}/sonuc-sade.mp4`]);
console.log(`${K}/sonuc-sade.mp4`);
