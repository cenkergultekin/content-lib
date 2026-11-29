// Code-rendered satisfying videos (cutting, press): an LLM writes a Python scene (numpy + PIL only), we render it to MP4
// with ffmpeg and synthesize the ASMR sound from the scene's events. Every LLM call is logged with its cost.
//   npx tsx asmr-kod.ts "watermelon vs 1000 cuts" [--model haiku|sonnet] [--sec 12]
import { execFileSync, spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { BACKEND_ROOT } from "./config.mjs";
import { yazDetay } from "./lib/llm";

const MODELS = { haiku: "anthropic/claude-haiku-5.5", sonnet: "anthropic/claude-sonnet-5.5", opus: "anthropic/claude-opus-5.5" } as const;
const { values: a, positionals } = parseArgs({ allowPositionals: true, options: { model: { type: "string", default: "haiku" }, sec: { type: "string", default: "12" }, out: { type: "string" } } });
const idea = positionals.join(" ").trim();
if (!idea) throw new Error('usage: npx tsx asmr-kod.ts "<idea>" [--model haiku|sonnet] [--sec 12]');
const model = MODELS[a.model as keyof typeof MODELS] ?? a.model!;
const SEC = Math.min(20, Math.max(5, Number(a.sec) || 12));
const W = 720, H = 1280, FPS = 30;
const FONT = ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf"].find(existsSync) ?? "";
const slug = idea.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
const DIR = a.out ?? path.join(BACKEND_ROOT, "ciktilar", "asmr", `${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}-${a.model}-${slug}`);
const COST_LOG = path.join(BACKEND_ROOT, "ciktilar", "asmr", "maliyet.jsonl");
mkdirSync(DIR, { recursive: true });

const SYSTEM = `You write one self-contained Python 3 script that renders a viral "oddly satisfying" short video frame by frame.
Formats you know: "X vs 1000 cuts" (an object is sliced in escalating rounds, e.g. 1, 10, 100, 1000, 10000 cuts, a big counter shows the round,
each round the object is whole again, then sliced with clean parallel or radial cuts and the pieces part slightly), and hydraulic press
(a heavy steel press plate comes down and squashes an object flat, it bulges and bursts with juice or particles).
Hard rules:
- Only numpy and PIL (Image, ImageDraw, ImageFilter, ImageFont). No other imports besides math, random, sys, json.
- Constants: W=${W}, H=${H}, FPS=${FPS}, DURATION=${SEC}. Total frames = FPS*DURATION.
- For every frame write raw RGB24 bytes (exactly W*H*3) to sys.stdout.buffer. Nothing else to stdout.
- Report sound events on stderr, one JSON object per line: {"t": seconds, "kind": "cut"|"thud"|"squish"|"pop"}. A cut every time a knife line passes,
  but at most 40 events per second (group fast cuts).
- Look: clean studio look, soft vertical gradient background, the object large and centered, soft drop shadow, rich believable colors with
  highlights and an inner texture (flesh, seeds, rind, layers). Smooth edges: soft-edged numpy masks (np.clip of a distance field) at 1x size.
- Realism and depth (most important): never flat cartoon discs. Treat the object as a 3D solid seen at a 3/4 angle from slightly above.
  Build a height field for it, derive per-pixel normals with np.gradient, light it with one warm key light (Lambert diffuse + Blinn specular
  highlight) plus soft ambient and ambient occlusion near edges and the table. Add subsurface warmth to flesh, wet gloss, fine noise texture.
  Cut faces are flat planes showing the real cross-section (rind layers, flesh gradient, seeds in their true pattern) lit differently from
  the skin. After each round the slices separate along the cut normal and tilt, so the gaps show depth and contact shadows on the table.
  A real table surface with a reflection or contact shadow, shallow depth of field blur on the background.
- Slicing technique (required for cut videos, this is what makes it satisfying): render the whole object once per round into an RGBA
  layer. A cut is a vertical plane at column x_k. After the knife passes cut k, every column right of it shifts right by gap*ease(t)
  (gap grows to about 6 px for 10 cuts, 2 px for 100 cuts, then cuts above ~80 are drawn as a fine stripe pattern over the slab faces).
  Do it with one numpy column remap: src_x = x - offset[x] where offset is a cumulative sum over the cut positions; pixels that land in a
  gap show the cut face: the cross-section color at that height (rind ring outside, flesh gradient, seeds) lit flatter and slightly darker,
  plus a thin dark contact line. Slices also tilt a little away from the center (small per-slab y shift) and cast gaps in the shadow.
  At the end of each round hold the fully separated result for 0.6 s, then cut to a new whole object for the next round.
- The object must be visible in every frame; never leave an empty frame between rounds.
- Motion: ease in and out, a short anticipation before each cut or press, small camera shake on impact. Never static for more than 0.5 s.
- Text: only the counter or a short label, font ImageFont.truetype(r"${FONT}", size), white with a dark outline, near the top.
- Speed budget: under 0.2 s per frame. Work at 1x (W x H), float32. Precompute static layers (background, object texture, shadow) once,
  then per frame only move, mask and composite them (at most about 12 full-frame numpy operations per frame). No per-pixel Python loops.
  When there are thousands of cuts, draw them as a repeating stripe pattern from one numpy formula, not one line at a time.
- Keep the script compact: under 220 lines, no comments, no docstrings.
Reply with the Python code only, in one \`\`\`python block.`;

type Call = { metin: string; model: string; kullanim: { prompt_tokens?: number; completion_tokens?: number; cost?: number } };
let spent = 0;
async function ask(user: string, step: string): Promise<string> {
  const opts = (m: string) => ({ model: m, effort: m.includes("haiku") ? "off" : "low", maxTokens: m.includes("haiku") ? 14000 : 32000 });
  // Opus falls back to Sonnet on any error (Cenker, 2026-11-29).
  const r: Call = await yazDetay(SYSTEM, user, opts(model)).catch((e) => {
    if (!model.includes("opus")) throw e;
    console.log("opus failed, falling back to sonnet:", (e as Error).message.slice(0, 120));
    return yazDetay(SYSTEM, user, opts(MODELS.sonnet));
  });
  const usd = r.kullanim.cost ?? 0;
  spent += usd;
  appendFileSync(COST_LOG, JSON.stringify({ at: new Date().toISOString(), idea, model: r.model, step, in: r.kullanim.prompt_tokens, out: r.kullanim.completion_tokens, usd }) + "\n");
  console.log(`${step}: ${model} ${r.kullanim.prompt_tokens}+${r.kullanim.completion_tokens} tok $${usd.toFixed(4)}`);
  const m = r.metin.match(/```python\s*([\s\S]*?)(```|$)/);
  if (!r.metin.trim()) throw new Error("The model returned no code.");
  return (m ? m[1] : r.metin).trim();
}

function render(script: string, mp4: string): Promise<{ events: { t: number; kind: string }[] }> {
  return new Promise((resolve, reject) => {
    const py = spawn("python", ["-I", script], { stdio: ["ignore", "pipe", "pipe"] });
    const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-r", String(FPS), "-i", "-",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", mp4], { stdio: ["pipe", "ignore", "pipe"] });
    py.stdout.pipe(ff.stdin);
    let err = "", fferr = "", bytes = 0;
    py.stdout.on("data", (d: Buffer) => { bytes += d.length; });
    py.stderr.on("data", (d) => { err += d; });
    ff.stderr.on("data", (d) => { fferr += d; });
    const timer = setTimeout(() => { py.kill(); reject(new Error("Render took longer than 180 s.")); }, 180_000);
    py.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) { ff.stdin.end(); return reject(new Error(err.split("\n").filter((l) => !l.startsWith("{")).slice(-12).join("\n"))); }
      ff.on("close", (c) => {
        if (c !== 0) return reject(new Error("ffmpeg: " + fferr.slice(-400)));
        const frames = Math.floor(bytes / (W * H * 3));
        if (frames < FPS * SEC * 0.9) return reject(new Error(`The script wrote ${frames} frames, expected ${FPS * SEC}. ${err.split("\n").filter((l) => !l.startsWith("{")).slice(-6).join(" ")}`));
        const events = err.split("\n").flatMap((l) => { try { const j = JSON.parse(l); return typeof j.t === "number" ? [j] : []; } catch { return []; } });
        resolve({ events });
      });
    });
  });
}

// Sound: filtered noise bursts per event (cut = crisp slice, thud = low hit, squish/pop = wet crunch). 48 kHz mono 16-bit.
function soundtrack(events: { t: number; kind: string }[], wav: string) {
  const SR = 48000, n = SR * SEC, buf = new Float32Array(n);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (const e of events) {
    const at = Math.floor(e.t * SR);
    const len = e.kind === "thud" ? 0.35 : e.kind === "cut" ? 0.06 : 0.22;
    let lp = 0;
    for (let i = 0; i < len * SR && at + i < n; i++) {
      const x = i / SR, env = Math.exp(-x / (len / 4));
      const noise = rnd();
      lp += (noise - lp) * (e.kind === "cut" ? 0.9 : e.kind === "thud" ? 0.04 : 0.25);
      const tone = e.kind === "thud" ? Math.sin(2 * Math.PI * (70 - 30 * x) * x) * 0.9 : 0;
      buf[at + i] += (lp * (e.kind === "cut" ? 0.35 : 0.6) + tone) * env;
    }
  }
  let peak = 0; for (const v of buf) peak = Math.max(peak, Math.abs(v));
  const out = Buffer.alloc(44 + n * 2);
  out.write("RIFF", 0); out.writeUInt32LE(36 + n * 2, 4); out.write("WAVEfmt ", 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22);
  out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write("data", 36); out.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) out.writeInt16LE(Math.round((buf[i] / (peak || 1)) * 0.8 * 32767), 44 + i * 2);
  writeFileSync(wav, out);
}

const script = path.join(DIR, "scene.py"), silent = path.join(DIR, "silent.mp4"), wav = path.join(DIR, "sound.wav"), final = path.join(DIR, "asmr.mp4");
let code = await ask(`Idea: ${idea}`, "write");
writeFileSync(script, code);
let res: { events: { t: number; kind: string }[] } | null = null;
for (let attempt = 0; attempt < 2 && !res; attempt++) {
  const started = Date.now();
  try { res = await render(script, silent); console.log(`render ${((Date.now() - started) / 1000).toFixed(1)} s, ${res.events.length} sound events`); }
  catch (e) {
    console.log("render failed:", (e as Error).message.slice(0, 300));
    if (attempt === 1) throw e;
    code = await ask(`Idea: ${idea}\n\nYour previous script failed with this error, fix it and return the whole script:\n${(e as Error).message.slice(0, 1500)}\n\n\`\`\`python\n${code}\n\`\`\``, "repair");
    writeFileSync(script, code);
  }
}
soundtrack(res!.events, wav);
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", silent, "-i", wav, "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", final]);
writeFileSync(path.join(DIR, "plan.json"), JSON.stringify({ idea, model, seconds: SEC, usd: +spent.toFixed(4), events: res!.events.length }, null, 2));
console.log(`done ${final}\ncost $${spent.toFixed(4)}`);
void readFileSync;
