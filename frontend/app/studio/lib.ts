"use client";
// Client helpers for ContentHub: API calls, shared types, small pure helpers.
export type Mascot = { kind: "animal" | "own" | "none"; animal: string; desc: string; image?: { source: "generated" | "uploaded"; animal?: string; at: string; id?: string; sheet?: boolean } };
export type Brand = {
  id: string; name: string; logo: string; colors: string[]; tones: string[]; markets: string[]; cats: string[]; never: string;
  fallback: boolean; ctops: string[]; fmts: string[]; autoFmt: boolean; mascot: Mascot; styles: Record<string, boolean>;
  pmode: "safe" | "medium" | "danger"; perDay: number; days: string[]; setupDone: boolean; autopilot?: boolean; heard?: string; field?: string;
};
export type Me = { user: { email: string; role: "admin" | "brand"; brandId: string | null }; brand: Brand | null };
export type Options = {
  categories: { k: string; d: string; flag?: string }[];
  formats: { id: string; name: string; d: string; group: string; seconds: number; captions: boolean; people: boolean }[];
  classicTopics: string[]; animals: string[];
};
export type Topic = { id: string; name: string; about: string; category: string; stage: string; score: number; satire: boolean; markets: string[]; why: string };
export type QueueItem = { id: string; brandId: string; brand?: string; title: string; account: string; when: string; videoId?: string;
  status: "wait" | "sched" | "live"; caption: string; edited: boolean; sample: boolean;
  at?: string; posting?: boolean; permalink?: string; publishedAt?: string; publishError?: string };
export type Platform = "instagram" | "tiktok";
export type SocialAccount = { id: string; platform: Platform; username: string; accountType: string; picture?: string; status: "connected" | "reconnect_required" | "disconnected";
  autoPublish: boolean; test?: boolean; followers?: number | null; mediaCount?: number | null; likes?: number | null; views7d?: number | null; tokenExpiresAt: string | null; insights: boolean; privateOnly?: boolean };
export type PublishJob = { id: string; accountId: string; videoId: string; status: "queued" | "processing" | "publishing" | "published" | "failed" | "cancelled"; error: string | null; permalink: string | null;
  platform?: Platform; privacy?: string | null; createdAt: string; updatedAt: string };
export type Stats = {
  connected: { id: string; platform: Platform; username: string; followers: number | null; mediaCount: number | null; likes: number | null; views7d: number | null; reach7d: number | null;
    autoPublish: boolean; test: boolean; privateOnly: boolean }[];
  followers: number | null; accountViews7d: number | null; accountReach7d: number | null;
  reconnect: string[]; insights: boolean; views: number | null; reach: number | null; engagement: number | null;
  published: number; publishedWeek: number; days: { day: string; posts: number; views: number | null }[];
  top: { title: string; platform: Platform; permalink: string | null; at: string; views: number | null; videoId: string }[];
  queue: { wait: number; sched: number; live: number } };
export const num = (n: number | null | undefined) => n == null ? "–" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e4 ? Math.round(n / 1e3) + "K" : n.toLocaleString("en-US");
export type Video = { id: string; brandId: string; brand?: string; ideaId: string; title: string; status: "making" | "review" | "ready" | "failed" | "approved";
  stage?: "storyboard" | "render" | "characters"; characters?: number; step: string; stepAt?: string; library?: string; silent?: boolean; error?: string; estUsd: number; storyboardUsd?: number; renderUsd?: number; routes?: string[];
  hasFile: boolean; hasStoryboard: boolean; auto?: boolean; postText: string; satire: boolean; account: string; createdAt: string;
  prompt?: { text: string; mode: string; template: string; needsText: boolean; logo: boolean; why: string } };
export type FormatOptions = { seconds: number; maxParts: number; omni: boolean; multipart: boolean; omniAvailable: boolean; fluxAvailable: boolean; defaultModel: string; analyses: number };
export type Brief = { direction: string; audio: "auto" | "dialogue" | "captions" | "silent"; model: "template" | "omni" | "flux"; parts: number; lines: { speaker: string; line: string }[]; research: boolean };
export type Estimate = { llmUsd: number | null; scriptUsd?: number | null; researchUsd?: number; model: string };
export type Idea = {
  id: string; brandId: string; brand?: string; status: "suggested" | "writing" | "written" | "skipped" | "failed"; error?: string;
  topic: { label: string; about: string; category: string; stage: string; score: number; classic: boolean; tier: string; markets: string[] };
  formatId: string; style: string; fmt: Options["formats"][number] | null; estimate?: Estimate; llmUsd?: number | null;
  videoId: string | null;
  script: null | { title: string; logline: string; hook: string; fit: { score: number; why: string }; safety: { tier: string; reason: string };
    shots: { n: number; beat: string; action: string; start: number; end: number }[]; captions: { shot: number; text: string }[];
    brand: { style: string; how: string } | null; postText: string; mediaUsd: number; seconds: number; warnings: string[]; video: string;
    image: string; fallback: string | null; story: string; dialogue: { shot: number; speaker: string; line: string }[];
    characters: { name: string; look: string }[]; clips: number;
    research: null | { status: "match" | "no_match"; fact: string; sources: { url: string; title: string }[] };
    cost: null | { characters: number; storyboard: number; video: number; seconds: number; storyboardStep: number; direct: number; afterStoryboard: number } };
};

export async function api<T = any>(path: string, body?: unknown): Promise<T> {
  const r = await fetch("/api/studio" + path, body === undefined ? { cache: "no-store" } :
    { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  // On the sign-in page itself a 401 is expected; sending it back to /studio would reload it forever.
  if (r.status === 401 && !path.startsWith("/login")) { if (location.pathname !== "/studio") location.href = "/studio"; throw new Error("Please sign in."); }
  if (!r.ok) throw new Error(data.error || data.hata || "Something went wrong (" + r.status + ").");
  return data as T;
}

const MODEL_NAMES: [RegExp, string][] = [[/omni/, "Gemini Omni"], [/flux/, "FLUX 3 Max"], [/h3-max/, "MiniMax H3 Max"], [/h3/, "MiniMax H3"],
  [/seedance/, "Seedance"], [/kling/, "Kling"], [/veo/, "Veo 3.1"], [/seedream/, "Seedream"], [/test-mode/, "Test mode"]];
export const modelName = (id?: string | null) => !id ? "?" : MODEL_NAMES.find(([r]) => r.test(id))?.[1] ?? id;
export const MAX_PER_DAY = 10;
export type Autopilot = { on: boolean; postingDay: boolean; target: number; made: number; failed: number; working: boolean; paused: boolean; adminPaused?: boolean };
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const STYLE_NAMES: Record<string, string> = { prop: "Prop placement", punch: "Brand as punchline", punchline: "Brand as punchline", meta: "Self-aware meta", mascot: "Mascot" };
export const MODES = [["safe", "Safe", "Every video waits for your OK before it posts."], ["medium", "Medium", "Light topics post on their own. Anything edgy waits for you."], ["danger", "Dangerous", "Everything posts on its own. Fastest, least control."]] as const;
export const ANIMAL_NAMES: Record<string, string> = { falcon: "Flash the falcon", fox: "Foxy the fox", penguin: "Pip the penguin", cat: "Mochi the cat", octopus: "Ollie the octopus", panda: "Bao the panda", cheetah: "Dash the cheetah" };
export const ANIMAL_DESC: Record<string, string> = { falcon: "Fast, sharp, a natural for speed", fox: "Clever and a little cheeky", penguin: "Cute, clumsy, very shareable", cat: "Smug, meme-friendly", octopus: "Many arms, does many things at once", panda: "Calm, friendly, loved everywhere", cheetah: "Fastest on land, built for speed" };
// URL of the mascot picture that belongs to the current choice, if there is one.
export const mascotPic = (b: Brand) => { const m = b.mascot, i = m.image;
  return i && (m.kind === "own" ? i.source === "uploaded" : m.kind === "animal" && i.source === "generated" && i.animal === m.animal) ? `/api/studio/mascot/image?v=${encodeURIComponent(i.at)}` : null; };
export const mascotLabel = (b: Brand) => b.mascot.kind === "animal" ? ANIMAL_NAMES[b.mascot.animal] ?? b.mascot.animal : b.mascot.kind === "own" ? "Your own character" : "No mascot";
export const usd = (n: number | null | undefined) => n == null ? "?" : n < 0.01 ? "$" + n.toFixed(4) : "$" + n.toFixed(2);

// Same labels the server uses for posting slots ("Today 18:30", "Tomorrow 12:00", "Mon 30 Nov 12:00").
export function dayLabel(offset: number) {
  const d = new Date(Date.now() + offset * 86400000);
  return offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

// Dominant colors of a logo image (data URL), for the mascot.
export async function logoColors(src: string): Promise<string[] | null> {
  const im = new Image(); im.src = src;
  await im.decode().catch(() => null);
  try {
    const c = document.createElement("canvas"); c.width = c.height = 48;
    const x = c.getContext("2d")!; x.drawImage(im, 0, 0, 48, 48);
    const d = x.getImageData(0, 0, 48, 48).data, b: Record<string, number> = {};
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      const h = "#" + [d[i], d[i + 1], d[i + 2]].map((v) => (v > 225 ? 255 : v < 25 ? 0 : Math.round(v / 40) * 40).toString(16).padStart(2, "0")).join("");
      b[h] = (b[h] || 0) + 1;
    }
    const tot = Object.values(b).reduce((s, v) => s + v, 0);
    const top = Object.entries(b).sort((p, q) => q[1] - p[1]).filter((e) => e[1] > tot * 0.04).map((e) => e[0]);
    if (!top[0]) return null;
    const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
    return [top[0], top[1] ?? (lum(top[0]) < 0.5 ? "#ffffff" : "#121316"), top[2] ?? "#ff6a4d"];
  } catch { return null; }
}
export async function shrinkImage(file: File, max = 256): Promise<string> {
  const url = URL.createObjectURL(file);
  const im = new Image(); im.src = url; await im.decode();
  const s = Math.min(1, max / Math.max(im.width, im.height));
  const c = document.createElement("canvas"); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
  c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return c.toDataURL("image/png");
}
