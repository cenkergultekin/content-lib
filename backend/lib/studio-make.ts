// Trend Studio generation: idea -> script (format DNA + optional web research + prompt agent) -> storyboard (optional)
// -> video, through Cenker's production step uret-plan.ts as a child process. Paid steps only run when a person clicks them.
// STUDIO_FAKE_FAL=1 skips every paid call (canned script, local test video) for trying the flow without spending.
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { BACKEND_ROOT } from "../config.mjs";
import { AGENT_EFFORT, AGENT_MODEL, writePrompts, sablondanTemplate, loadBrand, estimateLlmUsd, buildRequest, PlanValidationError,
  type AudioMode, type Brand as AgentBrand, type BrandStyle, type Dialogue, type MascotMode, type PromptPackage, type RunOptions, type Template, type Topic } from "./prompt-agent";
import { sablonSesi } from "./sablon-ses";
import { formatDna, researchStory, type StoryResearch } from "./ajan-baglam";
import { analizler } from "./cozumle";
import { FLUX_VIDEO, calis, indir } from "./klip";
import { coz } from "./beyinler";
import { sablon } from "./sablonlar";
import { altyaziBas, type Satir } from "./kurgu";
import { yazDetay, jsonAl } from "./llm";
import type { Brand } from "./studio";
import { mascotImage } from "./mascot";

export const FAKE = process.env.STUDIO_FAKE_FAL === "1";
// Senaryoyu içerik ajanıyla aynı model yazar (Sonnet, medium); Studio ayrı ve zayıf bir model kullanmaz.
export const STUDIO_MODEL = process.env.STUDIO_AGENT_MODEL || AGENT_MODEL;
export const OUT_DIR = path.join(BACKEND_ROOT, "ciktilar", "studio");

const ANIMAL_NAME: Record<string, string> = { falcon: "Flash", fox: "Foxy", penguin: "Pip", cat: "Mochi", octopus: "Ollie", panda: "Bao", cheetah: "Dash" };
export const mascotName = (b: Brand) => (b.mascot.kind === "animal" ? `${ANIMAL_NAME[b.mascot.animal] ?? "Buddy"} the ${b.mascot.animal}` : b.mascot.kind === "own" ? `${b.name}'s character` : "");
const STYLE_MAP: Record<string, BrandStyle> = { prop: "prop", punch: "punchline", meta: "meta", mascot: "mascot" };

// Studio brand -> prompt-agent brand. fal keeps its hand-written props and facts from prompt-agent/brands/fal.json.
// The brand mascot only plays in drama and animal story templates (Cenker, 2026-11-29); elsewhere the template's own cast.
export const MASCOT_GROUPS = ["hayvan hikayesi", "karakter dramı"];
export const mascotFits = (formatId: string) => MASCOT_GROUPS.includes(sablon(formatId)?.grup ?? "");
export function agentBrand(b: Brand, mode: MascotMode | null = null, mascotAllowed = true): AgentBrand {
  let base: Partial<AgentBrand> = {};
  if (b.name.trim().toLowerCase() === "fal") try { base = loadBrand("fal"); } catch { /* optional */ }
  const mascotOn = mascotAllowed && b.styles.mascot && b.mascot.kind !== "none";
  const look = b.mascot.kind === "animal"
    ? `${mascotName(b)}: a small, chubby ${b.mascot.animal} character in soft Pixar-style 3D animation, main body color ${b.colors[0]}, belly ${b.colors[1]}, a small ${b.colors[2]} scarf, big round friendly eyes${mascotImage(b) ? "; exactly as in its reference picture" : ""}.`
    : `${mascotName(b)}: ${b.name}'s own mascot character, exactly as in its reference picture (same shape, colors and outfit).`;
  return {
    ...base,
    name: b.name,
    description: base.description ?? `${b.name}, a brand promoting itself inside viral short videos.`,
    tone: b.tones.length ? b.tones.join(", ").toLowerCase() : base.tone,
    styles: Object.entries(b.styles).filter(([, on]) => on).map(([k]) => STYLE_MAP[k]).filter((s) => s !== "mascot" || mascotOn),
    meta_facts: base.meta_facts ?? ["this video was made with AI in seconds"],
    avoid: [...(base.avoid ?? []), ...b.never.split(/[,\n]/).map((s) => s.trim()).filter(Boolean)],
    mascot: mascotOn ? { enabled: true, name: mascotName(b), look_locked: look, style_flex: "keep_look", allowed_roles: ["star", "sidekick", "cameo"],
      personality: b.mascot.card?.personality || undefined, superpower: b.mascot.card?.superpower || undefined, catchphrase: b.mascot.card?.catchphrase || undefined,
      mode, ...(mascotImage(b) ? { reference_images: { [mascotName(b)]: "the brand's mascot picture (ready-made character reference)" } } : {}) } : null,
    disclosure: base.disclosure ?? "Paid partnership label when posted",
  };
}

// Trend Studio videos are one 15-second clip; every format's route accepts 15 s.
export const STUDIO_SHOTS = 3;
export const STUDIO_SECONDS = 15;
export function templateFor(id: string) {
  const s = sablon(id);
  if (!s) throw new Error("Unknown format " + id);
  const t = sablondanTemplate(s);
  // Studio uses three five-second shots; the shared scenario length rules remain in effect.
  return { ...t, shots: STUDIO_SHOTS, length_s: STUDIO_SECONDS, max_parts: 1 };
}

// Script options a person can set before writing (concepts from the content agent, lib/ajan.ts).
export type ScriptBrief = { direction?: string; audio?: AudioMode; model?: "template" | "omni" | "flux"; parts?: number; lines?: Dialogue[]; research?: boolean;
  mascotMode?: MascotMode }; // forces the mascot style in star or commentator mode (mascot-plan v2)
const AUDIO: AudioMode[] = ["auto", "dialogue", "captions", "silent"];
export function cleanBrief(raw: unknown): ScriptBrief {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const lines = Array.isArray(r.lines) ? r.lines.slice(0, 20).map((l) => ({ speaker: str((l as Dialogue)?.speaker, 80), line: str((l as Dialogue)?.line, 240) }))
    .filter((l) => l.speaker && l.line) : [];
  return {
    direction: str(r.direction, 2000) || undefined,
    audio: AUDIO.includes(r.audio as AudioMode) ? (r.audio as AudioMode) : "auto",
    model: r.model === "omni" || r.model === "flux" ? r.model : "template",
    parts: Number.isInteger(r.parts) && (r.parts as number) >= 1 ? (r.parts as number) : 1,
    lines, research: r.research === true,
    mascotMode: r.mascotMode === "star" || r.mascotMode === "commentator" ? r.mascotMode : undefined,
  };
}
const routeFor = (m: ScriptBrief["model"]) => m === "omni" ? { klip: "omni-flash-1-2-reference" } : m === "flux" ? { klip: "flux-3-max-i2v" } : undefined;

// What a format can do: which video models fit its length, how many clips can be chained, which narration modes exist.
export function formatOptions(formatId: string) {
  const t = templateFor(formatId);
  const endpoint = coz(t.id).klip.veri.endpoint;
  const omni = endpoint.startsWith("google/gemini-omni-flash/");
  return {
    seconds: t.length_s, maxParts: t.max_parts ?? 1, omni, multipart: omni || endpoint === FLUX_VIDEO,
    omniAvailable: t.length_s >= 3 && t.length_s <= 15, fluxAvailable: t.length_s >= 5 && t.length_s <= 20,
    defaultModel: coz(t.id).klip.ad, analyses: analizler(t.id).length,
  };
}

// Web research for a news topic: one LLM call with up to 2 web searches (~$0.007 each).
const RESEARCH_USD = 0.02;
const wantsResearch = (_topic: Topic, brief: ScriptBrief) => brief.research === true;

// Free estimate before the person clicks "Write script".
export function writeEstimate(topic: Topic, formatId: string, b: Brand, style: BrandStyle | null, brief: ScriptBrief = {}) {
  const t = templateFor(formatId);
  const c = coz(t.id, routeFor(brief.model) ?? {});
  const parts = Math.min(brief.parts ?? 1, t.max_parts ?? 1);
  const req = buildRequest(topic, t, agentBrand(b, brief.mascotMode ?? null), c, brief.mascotMode ? "mascot" : style, parts, { direction: brief.direction, audio: brief.audio, lines: brief.lines });
  const llm = estimateLlmUsd(req.system, req.user, t.shots * parts).usd ?? 0;
  const research = wantsResearch(topic, brief) ? RESEARCH_USD : 0;
  return { llmUsd: +(llm + research).toFixed(4), scriptUsd: llm, researchUsd: research, model: STUDIO_MODEL };
}

export async function writeScript(topic: Topic, formatId: string, b: Brand, style: BrandStyle | null, brief: ScriptBrief = {}): Promise<PromptPackage> {
  const t = templateFor(formatId);
  const allowMascot = mascotFits(formatId) && b.styles.mascot && b.mascot.kind !== "none";
  if (style === "mascot" && !allowMascot) style = null;
  if (style === "mascot") brief = { ...brief, direction: [brief.direction, `${mascotName(b)} is the star. The story can be absurd, but it stays inside this format's world: draw the mascot in the same art style, scale and lighting as the format while keeping its identity, colors and outfit.`].filter(Boolean).join("\n") };
  const llm = FAKE ? fakeLlm(topic, t, brief, b) :
    (s: string, u: string) => yazDetay(s, u, { model: STUDIO_MODEL, effort: AGENT_EFFORT, maxTokens: 8000 + (brief.parts ?? 1) * t.shots * 500 });
  // Format DNA: the shot-by-shot analyses of real viral videos in this format (local files, free).
  const dna = await formatDna(t.id).catch(() => []);
  let research: StoryResearch | undefined;
  if (wantsResearch(topic, brief) && topic.tier !== "skip") {
    research = FAKE ? { status: "no_match", sources: [] } : await researchStory(topic, t, brief.direction ?? "", dna).catch((e) => {
      console.error("studio research", (e as Error).message);
      return { status: "no_match" as const, sources: [] };
    });
  }
  const opts: RunOptions = {
    brandStyle: brief.mascotMode ? "mascot" : style, llm, parts: Math.min(brief.parts ?? 1, t.max_parts ?? 1), route: routeFor(brief.model), validateTimeline: true,
    brief: { direction: brief.direction, audio: brief.audio, lines: brief.lines, dna },
  };
  const subject = research ? { ...topic, research } : topic;
  const ab = agentBrand(b, brief.mascotMode ?? null, allowMascot);
  const result = await writePrompts(subject, t, ab, opts).catch((error) => {
    if (!(error instanceof PlanValidationError)) throw error;
    return writePrompts(subject, t, ab, { ...opts, brief: { ...opts.brief, repair: error.message } });
  });
  const pkg = result.package;
  if (!pkg) throw new Error("The script writer returned nothing.");
  if (research?.billing?.usage?.cost) pkg.llm.usage = { ...pkg.llm.usage, cost: (pkg.llm.usage.cost ?? 0) + research.billing.usage.cost };
  return pkg;
}

// ---- video job: Cenker's production step (uret-plan.ts) ------------------------------------------
// Stage "storyboard": character sheets + one still per shot, for a person to OK (no video model call).
// Stage "render": the clip call(s) on the package's route (Omni falls back to FLUX on any error), then captions.
// Satire-only topics always get a storyboard first; uret-plan refuses to render them without the OK.
export type Stage = "storyboard" | "render" | "characters";
// Character pictures made in the characters stage, for the brand to approve before the paid clip.
export const characterFiles = (videoId: string) => [1, 2, 3, 4].map((n) => path.join(jobDir(videoId), `karakter-${n}-on.png`)).filter((f) => existsSync(f));
export const jobDir = (videoId: string) => path.join(BACKEND_ROOT, "ciktilar", "uretim", `studio-${videoId}`);
export const storyboardFile = (videoId: string) => path.join(jobDir(videoId), "storyboard.jpg");
export const videoFile = (videoId: string) => path.join(jobDir(videoId), "sonuc.mp4");
export function stageCost(pkg: PromptPackage, stage: Stage, storyboardDone: boolean) {
  const m = pkg.media_cost;
  if (!m) return pkg.estimated_media_usd ?? 0;
  if (stage === "storyboard") return +(m.character_usd + m.storyboard_usd).toFixed(2);
  // FLUX draws a storyboard anyway (it animates each still), so count it when none was made yet.
  const flux = pkg.route.video_endpoint === FLUX_VIDEO;
  return +((storyboardDone ? 0 : m.character_usd + (flux ? m.storyboard_usd : 0)) + m.video_usd).toFixed(2);
}

// Keep the selected mascot reference and its saved sheet paired with the same character.
export function mascotArgs(pkg: PromptPackage, mascot: { name: string; file: string | null; sheet?: string | null } | null) {
  if (!mascot?.file || !mascot.name) return [];
  const first = mascot.name.split(/\s+/)[0].toLowerCase();
  const ch = pkg.characters?.find((c) => c.name.toLowerCase() === mascot.name.toLowerCase() || c.name.toLowerCase().split(/\s+/)[0] === first);
  return ch && !ch.name.includes("=") ? ["--karakter", `${ch.name}=${mascot.file}`, ...(mascot.sheet ? ["--karakter-sheet", `${ch.name}=${mascot.sheet}`] : [])] : [];
}
// The template's own sound replaces generated music on videos without speech (uret-plan decides about speech).
export function soundArgs(pkg: PromptPackage) {
  const f = pkg.input?.template?.id ? sablonSesi(pkg.input.template.id) : null;
  return f ? ["--ses", f] : [];
}
export async function runStage(pkg: PromptPackage, videoId: string, stage: Stage, onStep: (s: string) => void,
  mascot: { name: string; file: string | null; sheet?: string | null } | null = null): Promise<{ routes?: string[]; silent?: boolean }> {
  if (pkg.brand?.style === "mascot") {
    if (!mascot?.file || !mascot.sheet) throw new Error("Pick your character on the Mascot page first.");
    if (!mascotArgs(pkg, mascot).length) throw new Error("The script does not identify the selected mascot. Rewrite it before making the video.");
  }
  mkdirSync(OUT_DIR, { recursive: true });
  const file = path.join(OUT_DIR, `studio-${videoId}.json`);
  writeFileSync(file, JSON.stringify(pkg, null, 2));
  if (FAKE) return fakeStage(pkg, videoId, stage, onStep);
  if (pkg.status !== "ok" || !pkg.clip?.prompt) throw new Error("This script can't be made into a video.");
  onStep(stage === "render" ? "characters" : stage);
  const tsx = createRequire(import.meta.url).resolve("tsx/cli");
  const log = path.join(jobDir(videoId), "uretim.log");
  mkdirSync(jobDir(videoId), { recursive: true });
  await new Promise<void>((done, fail) => {
    const child = spawn(process.execPath, [tsx, path.join(BACKEND_ROOT, "uret-plan.ts"), file, "--maliyet-atla",
      stage === "storyboard" ? "--storyboard" : stage === "characters" ? "--yalniz-karakter" : "--onaylandi", ...mascotArgs(pkg, mascot), ...(stage === "render" ? soundArgs(pkg) : [])], { cwd: BACKEND_ROOT, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    const keep = (c: Buffer) => {
      out += c.toString();
      if (/karakter \d+:/.test(c.toString()) && stage === "render") onStep("characters");
      const kare = [...c.toString().matchAll(/kare hazır (\d+)\/(\d+)/g)].pop();
      if (kare && stage === "render") onStep(`frames:${kare[1]}:${kare[2]}`);
      // Scene-based models (Omni, FLUX): one line per finished shot.
      const shot = [...c.toString().matchAll(/çekim hazır (\d+)\/(\d+)/g)].pop();
      if (shot && stage === "render") onStep(Number(shot[1]) >= Number(shot[2]) ? "captions" : `shot:${shot[1]}:${shot[2]}`);
    };
    child.stdout.on("data", keep); child.stderr.on("data", keep);
    child.once("error", fail);
    child.once("close", (code) => {
      appendFileSync(log, `--- ${stage} ${new Date().toISOString()} (exit ${code})\n${out}\n`);
      if (code === 0) return done();
      const last = out.split("\n").map((l) => l.trim()).filter((l) => /error|hata|reddedildi|tamamlayamadı|failed/i.test(l)).pop();
      fail(new Error(`fal could not finish the ${stage === "render" ? "video" : stage}${last ? ": " + last.slice(0, 260) : "."}`));
    });
  });
  if (stage === "storyboard" && !existsSync(storyboardFile(videoId))) throw new Error("No storyboard was written.");
  if (stage === "characters" && !characterFiles(videoId).length) throw new Error("No character pictures were written.");
  if (stage === "render" && !existsSync(videoFile(videoId))) throw new Error("No video file was written.");
  const routesFile = path.join(jobDir(videoId), "klip-rotalari.json");
  // No dialogue: the video goes out without sound; the platform's trending sound is added when posting (Cenker, 2026-11-29).
  // Only Omni speaks. A FLUX video gets a narrator voice when the story needs one (voice-led template or written lines);
  // otherwise a video without dialogue goes out silent (Cenker, 2026-11-29).
  const routes: string[] | undefined = stage === "render" && existsSync(routesFile) ? JSON.parse(readFileSync(routesFile, "utf-8")) : undefined;
  const spoken = (routes ?? []).some((r) => r.includes("omni")) && Boolean(pkg.shots?.some((x) => x.dialogue?.length));
  const narrated = stage === "render" && !spoken && !FAKE ? await narrate(pkg, videoId).catch((e) => { console.error("narration", (e as Error).message); return false; }) : false;
  const silent = stage === "render" && !spoken && !narrated && !existsSync(path.join(jobDir(videoId), "ses-eklendi"));
  if (silent) {
    const f = videoFile(videoId), tmp = f.replace(/\.mp4$/, ".tmp.mp4");
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", f, "-c:v", "copy", "-an", tmp]);
    renameSync(tmp, f);
  }
  return { routes, silent };
}

// ---- narrator voice for FLUX videos -----------------------------------------------------------
export const NARRATOR_MODEL = "fal-ai/minimax/speech-2.8-turbo";
export async function narrate(pkg: PromptPackage, videoId: string): Promise<boolean> {
  const voiceLed = sablon(pkg.input?.template?.id ?? "")?.anlatim === "seslendirme-diyalog";
  const lines = (pkg.shots ?? []).map((sh) => ({ at: sh.start_s ?? 0, text: (sh.dialogue?.length ? sh.dialogue.map((d) => d.line).join(" ") : pkg.caption?.lines?.find((l) => l.shot === sh.n)?.text ?? "").trim() }))
    .filter((l) => l.text);
  if (!lines.length || (!voiceLed && !pkg.shots?.some((x) => x.dialogue?.length))) return false;
  const dir = jobDir(videoId), files: { at: number; f: string }[] = [];
  for (const [i, l] of lines.entries()) {
    const r = await calis(NARRATOR_MODEL, { prompt: l.text, output_format: "url", voice_setting: { voice_id: "Deep_Voice_Man", speed: 1.05, vol: 1, pitch: 0 } });
    const url = r.audio?.url ?? r.audio;
    if (typeof url !== "string") throw new Error("narrator returned no audio");
    const f = path.join(dir, `anlatici-${i + 1}.mp3`);
    await indir(url, f);
    files.push({ at: l.at + 0.3, f });
  }
  const video = videoFile(videoId), tmp = video.replace(/\.mp4$/, ".ses.mp4");
  const hasAudio = execFileSync("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", video]).toString().trim() !== "";
  const delays = files.map((x, i) => `[${i + 1}:a]adelay=${Math.round(x.at * 1000)}|${Math.round(x.at * 1000)},volume=1.6[n${i}]`).join(";");
  const mix = `${hasAudio ? "[0:a]volume=0.35[bg];" : ""}${delays};${hasAudio ? "[bg]" : ""}${files.map((_, i) => `[n${i}]`).join("")}amix=inputs=${files.length + (hasAudio ? 1 : 0)}:duration=longest:normalize=0,apad[a]`;
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", video, ...files.flatMap((x) => ["-i", x.f]), "-filter_complex", mix, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-shortest", tmp]);
  renameSync(tmp, video);
  return true;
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
function fakeLlm(topic: Topic, t: Template, brief: ScriptBrief, b: Brand) {
  return async () => {
    const parts = Math.min(brief.parts ?? 1, t.max_parts ?? 1);
    const n = t.shots * parts, total = t.length_s * parts, per = t.length_s / t.shots;
    const speakers = [...new Set((brief.lines ?? []).map((l) => l.speaker))];
    const names = speakers.length ? speakers.slice(0, 3) : ["Hero"];
    const exact = brief.lines ?? [];
    const shots = Array.from({ length: n }, (_, i) => {
      const start = +((Math.floor(i / t.shots) * t.length_s) + (i % t.shots) * per).toFixed(3);
      const end = i % t.shots === t.shots - 1 ? (Math.floor(i / t.shots) + 1) * t.length_s : +(start + per).toFixed(3);
      const dialogue = exact.length ? exact.filter((_, j) => j % n === i) : [{ speaker: names[0], line: "Wait for it." }];
      return { n: i + 1, start_s: start, end_s: end, beat: `Beat ${i + 1}`, action: `Shot ${i + 1} about ${topic.label}`, camera: "medium",
        on_screen_text: "", image_prompt: "test", video_prompt: "test", sound: "", continuity: "", ...(dialogue.length ? { dialogue } : {}) };
    });
    const json = {
      safety: { tier: topic.tier === "satire_only" ? "satire_only" : "allow", reason: "test mode" },
      fit: { score: 72, why: "Test mode: no AI was called, this is a placeholder script." },
      idea: { title: `${topic.label} (test script)`, logline: "Placeholder script written without AI.", hook: "Wait for it...",
        story: `A placeholder ${total}s story about ${topic.label}${brief.direction ? ", following your direction: " + brief.direction : ""}.` },
      characters: names.map((name) => ({ name, look: "test character", sheet_prompt: "test" })),
      shots,
      caption: { pattern: "test", lines: shots.map((s, i) => ({ shot: s.n, text: i === n - 1 ? `made with ${b.name}` : `${topic.label}`.slice(0, 18) })) },
      sound: { mode: "native-audio", track_hint: "", voiceover: [], sfx: [], mute_model_audio: false },
      brand: { style: "prop", how: `${b.name} appears in the last shot (test).` },
      public_figure: null,
      post_text: `${topic.label}, but make it ${b.name}. #fyp`,
    };
    return { metin: JSON.stringify(json), model: "test-mode", kullanim: { cost: 0 } };
  };
}
function fakeStage(pkg: PromptPackage, videoId: string, stage: Stage, onStep: (s: string) => void) {
  const dir = jobDir(videoId);
  mkdirSync(dir, { recursive: true });
  const ff = (...a: string[]) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a]);
  if (stage === "storyboard") {
    onStep("storyboard");
    const frames = pkg.shots.map((s) => {
      const f = path.join(dir, `storyboard-${s.n}.png`);
      ff("-f", "lavfi", "-i", `testsrc2=size=360x640:rate=1:duration=1`, "-vf", `hue=h=${s.n * 47}`, "-frames:v", "1", f);
      return f;
    });
    ff(...frames.flatMap((f) => ["-i", f]), "-filter_complex", frames.length > 1 ? `${frames.map((_, i) => `[${i}]`).join("")}hstack=${frames.length}` : "null", storyboardFile(videoId));
    return { routes: undefined };
  }
  onStep("clip");
  for (let i = 1; i < pkg.shots.length; i++) onStep(`shot:${i}:${pkg.shots.length}`);
  const secs = Math.max(3, Math.min(15, Math.round(pkg.format?.length_s || pkg.clip?.seconds || 5)));
  const raw = path.join(dir, "ham.mp4");
  ff("-f", "lavfi", "-i", `testsrc2=size=720x1280:rate=24:duration=${secs}`, "-f", "lavfi", "-i", `sine=frequency=440:duration=${secs}`,
    "-shortest", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", raw);
  onStep("captions");
  const scale = secs / (pkg.format?.length_s || secs);
  const lines: Satir[] = (pkg.caption?.lines ?? []).map((l) => {
    const s = pkg.shots.find((x) => x.n === l.shot);
    return [Number(s?.start_s ?? 0) * scale, Number(s?.end_s ?? secs) * scale, l.text];
  });
  altyaziBas(raw, videoFile(videoId), lines);
  return { routes: ["test-mode"] };
}
