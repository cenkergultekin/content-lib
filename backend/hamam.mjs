// node hamam.mjs [karakter|video]  ->  hamam böceği topic'i. Kalıp iki viral örnekten: gerçekçi minik böcekler insan eşyasıyla
// giydirilmiş (kibrit kutusu düğünü, IG DdB_ZtjMJeB 1M, medyanın 160 katı) ve mutfak baskını hikayesi (TikTok 7702704272621800710, 1,8M).
// Karakter seedream 5.5 (ciktilar/karakter/hamam-rocky.png), video Omni Flash 1.2 reference 15 sn (yoğun hareket + tutarlılık).
// Maliyet fal kullanım API'sinden. Çıktı ciktilar/deneme/hamam/omni.mp4
import "./config.mjs";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const h = { Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" };
const K = "ciktilar/deneme/hamam";
const KARAKTER = "ciktilar/karakter/hamam-rocky.png";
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

if ((adim === "karakter" || adim === "hepsi") && !existsSync(KARAKTER)) {
  const r = await calis("bytedance/seedream/v5.5/text-to-image", {
    image_size: "portrait_4_3",
    prompt: `Macro photograph of a real brown cockroach named Rocky standing upright on its two hind legs like a tiny person, glossy reddish-brown shell, long curved antennae poking out from under a tiny black baseball cap embroidered "gpu poor." in white thread, wearing a tiny fitted black t-shirt with a small white lowercase "fal" logo on the chest, four free legs posed like arms, confident serious expression in its posture. Full body, on a wooden kitchen floor plank, shallow depth of field, warm night kitchen light, hyperrealistic macro photography, real insect texture, not a cartoon, no other text, no other logos.`,
  });
  writeFileSync(KARAKTER, Buffer.from(await (await fetch(r.images[0].url)).arrayBuffer()));
  console.log("karakter tamam");
}

if (adim === "video" || adim === "hepsi") {
  const ref = `data:image/jpeg;base64,${execFileSync("ffmpeg", ["-v", "error", "-i", KARAKTER, "-vf", "scale=-2:1280", "-f", "image2", "-c:v", "mjpeg", "-q:v", "3", "pipe:1"]).toString("base64")}`;
  const prompt = `Vertical 9:16 hyperrealistic macro footage, 15 seconds, exactly four shots in this order with hard cuts. Rocky is the cockroach in Image 1, identical in every shot: a real glossy brown cockroach that stands upright on two hind legs, tiny black "gpu poor." cap, tiny black "fal" t-shirt. Other cockroaches are real brown cockroaches without clothes. No humans anywhere, no human hands, no faces. No speech, no lip movement.

Shot 1, 0 to 3 seconds. Under the fridge at night, a cozy hideout made of a matchbox and bottle caps. Rocky straps a red bottle-cap helmet on and a paperclip on his back. Three plain cockroaches of his crew watch him. Ends on Rocky turning toward the bright gap under the fridge.

Shot 2, 3 to 7 seconds. Low macro tracking shot across giant kitchen floor tiles. Rocky sprints upright toward one golden potato chip lying alone in the middle of the floor, under the glow of the open fridge light. He grabs the chip and lifts it over his head with two legs.

Shot 3, 7 to 11 seconds. A huge pink house slipper slams down from above toward him. Rocky dives and rolls sideways holding the chip, the slipper hits the tile right next to him with a loud thud and a puff of crumbs, missing him. Ends on Rocky running back under the fridge.

Shot 4, 11 to 15 seconds. Back in the matchbox hideout, Rocky places the chip on a matchbox table like a trophy. His crew of cockroaches jumps around him and they all start a tiny victory dance in a circle. Ends on Rocky raising one leg in triumph.

Sound: fridge hum, tiny skittering legs, chip crinkle, a loud slipper thud, then upbeat playful Latin music for the dance.`;
  const r = await calis("google/gemini-omni-flash/v1.2/reference-to-video", { prompt, image_urls: [ref], duration: 15, resolution: "720p", aspect_ratio: "9:16" });
  if (!r.video?.url) throw new Error(JSON.stringify(r).slice(0, 400));
  writeFileSync(`${K}/omni-ham.mp4`, Buffer.from(await (await fetch(r.video.url)).arrayBuffer()));
  const FONT = "C\\:/Windows/Fonts/arialbd.ttf";
  const ALT = [
    [0, 3, "Night shift."],
    [3, 7, "One chip."],
    [7, 11, "Not today, slipper."],
    [11, 15.2, "Feast tonight."],
  ];
  const yazi = ALT.map(([a, b, t]) => `drawtext=fontfile='${FONT}':text='${t}':fontsize=64:fontcolor=white:borderw=5:bordercolor=black:x=(w-text_w)/2:y=h*0.78:enable='between(t,${a},${b})'`).join(",");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `${K}/omni-ham.mp4`, "-vf", `scale=1080:1920,setsar=1,${yazi}`, "-c:v", "libx264", "-crf", "20", "-c:a", "aac", `${K}/omni.mp4`]);
  console.log("video tamam");
}

await new Promise((r) => setTimeout(r, 30000));
const sonra = await kullanim();
for (const k of Object.keys(sonra)) {
  const v = (sonra[k] ?? 0) - (once[k] ?? 0);
  if (v > 0.001) console.log(`${k} $${v.toFixed(2)}`);
}
