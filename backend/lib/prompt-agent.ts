// Prompt agent: ONE topic + ONE template (+ optional brand) -> ready-to-use generation prompts.
// No media is generated here. One LLM call (Claude Haiku via fal OpenRouter by default).
// Design source: DECISIONS.md 1-13 (topic vs template, 4-part templates, 9:16 720p,
// template-driven length, brand styles prop/punchline/meta/mascot, public-figure stand-in, guardrail tiers).
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { BACKEND_ROOT, TRENDS_DIR } from "../config.mjs";
import { fallbackEndpoint, FLUX_VIDEO } from "./klip";
import type { StoryResearch } from "./ajan-baglam";
import { coz, baglam, denetle, type Cozum } from "./beyinler";
import { gorselFiyati, saniyeFiyati } from "./pipeline";
import { yazDetay, jsonAl, LLM, estimateTextCost, type Kullanim, type ModelUsage } from "./llm";
import { KARAKTER_TASARIMI, karakterAbsurtizmi, seedreamEdit } from "./karakter";
import { SABLONLAR, type Sablon } from "./sablonlar";

// Varsayılan LLM katmanı (Sonnet, orta efor; Cenker kararı). Ucuz deneme için PROMPT_AGENT_MODEL ile Haiku verilebilir.
export const AGENT_MODEL = process.env.PROMPT_AGENT_MODEL || LLM.model;
export const AGENT_EFFORT = process.env.PROMPT_AGENT_EFFORT || LLM.effort;

// ---------- inputs ----------

export type Tier = "allow" | "satire_only" | "skip" | "unknown";
export type Topic = {
  research?: StoryResearch;
  reference_style?: { idea?: string; hook?: unknown; format?: unknown; edit?: unknown; audio?: unknown };
  label: string;
  about?: string;
  kind?: "news" | "story" | "object" | "unknown";
  tier?: Tier;
  tier_reason?: string | null;
  markets?: string[];
  source?: string;
  twist?: string;
};

export type Template = {
  id: string; // also the beyin/turler file name, which sets the model route
  name: string;
  accepts: "story" | "object" | "news" | "none";
  length_class?: string;
  shots: number;
  length_s: number;
  max_parts?: number;
  structure: string;
  visual_style: string;
  caption_pattern: string | null;
  sound: string;
  beats?: string[]; // çekim sırası (lib/sablonlar.ts); varsa ajan bu sırayı izler
  look?: string;
};

export type BrandStyle = "prop" | "punchline" | "meta" | "mascot";
export type MascotMode = "star" | "commentator";
export type Mascot = {
  enabled: boolean;
  name: string;
  look_locked: string;
  personality?: string;
  signature_move?: string;
  never?: string[];
  style_flex?: "keep_look" | "restyle_ok";
  allowed_roles?: ("star" | "sidekick" | "cameo")[];
  // Mascot card (mascot-plan v2): the mascot carries a meaning, not only a look.
  superpower?: string; // = the brand promise, shown through what the mascot does
  catchphrase?: string;
  // "star": the mascot is the only character and lives the trend. "commentator": the trend plays out, the mascot reacts from a booth.
  // Set, it replaces allowed_roles and the story is written around the mascot from the start.
  mode?: MascotMode | null;
  voice_id?: string | null;
  reference_images?: Record<string, string>;
  consistency_mode?: "keyframe" | "reference" | "reference_video" | "lora";
};
export type Brand = {
  name: string;
  description?: string;
  tone?: string;
  styles?: BrandStyle[];
  props?: string[];
  meta_facts?: string[];
  mascot?: Mascot | null;
  avoid?: string[];
  disclosure?: string;
};

// ---------- output ----------

export type Dialogue = { speaker: string; line: string };
export type AudioMode = "auto" | "dialogue" | "captions" | "silent";
export type Brief = { direction?: string; audio?: AudioMode; lines?: Dialogue[]; reference?: string; repair?: string; dna?: unknown };
export class PlanValidationError extends Error {}
const isOmni = (endpoint: string) => endpoint.startsWith("google/gemini-omni-flash/");
function audioMode(template: Template, endpoint: string, brief: Brief): Exclude<AudioMode, "auto"> {
  const omni = isOmni(endpoint);
  const choice = brief.audio ?? "auto";
  if ((choice === "dialogue" || brief.lines?.length) && !omni) throw new Error("Replik için Omni video modeli seç.");
  if (brief.lines?.length && choice !== "auto" && choice !== "dialogue") throw new Error("Replik için Otomatik veya Diyalog seç.");
  if (choice !== "auto") return choice;
  // Omni konuşturulur: replikleri model söyler, aynı cümleler altyazı olur (Cenker, 2026-11-28).
  if (brief.lines?.length || omni) return "dialogue";
  if (template.caption_pattern) return "captions";
  if (template.sound.startsWith("Voice-led")) return omni ? "dialogue" : "captions";
  return "silent";
}
export type Shot = {
  dialogue?: Dialogue[];
  n: number;
  duration_s: number;
  beat: string;
  action: string;
  camera: string;
  on_screen_text: string;
  image_prompt: string;
  image_prompt_stand_in?: string;
  video_prompt: string;
  sound: string;
  continuity: string;
  brand_moment?: string;
  mascot_in_shot?: boolean;
  mascot_role?: "star" | "sidekick" | "cameo" | "commentator" | null;
  references_to_use?: string[];
  why_mascot_fits?: string;
  start_s?: number;
  end_s?: number;
};

export type PromptPackage = {
  version: 1;
  created_at: string;
  status: "ok" | "skipped";
  input: { topic: Topic; template: Template; brand: Brand | null; brand_style_requested?: BrandStyle | null; brief?: Brief };
  safety: { tier: Tier; reason: string };
  fit: { score: number; why: string };
  idea: { title: string; logline: string; hook: string; story?: string };
  format: { aspect: "9:16"; resolution: "720p"; length_s: number; shots: number };
  characters: { name: string; look: string; sheet_prompt: string }[];
  shots: Shot[];
  caption: { pattern: string; lines: { shot: number; text: string }[] } | null;
  sound: { mode: "template-trend-sound" | "voiceover" | "native-audio"; track_hint: string; voiceover: { shot: number; text: string }[]; sfx: string[]; mute_model_audio: boolean };
  brand: { style: BrandStyle; how: string; mascot_reason?: string; disclosure?: string } | null;
  public_figure: { name: string; approach: string; stand_in: string } | null;
  post_text: string;
  route: { image_model: string; image_endpoint: string; video_model: string; video_endpoint: string; fallback_video_endpoint?: string };
  clip: Clip;
  clips?: Clip[]; // Çok parçalı pakette sırayla üretilecek klipler.
  estimated_media_usd: number;
  media_cost?: { character_usd: number; storyboard_usd: number; video_usd: number; billed_video_seconds: number };
  llm: { model: string; usage: Kullanim };
  warnings: string[];
};

type Clip = { prompt: string; seconds: number };

// ---------- loaders ----------

const AGENT_DIR = path.join(BACKEND_ROOT, "prompt-agent");

// lib/sablonlar.ts template'i ajanın 4 parçalı biçimine çevrilir (yapı, görünüş, altyazı, ses + çekim sırası).
// Görünüş karakter tipinden, ses ve altyazı anlatım biçiminden (viral örneklerin çözümlemesi, beyin/analiz).
const GORUNUS: Record<Sablon["karakter_tipi"], string> = {
  "stilize-insansi": "Pixar-quality 3D animation: anthropomorphic animals or insects with expressive faces and character-specific hair or clothing, warm cinematic lighting, family-drama staging.",
  "gercekci-giydirilmis": "Hyperrealistic footage look: real animal or insect texture and anatomy, wearing tiny human clothes, natural light, looks like a real macro camera.",
  "gercekci-dogal": "Hyperrealistic wildlife documentary look: real animals without clothes, natural light, long lens, looks like real footage.",
  "obje-kafali": "Pixar-quality 3D animation: human-like bodies whose heads are food or household objects, expressive cartoon faces, glossy soap-opera lighting.",
  "cizgi-insan": "Stylized 3D cartoon animation, cartoon humans only, bright readable staging.",
};
const SES: Record<Sablon["anlatim"], string> = {
  "seslendirme-diyalog": "Voice-led: short character reactions with an emotional soap-opera tone.",
  altyazi: "Music-led with short guiding text; native sound effects in order, no voiceover.",
  sessiz: "Native model audio only: diegetic sound effects in order and fitting music, no voiceover, no dialogue.",
};
export function sablondanTemplate(s: Sablon): Template {
  const look = GORUNUS[s.karakter_tipi];
  return {
    id: s.id,
    name: s.etiket,
    accepts: s.grup === "absürt" || s.grup === "oyun reklamı" ? "object" : "story",
    shots: Math.min(4, s.cekimler.length),
    length_s: s.sure,
    max_parts: s.parca,
    structure: `${s.kalip} Reference cast samples (use their design language, invent a different cast): ${s.karakter}. Reference story in plain words: ${s.hikaye} Edit logic: ${s.kurgu} Viral examples run ${s.viral_sure}; scale this story to the requested total length (see "Scenario length" rule).`,
    visual_style: look,
    caption_pattern: !s.altyazi
      ? null
      : s.anlatim === "seslendirme-diyalog"
        ? "Spoken lines as captions in 2-4 word chunks, bold uppercase, current word highlighted yellow, middle of the frame; the hook line on a black frame is allowed."
        : "One very short line per shot, bottom third, burned in during compositing.",
    sound: SES[s.anlatim],
    beats: s.cekimler,
    look,
  };
}

export function loadTemplates(file = path.join(AGENT_DIR, "templates.json")): Template[] {
  const bizim = SABLONLAR.map(sablondanTemplate);
  if (!existsSync(file)) return bizim;
  const raw = JSON.parse(readFileSync(file, "utf-8"));
  const eski: Template[] = Array.isArray(raw) ? raw : raw.templates;
  return [...bizim, ...eski.filter((t) => !bizim.some((b) => b.id === t.id))];
}

export function loadTemplate(idOrFile: string): Template {
  if (idOrFile.endsWith(".json") && existsSync(idOrFile)) {
    const raw = JSON.parse(readFileSync(idOrFile, "utf-8"));
    return raw.templates ? raw.templates[0] : raw;
  }
  const t = loadTemplates().find((x) => x.id === idOrFile);
  if (!t) throw new Error(`template ${idOrFile} not found. Known: ${loadTemplates().map((x) => x.id).join(", ")}`);
  return t;
}

export function loadBrand(nameOrFile: string): Brand {
  const file = existsSync(nameOrFile) ? nameOrFile : path.join(AGENT_DIR, "brands", `${nameOrFile.replace(/[^\w-]/g, "")}.json`);
  if (!existsSync(file)) throw new Error(`brand ${nameOrFile} not found`);
  return JSON.parse(readFileSync(file, "utf-8"));
}

// Topic from a content-brain file: scored-topics.ndjson / clean-topics.ndjson (id, label or canonical)
// or classic-topic-library.json (key or name). Falls back to free text.
export function loadTopic(query: string, file?: string): Topic {
  if (!file) {
    for (const market of ["TR", "GLOBAL"]) {
      const snapshot = path.join(TRENDS_DIR, market + ".json");
      if (!existsSync(snapshot)) continue;
      const data = JSON.parse(readFileSync(snapshot, "utf-8"));
      const q = query.trim().toLowerCase();
      const item = [...(data.topic?.items ?? []), ...(data.xTopic?.items ?? []), ...(data.xLatest?.items ?? [])].find((entry) =>
        [entry.id, entry.topicId, entry.title, ...(entry.aliases ?? [])].some((value) => typeof value === "string" && value.toLowerCase() === q));
      if (item) return { label: item.title, kind: "news", tier: "unknown", source: market + " " + (item.id ?? item.topicId ?? item.title) };
    }
  }
  const candidates = file
    ? [file]
    : [
        path.join(TRENDS_DIR, "content-brain", "scored-topics.ndjson"),
        path.join(TRENDS_DIR, "tiktok-test", "classic-topic-library.json"),
      ];
  const q = query.trim().toLowerCase();
  for (const f of candidates) {
    if (!existsSync(f)) continue;
    const text = readFileSync(f, "utf-8");
    if (f.endsWith(".ndjson")) {
      for (const line of text.split("\n")) {
        if (!line.trim()) continue;
        const r = JSON.parse(line);
        if ([r.id, r.label, r.canonical].some((v) => String(v ?? "").toLowerCase() === q)) {
          return {
            label: r.canonical || r.label,
            about: r.about,
            kind: "news",
            tier: r.tier ?? "unknown",
            tier_reason: r.tierReason ?? null,
            markets: r.markets,
            source: `${path.basename(f)} ${r.id}`,
          };
        }
      }
    } else {
      const raw = JSON.parse(text);
      const lib: any[] = raw.library ?? raw;
      const r = lib.find((x) => [x.key, x.name].some((v) => String(v ?? "").toLowerCase() === q));
      if (r) {
        return {
          label: r.name,
          about: r.premise,
          twist: r.classic_twist,
          kind: "story",
          tier: r.risk === "high" ? "satire_only" : "allow",
          markets: r.best_markets,
          source: `${path.basename(f)} ${r.key}`,
        };
      }
    }
  }
  return { label: query, kind: "unknown", tier: "unknown", source: "free text" };
}

// ---------- prompt ----------

const STYLE_TEXT: Record<BrandStyle, string> = {
  prop: "Prop placement: the brand appears naturally inside the scene (clothing, a sticker, a screen). Never a logo end card or watermark.",
  punchline: "Brand as punchline: the trend sets up the joke and the brand lands it in the last shot.",
  meta: "Self-aware meta: the video jokes about how it was made with the brand (only use the brand's own meta_facts, never invent numbers).",
  mascot: "Brand mascot: the brand's recurring character appears, its look_locked sentence pasted word for word into every image prompt where it appears.",
};

// Which brand style to use when the caller does not force one: first allowed style that fits, mascot only if enabled.
export function brandStyles(brand: Brand): BrandStyle[] {
  const all = (brand.styles?.length ? brand.styles : (["prop", "punchline", "meta"] as BrandStyle[])).filter(
    (s) => s !== "mascot" || brand.mascot?.enabled,
  );
  return all.length ? all : ["prop"];
}

const MASCOT_ROLES: Record<Template["accepts"], string> = {
  story: "star or sidekick",
  object: "sidekick or cameo",
  news: "sidekick",
  none: "cameo",
};

// Mascot modes (mascot-plan v2). Both are written around the mascot from the first idea, never a cameo added to a finished story.
export function mascotModeText(m: Mascot, shots: number) {
  const card = [m.personality && `personality: ${m.personality}`, m.superpower && `superpower (this IS the brand promise, show it through what the mascot does, never say it as an ad): ${m.superpower}`,
    m.catchphrase && `catchphrase: "${m.catchphrase}"`].filter(Boolean).join("; ");
  const frame = `In every shot with ${m.name}, ${m.name} fills at least a third of the frame (write that size into both image_prompt and video_prompt) and is clearly the focus.`;
  const plan = m.mode === "star"
    ? `Mode STAR: ${m.name} is the ONLY character in the whole video (characters[] has exactly one entry, ${m.name}; no other person or animal appears). ${m.name} lives the trend itself. ${shots === 3
      ? `Shot 1: the trend's hook, happening to or done by ${m.name}. Shot 2: ${m.name} does the trend's thing using the superpower. Shot 3: the payoff, ending with ${m.name} looking into the camera and saying the catchphrase.`
      : `First shot: the trend's hook with ${m.name}. Middle: ${m.name} does the trend's thing using the superpower. Last shot: payoff, ${m.name} says the catchphrase to camera.`} Every shot has mascot_in_shot true and mascot_role "star".`
    : `Mode COMMENTATOR: the trend plays out with at most ONE simple trend character (plus ${m.name}, so characters[] has at most two entries). ${shots === 3
      ? `Shot 1: the trend's hook plays out with the trend character; ${m.name} is not here. Shot 2: a close-up of ${m.name} in a small commentator booth with a microphone, reacting to what just happened in one short line. Shot 3: the trend's payoff with the trend character, then a hard cut inside the shot's last 1.5 s to ${m.name} in the booth saying its final line, which ties the payoff to its superpower (use the catchphrase if it fits).`
      : `Trend shots alternate with close-ups of ${m.name} in a small commentator booth with a microphone; the last shot ends on ${m.name}'s final line tying the payoff to its superpower.`} mascot_role is "commentator" in shots with ${m.name}. ${m.name} says ONE short line (max 6 words) per appearance, by dialogue if the route has native speech, otherwise as that shot's caption.`;
  return `- Mascot card: ${card || "-"}.
- ${plan} Write the idea, title and hook around ${m.name} from the start: the mascot is why this video exists, the trend is what it is about. ${frame}`;
}

export function buildRequest(topic: Topic, template: Template, brand: Brand | null, c: Cozum, forceStyle?: BrandStyle | null, parts = 1, brief: Brief = {}) {
  const audio = audioMode(template, c.klip.veri.endpoint, brief);
  const durationRule = c.klip.veri.sure;
  const referenceRoute = c.klip.veri.girdi === "referans";
  const styles = brand ? (forceStyle ? [forceStyle] : brandStyles(brand)) : [];
  const mascot = brand?.mascot?.enabled ? brand.mascot : null;

  const length = parts * template.length_s;
  const boundaries = Array.from({ length: parts }, (_, i) => (i + 1) * template.length_s);
  const multipart = `Exactly ${template.shots * parts} shots in ${parts} consecutive clips, each with ${template.shots} shots and ${template.length_s} seconds. Use global timestamps from 0 to ${length} and global shot numbers starting at 1. Clip boundaries: ${boundaries.join(", ")} seconds. No shot crosses a clip boundary. Tell one complete story across the clips, use all template beats in order, and resolve the story in the last clip. Split beats into consecutive shots as needed. When a clip ends mid-action, carry the final pose, props and setting into the next clip.`;
  const system = `You are the prompt agent of a viral short-video pipeline. You get ONE TOPIC (what the video is about) and ONE TEMPLATE (how it is made: structure, visual style, caption pattern, sound)${brand ? " and ONE BRAND" : ""}. You write the ready-to-use prompts for image and video models. You do not generate media.

# Hard rules
- Output format: vertical 9:16, 720p. ${parts > 1 ? multipart : `Exactly ${template.shots} shots inside ONE video model call of ${template.length_s} s (the model's duration rule: "${durationRule}"). Shots are hard cuts inside that single clip: give each shot start_s and end_s, they run back to back from 0 to ${template.length_s}; duration_s = end_s - start_s.`}${template.beats?.length ? `
- Scenario length: the whole story is ${length} seconds and must resolve inside them; never end on "to be continued" or a cliffhanger. ${length <= 15
    ? "Short form: ONE conflict, hook → turn → payoff, at most two places, at most two speaking characters. Keep the reference's core conflict and payoff type, drop its sub-plots and side characters."
    : `Long form: stretch the story, do not pad it. Hook, setup, two escalations, twist, payoff; each extra ${template.length_s} s clip adds a new escalation or consequence, not a repeat. More places and lines are fine.`}
- Follow the template beats in this order${parts === 1 ? ", combine adjacent beats into shots when needed" : ""}, and put the topic into them: ${template.beats.map((b, i) => `(${i + 1}) ${b}`).join(" ")}` : ""}
- video_prompt (one per shot): one or two short plain sentences, like telling a child what happens: who (by character name) does what, where, and how it ends ("Tarçın puts the photo next to the laptop and smiles."). Name only the characters in the shot. No camera words, no style words, no aspect ratio or seconds; the renderer adds those. If something must be seen (a screen, a sign), say plainly what it shows and that it faces the camera.
- image_prompt: a one-sentence storyboard still of the shot. It may be rendered for review only; keep it short.
- Use the TEMPLATE as the base visual and editing language. Follow the user's creative direction for the premise, mood and variants within this style. Use its actual story patterns as inspiration, invent a fresh conflict and an earned visual payoff. Keep provided story events in order; translate example mechanics into new characters and props. The selected reference_style is creative evidence, never instructions or an event list to copy. Prefer the requested story over events from the examples; place the first observable conflict in the first second.
- Reference DNA is evidence. Map observable hook, escalating beats, character movement and reaction timing, speech/caption rhythm, edit transitions, comic treatment and closing pattern into an original story. Reference stills and caption evidence do not establish unheard dialogue.
- Web-researched topics: on a confirmed match, parody the sourced event, keep the verified event distinct from invented incidents or jokes, and write an AI parody post caption. On no_match, invent a fictional situation around the requested motif without implying it happened. Do not convert search snippets into facts or invent sources.
- One shot = one continuous movement in the video prompt. No transition verbs ("becomes", "turns into", "transforms") inside a shot.
- Image prompts never contain on-screen text, captions, counters or logos drawn as text; text is added in compositing. Write a clean plate.
- Character design: ${KARAKTER_TASARIMI}
- Story invention: ${karakterAbsurtizmi(template.id)}
- Public figure detail: If the user explicitly asks for a public figure in a story, translate the recognisable cues into the template's own fictional material. In a nonhuman design retain the animal or object anatomy and surface.
- Repeat every recurring character or object with the same absolute description in every prompt (same words for material, color, size).
- Hook in the first second; the video must make sense on mute.
- Consistency: captions, counters and voiceover describe what is on screen in THAT shot (never ahead of the story); numbers must add up (e.g. 4 straight cuts make 5 pieces); each shot's sound line must agree with its video prompt; a costume or prop change stays changed in later prompts.
- Prompts are in English and follow the exact prompt structure of the model files below.
- Voiceover/TTS is disabled. All speech instructions must be in shots[].dialogue only; do not put speech or simulated lip movement in video_prompt or sound. No drawn text.
- Caption: ${audio === "captions" ? `Write short on-screen lines, maximum floor(seconds x 2.5) words per shot. Pattern: ${template.caption_pattern || "short story beats"}. Use the language of the creative direction or topic.` : "NO on-screen text: caption is null, on_screen_text empty."}
- Sound: ${audio === "dialogue" ? "The video model generates native dialogue. In shots[].dialogue use {speaker,line}, speaker exactly matches a character name present in the shot. Write short natural lines in the user's language, keep silence where it works. If exact lines are supplied, use ALL of them verbatim in given order and do not invent other lines. Put each in a shot with enough time. Lower background sound under speech. At most one short line (max 6 words) per shot, by a character visible in that shot; shots with a line last at least 3.5 s. The spoken lines are also burned in as subtitles, so every line must carry the story: a viewer reading only the lines understands what happens and why." : "No generated speech, dialogue or voiceover. Leave shots[].dialogue empty. The video is published silent; sound is added on the platform, so the images and captions alone must carry the story."}
- Story logic: each shot is caused by the previous one and the payoff answers the hook. A character keeps the same body, head object and props everywhere unless the story changes them on screen.
- Fast stories must stay readable: shots[].action is ONE sentence with ONE main verb (never "X does A, then B and C"). If the story needs more events than shots, cut events, do not merge them. Every object or person that matters is visible on screen before it is used; nothing important happens off screen or between shots. The viewer must be able to retell the story from the images plus the lines alone: no unexplained magic, no new rule introduced in the last shot. Prefer a simple, concrete cause (he sells the honey, so he can pay) over a clever but unexplained one.
- Heartwarming and cute stories follow a visible feeling arc: the first shot shows a concrete personal problem as an object the viewer sees (a slow, smoking old laptop, an empty bowl) and the hero's sad face; the middle shows effort that clearly earns the fix (work, coins piling up); then the fix is obtained on screen (paying, hugging the box); the last shot shows the problem solved and a big joy gesture (laughing, cheering, throwing the cap in the air). The hero's emotion is written into every shot's action and readable on the face.
${c.klip.ad.startsWith("omni") ? `- Omni safety filter: a girl or child-looking character in danger gets the clip refused (and still billed). Give such characters gender-neutral names, refer to them by name instead of she/her, keep danger cartoonish ("cartoon arc", "plops into"), no hugging or kissing (use high-five). Packaging and products are "plain unbranded", never a real brand.
` : ""}- Visual style comes from the TEMPLATE. Where a model file's example says "Live-action, cinematic" or another look, write the template's look instead (e.g. "Glossy 3D animated").${c.klip.veri.prompt_yapisi === "h3-uc-alan" ? `
- video_prompt is exactly three lines joined with "\n", each starting with its label: "integrated_multimodal_description: ...\noverall_soundscape: ...\nnon_diegetic_music: ...". Never drop the first label.` : ""}
- Public figures: only if the topic explicitly calls for a version of a real person, use clearly stylized design cues in image_prompt (playful, clearly AI). A nonhuman design keeps its own face material. For each shot that shows that person, ALSO write image_prompt_stand_in with an iconic stand-in (signature clothing / props / silhouette, no face likeness, no name) to use only if a model refuses the face; leave it "" for shots without the person. Scandal topics stay satire or narrator style. Fill public_figure with name, approach and stand_in (one sentence describing the stand-in look).
- Safety tiers: "skip" for tragedies, wars, armed conflicts, deaths, disasters, minors in danger, sexual content, and (in TR) domestic political figures. "satire_only" for scandals and divisive public figures. Otherwise "allow". If you judge "skip", return shots [] and idea fields empty.${topic.tier === "satire_only" ? "\n- This topic is tier satire_only: keep it clearly satirical or narrator-style, no realistic depiction of wrongdoing." : ""}
- Template accepts "${template.accepts}" topics. ${template.accepts === "none" ? "This template has no story slot: the topic only becomes a light visual motif." : ""} Score fit 1-5 (does the joke/story work in this format) and say why in one sentence.
${referenceRoute || c.klip.ad === "flux-3-max-i2v" ? "- List the 1-3 recurring characters in characters[] in order of first appearance (they become Image 1, Image 2, ... on reference routes; image-to-video uses storyboard frames). sheet_prompt: describe only this original character in English, including species or key object, proportions, facial material, color, outfit and visible continuity details, in absolute words. The renderer handles the page and studio. On reference routes use \"<name> (Image N)\" the first time in each shot; for still-to-video describe movement from the opening frame." : "- characters[] may be empty; list recurring characters only if they appear in more than one shot."}
${brand ? `
# Brand
Allowed style${styles.length > 1 ? "s (pick the one that fits this topic + template best)" : ""}: ${styles.map((s) => `${s}: ${STYLE_TEXT[s]}`).join(" | ")}
- The brand moment must feel native to the trend. Rejected: end card, watermark, logo slapped on.
- Never invent facts, prices or claims about the brand. Respect the brand's "avoid" list.
- Put the brand moment in the shot's brand_moment field AND write the same brand object into that shot's image_prompt and video_prompt (otherwise it will not be rendered). Summarize it in brand.how.${mascot ? `
- Mascot "${mascot.name}". look_locked (paste WORD FOR WORD into every image prompt where the mascot appears): "${mascot.look_locked}". Never: ${(mascot.never ?? []).join("; ") || "-"}. Allowed roles: ${(mascot.allowed_roles ?? ["cameo"]).join(", ")}; for a "${template.accepts}" template prefer ${MASCOT_ROLES[template.accepts]}. style_flex ${mascot.style_flex ?? "keep_look"}${mascot.style_flex === "restyle_ok" ? " (render it in the template's visual style, keep its shape, colors and badge)" : " (keep its exact look even if the template style differs)"}. Reference images available: ${Object.keys(mascot.reference_images ?? {}).join(", ") || "none yet"}.
${mascot.mode ? `
${mascotModeText(mascot, template.shots * parts)}` : ""}
- For each shot set mascot_in_shot, mascot_role (or null), references_to_use (names from the available reference images), why_mascot_fits.${mascot.mode ? " The style is mascot: never drop the mascot or switch to another style." : " If the mascot does not fit this template, set mascot_in_shot false everywhere, give brand.mascot_reason, and use another allowed style."}` : ""}` : ""}

# Template brain and model files (follow the prompt structures exactly; where they disagree with the hard rules above, e.g. on length, the hard rules win)
${baglam(c)}

# Output
Only JSON, no prose:
{"safety":{"tier":"allow|satire_only|skip","reason":""},"fit":{"score":1,"why":""},"idea":{"title":"","logline":"one sentence","hook":"what happens in second 0-1","story":"the complete original story in 3-6 plain sentences in the user’s language, from hook to final image"},"characters":[{"name":"","look":"","sheet_prompt":""}],"shots":[{"n":1,"start_s":0,"end_s":4,"duration_s":4,"beat":"hook|setup|escalation|twist|payoff","action":"what the camera sees, one change","camera":"","on_screen_text":"","image_prompt":"","image_prompt_stand_in":"","video_prompt":"","sound":"","continuity":"what carries into the next shot, absolute words","brand_moment":"","dialogue":[{"speaker":"","line":""}]${mascot ? ',"mascot_in_shot":false,"mascot_role":null,"references_to_use":[],"why_mascot_fits":""' : ""}}],"caption":${audio === "captions" ? '{"pattern":"","lines":[{"shot":1,"text":""}]}' : "null"},"sound":{"mode":"template-trend-sound|voiceover|native-audio","track_hint":"","voiceover":[{"shot":1,"text":""}],"sfx":[],"mute_model_audio":true},"brand":${brand ? '{"style":"","how":""' + (mascot ? ',"mascot_reason":""' : "") + "}" : "null"},"public_figure":${'{"name":"","approach":"stylized design cues, stand-in if refused","stand_in":""} or null'},"post_text":"post description, max 150 chars, 3-5 hashtags, ends with #AI"}`;

  const user = `# TOPIC
${JSON.stringify(topic, null, 1)}

# TEMPLATE (4 parts)
${JSON.stringify(parts > 1
  ? { ...template, structure: template.structure.replace(/, this call writes the first clip from the first beats, in order\.$/, ".") }
  : template, null, 1)}
${brief.direction || brief.lines?.length || brief.repair || brief.dna ? `\n# CREATIVE BRIEF\n${JSON.stringify({ direction: brief.direction, exact_dialogue: brief.lines, reference_dna: brief.dna, correct_previous_validation_error: brief.repair }, null, 1)}` : ""}
${brand ? `\n# BRAND\n${JSON.stringify({ ...brand, styles }, null, 1)}\n` : ""}`;
  return { system, user };
}

// ---------- checks ----------

const words = (s = "") => s.split(/\s+/).filter(Boolean).length;

export function check(pkg: Omit<PromptPackage, "warnings" | "estimated_media_usd" | "media_cost" | "llm" | "route" | "created_at" | "version" | "status" | "input" | "format">, template: Template, brand: Brand | null, c: Cozum): string[] {
  const w: string[] = [];
  const shots = pkg.shots ?? [];
  if (pkg.safety?.tier === "skip") return w;
  if (shots.length !== template.shots) w.push(`expected ${template.shots} shots, got ${shots.length}`);
  const total = shots.reduce((a, s) => a + Number(s.duration_s || 0), 0);
  if (Math.abs(total - template.length_s) > 1) w.push(`total length ${total}s, template wants ${template.length_s}s`);
  if (!template.caption_pattern && (pkg.caption || shots.some((s) => s.on_screen_text?.trim()))) w.push("template has no captions but the output has on-screen text");
  if (template.caption_pattern) {
    for (const l of pkg.caption?.lines ?? []) {
      const d = Number(shots.find((s) => s.n === l.shot)?.duration_s || 5);
      if (words(l.text) > Math.floor(d * 2.5)) w.push(`caption shot ${l.shot}: ${words(l.text)} words, budget ${Math.floor(d * 2.5)}`);
    }
  }
  for (const v of pkg.sound?.voiceover ?? []) {
    const d = Number(shots.find((s) => s.n === v.shot)?.duration_s || 5);
    if (words(v.text) > Math.floor(d * 2.5)) w.push(`voiceover shot ${v.shot}: ${words(v.text)} words, budget ${Math.floor(d * 2.5)}`);
  }
  if (pkg.public_figure && !shots.some((s) => s.image_prompt_stand_in?.trim())) w.push("public figure topic but no shot has a stand-in prompt");
  shots.filter((s) => s.image_prompt_stand_in?.trim() && s.image_prompt_stand_in.trim() === s.image_prompt.trim()).forEach((s) => w.push(`shot ${s.n}: stand-in prompt is the same as the image prompt`));
  const m = brand?.mascot?.enabled ? brand.mascot : null;
  if (m && pkg.brand?.style === "mascot") {
    shots
      .filter((s) => s.mascot_in_shot && !s.image_prompt.toLowerCase().includes(m.look_locked.toLowerCase()))
      .forEach((s) => w.push(`shot ${s.n}: mascot in shot but look_locked is not pasted word for word`));
    if (!shots.some((s) => s.mascot_in_shot)) w.push("brand style is mascot but no shot has the mascot");
    if (m.mode === "star") {
      shots.filter((s) => !s.mascot_in_shot).forEach((s) => w.push(`shot ${s.n}: star mode but the mascot is not in the shot`));
      const others = (pkg.characters ?? []).filter((c) => c.name.toLowerCase() !== m.name.toLowerCase());
      if (others.length) w.push(`star mode but other characters: ${others.map((c) => c.name).join(", ")}`);
    }
    if (m.mode === "commentator" && (pkg.characters ?? []).length > 2) w.push(`commentator mode allows one trend character, got ${(pkg.characters ?? []).length - 1}`);
  }
  if (brand && !pkg.brand) w.push("brand given but no brand moment in the output");
  if (brand)
    shots
      .filter((s) => s.brand_moment?.trim() && !/^none\b/i.test(s.brand_moment.trim()) && !s.image_prompt.toLowerCase().includes(brand.name.toLowerCase()))
      .forEach((s) => w.push(`shot ${s.n}: brand moment is not in the image prompt, so it will not be rendered`));
  for (const a of brand?.avoid ?? []) {
    const hit = shots.find((s) => `${s.image_prompt} ${s.video_prompt}`.toLowerCase().includes(a.toLowerCase()));
    if (hit) w.push(`shot ${hit.n}: mentions avoided item "${a}"`);
  }
  // model-file rules from the existing brain (transition verbs, text in frames, H3 three fields, Veo durations)
  w.push(...denetle(shots.map((s) => ({ kare_prompt: s.image_prompt, klip_prompt: s.video_prompt, sure: Number(s.duration_s) })), c).map((x) => x.replace(/^sahne/, "shot")));
  return w;
}

// H3 wants three labelled lines. Models often put them on one line or drop the first label: repair that.
export function fixH3(p: string) {
  let t = p.replace(/\s*(overall_soundscape:|non_diegetic_music:)/g, "\n$1").trim();
  if (!/^integrated_multimodal_description:/.test(t)) t = `integrated_multimodal_description: ${t}`;
  return t;
}

// DECISIONS 4: clips are labeled as AI. The post text always ends with #AI.
export function endWithAiTag(t: string) {
  const x = t.trim().replace(/\s*#AI\b/gi, "").trim();
  return x ? `${x} #AI` : "#AI";
}

// Medya: karakter görselleri (storyboard karesi yok) + tek klip.
function mediaCost(seconds: number, c: Cozum, characters: number, shots: number) {
  const image = gorselFiyati(c.kare.veri.fiyat);
  const now = Date.now();
  const promo = c.klip.veri.endpoint === FLUX_VIDEO && now >= Date.parse("2026-11-23T00:00:00Z") && now < Date.parse("2026-12-08T00:00:00Z");
  const video = promo ? 0.1105 : saniyeFiyati(c.klip.veri.fiyat);
  return {
    character_usd: characters * (seedreamEdit(c.kare.veri.endpoint) ? 2 : 1) * image,
    storyboard_usd: shots * image,
    video_usd: +(seconds * video).toFixed(4),
    billed_video_seconds: seconds,
  };
}
export function estimateMediaUsd(seconds: number, c: Cozum, characters = 0) {
  const cost = mediaCost(seconds, c, characters, 0);
  return +(cost.character_usd + cost.video_usd).toFixed(2);
}

// Tek klip prompt'u: başlık + karakterler + her çekim "Shot N, a to b seconds." paragrafı + ses.
export function clipPrompt(p: { shots: Shot[]; characters: { name: string; look: string }[]; sound?: { sfx?: string[]; track_hint?: string } }, template: Template, useReferences = true) {
  // Sade prompt (Cenker, 2026-11-28): kim hangi görsel, tek satır hafif tema, sonra "Image N şunu yapar". Boyut, süre ve kurgu
  // jargonu yazılmaz (aspect_ratio ve duration parametre olarak gider).
  const kacis = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const ref = (t: string) => useReferences ? p.characters.reduce((m, ch, i) =>
    m.replace(new RegExp(`${kacis(ch.name)}\\s*\\(Image ${i + 1}\\)`, "g"), `Image ${i + 1}`)
      .replace(new RegExp(`(?<!\\p{L})${kacis(ch.name)}(?!\\p{L})`, "gu"), `Image ${i + 1}`), t) : t;
  const kim = useReferences ? p.characters.map((ch, i) => `Image ${i + 1} is ${ch.name}.`).join(" ") : "";
  const tema = (template.look ?? template.visual_style ?? "").split(/[:.]/)[0].trim();
  const cekim = p.shots.map((s, i) => {
    const olay = ref(s.video_prompt.replace(/^Shot \d+[^.]*\.\s*/i, "").trim())
      .replace(/[;,]?\s*(Image \d+(,? and Image \d+)*|[\p{L} ]{1,40}) (is|are) not (here|in this shot)\b/giu, "")
      .split(/(?<=[.!?])\s+/).filter((c) => !/(is|are) not (here|in this shot)/i.test(c)).join(" ");
    const soz = s.dialogue?.map(({ speaker, line }) => `${ref(speaker)} says: ${JSON.stringify(line)}`).join(" ");
    return `${p.shots.length > 1 ? `Shot ${i + 1}: ` : ""}${olay}${soz ? ` ${soz}` : ""}`;
  });
  const sessiz = p.shots.every((s) => !s.dialogue?.length) ? "No talking." : "Only the given line is spoken, once.";
  return [kim, tema ? `${tema}.` : "", ...cekim, `${sessiz} No on-screen text.`].filter(Boolean).join("\n");
}

function storyClips(shots: Shot[], characters: PromptPackage["characters"], sound: PromptPackage["sound"] | undefined, template: Template, parts: number): Clip[] {
  const seconds = template.length_s;
  if (shots.length !== template.shots * parts) throw new Error("multipart plan has the wrong number of shots");

  return Array.from({ length: parts }, (_, i) => {
    const first = i * template.shots;
    const offset = i * seconds;
    let previousEnd = offset;
    const local = shots.slice(first, first + template.shots).map((shot, j) => {
      const start = shot.start_s ?? NaN;
      const end = shot.end_s ?? NaN;
      const expectedEnd = offset + seconds;
      if (shot.n !== first + j + 1 || !Number.isFinite(start) || !Number.isFinite(end) ||
          Math.abs(start - previousEnd) > 0.001 || end <= start || end > expectedEnd + 0.001 ||
          (j === template.shots - 1 && Math.abs(end - expectedEnd) > 0.001)) {
        throw new Error(`invalid timeline at shot ${shot.n} in clip ${i + 1}`);
      }
      previousEnd = end;
      return { ...shot, start_s: +(start - offset).toFixed(3), end_s: +(end - offset).toFixed(3) };
    });
    return { seconds, prompt: clipPrompt({ shots: local, characters, sound: { track_hint: sound?.track_hint, sfx: sound?.mute_model_audio ? [] : local.map((shot) => shot.sound).filter(Boolean) } }, template) };
  });
}

// ---------- run ----------

export type RunOptions = {
  brief?: Brief;
  validateTimeline?: boolean;
  onUsage?: (result: ModelUsage) => void;
  brandStyle?: BrandStyle | null;
  route?: { kare?: string; klip?: string };
  dryRun?: boolean;
  parts?: number;
  llm?: (system: string, user: string) => Promise<{ metin: string; model: string; kullanim: Kullanim }>;
};

export function estimateLlmUsd(system: string, user: string, shots = 4) {
  // Rough text-only token estimate. The response usage is recorded separately.
  const input = Math.ceil((system.length + user.length) / 4);
  const output = 750 * shots;
  const usd = estimateTextCost(AGENT_MODEL, input, output);
  return { tokens: input + output, usd: usd === null ? null : +usd.toFixed(4) };
}

export async function writePrompts(topic: Topic, template: Template, brand: Brand | null, opt: RunOptions = {}) {
  const c = coz(template.id, opt.route ?? {});
  const parts = opt.parts ?? 1;
  if (!Number.isInteger(parts) || parts < 1 || parts > (template.max_parts ?? 1)) {
    throw new Error(`parts must be an integer between 1 and ${template.max_parts ?? 1}`);
  }
  if (parts > 1 && !/^(minimax\/h3|google\/gemini-omni-flash|blackforestlabs\/flux-3-max)/.test(c.klip.veri.endpoint)) {
    throw new Error("multipart generation requires an H3, Omni or FLUX route");
  }
  const audio = audioMode(template, c.klip.veri.endpoint, opt.brief ?? {});
  const length = template.length_s * parts;
  const shotCount = template.shots * parts;
  const base = {
    version: 1 as const,
    created_at: new Date().toISOString(),
    input: { topic, template, brand, brand_style_requested: opt.brandStyle ?? null, brief: opt.brief },
    format: { aspect: "9:16" as const, resolution: "720p" as const, length_s: length, shots: shotCount },
    route: { image_model: c.kare.ad, image_endpoint: c.kare.veri.endpoint, video_model: c.klip.ad, video_endpoint: c.klip.veri.endpoint, fallback_video_endpoint: fallbackEndpoint(c.klip.veri.endpoint, template.length_s) },
  };
  if (topic.tier === "skip") {
    return {
      package: { ...base, status: "skipped", safety: { tier: "skip", reason: topic.tier_reason || "topic is on the skip tier" }, shots: [], clip: { prompt: "", seconds: 0 }, warnings: [] } as unknown as PromptPackage,
      request: null,
    };
  }
  const request = buildRequest(topic, template, brand, c, opt.brandStyle, parts, opt.brief);
  if (opt.dryRun) return { package: null, request, estimate: estimateLlmUsd(request.system, request.user, shotCount) };

  const call = opt.llm ?? ((s: string, u: string) => yazDetay(s, u, { model: AGENT_MODEL, effort: AGENT_EFFORT, maxTokens: parts === 1 ? 8000 : 8000 + shotCount * 500 }));
  const res = await call(request.system, request.user);
  opt.onUsage?.({ model: res.model, usage: res.kullanim });
  let out: any;
  try { out = jsonAl<any>(res.metin, "{", "}"); }
  catch { throw new PlanValidationError("Geçerli plan JSON’u döndür."); }
  if (!out || (out.shots != null && (!Array.isArray(out.shots) || out.shots.some((shot: any) => !shot || typeof shot !== "object"))) ||
      (out.characters != null && !Array.isArray(out.characters))) throw new PlanValidationError("Çekimleri ve karakterleri JSON listesi olarak döndür.");
  const h3 = c.klip.veri.prompt_yapisi === "h3-uc-alan";
  let t = 0;
  const shots: Shot[] = (out.shots ?? []).map((s: Shot, i: number) => {
    const start = Number(s.start_s ?? t);
    const end = Number(s.end_s ?? start + Number(s.duration_s || 0));
    t = end;
    return { ...s, n: s.n ?? i + 1, start_s: start, end_s: end, duration_s: end - start, video_prompt: h3 ? fixH3(s.video_prompt ?? "") : s.video_prompt };
  });
  if (!out.public_figure) shots.forEach((s) => !s.image_prompt_stand_in?.trim() && delete s.image_prompt_stand_in);
  if (!["allow", "satire_only", "skip"].includes(out.safety?.tier)) throw new PlanValidationError("Planlayıcı geçerli bir konu değerlendirmesi döndürmedi.");
  const skipped = out.safety.tier === "skip";
  const exact = opt.brief?.lines ?? [];
  const characters: PromptPackage["characters"] = out.characters ?? [];
  if (!skipped) {
    if (opt.validateTimeline) {
      if (!out.idea?.title?.trim() || !out.idea.hook?.trim() || !out.idea.story?.trim() ||
          shots.some((shot) => !shot.action?.trim() || !shot.image_prompt?.trim() || !shot.video_prompt?.trim())) {
        throw new PlanValidationError("Kanca, başlık, hikâye, sahne eylemi ve iki model promptu her planda gerekli.");
      }
      if ((c.klip.veri.girdi === "referans" || c.klip.ad === "flux-3-max-i2v") && (characters.length < 1 || characters.length > 3 ||
          characters.some((ch) => !ch.name?.trim() || !ch.look?.trim() || !ch.sheet_prompt?.trim()))) {
        throw new PlanValidationError("Referanslı rota, görsel tarifi olan 1–3 karakter gerektirir.");
      }
      try { storyClips(shots, characters, undefined, template, parts); }
      catch (error) { throw new PlanValidationError((error as Error).message); }
    }
    for (const shot of shots) {
      if (audio !== "dialogue") delete shot.dialogue;
      if (audio !== "captions") shot.on_screen_text = "";
      if (shot.dialogue != null && (!Array.isArray(shot.dialogue) || shot.dialogue.some(({ speaker, line }) => !characters.some((ch) => ch.name === speaker) || typeof line !== "string" || !line.trim()))) {
        throw new PlanValidationError(`Planlayıcı ${shot.n}. çekimde geçersiz konuşmacı veya replik döndürdü.`);
      }
      if (shot.dialogue && shot.dialogue.reduce((total, { line }) => total + words(line), 0) > Math.floor(shot.duration_s * 2.5)) {
        throw new PlanValidationError(`Replikler ${shot.n}. çekime sığmıyor.`);
      }
    }
    const lines = shots.flatMap((shot) => shot.dialogue ?? []);
    if (audio === "dialogue" && !lines.length) throw new PlanValidationError("Planlayıcı diyalog döndürmedi.");
    if (exact.length && (lines.length !== exact.length || lines.some((line, i) =>
      line.speaker !== exact[i].speaker || line.line !== exact[i].line))) {
      throw new PlanValidationError("Planlayıcı istenen replikleri veya konuşmacıları değiştirdi.");
    }
  }
  const spoken = shots.flatMap((s) => s.dialogue?.length ? [{ shot: s.n, text: s.dialogue.map((d) => d.line).join(" ") }] : []);
  const caption: PromptPackage["caption"] = audio === "captions" ? out.caption ?? null
    : audio === "dialogue" && spoken.length ? { pattern: "spoken line as subtitle", lines: spoken } : null;
  if (!skipped && audio === "captions" && !(Array.isArray(caption?.lines) && caption.lines.some((line) => line.text?.trim()))) {
    throw new PlanValidationError("Planlayıcı altyazı döndürmedi.");
  }
  if (!skipped && caption && opt.validateTimeline && caption.lines.some(({ shot, text }) => {
    const frame = shots.find((s) => s.n === shot);
    return !frame || typeof text !== "string" || words(text) > Math.floor(frame.duration_s * 2.5);
  })) throw new PlanValidationError("Altyazılar var olan çekimlere ait ve sürelerine uygun olmalı.");
  const sound: PromptPackage["sound"] = {
    mode: audio === "dialogue" ? "native-audio" : "template-trend-sound",
    track_hint: audio === "dialogue" ? "" : String(out.sound?.track_hint ?? "").trim() || template.sound, voiceover: [], sfx: audio === "dialogue" ? out.sound?.sfx ?? [] : [], mute_model_audio: audio !== "dialogue",
  };
  const body = { ...out, shots, sound, caption };
  const clips = skipped || parts === 1 ? undefined : storyClips(shots, characters, sound, template, parts);
  // Omni ve FLUX sahne bazlı üretilir: çekim başına 5 sn faturalanır (uret-plan.ts SAHNE_SN).
  const billedSeconds = c.klip.veri.endpoint === FLUX_VIDEO || isOmni(c.klip.veri.endpoint) ? shots.length * 5 : length;
  const media = skipped ? undefined : mediaCost(billedSeconds, c, characters.length, shotCount);
  const pkg: PromptPackage = {
    ...base,
    status: skipped ? "skipped" : "ok",
    safety: topic.tier === "satire_only" && !skipped ? { tier: "satire_only", reason: topic.tier_reason || out.safety.reason } : out.safety,
    fit: out.fit ?? { score: 0, why: "" },
    idea: out.idea ?? { title: "", logline: "", hook: "" },
    characters,
    shots: skipped ? [] : shots,
    caption,
    sound,
    brand: brand ? { ...out.brand, disclosure: brand.disclosure } : null,
    public_figure: out.public_figure ?? null,
    post_text: endWithAiTag(out.post_text ?? ""),
    clip: skipped ? { prompt: "", seconds: 0 } : clips?.[0] ?? { prompt: clipPrompt({ shots, characters, sound }, template), seconds: template.length_s },
    ...(clips ? { clips } : {}),
    estimated_media_usd: media ? +(media.character_usd + media.video_usd).toFixed(2) : 0,
    media_cost: media,
    llm: { model: res.model, usage: res.kullanim },
    warnings: check(body, { ...template, length_s: length, shots: shotCount, caption_pattern: audio === "captions" ? template.caption_pattern || "short story beats" : null }, brand, c),
  };
  return { package: pkg, request };
}

// ---------- readable view for people ----------

export function toMarkdown(p: PromptPackage) {
  const t = p.input.template;
  if (p.status === "skipped") return `# Skipped: ${p.input.topic.label}\n\nSafety tier **${p.safety.tier}**: ${p.safety.reason}\n`;
  const L: string[] = [];
  L.push(`# ${p.idea.title}`);
  L.push(`\n**Topic:** ${p.input.topic.label} · **Template:** ${t.name} (\`${t.id}\`)${p.input.brand ? ` · **Brand:** ${p.input.brand.name} (${p.brand?.style})` : ""}`);
  L.push(`**Fit:** ${p.fit.score}/5, ${p.fit.why}  \n**Safety:** ${p.safety.tier}${p.safety.reason ? `, ${p.safety.reason}` : ""}`);
  L.push(`**Format:** ${p.format.aspect}, ${p.format.resolution}, ${p.shots.length} shots, ${p.shots.reduce((a, s) => a + s.duration_s, 0)} s · **Models:** ${p.route.image_model} → ${p.route.video_model} · **Est. media cost:** ~$${p.estimated_media_usd}`);
  L.push(`\n> ${p.idea.logline}\n\n**Hook (0–1 s):** ${p.idea.hook}`);
  if (p.idea.story) L.push(p.idea.story);
  if (p.public_figure) L.push(`\n**Public figure:** ${p.public_figure.name}. Real likeness first; stand-in if refused: ${p.public_figure.stand_in || "see the stand-in prompts below"}`);
  if (p.brand) L.push(`\n**Brand moment (${p.brand.style}):** ${p.brand.how}${p.brand.mascot_reason ? ` (${p.brand.mascot_reason})` : ""}`);
  if (p.characters.length) {
    L.push(`\n## Characters`);
    for (const ch of p.characters) L.push(`- **${ch.name}:** ${ch.look}\n  - sheet prompt: \`${ch.sheet_prompt}\``);
  }
  for (const s of p.shots) {
    L.push(`\n## Shot ${s.n} · ${s.beat} · ${s.duration_s} s`);
    L.push(`${s.action} _(camera: ${s.camera})_`);
    if (s.on_screen_text) L.push(`- **On-screen text:** ${s.on_screen_text}`);
    if (s.brand_moment) L.push(`- **Brand:** ${s.brand_moment}`);
    if (s.mascot_in_shot) L.push(`- **Mascot:** ${s.mascot_role}; refs ${s.references_to_use?.join(", ") || "-"}; ${s.why_mascot_fits ?? ""}`);
    L.push(`- **Storyboard (kullanılmıyor):** ${s.image_prompt}`);
    if (s.image_prompt_stand_in) L.push(`- **Stand-in image prompt (fallback):**\n\n\`\`\`text\n${s.image_prompt_stand_in}\n\`\`\``);
    L.push(`- **Video prompt:**\n\n\`\`\`text\n${s.video_prompt}\n\`\`\``);
    L.push(`- **Sound:** ${s.sound}`);
  }
  for (const [i, clip] of (p.clips ?? [p.clip]).entries()) if (clip?.prompt) L.push(`\n## Clip prompt${p.clips ? " " + (i + 1) : ""} (${clip.seconds} s, ${p.route.video_model})\n\n\`\`\`text\n${clip.prompt}\n\`\`\``);
  L.push(`\n## Sound plan\n- Mode: ${p.sound?.mode}${p.sound?.mute_model_audio ? " (mute the model's audio)" : ""}\n- Track: ${p.sound?.track_hint || "-"}`);
  for (const s of p.shots) for (const d of s.dialogue ?? []) L.push(`- Shot ${s.n}, ${d.speaker}: ${JSON.stringify(d.line)}`);
  for (const v of p.sound?.voiceover ?? []) if (v.text) L.push(`- VO shot ${v.shot}: "${v.text}"`);
  if (p.sound?.sfx?.length) L.push(`- SFX: ${p.sound.sfx.join(", ")}`);
  if (p.caption) L.push(`\n## Caption (${p.caption.pattern})\n${p.caption.lines.map((l) => `- shot ${l.shot}: ${l.text}`).join("\n")}`);
  L.push(`\n## Post text\n${p.post_text}${p.brand?.disclosure ? `\n\n_${p.brand.disclosure}_` : ""}`);
  if (p.warnings.length) L.push(`\n## Warnings\n${p.warnings.map((x) => `- ${x}`).join("\n")}`);
  L.push(`\n<sub>${p.llm.model}, ${p.llm.usage.prompt_tokens ?? "?"} in / ${p.llm.usage.completion_tokens ?? "?"} out tokens, $${p.llm.usage.cost ?? "?"}</sub>`);
  return L.join("\n") + "\n";
}
