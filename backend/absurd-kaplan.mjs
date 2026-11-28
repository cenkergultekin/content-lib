// node absurd-kaplan.mjs [maskot|video]  ->  absurd sürreal: mor kaplan maskotu MacBook eker (para eken köpek kalıbı, 10 sn, yazısız).
// Maskot seedream 5.5 ile bir kez (ciktilar/karakter/maskot-mor-kaplan.png), video H3 reference-to-video, maskot görseli referans.
// Maliyet fal kullanım API'sinden. Çıktı ciktilar/deneme/absurd-kaplan/h3.mp4
import "./config.mjs";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const h = { Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" };
const K = "ciktilar/deneme/absurd-kaplan";
const MASKOT = "ciktilar/karakter/maskot-mor-kaplan.png";
mkdirSync(K, { recursive: true });

const kullanim = async () => {
  const r = await fetch(`https://api.fal.ai/v1/models/usage?start=${new Date().toISOString().slice(0, 10)}T00:00:00Z&expand=time_series&timeframe=day`, { headers: h }).then((r) => r.json());
  return Object.fromEntries((r.time_series?.[0]?.results ?? []).map((x) => [x.endpoint_id, x.cost_total]));
};
async function calis(ep, input) {
  const q = await fetch(`https://queue.fal.run/${ep}`, { method: "POST", headers: h, body: JSON.stringify(input) }).then((r) => r.json());
  if (!q.status_url) throw new Error(JSON.stringify(q).slice(0, 400));
  for (;;) {
    await new Promise((r) => setTimeout(r, 3000));
    const s = await fetch(q.status_url, { headers: h }).then((r) => r.json());
    if (s.status === "COMPLETED") break;
    if (s.status === "FAILED" || s.error) throw new Error(JSON.stringify(s).slice(0, 400));
  }
  return fetch(q.response_url, { headers: h }).then((r) => r.json());
}

const adim = process.argv[2] ?? "hepsi";
const once = await kullanim();

if ((adim === "maskot" || adim === "hepsi") && !existsSync(MASKOT)) {
  const r = await calis("bytedance/seedream/v5.5/text-to-image", {
    image_size: "portrait_4_3",
    prompt: `Photorealistic young tiger with natural vivid purple fur and black stripes, fluffy and slightly chubby, big expressive amber eyes, standing upright on its hind legs like a person, wearing a fitted black t-shirt with a small white lowercase "fal" logo on the chest and a black baseball cap embroidered "gpu poor." in white thread. Full body, facing camera, neutral light grey studio background, soft natural light, real fur texture, hyperrealistic wildlife photography look, not a cartoon, no other text, no other logos.`,
  });
  writeFileSync(MASKOT, Buffer.from(await (await fetch(r.images[0].url)).arrayBuffer()));
  console.log("maskot tamam");
}

if (adim === "video" || adim === "hepsi") {
  const ref = `data:image/jpeg;base64,${execFileSync("ffmpeg", ["-v", "error", "-i", MASKOT, "-vf", "scale=-2:1280", "-f", "image2", "-c:v", "mjpeg", "-q:v", "3", "pipe:1"]).toString("base64")}`;
  const prompt = `Vertical 9:16 hyperrealistic AI video, 10 seconds, looks like real footage, no text, no captions, no speech. The purple tiger in Image 1 is the only character, identical in every shot: photorealistic young tiger with vivid purple fur and black stripes, standing upright on its hind legs, black "fal" t-shirt and black "gpu poor." cap.

Shot 1, 0 to 5 seconds. Golden-hour farm field. Neat rows of silver MacBook laptops grow out of the dark soil like crops, half buried, lids open like leaves. The purple tiger walks between the rows holding a woven basket and seriously sows small silver laptop seeds into the soil with one paw. Slow push-in from wide to medium.

Shot 2, 5 to 7 seconds. Close-up: the tiger tips a watering can over a row of MacBooks; the water turns into a thick white cloud of mist that rises and fills the whole frame, hiding the cut.

Shot 3, 7 to 10 seconds. The cloud clears: high above pink sunset clouds, the purple tiger lies back relaxed on a huge pile of open silver MacBooks, wearing sunglasses, paws behind its head, more laptops floating slowly around it. Camera slowly pulls back to reveal the giant pile. Ends on this wide shot.

Sound: soft wind over the field, laptop startup chimes as seeds drop, water splash, airy whoosh of the cloud, calm dreamy music in the sky.`;
  const r = await calis("minimax/h3/reference-to-video", { prompt, reference_image_urls: [ref], duration: 10, resolution: "768P", aspect_ratio: "9:16", prompt_expansion_mode: "disabled" });
  if (!r.video?.url) throw new Error(JSON.stringify(r).slice(0, 400));
  writeFileSync(`${K}/h3.mp4`, Buffer.from(await (await fetch(r.video.url)).arrayBuffer()));
  console.log("video tamam");
}

await new Promise((r) => setTimeout(r, 30000));
const sonra = await kullanim();
const fark = Object.keys(sonra).map((k) => [k, (sonra[k] ?? 0) - (once[k] ?? 0)]).filter(([, v]) => v > 0.001);
for (const [k, v] of fark) console.log(`${k} $${v.toFixed(2)}`);
