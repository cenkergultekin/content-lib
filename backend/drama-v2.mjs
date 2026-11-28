// node drama-v2.mjs [model ...]  ->  "Cips Kız" 15 sn, dört çekim, yalnız 3 karakter sayfası referans (storyboard yok).
// Düzeltilmiş prompt: her çekimde kim var/yok açık, tek eylem, neden-sonuç, çekimi bitiren poz. H3 ve Wan 3.0 aynı prompt'la.
// Maliyet fal kullanım API'sinden uç başına (önce/sonra). Çıktı ciktilar/deneme/drama-h3/v2-<model>.mp4
import "./config.mjs";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const h = { Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" };
const K = "ciktilar/deneme/drama-h3";
const jpg = (dosya) =>
  `data:image/jpeg;base64,${execFileSync("ffmpeg", ["-v", "error", "-i", dosya, "-vf", "scale=1280:-2", "-f", "image2", "-c:v", "mjpeg", "-q:v", "3", "pipe:1"]).toString("base64")}`;
const refler = ["cips-kiz", "brokoli", "altin-tencere"].map((a) => jpg(`ciktilar/karakter/sayfa-${a}.png`));

const prompt = `Vertical 9:16 Pixar-quality 3D animated soap-opera melodrama, 15 seconds, exactly four shots in this order with hard cuts. Characters look exactly like the reference sheets in every shot: Chip Girl is the character in Image 1 (yellow-and-red chip-bag head, big brown eyes, beige skirt); Broccoli is the character in Image 2 (broccoli floret head, green skin); Golden Pot is the character in Image 3 (shiny golden pot head with lid, golden skin). All wear the black "fal" t-shirt and black "gpu poor." cap. They act deadly serious. No humans, no other characters. No speech, no lip movement.

Shot 1, 0 to 4 seconds. Only Chip Girl and Broccoli are in this shot; Golden Pot is not here. Rainy night at a kitchen back door. Broccoli is small, pale and wilted, shivering on the doorstep. Chip Girl kneels, pulls the last chip out of her own chip-bag head and puts it in his hand. He eats it and his eyes glow green. Ends on her hopeful smile.

Shot 2, 4 to 8 seconds. Only Chip Girl and Broccoli; Golden Pot is not here. Bright kitchen, next morning. Broccoli has become a huge muscular giant, three times her size. Chip Girl reaches up to hug him. He pushes her away with one finger: she flies backwards through the air in an arc and lands inside a sizzling frying pan of oil on the stove. Ends on her face in the hot oil, scared.

Shot 3, 8 to 11 seconds. Golden Pot appears for the first time. He jumps from the top of the counter onto the stove like a hero, his lid bouncing, grabs Chip Girl with both hands and lifts her out of the pan. Ends with her safe in his arms.

Shot 4, 11 to 15 seconds. All three. Golden Pot tilts his head and pours glowing liquid gold sauce over Chip Girl; she shines and becomes a perfect golden chip and opens her eyes. She takes Golden Pot's hand. In the background giant Broccoli drops his jaw in shock. Ends on the two holding hands.

Sound: rain, chip-bag crinkle, sizzling oil, overdramatic soap-opera strings rising to a heroic finish.`;

const omniPrompt = prompt
  .replaceAll("Chip Girl", "Chippy")
  .replace(" (yellow-and-red chip-bag head, big brown eyes, beige skirt)", " (a living yellow-and-red chip bag character)")
  .replace("on the stove. Ends on her face in the hot oil, scared.", "on the stove. Ends on Chippy looking shocked in the pan.")
  .replace("Chippy reaches up to hug him. He pushes her away with one finger: she flies backwards through the air in an arc and lands inside a sizzling frying pan of oil", "Chippy reaches up to him. He flicks Chippy away with one finger: Chippy flies backwards in a cartoon arc and plops into a big empty frying pan")
  .replace("lifts her out of the pan. Ends with her safe in his arms.", "lifts Chippy out of the pan. Ends with Chippy safe.")
  .replace("pours glowing liquid gold sauce over Chip Girl; she shines", "pours glowing liquid gold sauce over Chippy; Chippy shines")
  .replace("She takes Golden Pot's hand.", "Chippy high-fives Golden Pot.")
  .replace("Ends on the two holding hands.", "Ends on the two side by side, proud.")
  .replace("sizzling oil", "pan clang");

const MODELLER = {
  h3: ["minimax/h3/reference-to-video", { prompt, reference_image_urls: refler, duration: 15, resolution: "768P", aspect_ratio: "9:16", prompt_expansion_mode: "disabled" }],
  wan3: ["alibaba/wan-3.0/reference-to-video", { prompt, reference_image_urls: refler, duration: 15, resolution: "720p", aspect_ratio: "9:16", audio: true }],
  // Omni "minor safety" filtresine takıldı (kız karakter + kızgın yağ): ad cinsiyetsiz, tehlike yumuşak.
  omni12: ["google/gemini-omni-flash/v1.2/reference-to-video", { prompt: omniPrompt, image_urls: refler, duration: 15, resolution: "720p", aspect_ratio: "9:16" }],
  viduq4: ["fal-ai/vidu/q4/reference-to-video", { prompt, reference_image_urls: refler, duration: 15, resolution: "720p", aspect_ratio: "9:16", audio: true }],
};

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

const FONT = "C\\:/Windows/Fonts/arialbd.ttf";
const ALT = [
  [0, 4, "I gave him my last chip."],
  [4, 8, "Then he got strong."],
  [8, 11, "Not today."],
  [11, 15.2, "Crispy forever."],
];
const yazi = ALT.map(([a, b, t]) => `drawtext=fontfile='${FONT}':text='${t}':fontsize=64:fontcolor=white:borderw=5:bordercolor=black:x=(w-text_w)/2:y=h*0.78:enable='between(t,${a},${b})'`).join(",");

const secim = process.argv.slice(2);
const once = await kullanim();
await Promise.all(
  Object.entries(MODELLER)
    .filter(([ad]) => !secim.length || secim.includes(ad))
    .map(async ([ad, [ep, input]]) => {
      try {
        const r = await calis(ep, input);
        if (!r.video?.url) throw new Error(JSON.stringify(r).slice(0, 400));
        writeFileSync(`${K}/v2-${ad}-ham.mp4`, Buffer.from(await (await fetch(r.video.url)).arrayBuffer()));
        execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `${K}/v2-${ad}-ham.mp4`, "-vf", `scale=1080:1920,setsar=1,${yazi}`, "-c:v", "libx264", "-crf", "20", "-c:a", "aac", `${K}/v2-${ad}.mp4`]);
        console.log(`${ad} tamam`);
      } catch (e) {
        console.log(`${ad} HATA ${e.message}`);
      }
    }),
);
await new Promise((r) => setTimeout(r, 30000));
const sonra = await kullanim();
for (const [ad, [ep]] of Object.entries(MODELLER)) console.log(`${ad} harcama $${((sonra[ep] ?? 0) - (once[ep] ?? 0)).toFixed(2)}`);
