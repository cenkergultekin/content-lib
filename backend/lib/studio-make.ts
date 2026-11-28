// Trend Studio generation: idea -> script (prompt agent, one LLM call) -> video (fal: character image + one clip call,
// then free ffmpeg captions). Mirrors uret-plan.ts as a server job. Paid steps only run when a person clicks them.
// STUDIO_FAKE_FAL=1 skips every paid call (canned script, local test video) for trying the flow without spending.
import { existsSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { BACKEND_ROOT } from "../config.mjs";
import { writePrompts, sablondanTemplate, loadBrand, estimateLlmUsd, buildRequest,
  type Brand as AgentBrand, type BrandStyle, type PromptPackage, type Topic } from "./prompt-agent";
import { coz } from "./beyinler";
import { sablon } from "./sablonlar";
import { calis, indir, refUri, klipGirdisi } from "./klip";
import { altyaziBas, type Satir } from "./kurgu";
import { yazDetay, jsonAl } from "./llm";
import type { Brand } from "./studio";

export const FAKE = process.env.STUDIO_FAKE_FAL === "1";
export const STUDIO_MODEL = process.env.STUDIO_AGENT_MODEL || "anthropic/claude-haiku-5.5";
export const OUT_DIR = path.join(BACKEND_ROOT, "ciktilar", "studio");

const ANIMAL_NAME: Record<string, string> = { falcon: "Flash", fox: "Foxy", penguin: "Pip", cat: "Mochi", octopus: "Ollie", panda: "Bao", cheetah: "Dash" };
export const mascotName = (b: Brand) => (b.mascot.kind === "animal" ? `${ANIMAL_NAME[b.mascot.animal] ?? "Buddy"} the ${b.mascot.animal}` : b.mascot.kind === "own" ? `${b.name}'s character` : "");
const STYLE_MAP: Record<string, BrandStyle> = { prop: "prop", punch: "punchline", meta: "meta", mascot: "mascot" };

// Studio brand -> prompt-agent brand. fal keeps its hand-written props and facts from prompt-agent/brands/fal.json.
export function agentBrand(b: Brand): AgentBrand {
  let base: Partial<AgentBrand> = {};
  if (b.name.trim().toLowerCase() === "fal") try { base = loadBrand("fal"); } catch { /* optional */ }
  const mascotOn = b.styles.mascot && b.mascot.kind !== "none";
  const look = b.mascot.kind === "animal"
    ? `${mascotName(b)}: a small, chubby ${b.mascot.animal} character in soft Pixar-style 3D animation, main body color ${b.colors[0]}, belly ${b.colors[1]}, a small ${b.colors[2]} scarf, big round friendly eyes${b.mascot.desc ? ", " + b.mascot.desc : ""}.`
    : b.mascot.desc || `${b.name}'s own brand character`;
  return {
    ...base,
    name: b.name,
    description: base.description ?? `${b.name}, a brand promoting itself inside viral short videos.`,
    tone: b.tones.length ? b.tones.join(", ").toLowerCase() : base.tone,
    styles: Object.entries(b.styles).filter(([, on]) => on).map(([k]) => STYLE_MAP[k]).filter((s) => s !== "mascot" || mascotOn),
    meta_facts: base.meta_facts ?? ["this video was made with AI in seconds"],
    avoid: [...(base.avoid ?? []), ...b.never.split(/[,\n]/).map((s) => s.trim()).filter(Boolean)],
    mascot: mascotOn ? { enabled: true, name: mascotName(b), look_locked: look, style_flex: "keep_look", allowed_roles: ["star", "sidekick", "cameo"] } : null,
    disclosure: base.disclosure ?? "Paid partnership label when posted",
  };
}

export function templateFor(id: string) {
  const s = sablon(id);
  if (!s) throw new Error("Unknown format " + id);
  return sablondanTemplate(s);
}

// Free estimate before the person clicks "Write script".
export function writeEstimate(topic: Topic, formatId: string, b: Brand, style: BrandStyle | null) {
  const t = templateFor(formatId);
  const c = coz(t.id);
  const req = buildRequest(topic, t, agentBrand(b), c, style);
  return { llmUsd: estimateLlmUsd(req.system, req.user).usd, model: STUDIO_MODEL };
}

export async function writeScript(topic: Topic, formatId: string, b: Brand, style: BrandStyle | null): Promise<PromptPackage> {
  const t = templateFor(formatId);
  const llm = FAKE ? fakeLlm(topic, t.shots, t.length_s, b) :
    (s: string, u: string) => yazDetay(s, u, { model: STUDIO_MODEL, effort: "low", maxTokens: 8000 });
  const { package: pkg } = await writePrompts(topic, t, agentBrand(b), { brandStyle: style, llm });
  if (!pkg) throw new Error("The script writer returned nothing.");
  return pkg;
}

// ---- video job --------------------------------------------------------------------------------
export type Step = "queued" | "characters" | "clip" | "captions" | "done";
export async function makeVideo(pkg: PromptPackage, dir: string, onStep: (s: Step) => void): Promise<string> {
  mkdirSync(dir, { recursive: true });
  const out = path.join(dir, "video.mp4");
  if (FAKE) return fakeVideo(pkg, dir, out, onStep);
  if (pkg.status !== "ok" || !pkg.clip?.prompt) throw new Error("This script can't be made into a video.");
  onStep("characters");
  const IMG = pkg.route.image_endpoint || "bytedance/seedream/v5.5/text-to-image";
  const refs: string[] = [];
  for (const [i, ch] of pkg.characters.entries()) {
    const file = path.join(dir, `character-${i + 1}.png`);
    if (!existsSync(file)) {
      const r = await calis(IMG, { prompt: ch.sheet_prompt, image_size: "portrait_4_3" });
      await indir(r.images[0].url, file);
    }
    refs.push(refUri(file));
  }
  onStep("clip");
  const r = await calis(pkg.route.video_endpoint, klipGirdisi(pkg.route.video_endpoint, pkg.clip.prompt, refs, pkg.clip.seconds));
  if (!r.video?.url) throw new Error("The video model returned no video.");
  const raw = await indir(r.video.url, path.join(dir, "raw.mp4"));
  onStep("captions");
  altyaziBas(raw, out, captionLines(pkg));
  onStep("done");
  return out;
}
function captionLines(pkg: PromptPackage): Satir[] {
  return (pkg.caption?.lines ?? []).map((l) => {
    const s = pkg.shots.find((x) => x.n === l.shot);
    return [Number(s?.start_s ?? 0), Number(s?.end_s ?? pkg.clip.seconds), l.text];
  });
}

// ---- mascot suggestion (one small LLM call, ~$0.001) ------------------------------------------
export async function suggestMascots(text: string, animals: string[]) {
  let info = text.trim();
  const url = info.match(/^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i) ? (info.startsWith("http") ? info : "https://" + info) : null;
  if (url && !FAKE) {
    try {
      const html = await (await fetch(url, { signal: AbortSignal.timeout(6000), headers: { "user-agent": "Mozilla/5.0" } })).text();
      const title = html.match(/<title[^>]*>([^<]*)/i)?.[1] ?? "";
      const desc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i)?.[1] ?? "";
      const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
      info = `Website ${url}\nTitle: ${title}\nDescription: ${desc}\nText: ${body.slice(0, 2500)}`;
    } catch { info = `Website ${url} (could not be read)`; }
  }
  if (FAKE) {
    const named = animals.find((a) => text.toLowerCase().includes(a));
    const pick = [named ?? "falcon", ...animals.filter((a) => a !== (named ?? "falcon"))].slice(0, 3);
    return { summary: "Test mode: no AI was called.", picks: pick.map((a) => ({ animal: a, why: named === a ? "You mentioned it." : "A friendly animal that fits most brands." })), usd: 0 };
  }
  const res = await yazDetay(
    `You suggest a brand mascot. Pick exactly 3 animals from this list only: ${animals.join(", ")}. If the person names an animal from the list, put it first. Answer JSON only: {"summary":"one sentence on what the brand is","picks":[{"animal":"...","why":"one short sentence linking the animal to the brand"}]}`,
    info, { model: STUDIO_MODEL, effort: "low", maxTokens: 600 });
  const j = jsonAl<{ summary: string; picks: { animal: string; why: string }[] }>(res.metin, "{", "}");
  return { summary: j.summary, picks: (j.picks ?? []).filter((p) => animals.includes(p.animal)).slice(0, 3), usd: res.kullanim.cost ?? null };
}

// ---- test mode helpers --------------------------------------------------------------------------
function fakeLlm(topic: Topic, shots: number, seconds: number, b: Brand) {
  return async () => {
    const per = seconds / shots;
    const json = {
      safety: { tier: topic.tier === "satire_only" ? "satire_only" : "allow", reason: "test mode" },
      fit: { score: 72, why: "Test mode: no AI was called, this is a placeholder script." },
      idea: { title: `${topic.label} (test script)`, logline: "Placeholder script written without AI.", hook: "Wait for it..." },
      characters: [{ name: "Hero", look: "test character", sheet_prompt: "test" }],
      shots: Array.from({ length: shots }, (_, i) => ({ n: i + 1, start_s: i * per, end_s: (i + 1) * per, beat: `Beat ${i + 1}`,
        action: `Shot ${i + 1} about ${topic.label}`, camera: "medium", on_screen_text: "", image_prompt: "test", video_prompt: "test", sound: "", continuity: "" })),
      caption: { pattern: "test", lines: Array.from({ length: shots }, (_, i) => ({ shot: i + 1, text: i === shots - 1 ? `made with ${b.name}` : `${topic.label}`.slice(0, 28) })) },
      sound: { mode: "native-audio", track_hint: "", voiceover: [], sfx: [], mute_model_audio: false },
      brand: { style: "prop", how: `${b.name} appears in the last shot (test).` },
      public_figure: null,
      post_text: `${topic.label}, but make it ${b.name}. #fyp`,
    };
    return { metin: JSON.stringify(json), model: "test-mode", kullanim: { cost: 0 } };
  };
}
function fakeVideo(pkg: PromptPackage, dir: string, out: string, onStep: (s: Step) => void) {
  onStep("clip");
  const raw = path.join(dir, "raw.mp4");
  const secs = Math.max(3, Math.min(8, Math.round(pkg.clip?.seconds || 5)));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `testsrc2=size=720x1280:rate=24:duration=${secs}`,
    "-f", "lavfi", "-i", `sine=frequency=440:duration=${secs}`, "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", raw]);
  onStep("captions");
  altyaziBas(raw, out, captionLines(pkg).map(([a, , t], i, all) => [a * secs / (pkg.clip?.seconds || secs), (all[i + 1]?.[0] ?? secs) * secs / (pkg.clip?.seconds || secs), t]));
  onStep("done");
  return out;
}
