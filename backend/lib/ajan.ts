import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { appendFileSync, createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { Readable } from "node:stream";
import { BACKEND_ROOT } from "../config.mjs";
import { formatDna, researchStory } from "./ajan-baglam";
import { coz } from "./beyinler";
import { havuz, videoYolu } from "./kaynak";
import { estimateTextCost, type ModelUsage } from "./llm";
import {
  loadTemplate, loadTopic, PlanValidationError, toMarkdown, writePrompts,
  type AudioMode, type Dialogue, type PromptPackage, type RunOptions,
} from "./prompt-agent";

const accessModes = ["safe", "medium", "full"] as const;
type Access = (typeof accessModes)[number];
type Phase = "research" | "planning" | "plan" | "preview" | "review" | "rendering" | "done" | "skipped" | "failed" | "rejected";
type TextCall = { stage: "dna" | "research" | "plan"; model: string; input?: number; output?: number; reportedUsd?: number; estimatedUsd?: number; searches?: number };
type Job = { id: string; mode: Access; phase: Phase; error?: string; textCalls?: TextCall[]; tur?: string; reference?: string; created?: string; retryOf?: string };
type Input = { tur: string; topic: string; direction: string; reference?: string; mode: Access; parts: number; audio: AudioMode; model: "template" | "omni" | "flux"; research: boolean; lines: Dialogue[]; retryOf?: string };
const audioModes = ["auto", "dialogue", "captions", "silent"] as const;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

function field(value: unknown, max: number) {
  if (value === undefined) return "";
  if (typeof value !== "string" || value.length > max) throw new Error("Metin alanlarından biri geçersiz veya fazla uzun.");
  return value.trim();
}

function oneOf<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !options.some((option) => option === value)) throw new Error("Geçersiz üretim seçimi.");
  return value as T;
}

function parseInput(value: Partial<Input>): Input {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Geçersiz üretim isteği.");
  const tur = field(value.tur, 80);
  if (!/^[a-z0-9-]+$/.test(tur)) throw new Error("Bir video tarzı seç.");
  const topic = field(value.topic, 2000);
  const direction = field(value.direction, 4000);
  const reference = field(value.reference, 80) || undefined;
  // Konu ya da referans verilmezse ajan tarzın en çok izlenen örneğini referans alır.
  if (value.lines !== undefined && (!Array.isArray(value.lines) || value.lines.length > 20)) throw new Error("Replik listesi geçersiz.");
  const lines = (value.lines ?? []).map((line) => {
    const speaker = field(line?.speaker, 80);
    const text = field(line?.line, 240);
    if (!speaker || !text) throw new Error("Her replikte konuşmacı ve satır gerekli.");
    return { speaker, line: text };
  });
  const parts = value.parts ?? 1;
  if (!Number.isInteger(parts) || parts < 1) throw new Error("Klip sayısı pozitif tam sayı olmalı.");
  if (value.research !== undefined && typeof value.research !== "boolean") throw new Error("Web araması seçimi geçersiz.");
  return {
    tur, topic, direction, reference, parts, lines, research: value.research ?? false,
    retryOf: typeof value.retryOf === "string" && uuid.test(value.retryOf) ? value.retryOf : undefined,
    mode: oneOf(value.mode, accessModes, "safe"),
    audio: oneOf(value.audio, audioModes, "auto"),
    model: oneOf(value.model, ["template", "omni", "flux"], "template"),
  };
}

function runMedia(packagePath: string, stage: "preview" | "render") {
  const tsx = createRequire(import.meta.url).resolve("tsx/cli");
  // Çıktı iş klasöründe uretim.log'a yazılır: model geçişi (Omni → FLUX) ve sağlayıcı hatası orada görünür.
  const log = path.join(path.dirname(packagePath), "uretim.log");
  return new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, [tsx, path.join(BACKEND_ROOT, "uret-plan.ts"), packagePath,
      "--maliyet-atla", stage === "preview" ? "--storyboard" : "--onaylandi"], { cwd: BACKEND_ROOT, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    const keep = (chunk: Buffer) => { out += chunk.toString(); };
    child.stdout.on("data", keep);
    child.stderr.on("data", keep);
    child.once("error", reject);
    child.once("close", (code) => {
      appendFileSync(log, `--- ${stage} ${new Date().toISOString()} (çıkış ${code})\n${out}\n`);
      if (code === 0) return resolve();
      const last = out.split("\n").map((line) => line.trim()).filter((line) => /error|hata|reddedildi|tamamlayamadı/i.test(line)).pop();
      reject(new Error(`Medya üretimi tamamlanamadı${last ? `: ${last.slice(0, 300)}` : "."}`));
    });
  });
}

function atomic(file: string, value: string) {
  const next = file + ".tmp";
  writeFileSync(next, value, "utf-8");
  renameSync(next, file);
}

function mediaResponse(req: Request, file: string, type: string) {
  const size = statSync(file).size;
  const headers = new Headers({ "Content-Type": type, "Cache-Control": "private, no-store", "Accept-Ranges": "bytes" });
  const range = req.headers.get("range");
  const match = range?.match(/^bytes=(\d*)-(\d*)$/);
  const start = match?.[1] ? Number(match[1]) : match?.[2] ? Math.max(0, size - Number(match[2])) : 0;
  const end = match?.[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  if (range && (!match || (!match[1] && !match[2]) || start >= size || start > end)) {
    headers.set("Content-Range", "bytes */" + size);
    return new Response(null, { headers, status: 416 });
  }
  headers.set("Content-Length", String(end - start + 1));
  if (range) headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  const stream = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream<Uint8Array>;
  return new Response(stream, { headers, status: range ? 206 : 200 });
}

export function createAgentRoute(options: {
  root?: string;
  planner?: typeof writePrompts;
  research?: typeof researchStory;
  dna?: typeof formatDna;
  produce?: typeof runMedia;
} = {}) {
  const root = options.root ?? path.join(BACKEND_ROOT, "ciktilar");
  const planner = options.planner ?? writePrompts;
  const produce = options.produce ?? runMedia;
  const active = new Set<string>();
  const packet = (id: string) => path.join(root, "ajan", id, `ajan-${id}.json`);
  const folder = (id: string) => path.join(root, "uretim", `ajan-${id}`);
  const statusPath = (id: string) => path.join(path.dirname(packet(id)), "status.json");
  const storyboard = (id: string) => path.join(folder(id), "storyboard.jpg");
  const video = (id: string) => path.join(folder(id), "sonuc.mp4");
  const frame = (id: string, n: number) => path.join(folder(id), `storyboard-${n}.png`);
  const update = (job: Job, phase: Phase, error?: string) => {
    job.phase = phase;
    job.error = error;
    atomic(statusPath(job.id), JSON.stringify(job));
  };
  function record(job: Job, stage: TextCall["stage"], data: ModelUsage & { searches?: number }) {
    const input = data.usage.prompt_tokens;
    const output = data.usage.completion_tokens;
    const estimate = typeof input === "number" && typeof output === "number" ? estimateTextCost(data.model, input, output) : null;
    (job.textCalls ??= []).push({
      stage, model: data.model, input, output, searches: data.searches,
      reportedUsd: Number.isFinite(data.usage.cost) ? data.usage.cost : undefined,
      estimatedUsd: estimate === null ? undefined : estimate + ((data.searches ?? 0) * 0.007),
    });
    update(job, job.phase);
  }

  function present(job: Job) {
    const plan: PromptPackage | undefined = existsSync(packet(job.id)) ? JSON.parse(readFileSync(packet(job.id), "utf-8")) : undefined;
    const url = (asset: string) => `/api/ajan?id=${job.id}&asset=${asset}`;
    const renderRoutes = path.join(folder(job.id), "klip-rotalari.json");
    return {
      ...job,
      renderRoutes: job.phase === "done" && existsSync(renderRoutes) ? JSON.parse(readFileSync(renderRoutes, "utf-8")) as string[] : undefined,
      plan: plan?.status === "ok" ? {
        idea: plan.idea, route: plan.route, media_cost: plan.media_cost, warnings: plan.warnings,
        shots: plan.shots.map(({ n, duration_s, action, dialogue }) => ({ n, duration_s, action, dialogue, caption: plan.caption?.lines.find((line) => line.shot === n)?.text })),
      } : undefined,
      reason: plan?.safety.reason,
      research: plan?.input.topic.research,
      storyboard: existsSync(storyboard(job.id)) ? url("storyboard") : undefined,
      frames: plan?.status === "ok" ? plan.shots.map(({ n }) => existsSync(frame(job.id, n)) ? `${url("frame")}&n=${n}` : null) : [],
      video: job.phase === "done" ? url("video") : undefined,
      package: plan ? url("plan") : undefined,
    };
  }

  async function run(job: Job, work: () => Promise<void>) {
    active.add(job.id);
    try { await work(); }
    catch (error) {
      const message = error instanceof PlanValidationError ? error.message : job.phase === "research" ? "Konu için web araştırması tamamlanamadı." : error instanceof Error && error.message.startsWith("Medya üretimi") ? error.message : "Ajan bu aşamayı tamamlayamadı.";
      console.error(`Ajan ${job.id} (${job.phase})`, error instanceof Error ? error.message : error);
      update(job, "failed", message);
    } finally { active.delete(job.id); }
  }

  async function media(job: Job, stage: "preview" | "render") {
    update(job, stage === "preview" ? "preview" : "rendering");
    await produce(packet(job.id), stage);
    if (!existsSync(stage === "preview" ? storyboard(job.id) : video(job.id))) throw new Error("Beklenen medya dosyası yazılmadı.");
    update(job, stage === "preview" ? "review" : "done");
  }

  // İşin dosyalardan okunan adımları: hangi aşama bitti, hangisi sürüyor.
  function steps(job: Job) {
    const dir = folder(job.id);
    const files = existsSync(dir) ? readdirSync(dir) : [];
    const has = (re: RegExp) => files.filter((f) => re.test(f)).length;
    const calls = job.textCalls ?? [];
    const plan: PromptPackage | undefined = existsSync(packet(job.id)) ? JSON.parse(readFileSync(packet(job.id), "utf-8")) : undefined;
    const characters = plan?.status === "ok" ? plan.characters.length : 0;
    const shots = plan?.status === "ok" ? plan.shots.length : 0;
    const log = path.join(path.dirname(packet(job.id)), "uretim.log");
    const switched = existsSync(log) ? readFileSync(log, "utf-8").split("\n").filter((l) => l.includes(" → ")).map((l) => l.trim()) : [];
    return [
      { key: "dna", done: calls.some((c) => c.stage === "dna") },
      ...(calls.some((c) => c.stage === "research") || job.phase === "research" ? [{ key: "research", done: calls.some((c) => c.stage === "research") }] : []),
      { key: "plan", done: Boolean(plan) },
      { key: "character", done: characters > 0 && has(/^karakter-\d+-sheet\.png$/) >= characters, count: `${has(/^karakter-\d+-sheet\.png$/)}/${characters || "?"}` },
      { key: "storyboard", done: existsSync(storyboard(job.id)), count: `${has(/^storyboard-\d+\.png$/)}/${shots || "?"}` },
      { key: "video", done: existsSync(video(job.id)), count: `${has(/^klip-[a-f0-9]+\.mp4$/)} klip`, switched },
    ];
  }

  const missing = () => Response.json({ hata: "Ajan işi bulunamadı." }, { status: 404 });
  return async function route(req: Request) {
    const params = new URL(req.url).searchParams;
    if (req.method === "GET" && params.has("liste")) {
      const dir = path.join(root, "ajan");
      const jobs = (existsSync(dir) ? readdirSync(dir) : []).filter((id) => uuid.test(id) && existsSync(statusPath(id)))
        .map((id) => JSON.parse(readFileSync(statusPath(id), "utf-8")) as Job)
        .filter((job) => job.tur)
        .sort((a, b) => (b.created ?? "").localeCompare(a.created ?? ""))
        .slice(0, 40);
      return Response.json(jobs.map((job) => ({ ...present(job), steps: steps(job), active: active.has(job.id) })));
    }
    const id = params.get("id");
    if (id !== null) {
      if (!uuid.test(id) || !existsSync(statusPath(id))) return missing();
      const job: Job = JSON.parse(readFileSync(statusPath(id), "utf-8"));
      if (!active.has(id) && ["research", "planning", "preview", "rendering"].includes(job.phase)) {
        if (job.phase === "rendering" && existsSync(video(id))) update(job, "done");
        else if (job.phase === "preview" && existsSync(storyboard(id))) update(job, "review");
        else update(job, "failed", "Ajan çalışırken sunucu yeniden başladı.");
      }
      if (req.method === "POST") {
        if (job.phase !== "review" || active.has(id) || !existsSync(storyboard(id))) {
          return Response.json({ hata: "Onay bekleyen storyboard yok." }, { status: 409 });
        }
        const body = await req.json().catch(() => ({}));
        if (body?.action === "reject") {
          update(job, "rejected");
          return Response.json(present(job));
        }
        void run(job, () => media(job, "render"));
        return Response.json(present(job), { status: 202 });
      }
      const asset = params.get("asset");
      if (asset === "storyboard" && existsSync(storyboard(id))) return mediaResponse(req, storyboard(id), "image/jpeg");
      const n = Number(params.get("n"));
      if (asset === "frame" && Number.isInteger(n) && n > 0 && existsSync(frame(id, n))) return mediaResponse(req, frame(id, n), "image/png");
      if (asset === "video" && job.phase === "done" && existsSync(video(id))) return mediaResponse(req, video(id), "video/mp4");
      if (asset === "plan" && existsSync(packet(id))) return new Response(readFileSync(packet(id), "utf-8"), { headers: { "Content-Type": "application/json; charset=utf-8" } });
      if (asset) return missing();
      return Response.json(present(job));
    }
    if (req.method === "GET") {
      const tur = params.get("tur") ?? "";
      if (!/^[a-z0-9-]+$/.test(tur)) return missing();
      try {
        const template = loadTemplate(tur);
        const endpoint = coz(tur).klip.veri.endpoint;
        const omni = endpoint.startsWith("google/gemini-omni-flash/");
        return Response.json({
          omni, seconds: template.length_s, maxParts: template.max_parts ?? 1,
          multipart: omni || endpoint.startsWith("minimax/h3") || endpoint === "blackforestlabs/flux-3-max/image-to-video",
          omniAvailable: template.length_s >= 3 && template.length_s <= 15,
          fluxAvailable: template.length_s >= 5 && template.length_s <= 20,
        });
      } catch { return missing(); }
    }

    let reference: ReturnType<typeof havuz>[number] | undefined;
    let input: Input, topic: ReturnType<typeof loadTopic>, template: ReturnType<typeof loadTemplate>, config: RunOptions;
    try {
      input = parseInput(await req.json());
      template = loadTemplate(input.tur);
      reference = input.reference ? havuz().find((item) => item.id === input.reference && item.kategori === input.tur)
        : !input.topic && !input.direction ? enIyiOrnek(input.tur) : undefined;
      if (input.reference && !reference) throw new Error("Örnek video seçili tarza ait olmalı.");
      topic = loadTopic(input.topic || input.direction || `${template.name} tarzında yeni bir hikâye`);
      if (reference) topic = { ...topic, reference_style: { idea: reference.concept, hook: reference.hook_0_3s, format: reference.format, edit: reference.execution, audio: reference.audio } };
      if (input.model === "omni" && (template.length_s < 3 || template.length_s > 15)) throw new Error("Bu tarzın klip süresi Omni ile uyumlu değil.");
      if (input.model === "flux" && (template.length_s < 5 || template.length_s > 20)) throw new Error("Bu tarzın klip süresi FLUX ile uyumlu değil.");
      config = {
        parts: input.parts,
        route: input.model === "omni" ? { klip: "omni-flash-1-2-reference" } : input.model === "flux" ? { klip: "flux-3-max-i2v" } : undefined,
        brief: { direction: input.direction, audio: input.audio, lines: input.lines, reference: input.reference },
        validateTimeline: true,
      };
      await writePrompts(topic, template, null, { ...config, dryRun: true });
    } catch (error) {
      return Response.json({ hata: error instanceof Error ? error.message : "İstek okunamadı." }, { status: 400 });
    }
    const job: Job = { id: randomUUID(), phase: "planning", mode: input.mode, tur: input.tur, reference: input.reference, created: new Date().toISOString(), retryOf: input.retryOf };
    mkdirSync(path.dirname(packet(job.id)), { recursive: true });
    update(job, "planning");
    void run(job, async () => {
      if (topic.tier !== "skip") {
        const dna = await (options.dna ?? formatDna)(input.tur, reference, (usage) => record(job, "dna", usage));
        config.brief = { ...config.brief, dna };
        if (topic.kind === "news" || input.research) {
          update(job, "research");
          const research = await (options.research ?? researchStory)(topic, template, input.direction, dna);
          topic = { ...topic, research };
          if (research.billing) record(job, "research", research.billing);
          update(job, "planning");
        }
      }
      config.onUsage = (usage) => record(job, "plan", usage);
      const result = await planner(topic, template, null, config).catch((error) => {
        if (!(error instanceof PlanValidationError)) throw error;
        return planner(topic, template, null, { ...config, brief: { ...config.brief, repair: error.message } });
      });
      const plan = result.package;
      if (!plan) throw new Error("Ajan planı yazılmadı.");
      atomic(packet(job.id), JSON.stringify(plan, null, 2));
      atomic(packet(job.id).replace(/\.json$/, ".md"), toMarkdown(plan));
      if (plan.status === "skipped") update(job, "skipped");
      else if (job.mode === "safe") update(job, "plan");
      else {
        await media(job, "preview");
        if (job.mode === "full" && plan.safety.tier === "allow") await media(job, "render");
      }
    });
    return Response.json(present(job), { status: 202 });
  };
}

// Tarzın referans örneği: çözümlemesi olan ve yerelde videosu bulunanlar önce, sonra izlenmeye göre.
const sayi = (v: unknown) => { const m = String(v ?? "").match(/([\d.]+)\s*([KMB])?/i); return m ? Number(m[1]) * ({ K: 1e3, M: 1e6, B: 1e9 }[m[2]?.toUpperCase() as "K"] ?? 1) : 0; };
function enIyiOrnek(tur: string) {
  return havuz().filter((item) => item.kategori === tur && videoYolu(item.id))
    .sort((a, b) => Number(existsSync(path.join(BACKEND_ROOT, "beyin", "analiz", `${b.id}.json`))) - Number(existsSync(path.join(BACKEND_ROOT, "beyin", "analiz", `${a.id}.json`))) || sayi(b.views) - sayi(a.views))[0];
}
