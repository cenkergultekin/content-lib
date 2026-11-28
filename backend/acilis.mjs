// node acilis.mjs [model ...]  ->  kedi hikayesinin 15 sn açılışını karakter görsellerinden (ara sahne görseli yok) Omni 1.2 ve Grok 1.5 ile üretir.
// Modeller sırayla çalışır, her birinin harcaması bakiyeden ayrı ölçülür. Çıktı ciktilar/deneme/kedi-acilis/<model>.mp4
import "./config.mjs";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const h = { Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" };
const KLASOR = "ciktilar/deneme/kedi-acilis";
mkdirSync(KLASOR, { recursive: true });

const ref = (ad) =>
  `data:image/jpeg;base64,${execFileSync("ffmpeg", ["-v", "error", "-i", `ciktilar/karakter/seedream-${ad}.png`, "-vf", "scale=-2:1024", "-f", "image2", "-c:v", "mjpeg", "-q:v", "3", "pipe:1"]).toString("base64")}`;
const refler = [ref("turuncu-kedi"), ref("beyaz-kedi")];

// Senaryonun kanca + baskı vuruşları (0-15 sn), üç çekim, sert kesmelerle.
const hikaye = (A, B) => `A 15-second vertical Pixar-quality 3D animated story opening, three shots with hard cuts, no humans, no dialogue lip movement.
Characters: ${A} is a small fluffy orange tabby kitten with big amber eyes; ${B} is a small fluffy white kitten with big blue eyes and a pink nose. Both stand upright and wear the exact same black t-shirt with a small white "fal" logo and black cap embroidered "gpu poor." in every shot.
Shot 1 (0-5s): snowy night street, wide shot. ${B} presses her nose against a frosted window of a warm house; inside, a rabbit and a raccoon in sweaters watch TV beside a glowing Christmas tree. ${A} stands next to her in the snow, shivering. Slow push-in toward the glass.
Shot 2 (5-10s): hard cut, close-up on the cobblestone pavement beside a lamp post, snow falling. ${B} sits on a flattened cardboard box and starts to cry, tears on her cheeks. ${A} hugs her, wipes her tear with his paw, then points back toward the bright window and nods.
Shot 3 (10-15s): hard cut, inside a cold, cracked empty room lit by blue moonlight. ${B} sleeps curled on a thin mattress; ${A} gently pulls a grey blanket over her, then tiptoes to the door and looks back at her one more time.
Sound: soft wind and snow, muffled warm TV laughter behind glass, a small sob, gentle melancholic piano.`;

const MODELLER = {
  "omni-1-2": ["google/gemini-omni-flash/v1.2/reference-to-video", { prompt: `Image 1 is the orange kitten, Image 2 is the white kitten. ${hikaye("the orange kitten (Image 1)", "the white kitten (Image 2)")}`, image_urls: refler, duration: 15, resolution: "720p", aspect_ratio: "9:16" }],
  "grok-1-5": ["xai/grok-imagine-video/v1.5/reference-to-video", { prompt: hikaye("the orange kitten <IMAGE_0>", "the white kitten <IMAGE_1>"), reference_image_urls: refler, duration: 15, resolution: "720p", aspect_ratio: "9:16", generate_audio: true }],
  "pixverse-c1": ["fal-ai/pixverse/c1/reference-to-video", { prompt: hikaye("the orange kitten @turuncu", "the white kitten @beyaz"), image_references: [{ ref_name: "turuncu", image_url: refler[0] }, { ref_name: "beyaz", image_url: refler[1] }], duration: 15, resolution: "720p", aspect_ratio: "9:16", generate_audio_switch: true }],
  "h3": ["minimax/h3/reference-to-video", { prompt: hikaye("the orange kitten (Image 1)", "the white kitten (Image 2)"), reference_image_urls: refler, duration: 15, resolution: "768P", aspect_ratio: "9:16", prompt_expansion_mode: "disabled" }],
};
const secim = process.argv.slice(2);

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

for (const [ad, [ep, input]] of Object.entries(MODELLER).filter(([a]) => !secim.length || secim.includes(a))) {
  const once = await bakiye();
  const t = Date.now();
  try {
    const r = await calis(ep, input);
    const url = r.video?.url;
    if (!url) throw new Error(JSON.stringify(r));
    writeFileSync(`${KLASOR}/${ad}.mp4`, Buffer.from(await (await fetch(url)).arrayBuffer()));
    await new Promise((r) => setTimeout(r, 30000));
    const sonra = await bakiye();
    console.log(`${ad}  ${((Date.now() - t) / 1000).toFixed(0)} sn  harcama $${(once - sonra).toFixed(2)}  bakiye ${sonra}`);
  } catch (e) {
    console.log(`${ad} HATA ${e.message.slice(0, 400)}`);
  }
}
