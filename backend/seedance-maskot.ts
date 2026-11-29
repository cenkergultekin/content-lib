// Mascot videos with Seedance 2.0 reference-to-video: "dance" (the mascot takes over a real dance from a reference video)
// and "gta" (an open-world game trailer intro starring the mascot).
//   npx tsx seedance-maskot.ts dance --key-file <file> --video <ref.mp4> [--res 480p]
//   npx tsx seedance-maskot.ts gta --key-file <file> [--res 480p]
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { fal } from "@fal-ai/client";
import { BACKEND_ROOT } from "./config.mjs";

const { values: a, positionals } = parseArgs({ allowPositionals: true, options: { "key-file": { type: "string" }, video: { type: "string" }, res: { type: "string", default: "480p" }, mascot: { type: "string" } } });
const mode = positionals[0];
if (mode !== "dance" && mode !== "gta") throw new Error("mode: dance | gta");
const key = a["key-file"] ? readFileSync(a["key-file"], "utf8").trim() : process.env.FAL_KEY;
if (!key) throw new Error("no fal key");
fal.config({ credentials: key });
const EP = "bytedance/seedance-2.0/reference-to-video";
const OUT = path.join(BACKEND_ROOT, "ciktilar", "seedance", `${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}-${mode}-${a.res}`);
mkdirSync(OUT, { recursive: true });
const mascotFile = a.mascot ?? path.join(BACKEND_ROOT, "veri", "studio", "mascots", "brand_fa61dc18e30e.png");
const up = (f: string, type: string) => fal.storage.upload(new Blob([readFileSync(f)], { type }));

const MASCOT = "@Image1 is Flash, the fal brand mascot: a chubby pink 3D cartoon falcon with a white belly, big brown eyes, a yellow beak and a black scarf. Keep his look, colors and proportions exactly.";
const PROMPTS = {
  dance: `${MASCOT} Replace the dancer in @Video1 with Flash. Flash performs exactly the same choreography as @Video1, move for move and beat for beat, with the same timing, body rhythm, framing and camera. Same rehearsal studio with a wooden floor and ceiling lights. Full body in every frame, smooth Pixar-quality animation, wings used as arms, confident energetic performance. Upbeat pop beat.`,
  gta: `${MASCOT} A cinematic open-world game trailer intro, sun-drenched Florida coast in pink and orange, starring Flash. Hard cuts, film grain, slow-motion moments.
Shot 1: aerial push-in over a neon coastal city at sunset, palm trees, heat haze, a radio tower silhouette, pink sky.
Shot 2: a dim interview room, Flash sits under a hanging lamp in an orange jumpsuit, an officer's voice off-screen asks "Do you know why you're here?", Flash shrugs: "Bad luck, I guess."
Shot 3: fast montage: Flash driving a pink convertible down a neon highway at night, flamingos on a beach, a speedboat jumping a wave, a crowded beach party.
Shot 4: Flash in sunglasses walks toward camera on a boardwalk as fireworks burst over the marina.
Shot 5: black screen, a bold title in a pink-to-orange sunset gradient with exactly five letters: the lowercase word "fal", a wide space, then the Roman numeral "VI". Nothing else, no other letters.
Retro synth pop soundtrack, ambient city sound.`,
};

const imageUrl = await up(mascotFile, "image/png");
const input: Record<string, unknown> = { prompt: PROMPTS[mode], image_urls: [imageUrl], resolution: a.res, aspect_ratio: "9:16", duration: mode === "gta" ? "12" : "10", generate_audio: true };
if (mode === "dance") {
  if (!a.video) throw new Error("--video <dance reference.mp4> is required");
  input.video_urls = [await up(a.video, "video/mp4")];
}
const t = Date.now();
const r = await fal.subscribe(EP, { input: input as never, logs: false });
const url = (r.data as { video?: { url: string } }).video?.url;
if (!url) throw new Error("Seedance returned no video");
const file = path.join(OUT, "video.mp4");
const res = await fetch(url);
const { writeFileSync } = await import("node:fs");
writeFileSync(file, Buffer.from(await res.arrayBuffer()));
appendFileSync(path.join(BACKEND_ROOT, "ciktilar", "seedance", "log.jsonl"), JSON.stringify({ at: new Date().toISOString(), mode, res: a.res, secs: Math.round((Date.now() - t) / 1000), file }) + "\n");
console.log(`done ${file} in ${Math.round((Date.now() - t) / 1000)} s`);
