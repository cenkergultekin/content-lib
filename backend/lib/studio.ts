// Trend Studio: the brand-facing product (accounts, brand setup, dashboard, posting queue).
// Storage is one JSON file under veri/ (gitignored). No fal calls happen in this file.
import { libraryIds, libraryVideos } from "./library";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { BACKEND_ROOT, TRENDS_DIR } from "../config.mjs";
import { SABLONLAR } from "./sablonlar";

export const newId = (p: string) => p + "_" + randomBytes(6).toString("hex");
export const DB_PATH = resolve(BACKEND_ROOT, process.env.STUDIO_DB || "veri/studio/db.json");

export type Role = "admin" | "brand";
export type User = { id: string; email: string; role: Role; brandId: string | null; hash: string; salt: string };
// image: the mascot picture (made with fal for this animal, or uploaded for "own"); desc is kept for old data, no longer shown or used.
export type Mascot = { kind: "animal" | "own" | "none"; animal: string; desc: string;
  image?: { source: "generated" | "uploaded"; animal?: string; at: string; id?: string; sheet?: boolean };
  // Mascot card (admin/API only for now): what the mascot means, not only how it looks.
  card?: { superpower?: string; personality?: string; catchphrase?: string } };
export type Brand = {
  id: string; name: string; logo: string; colors: string[]; tones: string[]; markets: string[];
  cats: string[]; never: string; fallback: boolean; ctops: string[]; fmts: string[]; autoFmt: boolean;
  mascot: Mascot; styles: Record<string, boolean>; pmode: "safe" | "medium" | "danger";
  perDay: number; days: string[]; setupDone: boolean; createdAt: string;
  heard?: string; // where the brand heard about ContentHub (last setup question)
  field?: string; // what the brand works in, asked on the first setup step
  // Autopilot: on posting days the studio finds ideas, writes scripts and makes videos on its own, then queues them by pmode.
  autopilot?: boolean; // old brand switch, no longer used: autopilot is always on once setup is done
  adminPaused?: boolean; // only admins pause/resume a brand's autopilot
};
export type QueueItem = {
  id: string; brandId: string; title: string; account: string; when: string; videoId?: string;
  status: "wait" | "sched" | "live"; caption: string; edited: boolean; sample: boolean;
  at?: string;                 // posting time (ISO); `when` is its label
  posting?: boolean;           // a publish job is running for it
  permalink?: string; publishedAt?: string; publishError?: string;
};
// Connected social accounts (Instagram API with Instagram Login). The token is stored encrypted, never sent to the browser.
export type SocialAccount = {
  id: string; brandId: string; userId: string; platform: "instagram" | "tiktok"; platformUserId: string; username: string; accountType: string;
  picture?: string; tokenEnc: string | null; scopes: string[]; tokenExpiresAt: string | null; tokenIssuedAt: string | null;
  instagramBusiness?: { businessId: string; configId: string };
  refreshEnc?: string | null; refreshExpiresAt?: string | null; // TikTok: rotating refresh token
  likes?: number | null; views7d?: number | null; reach7d?: number | null; profileViews7d?: number | null;
  status: "connected" | "reconnect_required" | "disconnected"; autoPublish: boolean; test?: boolean;
  followers?: number | null; mediaCount?: number | null; statsAt?: string; createdAt: string; updatedAt: string;
};
export type PublishJob = {
  id: string; accountId: string; brandId: string; videoId: string; queueId?: string; caption: string; idemKey: string;
  containerId?: string; mediaId?: string; permalink?: string; firstAttemptAt?: string; lastCheckAt?: string;
  platform?: "instagram" | "tiktok"; publishId?: string; privacy?: string;
  insights?: Record<string, number>; insightsAt?: string;
  status: "queued" | "processing" | "publishing" | "published" | "failed" | "cancelled"; error?: string;
  createdAt: string; updatedAt: string;
};
export type IdeaTopic = { label: string; about: string; kind: "news" | "story"; tier: "allow" | "satire_only"; markets: string[];
  source: string; category: string; stage: string; score: number; classic: boolean };
export type Idea = {
  id: string; brandId: string; topic: IdeaTopic; formatId: string; style: string;
  status: "suggested" | "writing" | "written" | "skipped" | "failed" | "dismissed"; error?: string;
  estimate?: { llmUsd: number | null; scriptUsd?: number | null; researchUsd?: number; model: string }; pkg?: unknown; llmUsd?: number | null;
  brief?: Record<string, unknown>; createdAt: string;
};
export type Video = {
  id: string; brandId: string; ideaId: string; title: string; status: "making" | "review" | "ready" | "failed" | "approved";
  // stage: what the running/last job does. "storyboard" = character sheets + one still per shot for the OK, "render" = the video.
  stage?: "storyboard" | "render" | "characters"; step: string; error?: string; estUsd: number; storyboardUsd?: number; renderUsd?: number;
  hasStoryboard?: boolean; routes?: string[]; file?: string; auto?: boolean; postText: string; satire: boolean; account: string; createdAt: string;
  // Made from the prompt bar: outside the schedule, approve posts it now (danger posts it without the OK).
  stepAt?: string;               // when the current step started (the board estimates the time left from it)
  library?: string;
  silent?: boolean;              // no dialogue: no sound in the file; sound is added on the platform when posting              // a finished video from before, shown in the board's library (its template name)
  prompt?: { text: string; mode: "safe" | "medium" | "danger"; template: string; needsText: boolean; logo: boolean; why: string; planUsd: number | null; planModel: string };
};
type Db = { users: User[]; brands: Brand[]; queue: QueueItem[]; ideas: Idea[]; videos: Video[]; sessions: Record<string, { userId: string; at: string }>;
  social: SocialAccount[]; publishJobs: PublishJob[] };

// ---- options shown in brand setup -------------------------------------------------------
// Each brand category maps to categories (and optionally markets / tiers) in the scored topic data.
export const CATEGORIES = [
  { k: "Big Tech", d: "AI, gadgets, tech CEOs", data: ["technology"] },
  { k: "Football", d: "Matches, transfers, managers", data: ["sports"] },
  { k: "Turkish series", d: "Dizi finales, couples, cliffhangers", data: ["screen"], markets: ["TR"] },
  { k: "US TV", d: "Reality shows, finales, late night", data: ["screen"], markets: ["US"] },
  { k: "Music", d: "Album drops, tours, fan wars", data: ["music"] },
  { k: "Celebrity", d: "Red carpets, couples, feuds", data: ["celebrity"] },
  { k: "Gaming", d: "Launches, streamers, esports", data: ["games"] },
  { k: "Memes", d: "Pure internet culture", data: ["humor"] },
  { k: "US politics", d: "Debates, gaffes. Satire only", data: ["current"], markets: ["US"], flag: "Satire only" },
  { k: "Money & crypto", d: "Markets, coins, hype", data: ["business"] },
] as const;

const GROUPS: Record<string, string> = {
  "hayvan hikayesi": "Animal Story", "yeni konsept": "Drama", "karakter dramı": "Drama", "hamam böceği": "Cockroach",
  "absürt": "Absurd", "oyun reklamı": "Game Ads", "insanlı": "With people",
};
// English names for Cenker's 20 templates (backend/lib/sablonlar.ts stays the source of truth).
const EN: Record<string, [string, string]> = {
  "ai-hayvan-hikaye": ["Emotional animal story", "Small animals go from hard times to a happy ending"],
  "hayvan-pembe-dizi": ["Animal soap opera", "Animals in a dramatic love-and-betrayal series"],
  "hayvan-girisim": ["Animal startup", "Animals build a business from nothing"],
  "hayvan-aksiyon": ["Animal action parody", "Movie-style action scenes starring animals"],
  "hayvan-spor": ["Animal sports", "Animals playing a big match"],
  "vahsi-yasam": ["Wildlife drama", "Nature-documentary drama with a twist"],
  "ai-karakter-drama": ["Food melodrama", "Fruit or food characters in a soap opera"],
  "yemek-intikam": ["Food revenge", "A food character gets its revenge"],
  "obje-tuhaf-dert": ["Objects with odd problems", "Everyday objects complain about their life"],
  "imparatorluk-montaji": ["Empire montage", "Rise of an empire in quick cuts"],
  "patron-darbesi": ["Boss takeover", "Office power struggle with a twist"],
  "hamam-baskin": ["Cockroach raid", "Disaster hits, one small survivor walks out"],
  "hamam-dugun": ["Cockroach wedding", "An over-the-top cockroach celebration"],
  "ai-absurd-surreal": ["Absurd surreal", "Dreamlike scenes that make no sense, on purpose"],
  "minyatur-dunya": ["Miniature world", "Tiny-scale scenes of big events"],
  "hibrit-yaratik": ["Hybrid creature", "Two animals or objects merged into one"],
  "oyun-strateji": ["Strategy game ad", "Fake mobile-game ad with a strategy choice"],
  "oyun-yanlis-secim": ["Wrong-choice game ad", "Fake game ad where the obvious choice fails"],
  "insan-skec": ["Family sketch", "Short family comedy sketch"],
  "egitici-animasyon": ["3D explainer", "Voiceover and 3D animation that explains something"],
  "guvercin-cantina": ["Pigeon business empire", "Pigeons strike it rich in the trash, then lose it all"],
  "sera-mirasi": ["Greenhouse inheritance", "Two-part plant family drama about a hidden inheritance"],
  "sahte-zengin": ["Fake rich", "A show-off fakes wealth and gets exposed at the checkout"],
  "ebeveyn-fedakarlik": ["Parent's sacrifice", "A parent gives everything, the kids forget, one comes back"],
  "yillar-sonra": ["Years later", "The bullied kid comes back successful and the roles flip"],
  "trend-ceo": ["Trend CEO soap", "Today's tech or business news as a soap opera with an animal CEO"],
};
export function formats() {
  return SABLONLAR.map((s) => ({ id: s.id, name: EN[s.id]?.[0] ?? s.etiket, d: EN[s.id]?.[1] ?? s.kalip,
    group: GROUPS[s.grup] ?? s.grup, seconds: s.sure, captions: s.altyazi, people: s.insan }));
}
// Later: this list becomes dynamic (long-trending themes get promoted into it). Not built yet.
export const CLASSIC_TOPICS = ["Betrayal and revenge", "Cheating partner", "Hidden family secret", "Rags to riches",
  "Inheritance fight", "Underdog wins", "Office rivalry", "First date gone wrong"];
export const ANIMALS = ["falcon", "fox", "penguin", "cat", "octopus", "panda", "cheetah"];
export const STYLES = ["prop", "punch", "meta", "mascot"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// ---- storage ------------------------------------------------------------------------------
let cache: Db | null = null;
const hashPw = (pw: string, salt: string) => scryptSync(pw, salt, 32).toString("hex");
const id = (p: string) => p + "_" + randomBytes(6).toString("hex");

function newBrand(name: string): Brand {
  return { id: id("brand"), name, logo: "", colors: ["#121316", "#ffffff", "#ff6a4d"], tones: [], markets: ["US", "TR"],
    cats: [], never: "", fallback: true, ctops: CLASSIC_TOPICS.filter((t) => t !== "Cheating partner"), fmts: [],
    autoFmt: false, mascot: { kind: "animal", animal: "falcon", desc: "" },
    styles: { prop: true, punch: true, meta: true, mascot: true }, pmode: "safe", perDay: 2,
    days: DAYS.slice(0, 6), setupDone: false, createdAt: new Date().toISOString() };
}
function user(email: string, pw: string, role: Role, brandId: string | null): User {
  const salt = randomBytes(8).toString("hex");
  return { id: id("user"), email, role, brandId, salt, hash: hashPw(pw, salt) };
}
function seed(): Db {
  const fal = newBrand("fal");
  const sample = (title: string, account: string, when: string, status: QueueItem["status"], caption: string): QueueItem =>
    ({ id: id("post"), brandId: fal.id, title, account, when, status, caption, edited: false, sample: true });
  return {
    users: [user("admin@trendstudio.app", "demo1234", "admin", null), user("brand@fal.ai", "demo1234", "brand", fal.id)],
    brands: [fal],
    queue: [
      sample("Food melodrama: keynote edition", "@bigtech.daily", "Today 18:30", "wait", "Three keynotes, one jacket. At this point it has its own calendar. #ai #tech #madewithfal"),
      sample("Cockroach raid: 95th-minute keeper", "@footy.loop", "Today 21:15", "wait", "95th minute. Everyone panics. The keeper just walks out of the smoke. #football #lastminute"),
      sample("Boss takeover: demo day", "@bigtech.daily", "Yesterday 12:00", "live", "When the demo works on the first try. #tech"),
    ],
    ideas: [], videos: [], social: [], publishJobs: [],
    sessions: {},
  };
}
export async function db(): Promise<Db> {
  if (cache) return cache;
  try { cache = JSON.parse(await readFile(DB_PATH, "utf8")) as Db; }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    cache = seed(); await save();
  }
  cache!.ideas ??= []; cache!.videos ??= []; cache!.social ??= []; cache!.publishJobs ??= [];
  for (const x of [...cache!.videos, ...cache!.queue]) x.account = BRAND_ACCOUNT;
  // Finished videos from before this rule: no Omni clip means no spoken dialogue, so they count as silent.
  for (const x of cache!.videos) if (!x.library && x.status !== "making" && x.silent === undefined && x.routes?.length) x.silent = !x.routes.some((r) => r.includes("omni"));
  // Videos taken out of the library leave the board (their files stay in ciktilar/).
  const keep = libraryIds();
  cache!.videos = cache!.videos.filter((x) => !x.library || keep.has(x.id));
  const b0 = cache!.brands[0];
  // A library copy of a video made on this machine stays hidden while the original is on the board.
  if (b0) for (const lv of libraryVideos(b0.id, BRAND_ACCOUNT).filter((x) => !x.sourceVideoId || !cache!.videos.some((y) => y.id === x.sourceVideoId))) {
    const old = cache!.videos.find((x) => x.id === lv.id);
    if (old) Object.assign(old, { title: lv.title, library: lv.library, silent: lv.silent, estUsd: lv.estUsd }); else cache!.videos.push(lv);
  }
  return cache!;
}
// Saves run one after another (jobs save while requests do), each through a temp file.
let chain: Promise<void> = Promise.resolve();
export function save(): Promise<void> {
  chain = chain.then(async () => {
    await mkdir(dirname(DB_PATH), { recursive: true });
    const tmp = DB_PATH + "." + randomBytes(4).toString("hex") + ".tmp";
    await writeFile(tmp, JSON.stringify(cache, null, 2));
    await rename(tmp, DB_PATH);
  }).catch((e) => console.error("studio save failed:", (e as Error).message));
  return chain;
}

// ---- auth ---------------------------------------------------------------------------------
export async function login(email: string, pw: string) {
  const d = await db();
  const u = d.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
  if (!u) return null;
  const a = Buffer.from(hashPw(pw, u.salt), "hex"), b = Buffer.from(u.hash, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const token = randomBytes(24).toString("hex");
  d.sessions[token] = { userId: u.id, at: new Date().toISOString() };
  await save();
  return { token, user: u };
}
export async function signup(email: string, pw: string, brandName: string) {
  const d = await db();
  if (d.users.some((x) => x.email.toLowerCase() === email.trim().toLowerCase())) return null;
  const b = newBrand(brandName.trim() || "My brand");
  d.brands.push(b);
  d.users.push(user(email.trim(), pw, "brand", b.id));
  await save();
  return login(email, pw);
}
export async function logout(token: string) { const d = await db(); delete d.sessions[token]; await save(); }
export async function sessionUser(token: string | null) {
  if (!token) return null;
  const d = await db();
  const s = d.sessions[token];
  return s ? d.users.find((u) => u.id === s.userId) ?? null : null;
}
export const publicUser = (u: User) => ({ email: u.email, role: u.role, brandId: u.brandId });

// ---- brand setup --------------------------------------------------------------------------
export const FIELDS = ["Investor", "Developer", "Generative media", "Finance", "Marketing", "E-commerce"];
export const HEARD = ["Hackathon", "fal", "e2vc", "FERASET", "X", "LinkedIn", "Instagram", "TikTok", "YouTube", "A friend", "Other"];
const str = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");
const list = (v: unknown, allowed?: readonly string[]) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && (!allowed || allowed.includes(x))))] : [];
export function cleanBrand(old: Brand, p: Record<string, unknown>): Brand {
  const fmtIds = SABLONLAR.map((s) => s.id);
  const m = (p.mascot ?? {}) as Record<string, unknown>;
  const kind = ["animal", "own", "none"].includes(m.kind as string) ? (m.kind as Mascot["kind"]) : old.mascot.kind;
  const logo = str(p.logo, 400_000);
  return {
    ...old,
    name: str(p.name, 60).trim() || old.name,
    logo: logo.startsWith("data:image/") || logo === "" ? logo : old.logo,
    colors: list(p.colors).filter((c) => /^#[0-9a-f]{6}$/i.test(c)).slice(0, 3).concat(old.colors).slice(0, 3),
    tones: list(p.tones, ["Witty", "Nerdy", "Bold", "Wholesome", "Chaotic", "Premium"]),
    markets: list(p.markets, ["US", "TR"]),
    cats: ((c) => (c.includes(ALL_TOPICS) ? [ALL_TOPICS] : c))(list(p.cats, [ALL_TOPICS, ...CATEGORIES.map((c) => c.k)])),
    never: str(p.never, 300),
    fallback: Boolean(p.fallback),
    ctops: list(p.ctops, CLASSIC_TOPICS),
    fmts: list(p.fmts, fmtIds),
    autoFmt: Boolean(p.autoFmt),
    mascot: { kind, animal: ANIMALS.includes(m.animal as string) ? (m.animal as string) : old.mascot.animal, desc: old.mascot.desc ?? "", image: old.mascot.image, card: old.mascot.card },
    styles: Object.fromEntries(STYLES.map((k) => [k, Boolean((p.styles as Record<string, unknown> | undefined)?.[k])])),
    pmode: ["safe", "medium", "danger"].includes(p.pmode as string) ? (p.pmode as Brand["pmode"]) : old.pmode,
    perDay: Math.min(MAX_PER_DAY, Math.max(1, Math.round(Number(p.perDay) || old.perDay))),
    autopilot: old.autopilot, adminPaused: old.adminPaused, // brands can't change these
    days: list(p.days, DAYS),
    heard: HEARD.includes(p.heard as string) ? (p.heard as string) : old.heard,
    field: FIELDS.includes(p.field as string) ? (p.field as string) : old.field,
    setupDone: old.setupDone || Boolean(p.setupDone),
  };
}

// ---- real topics for the dashboard --------------------------------------------------------
type Scored = { id: string; canonical: string; label: string; about?: string; category: string; tier: string;
  stage: string; score: number; markets: string[]; reasons: string[] };
// cats ["All"]: a general account that gets every trending topic in its markets, whatever the category.
export const ALL_TOPICS = "All";
const pretty = (s: string) => s && s !== "unclassified" ? s[0].toUpperCase() + s.slice(1).replace(/[-_]/g, " ") : "Trending";
export async function topicsFor(b: Brand) {
  const all = b.cats.includes(ALL_TOPICS);
  // A complete live snapshot is promoted as one file; fall back to the original pilot/seed.
  const fresh = process.env.STUDIO_TOPICS_DIR ? resolve(BACKEND_ROOT, process.env.STUDIO_TOPICS_DIR) : resolve(TRENDS_DIR, "topic-brain-pilot");
  const dir = existsSync(resolve(fresh, "scored-topics.ndjson")) ? fresh : resolve(BACKEND_ROOT, "studio-seed");
  let rows: Scored[] = [], generatedAt: string | null = null;
  try {
    const live = process.env.STUDIO_TOPICS_DIR ? null : resolve(TRENDS_DIR, "contenthub-live.json");
    if (live && existsSync(live)) {
      const snapshot = JSON.parse(await readFile(live, "utf8"));
      if (!Array.isArray(snapshot.rows)) throw new Error("Invalid live topic snapshot");
      rows = snapshot.rows; generatedAt = snapshot.generatedAt ?? null;
    } else {
      rows = (await readFile(resolve(dir, "scored-topics.ndjson"), "utf8")).split("\n").filter(Boolean).map((l) => JSON.parse(l));
      generatedAt = JSON.parse(await readFile(resolve(dir, "momentum-summary.json"), "utf8")).generatedAt ?? null;
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return { available: false, generatedAt, topics: [] };
  }
  const never = b.never.toLowerCase().split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const r of rows) {
    if (r.tier === "skip" || !["emerging", "rising", "peaking"].includes(r.stage)) continue;
    const name = r.canonical || r.label;
    if (never.some((w) => name.toLowerCase().includes(w) || (r.about ?? "").toLowerCase().includes(w))) continue;
    if (!r.markets.some((m) => b.markets.includes(m))) continue;
    const known = CATEGORIES.find((c) => (all || b.cats.includes(c.k)) && (c.data as readonly string[]).includes(r.category) &&
      (!("markets" in c) || c.markets.some((m) => r.markets.includes(m))));
    // With "All", topics outside our categories (food, animals, science...) come in under their own category name.
    const cat = known ?? (all ? { k: pretty(r.category) } : null);
    if (!cat) continue;
    out.push({ id: r.id, name, about: r.about ?? "", category: cat.k, stage: r.stage, score: r.score,
      satire: r.tier === "satire_only" || cat.k === "US politics", markets: r.markets.filter((m) => ["US", "TR"].includes(m)),
      why: r.reasons?.[0] ?? "" });
  }
  out.sort((a, b2) => b2.score - a.score);
  return { available: true, generatedAt, topics: out.slice(0, 30) };
}

// Our own niche accounts (placeholder handles until the real accounts exist).
// Every post goes out from the brand's own account for now (Cenker, 2026-11-29).
export const BRAND_ACCOUNT = "@contenthub";
const OLD_ACCOUNTS: Record<string, string> = { "Big Tech": "@bigtech.daily", Football: "@footy.loop", "Turkish series": "@dizi.loop",
  "US TV": "@tv.tea", Music: "@drop.daily", Celebrity: "@celeb.loop", Gaming: "@gg.daily", Memes: "@meme.loop",
  "US politics": "@satire.desk", "Money & crypto": "@money.loop", Classic: "@story.loop" };
export const ACCOUNTS: Record<string, string> = Object.fromEntries(Object.keys(OLD_ACCOUNTS).map((k) => [k, BRAND_ACCOUNT]));

// Next free posting slot for a brand, from its days and videos-per-day.
export const MAX_PER_DAY = 10;
// Posting times for n videos a day, spread from 12:00 to 23:00 (one video: 18:30).
export function slotTimes(n: number) {
  if (n <= 1) return ["18:30"];
  return Array.from({ length: n }, (_, i) => {
    const min = Math.round(12 * 60 + (11 * 60 * i) / (n - 1));
    return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
  });
}
export function nextSlot(b: Brand, taken: string[]) {
  const now = new Date();
  for (let d = 0; d < 21; d++) {
    const day = new Date(now.getTime() + d * 86400000);
    const name = DAYS[(day.getDay() + 6) % 7];
    if (!b.days.includes(name)) continue;
    for (const t of slotTimes(b.perDay)) {
      const [h, m] = t.split(":").map(Number);
      const at = new Date(day); at.setHours(h, m, 0, 0);
      if (at <= now) continue;
      const label = (d === 0 ? "Today" : d === 1 ? "Tomorrow" : at.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })) + " " + t;
      if (!taken.includes(label) && !taken.includes(at.toISOString())) return { label, at: at.toISOString() };
    }
  }
  return { label: "Unscheduled", at: undefined };
}

// Free idea suggestions: the hottest matching topics, each paired with one of the brand's formats in rotation,
// and brand styles in rotation. The real fit score comes from the script writer when the idea is written.
export async function suggestIdeas(b: Brand, n = 6): Promise<Idea[]> {
  const d = await db();
  const { topics } = await topicsFor(b);
  const used = new Set(d.ideas.filter((i) => i.brandId === b.id && i.status !== "dismissed").map((i) => i.topic.label.toLowerCase()));
  const picks: IdeaTopic[] = topics.filter((t) => !used.has(t.name.toLowerCase())).slice(0, n).map((t) => ({
    label: t.name, about: t.about, kind: "news", tier: t.satire ? "satire_only" : "allow", markets: t.markets,
    source: "scored-topics " + t.id, category: t.category, stage: t.stage, score: t.score, classic: false }));
  if (picks.length < 3 && b.fallback) {
    const never = b.never.toLowerCase().split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    for (const c of b.ctops.filter((c) => !used.has(c.toLowerCase()) && !never.some((w) => c.toLowerCase().includes(w))).slice(0, 3 - picks.length)) {
      picks.push({ label: c, about: "A classic story people always watch.", kind: "story", tier: "allow", markets: b.markets,
        source: "classic", category: "Classic", stage: "classic", score: 0, classic: true });
    }
  }
  const fmts = b.fmts.length ? b.fmts : formats().map((f) => f.id);
  const styles = Object.entries(b.styles).filter(([k, on]) => on && (k !== "mascot" || b.mascot.kind !== "none")).map(([k]) => k);
  const start = d.ideas.filter((i) => i.brandId === b.id).length;
  const ideas = picks.map((t, i): Idea => ({ id: newId("idea"), brandId: b.id, topic: t, formatId: fmts[(start + i) % fmts.length],
    style: styles.length ? styles[(start + i) % styles.length] : "prop", status: "suggested", createdAt: new Date().toISOString() }));
  d.ideas.unshift(...ideas);
  await save();
  return ideas;
}
