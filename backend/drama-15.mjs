// node drama-15.mjs  ->  "Cips Kız ve Sonsuz Kızartma" 15 sn tek H3 çağrısı. Referans: 8 storyboard paneli (Image 1-8; H3 en çok 9 görsel alır,
// karakterler panellerde var; drama-kare.mjs çıktısından kesilmiş tek kareler). Her çekim kendi paneline bağlanır; hızlı kesme (~1,9 sn/çekim).
// Çıktı ciktilar/deneme/drama-h3/sonuc-15.mp4
import "./config.mjs";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const h = { Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" };
const K = "ciktilar/deneme/drama-h3";
const jpg = (dosya, olcek) =>
  `data:image/jpeg;base64,${execFileSync("ffmpeg", ["-v", "error", "-i", dosya, "-vf", olcek, "-f", "image2", "-c:v", "mjpeg", "-q:v", "3", "pipe:1"]).toString("base64")}`;
const refler = [
  ...Array.from({ length: 8 }, (_, i) => jpg(`${K}/panel-${i + 1}.png`, "scale=-2:1280")),
];

const prompt = `Vertical 9:16 Pixar-quality 3D animated absurd soap-opera melodrama, 15 seconds, eight fast shots with hard cuts, one continuous story. Characters exactly as in the storyboard frames, identical in every shot: Chip Girl (yellow-and-red chip-bag head, beige skirt), Broccoli (broccoli floret head, green skin), Golden Pot (shiny golden pot head with lid, golden skin). All wear the black "fal" t-shirt and black "gpu poor." cap. Each shot matches its storyboard frame in composition, setting and lighting, and brings it to life with motion. Background extras are only kitchen objects with faces (eggs, spoons, forks); no humans. No speech, no lip movement.
Shot 1 (0-1.8s), as Image 1: Chip Girl rips open her chip-bag head, chips rain into a boiling soup pot.
Shot 2 (1.8-3.6s), as Image 2: rainy kitchen door, wilted Broccoli on the doorstep, she hands him one chip, his eyes glow green.
Shot 3 (3.6-5.4s), as Image 3: Broccoli has grown into a muscular giant, tiny Chip Girl smiles up at him.
Shot 4 (5.4-7.4s), as Image 1: Broccoli flicks her toward a sizzling frying pan, she flies; Golden Pot gasps behind the pepper grinder.
Shot 5 (7.4-9.2s), as Image 2: half-fried Chip Girl cries on the counter while Broccoli marries the egg bride under a spaghetti arch.
Shot 6 (9.2-11s), as Image 3: Golden Pot hides behind parsley with a red rose, lid blushing.
Shot 7 (11-13s), as Image 1: Golden Pot knocks over the wedding cake and leaps onto the counter; Broccoli and the egg bride freeze.
Shot 8 (13-15s), as Image 2: Golden Pot pours glowing gold sauce over Chip Girl; she becomes a giant shiny chip and opens her eyes.
Sound: chip-bag crinkle, rain, sizzling oil, wedding bells, cake crash, overdramatic soap-opera strings swelling to a heroic finish.`;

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
writeFileSync(`${K}/ham-15.mp4`, Buffer.from(await (await fetch(r.video.url)).arrayBuffer()));
await new Promise((r) => setTimeout(r, 30000));
console.log(`harcama $${(once - (await bakiye())).toFixed(2)}`);

const FONT = "C\\:/Windows/Fonts/arialbd.ttf";
const ALT = [
  [0, 3.6, "I fed him everything."],
  [3.6, 7.4, "He got strong."],
  [7.4, 9.2, "Goodbye, snack."],
  [9.2, 11, "He loved her first."],
  [11, 13, "Not today."],
  [13, 15.2, "Crispy forever."],
];
const yazi = ALT.map(([a, b, t]) => `drawtext=fontfile='${FONT}':text='${t}':fontsize=64:fontcolor=white:borderw=5:bordercolor=black:x=(w-text_w)/2:y=h*0.78:enable='between(t,${a},${b})'`).join(",");
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `${K}/ham-15.mp4`, "-vf", `scale=1080:1920,setsar=1,${yazi}`, "-c:v", "libx264", "-crf", "20", "-c:a", "aac", `${K}/sonuc-15.mp4`]);
console.log(`${K}/sonuc-15.mp4`);
