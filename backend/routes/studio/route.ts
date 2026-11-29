import { refreshContenthubTrends } from "../../lib/studio-trends";
// /api/studio/* : Trend Studio (brand product) API. Auth is a session cookie.
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import nodePath from "node:path";
import { Readable } from "node:stream";
import { ACCOUNTS, ANIMALS, CATEGORIES, CLASSIC_TOPICS, DB_PATH, cleanBrand, db, formats, login, logout, newId, nextSlot, publicUser, save,
  sessionUser, signup, suggestIdeas, BRAND_ACCOUNT, topicsFor, type Brand, type Idea, type QueueItem, type User, type Video } from "../../lib/studio";
import { MASCOT_USD, approveMascot, createMascot, mascotImage, mascotSheet, saveUpload, sheetForExisting } from "../../lib/mascot";
import { FAKE, STUDIO_MODEL, characterFiles, cleanBrief, jobDir, formatOptions, mascotName, runStage, stageCost, storyboardFile, suggestMascots, videoFile,
  writeEstimate, writeScript, type Stage } from "../../lib/studio-make";
import type { BrandStyle, PromptPackage } from "../../lib/prompt-agent";
import { anahtar } from "../../lib/env";
import { altyaziVar } from "../../lib/kurgu";
import { canAccessSocialAccount, publishNow, refreshCounts } from "../social/route";
import { PLAN_MODEL, planDirection, planPrompt } from "../../lib/prompt-plan";
import { templateTopics } from "../../lib/template-topics";
import { MEDYA_DIR } from "../../lib/library";
import { INSIGHTS_SCOPE, reelInsights, unseal, FAKE_IG } from "../../lib/instagram";
import { FAKE_TT, ttVideos } from "../../lib/tiktok";
import { BACKEND_ROOT, TRENDS_DIR } from "../../config.mjs";

const COOKIE = "ts_session";
const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(data, { status, headers: { "cache-control": "no-store", ...headers } });
const tokenOf = (r: Request) => r.headers.get("cookie")?.match(new RegExp(COOKIE + "=([a-f0-9]+)"))?.[1] ?? null;
const setCookie = (token: string, maxAge: number) =>
  `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
async function body(r: Request) { try { return (await r.json()) as Record<string, unknown>; } catch { return {}; } }

export async function studio(request: Request, path: string): Promise<Response> {
  const route = request.method + " " + path.replace(/^\/api\/studio/, "");
  // Login wall videos: from the shareable media folder (medya/showcase), else frontend/public/showcase. No session needed.
  const show = route.match(/^GET \/showcase\/(\d{1,2}\.(?:mp4|jpg))$/);
  if (show) {
    const f = [nodePath.join(MEDYA_DIR, "showcase", show[1]), nodePath.join(BACKEND_ROOT, "..", "frontend", "public", "showcase", show[1])].find(existsSync);
    if (!f) return json({ error: "Not found." }, 404);
    return new Response(new Uint8Array(await readFile(f)), { headers: { "content-type": f.endsWith(".mp4") ? "video/mp4" : "image/jpeg", "cache-control": "public, max-age=3600" } });
  }
  if (route === "POST /login") {
    const b = await body(request);
    const res = await login(String(b.email ?? ""), String(b.password ?? ""));
    if (!res) return json({ error: "Wrong email or password." }, 401);
    return json({ user: publicUser(res.user) }, 200, { "set-cookie": setCookie(res.token, 60 * 60 * 24 * 14) });
  }
  if (route === "POST /signup") {
    const b = await body(request);
    const email = String(b.email ?? ""), pw = String(b.password ?? "");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || pw.length < 6) return json({ error: "Use a valid email and a password of 6+ characters." }, 400);
    const res = await signup(email, pw, String(b.brand ?? ""));
    if (!res) return json({ error: "That email already has an account." }, 409);
    return json({ user: publicUser(res.user) }, 200, { "set-cookie": setCookie(res.token, 60 * 60 * 24 * 14) });
  }
  if (route === "GET /options") return json({ categories: CATEGORIES, formats: formats(), classicTopics: CLASSIC_TOPICS, animals: ANIMALS });

  const token = tokenOf(request);
  const u = await sessionUser(token);
  if (route === "POST /logout") {
    if (token) await logout(token);
    return json({ ok: true }, 200, { "set-cookie": setCookie("", 0) });
  }
  if (!u) return json({ error: "Please sign in." }, 401);
  const d = await db();
  const brandOf = (x: User, id?: string | null) => d.brands.find((b) => b.id === (x.role === "admin" ? id ?? x.brandId : x.brandId));

  if (route === "GET /me") return json({ user: publicUser(u), brand: brandOf(u) ?? null });

  if (route === "GET /brand" || route === "POST /brand") {
    const id = new URL(request.url).searchParams.get("id");
    const brand = brandOf(u, id);
    if (!brand) return json({ error: "No brand." }, 404);
    if (request.method === "GET") return json({ brand });
    const next = cleanBrand(brand, await body(request));
    Object.assign(brand, next);
    await save();
    return json({ brand });
  }

  if (route === "GET /dashboard") {
    const brand = brandOf(u, new URL(request.url).searchParams.get("id"));
    if (!brand) return json({ error: "No brand." }, 404);
    const queue = d.queue.filter((q) => q.brandId === brand.id);
    const vids = d.videos.filter((v) => v.brandId === brand.id);
    return json({ brand, topics: await topicsFor(brand),
      counts: { wait: queue.filter((q) => q.status === "wait").length, sched: queue.filter((q) => q.status === "sched").length,
        live: queue.filter((q) => q.status === "live").length, perWeek: brand.perDay * brand.days.length,
        making: vids.filter((v) => v.status === "making").length, ready: vids.filter((v) => v.status === "ready").length,
        ideas: d.ideas.filter((i) => i.brandId === brand.id && ["suggested", "written"].includes(i.status)).length },
      queue: queue.slice(0, 40), mascot: mascotName(brand) });
  }

  // High-level numbers for the brand dashboard: only real data from connected accounts, never made-up numbers.
  if (route === "GET /stats") {
    const brand = brandOf(u, new URL(request.url).searchParams.get("id"));
    if (!brand) return json({ error: "No brand." }, 404);
    const accounts = d.social.filter((a) => a.brandId === brand.id && a.status !== "disconnected" && canAccessSocialAccount(u, a));
    for (const a of accounts) await refreshCounts(a);
    const jobs = d.publishJobs.filter((j) => j.brandId === brand.id && j.status === "published");
    const canSee = (a: (typeof accounts)[number]) => a.status === "connected" && (a.platform === "tiktok" ? a.scopes.includes("video.list") : a.scopes.includes(INSIGHTS_SCOPE));
    const withInsights = accounts.some(canSee);
    if (withInsights) await refreshInsights(jobs);
    // Account-level numbers for the last 7 days, added up over the accounts that report them (null when none does).
    const total = (k: "views7d" | "reach7d" | "followers" | "likes") => {
      const known = accounts.filter((a) => a.status === "connected" && typeof a[k] === "number");
      return known.length ? known.reduce((s, a) => s + (a[k] as number), 0) : null;
    };
    const week = Date.now() - 7 * 86400_000;
    const sum = (k: string, list = jobs) => list.reduce((s, j) => s + (j.insights?.[k] ?? 0), 0);
    // A number only when the network actually reported one for at least one post.
    const known = (k: string, list = jobs) => list.some((j) => typeof j.insights?.[k] === "number") ? sum(k, list) : null;
    const days = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(Date.now() - (6 - i) * 86400_000).toDateString();
      const list = jobs.filter((j) => new Date(j.updatedAt).toDateString() === day);
      return { day: DAYS_SHORT[(new Date(Date.now() - (6 - i) * 86400_000).getDay() + 6) % 7], posts: list.length, views: withInsights ? known("views", list) : null };
    });
    const q = d.queue.filter((x) => x.brandId === brand.id);
    return json({
      connected: accounts.filter((a) => a.status === "connected").map((a) => ({ id: a.id, platform: a.platform, username: a.username, followers: a.followers ?? null,
        mediaCount: a.mediaCount ?? null, likes: a.likes ?? null, views7d: a.views7d ?? null, reach7d: a.reach7d ?? null, autoPublish: a.autoPublish, test: Boolean(a.test),
        privateOnly: a.platform === "tiktok" && process.env.TIKTOK_AUDITED !== "1" })),
      followers: total("followers"), accountViews7d: total("views7d"), accountReach7d: total("reach7d"),
      reconnect: accounts.filter((a) => a.status === "reconnect_required").map((a) => a.username),
      insights: withInsights,
      views: total("views7d") ?? known("views", jobs.filter((j) => Date.parse(j.updatedAt) > week)),
      reach: total("reach7d") ?? known("reach", jobs.filter((j) => Date.parse(j.updatedAt) > week)),
      engagement: jobs.some((j) => j.insights) ? sum("likes") + sum("comments") + sum("shares") + sum("saved") : null,
      published: jobs.length, publishedWeek: jobs.filter((j) => Date.parse(j.updatedAt) > week).length, days,
      top: jobs.slice().sort((a, b) => (b.insights?.views ?? 0) - (a.insights?.views ?? 0) || Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, 5)
        .map((j) => ({ title: d.videos.find((v) => v.id === j.videoId)?.title ?? "Video", platform: j.platform ?? "instagram", permalink: j.permalink ?? null, at: j.updatedAt, views: j.insights?.views ?? null, videoId: j.videoId })),
      queue: { wait: q.filter((x) => x.status === "wait").length, sched: q.filter((x) => x.status === "sched").length, live: q.filter((x) => x.status === "live").length },
    });
  }

  if (route === "GET /queue") {
    const items = d.queue.filter((q) => u.role === "admin" || q.brandId === u.brandId)
      .map((q) => ({ ...q, brand: d.brands.find((b) => b.id === q.brandId)?.name ?? "" }));
    return json({ items });
  }
  const post = route.match(/^POST \/queue\/(post_[a-f0-9]+)\/(caption|approve)$/);
  if (post) {
    const item = d.queue.find((q) => q.id === post[1] && (u.role === "admin" || q.brandId === u.brandId));
    if (!item) return json({ error: "Not found." }, 404);
    if (item.status !== "wait") return json({ error: "Only posts waiting for approval can change." }, 409);
    if (post[2] === "caption") {
      const caption = String((await body(request)).caption ?? "").trim().slice(0, 2200);
      if (!caption) return json({ error: "Caption can't be empty." }, 400);
      if (caption !== item.caption) { item.caption = caption; item.edited = true; }
    } else item.status = "sched";
    await save();
    return json({ item });
  }

  if (route === "GET /autopilot" || route === "POST /autopilot/run") {
    const b = brandOf(u, new URL(request.url).searchParams.get("brand"));
    if (!b) return json({ error: "No brand." }, 404);
    if (request.method === "POST") {
      if (autopilotDisabled() || b.adminPaused) return json({ error: "Automatic videos are paused right now." }, 400);
      if (!b.setupDone) return json({ error: "Finish setup first." }, 400);
      void autopilotBrand(b, true);
    }
    return json(autopilotState(b));
  }

  if (route === "GET /status") {
    return json({ testMode: FAKE, falKey: Boolean(anahtar("FAL_KEY")), model: STUDIO_MODEL, captions: altyaziVar() });
  }

  if (route === "GET /balance") {
    if (u.role !== "admin") return json({ error: "Admins only." }, 403);
    if (FAKE || !anahtar("FAL_KEY")) return json({ balance: null, reason: FAKE ? "test mode" : "no FAL_KEY" });
    const r = await fetch("https://api.fal.ai/v1/account/billing?expand=credits", { headers: { Authorization: `Key ${anahtar("FAL_KEY")}` } }).catch(() => null);
    if (!r?.ok) return json({ balance: null, reason: "fal billing not reachable" });
    const c = (await r.json()).credits ?? {};
    return json({ balance: c.current_balance ?? null, currency: c.currency ?? "USD" });
  }

  // Both paths create and store a canonical reference and its turnaround sheet.
  if (["POST /mascot/create", "POST /mascot/upload", "POST /mascot/sheet", "POST /mascot/approve", "GET /mascot/image", "GET /mascot/sheet"].includes(route)) {
    const b = brandOf(u, new URL(request.url).searchParams.get("brand"));
    if (!b) return json({ error: "No brand." }, 404);
    if (request.method === "GET") {
      const f = route === "GET /mascot/sheet" ? mascotSheet(b) : mascotImage(b);
      if (!f) return json({ error: "No mascot picture yet." }, 404);
      return new Response(new Uint8Array(await readFile(f)), { headers: { "content-type": "image/png", "cache-control": "private, no-cache" } });
    }
    if (MASCOT_BUSY.has(b.id)) return json({ error: "Your mascot is already being prepared." }, 409);
    const req = await body(request);
    const animal = String(req.animal ?? (b.mascot.kind === "animal" ? b.mascot.animal : ""));
    if (route === "POST /mascot/create" && !ANIMALS.includes(animal)) return json({ error: "Pick an animal first." }, 400);
    MASCOT_BUSY.add(b.id);
    const previousMascot = b.mascot;
    const original = JSON.stringify(previousMascot);
    try {
      const candidate = route === "POST /mascot/create" ? { ...b, mascot: { ...b.mascot, kind: "animal" as const, animal } } : b;
      const image = route === "POST /mascot/create" ? await createMascot(candidate) : route === "POST /mascot/approve" ? await approveMascot(b) : route === "POST /mascot/sheet" ? await sheetForExisting(b) : await saveUpload(b, String(req.image ?? ""));
      if (JSON.stringify(b.mascot) !== original) return json({ error: "Mascot changed while preparing. Try again." }, 409);
      b.mascot = { ...b.mascot, kind: route === "POST /mascot/create" ? "animal" : route === "POST /mascot/upload" ? "own" : b.mascot.kind, animal: candidate.mascot.animal, image };
      await save();
      // save() logs I/O failures; verify durable metadata before reporting success.
      try {
        const stored = JSON.parse(await readFile(DB_PATH, "utf8"));
        if (stored.brands?.find((item: { id: string }) => item.id === b.id)?.mascot?.image?.id !== image.id) throw new Error("not saved");
      } catch {
        if (b.mascot.image?.id === image.id) b.mascot = previousMascot;
        return json({ error: "Could not save the character. Please try again." }, 500);
      }
      return json({ brand: b, ...(u.role === "admin" ? { usd: route === "POST /mascot/create" ? MASCOT_USD / 2 : route === "POST /mascot/upload" ? 0 : MASCOT_USD / 2 } : {}) });
    } catch (e) { return json({ error: (e as Error).message.slice(0, 200) }, 502); }
    finally { MASCOT_BUSY.delete(b.id); }
  }
  if (route === "POST /mascot/suggest") {
    const text = String((await body(request)).text ?? "").slice(0, 300);
    if (!text.trim()) return json({ error: "Write a website or a few words." }, 400);
    try { return json(await suggestMascots(text, ANIMALS)); }
    catch (e) { return json({ error: "Suggestion failed: " + (e as Error).message.slice(0, 160) }, 502); }
  }

  // ---- ideas -------------------------------------------------------------------------------
  const brandParam = () => brandOf(u, new URL(request.url).searchParams.get("brand"));
  const ideaView = (i: Idea) => {
    const pkg = i.pkg as PromptPackage | undefined;
    return { ...i, pkg: undefined, fmt: formats().find((f) => f.id === i.formatId) ?? null,
      script: pkg ? { title: pkg.idea?.title, logline: pkg.idea?.logline, hook: pkg.idea?.hook, fit: pkg.fit, safety: pkg.safety,
        shots: pkg.shots?.map((x) => ({ n: x.n, beat: x.beat, action: x.action, start: x.start_s, end: x.end_s })) ?? [],
        captions: pkg.caption?.lines ?? [], brand: pkg.brand, postText: pkg.post_text, mediaUsd: pkg.estimated_media_usd,
        seconds: pkg.format?.length_s ?? pkg.clip?.seconds, warnings: pkg.warnings ?? [], video: pkg.route?.video_model,
        image: pkg.route?.image_model, fallback: pkg.route?.fallback_video_endpoint ?? null, story: pkg.idea?.story ?? "",
        dialogue: pkg.shots?.flatMap((x) => (x.dialogue ?? []).map((l) => ({ shot: x.n, ...l }))) ?? [],
        characters: pkg.characters?.map((c) => ({ name: c.name, look: c.look })) ?? [], clips: pkg.clips?.length ?? 1,
        research: pkg.input?.topic?.research ? { status: pkg.input.topic.research.status, fact: pkg.input.topic.research.fact ?? "",
          sources: pkg.input.topic.research.sources ?? [] } : null,
        cost: pkg.media_cost ? { characters: pkg.media_cost.character_usd, storyboard: pkg.media_cost.storyboard_usd, video: pkg.media_cost.video_usd,
          seconds: pkg.media_cost.billed_video_seconds, storyboardStep: stageCost(pkg, "storyboard", false), direct: stageCost(pkg, "render", false),
          afterStoryboard: stageCost(pkg, "render", true) } : null } : null,
    };
  };
  if (route === "GET /ideas") {
    const brandId = new URL(request.url).searchParams.get("brand");
    const list = d.ideas.filter((i) => i.status !== "dismissed" && (u.role === "admin" ? !brandId || i.brandId === brandId : i.brandId === u.brandId));
    return json({ ideas: list.map((i) => ({ ...ideaView(i), brand: d.brands.find((b) => b.id === i.brandId)?.name ?? "",
      videoId: d.videos.find((v) => v.ideaId === i.id)?.id ?? null })) });
  }
  if (route === "POST /ideas/suggest") {
    const b = brandParam();
    if (!b) return json({ error: "No brand." }, 404);
    if (!b.cats.length && !b.fallback) return json({ error: "Pick at least one topic in Settings first." }, 400);
    const made = await suggestIdeas(b);
    return json({ added: made.length });
  }
  const fmtOpt = route.match(/^GET \/formats\/([a-z0-9-]+)$/);
  if (fmtOpt) { try { return json(formatOptions(fmtOpt[1])); } catch { return json({ error: "Unknown format." }, 404); } }
  const ideaAct = route.match(/^POST \/ideas\/(idea_[a-f0-9]+)\/(estimate|write|dismiss|make)$/);
  if (ideaAct) {
    const idea = d.ideas.find((i) => i.id === ideaAct[1] && (u.role === "admin" || i.brandId === u.brandId));
    if (!idea) return json({ error: "Not found." }, 404);
    const b = d.brands.find((x) => x.id === idea.brandId)!;
    const style = ({ prop: "prop", punch: "punchline", meta: "meta", mascot: "mascot" } as Record<string, BrandStyle>)[idea.style] ?? null;
    const topic = { label: idea.topic.label, about: idea.topic.about, kind: idea.topic.kind, tier: idea.topic.tier, markets: idea.topic.markets, source: idea.topic.source };
    if (ideaAct[2] === "dismiss") { idea.status = "dismissed"; await save(); return json({ ok: true }); }
    const req = await body(request);
    if (ideaAct[2] === "estimate") {
      try { idea.estimate = writeEstimate(topic, idea.formatId, b, style, cleanBrief(req.brief)); }
      catch (e) { return json({ error: (e as Error).message.slice(0, 200) }, 400); }
      await save();
      return json({ estimate: idea.estimate, testMode: FAKE, options: formatOptions(idea.formatId) });
    }
    if (ideaAct[2] === "write") {
      if (!req.confirm) return json({ error: "Confirm the cost first." }, 400);
      if (idea.status === "writing") return json({ error: "Already writing." }, 409);
      await writeIdea(idea, b, cleanBrief(req.brief));
      return json({ idea: ideaView(idea) });
    }
    // make video: storyboard first (recommended, required for satire) or straight to the video
    const pkg = idea.pkg as PromptPackage | undefined;
    if (!pkg || idea.status !== "written") return json({ error: "Write the script first." }, 400);
    if (!req.confirm) return json({ error: "Confirm the cost first." }, 400);
    if (d.videos.some((v) => v.ideaId === idea.id && ["making", "review"].includes(v.status))) return json({ error: "This idea already has a video in progress." }, 409);
    const satire = pkg.safety?.tier === "satire_only";
    const stage: Stage = req.storyboard === false && !satire ? "render" : "storyboard";
    const v = newVideo(b, idea, pkg, stage, false);
    d.videos.unshift(v); await save();
    startStage(v, pkg, stage);
    return json({ video: v });
  }

  // ---- prompt bar: free text -> template, font and logo decision, parody scenario -> video (outside the schedule) ----
  if (route === "POST /prompt") {
    const b = brandOf(u);
    if (!b) return json({ error: "No brand." }, 404);
    const req = await body(request);
    const text = String(req.text ?? "").trim().slice(0, 600);
    if (text.length < 8) return json({ error: "Describe the video in a sentence." }, 400);
    const mode = (["safe", "medium", "danger"] as unknown[]).includes(req.mode) ? req.mode as "safe" | "medium" | "danger" : "safe";
    // The tile shows up at once; planning, script and video run in the background.
    const idea: Idea = { id: newId("idea"), brandId: b.id, formatId: "hibrit-yaratik", style: "prop", status: "suggested", createdAt: new Date().toISOString(),
      topic: { label: text.slice(0, 80), about: text, kind: "story", tier: "allow", markets: b.markets, source: "prompt", category: b.cats[0] ?? "Tech", stage: "prompt", score: 0, classic: false } };
    d.ideas.unshift(idea);
    const v: Video = { id: newId("vid"), brandId: b.id, ideaId: idea.id, title: text.length > 48 ? text.slice(0, 46) + "…" : text, status: "making", stage: "render", step: "planning", stepAt: new Date().toISOString(),
      estUsd: 0, postText: "", satire: false, account: BRAND_ACCOUNT, createdAt: new Date().toISOString(),
      prompt: { text, mode, template: "", needsText: false, logo: false, why: "", planUsd: null, planModel: PLAN_MODEL } };
    d.videos.unshift(v); await save();
    ACTIVE.add(v.id);
    void (async () => {
      try {
        const plan = await planPrompt(text, b.name);
        idea.formatId = plan.template; idea.topic.label = plan.title;
        Object.assign(v, { title: plan.title, step: "writing", stepAt: new Date().toISOString(), prompt: { ...v.prompt!, template: plan.template, needsText: plan.needsText, logo: plan.logo, why: plan.why, planUsd: plan.usd } });
        await save();
        await writeIdea(idea, b, cleanBrief({ direction: planDirection(plan, text, b.name), audio: "auto" }));
        const pkg = idea.pkg as PromptPackage | undefined;
        if (idea.status !== "written" || !pkg) throw new Error(idea.error || "The story could not be written.");
        Object.assign(v, { title: pkg.idea?.title || v.title, postText: pkg.post_text ?? "", estUsd: stageCost(pkg, "render", false), renderUsd: stageCost(pkg, "render", false), step: "characters", stepAt: new Date().toISOString() });
        // The brand's uploaded logo goes to the models as a reference image (not only as text), adapted to the scene.
        if (plan.logo) attachLogo(b, v.id, pkg);
        startStage(v, pkg, "render", async () => { if (v.status === "ready" && mode === "danger") await postPromptVideo(v); });
      } catch (e) {
        console.error("prompt video", v.id, (e as Error).message);
        ACTIVE.delete(v.id); Object.assign(v, { status: "failed", error: readableError((e as Error).message) }); await save();
      }
    })();
    return json({ video: v });
  }

  // ---- videos ------------------------------------------------------------------------------
  if (route === "GET /videos") {
    const list = d.videos.filter((v) => u.role === "admin" || v.brandId === u.brandId);
    for (const v of list) if (v.status === "making" && !ACTIVE.has(v.id)) recover(v);
    return json({ videos: list.map((v) => ({ ...v, file: undefined, hasFile: Boolean(v.file && existsSync(v.file)),
      hasStoryboard: existsSync(storyboardFile(v.id)), characters: v.stage === "characters" || v.prompt ? characterFiles(v.id).length : 0,
      brand: d.brands.find((b) => b.id === v.brandId)?.name ?? "" })) });
  }
  const chM = route.match(/^GET \/videos\/(vid_[a-f0-9]+)\/character\/([1-4])$/);
  if (chM) {
    const v = d.videos.find((x) => x.id === chM[1] && (u.role === "admin" || x.brandId === u.brandId));
    const f = v ? characterFiles(v.id)[Number(chM[2]) - 1] : undefined;
    if (!f) return json({ error: "No picture." }, 404);
    return new Response(new Uint8Array(await readFile(f)), { headers: { "content-type": "image/png", "cache-control": "private, no-store" } });
  }
  const vidAct = route.match(/^(GET|POST) \/videos\/(vid_[a-f0-9]+)\/(file|storyboard|render|approve|discard|retry)$/);
  if (vidAct) {
    const v = d.videos.find((x) => x.id === vidAct[2] && (u.role === "admin" || x.brandId === u.brandId));
    if (!v) return json({ error: "Not found." }, 404);
    if (vidAct[3] === "file" && vidAct[1] === "GET") {
      if (!v.file || !existsSync(v.file)) return json({ error: "No file." }, 404);
      // Videos without dialogue are served without sound; the sound is added on the platform when posting.
      const file = v.silent ? mutedCopy(v.file) : v.file;
      const size = statSync(file).size;
      const range = request.headers.get("range")?.match(/bytes=(\d*)-(\d*)/);
      if (range) {
        const start = range[1] ? Number(range[1]) : 0, end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
        return new Response(Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream, { status: 206, headers: {
          "content-type": "video/mp4", "content-range": `bytes ${start}-${end}/${size}`, "accept-ranges": "bytes", "content-length": String(end - start + 1) } });
      }
      return new Response(new Uint8Array(await readFile(file)), { headers: { "content-type": "video/mp4", "accept-ranges": "bytes", "content-length": String(size) } });
    }
    if (vidAct[3] === "storyboard" && vidAct[1] === "GET") {
      const f = storyboardFile(v.id);
      if (!existsSync(f)) return json({ error: "No storyboard." }, 404);
      return new Response(new Uint8Array(await readFile(f)), { headers: { "content-type": "image/jpeg", "cache-control": "private, no-store" } });
    }
    if (vidAct[1] !== "POST") return json({ error: "Not found." }, 404);
    if (vidAct[3] === "render") {
      if (v.status !== "review") return json({ error: "Only a storyboard waiting for your OK can be made into a video." }, 409);
      if (!(await body(request)).confirm) return json({ error: "Confirm the cost first." }, 400);
      const pkg = d.ideas.find((i) => i.id === v.ideaId)?.pkg as PromptPackage | undefined;
      if (!pkg) return json({ error: "The script for this video is gone." }, 404);
      v.status = "making"; v.stage = "render"; v.step = "characters"; v.stepAt = new Date().toISOString(); v.error = undefined; v.estUsd = (v.storyboardUsd ?? 0) + (v.renderUsd ?? 0);
      await save();
      startStage(v, pkg, "render");
      return json({ video: v });
    }
    // A failed prompt video picks up from its last stage; finished character pictures are reused.
    if (vidAct[3] === "retry") {
      if (v.status !== "failed" || ACTIVE.has(v.id)) return json({ error: "Only a failed video can be retried." }, 409);
      const pkg = d.ideas.find((i) => i.id === v.ideaId)?.pkg as PromptPackage | undefined;
      if (!pkg) return json({ error: "The script for this video is gone." }, 404);
      const stage: Stage = v.stage === "characters" ? "characters" : "render";
      if (!(d.ideas.find((i) => i.id === v.ideaId)?.status === "written")) return json({ error: "Write it again from the prompt bar." }, 409);
      Object.assign(v, { status: "making", step: "characters", stepAt: new Date().toISOString(), error: undefined }); await save();
      startStage(v, pkg, stage, stage === "render" && v.prompt?.mode === "danger" ? async () => { if (v.status === "ready") await postPromptVideo(v); } : undefined);
      return json({ video: v });
    }
    if (vidAct[3] === "discard") {
      if (ACTIVE.has(v.id)) return json({ error: "Wait until this step finishes." }, 409); d.videos = d.videos.filter((x) => x !== v); await save(); return json({ ok: true }); }
    if (v.status !== "ready") return json({ error: "Only finished videos can be approved." }, 409);
    if (v.prompt) { const r = await postPromptVideo(v); return json({ ok: true, posted: r.posted, prompt: true, when: "now" }); }
    const r = await queueVideo(v);
    return json({ ok: true, ...r });
  }

  if (route === "GET /template-topics") return json({ topics: templateTopics() });

  // ---- admin: all trending topics ------------------------------------------------------------
  if (route === "GET /trends") {
    refreshContenthubTrends();
    if (u.role !== "admin") {
      const b = brandOf(u);
      if (!b) return json({ error: "No brand." }, 404);
      return json({ ...(await topicsFor(b)), byStage: null, mine: true });
    }
    const all: Brand = { ...(d.brands[0]), cats: CATEGORIES.map((c) => c.k), markets: ["US", "TR"], never: "" };
    const t = await topicsFor(all);
    let summary = null;
    try { summary = JSON.parse(await readFile(nodePath.join(TRENDS_DIR, "topic-brain-pilot", "momentum-summary.json"), "utf8")).byStage ?? null; } catch { /* optional */ }
    return json({ ...t, byStage: summary });
  }

  if (route === "GET /brands") {
    if (u.role !== "admin") return json({ error: "Admins only." }, 403);
    return json({ brands: d.brands.map((b) => ({ id: b.id, name: b.name, cats: b.cats, pmode: b.pmode, perWeek: b.perDay * b.days.length, mascot: mascotName(b),
      videos: d.videos.filter((v) => v.brandId === b.id).length,
      setupDone: b.setupDone, paused: Boolean(b.adminPaused), waiting: d.queue.filter((q) => q.brandId === b.id && q.status === "wait").length })),
      serverOff: autopilotDisabled() });
  }
  const pauseM = route.match(/^POST \/brands\/(brand_[a-f0-9]+)\/pause$/);
  if (pauseM) {
    if (u.role !== "admin") return json({ error: "Admins only." }, 403);
    const b = d.brands.find((x) => x.id === pauseM[1]);
    if (!b) return json({ error: "Not found." }, 404);
    b.adminPaused = Boolean((await body(request)).paused); await save();
    return json({ paused: b.adminPaused });
  }
  // Mascot card: superpower (= brand promise), personality, catchphrase. Admin only until the brand UI exists.
  const cardM = route.match(/^POST \/brands\/(brand_[a-f0-9]+)\/mascot-card$/);
  if (cardM) {
    if (u.role !== "admin") return json({ error: "Admins only." }, 403);
    const b = d.brands.find((x) => x.id === cardM[1]);
    if (!b) return json({ error: "Not found." }, 404);
    const r = await body(request);
    const s = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
    b.mascot.card = { superpower: s(r.superpower, 200), personality: s(r.personality, 200), catchphrase: s(r.catchphrase, 60) };
    await save();
    return json({ mascot: b.mascot });
  }
  return json({ error: "Not found." }, 404);
}

// ---- background media jobs ----------------------------------------------------------------------
const ACTIVE = new Set<string>();
const MASCOT_BUSY = new Set<string>();
function startStage(v: Video, pkg: PromptPackage, stage: Stage, after?: () => void | Promise<void>) {
  ACTIVE.add(v.id);
  db().then((d) => { const b = d.brands.find((x) => x.id === v.brandId);
    return runStage(pkg, v.id, stage, (step) => { if (step !== v.step) { v.step = step; v.stepAt = new Date().toISOString(); } void save(); }, b ? { name: mascotName(b), file: mascotImage(b), sheet: mascotSheet(b) } : null); })
    .then((r) => {
      if (stage === "storyboard") { v.status = "review"; v.hasStoryboard = true; v.step = "review"; }
      else if (stage === "characters") { v.status = "review"; v.step = "characters"; }
      else { v.status = "ready"; v.file = videoFile(v.id); v.routes = r.routes; v.step = "done"; v.silent = Boolean(r.silent); }
    })
    .catch((e) => { console.error("studio video", v.id, (e as Error).message); v.status = "failed"; v.error = readableError((e as Error).message); })
    .finally(async () => { ACTIVE.delete(v.id); await save(); await after?.(); });
}
function attachLogo(b: Brand, videoId: string, pkg: PromptPackage) {
  const m = b.logo.match(/^data:image\/(png|jpeg|webp|svg\+xml);base64,(.+)$/);
  if (!m || m[1] === "svg+xml") return;
  const dir = jobDir(videoId); mkdirSync(dir, { recursive: true });
  const file = nodePath.join(dir, `logo.${m[1] === "jpeg" ? "jpg" : m[1]}`);
  writeFileSync(file, Buffer.from(m[2], "base64"));
  (pkg as unknown as { ek_referans: { shots: number[]; file: string; label: string }[] }).ek_referans = [{ shots: (pkg.shots ?? []).map((x) => x.n), file,
    label: `the ${b.name} logo; keep its shape, letters and colors, and place it naturally in the scene (printed on clothing, a sign or a screen), lit like the scene` }];
}
function mutedCopy(file: string) {
  const out = file.replace(/\.mp4$/, ".sessiz.mp4");
  if (!existsSync(out)) execFileSync("ffmpeg", ["-v", "error", "-y", "-i", file, "-c:v", "copy", "-an", out]);
  return out;
}
// One plain sentence for the board; the full message stays in the server log and uretim.log.
function readableError(m: string) {
  if (/content_policy_violation|content checker/i.test(m)) return "fal's content filter rejected a picture. Try again, or remove it and rephrase.";
  if (/HTTP (429|502|503|504)|kullanılamıyor/i.test(m)) return "The model is busy right now. Try again in a minute.";
  return m.replace(/\{[\s\S]*$/, "").slice(0, 160);
}
// A job that was running when the server restarted: keep what finished, otherwise mark it failed.
function recover(v: Video) {
  if (v.stage === "render" && existsSync(videoFile(v.id))) { v.status = "ready"; v.file = videoFile(v.id); }
  else if (v.stage === "storyboard" && existsSync(storyboardFile(v.id))) v.status = "review";
  else if (v.stage === "characters" && characterFiles(v.id).length) v.status = "review";
  else { v.status = "failed"; v.error = "The server restarted while this was being made. Remove it and try again."; }
  void save();
}


// ---- shared steps ---------------------------------------------------------------------------------
const styleOf = (idea: Idea) => ({ prop: "prop", punch: "punchline", meta: "meta", mascot: "mascot" } as Record<string, BrandStyle>)[idea.style] ?? null;
const topicOf = (idea: Idea) => ({ label: idea.topic.label, about: idea.topic.about, kind: idea.topic.kind, tier: idea.topic.tier, markets: idea.topic.markets, source: idea.topic.source });
async function writeIdea(idea: Idea, b: Brand, brief: ReturnType<typeof cleanBrief>) {
  idea.status = "writing"; idea.error = undefined; idea.brief = brief; await save();
  try {
    const pkg = await writeScript(topicOf(idea), idea.formatId, b, styleOf(idea), brief);
    idea.pkg = pkg; idea.llmUsd = pkg.llm?.usage?.cost ?? null;
    idea.status = pkg.status === "skipped" ? "skipped" : "written";
    if (pkg.status === "skipped") idea.error = pkg.safety?.reason || "The writer skipped this topic.";
  } catch (e) { console.error("studio write", (e as Error).message); idea.status = "failed"; idea.error = (e as Error).message.slice(0, 300); }
  await save();
}
function newVideo(b: Brand, idea: Idea, pkg: PromptPackage, stage: Stage, auto: boolean): Video {
  return { id: newId("vid"), brandId: b.id, ideaId: idea.id, title: pkg.idea?.title || idea.topic.label, status: "making", auto,
    stage, step: "queued", estUsd: stage === "storyboard" ? stageCost(pkg, "storyboard", false) : stageCost(pkg, "render", false),
    storyboardUsd: stage === "storyboard" ? stageCost(pkg, "storyboard", false) : 0, renderUsd: stageCost(pkg, "render", stage === "storyboard"),
    postText: pkg.post_text ?? "", satire: pkg.safety?.tier === "satire_only", account: ACCOUNTS[idea.topic.category] ?? "@trendstudio",
    createdAt: new Date().toISOString() };
}
// Into the posting queue. Safe: everything waits for the brand's OK. Medium: only satire waits. Dangerous: nothing waits.
async function queueVideo(v: Video) {
  const d = await db();
  const b = d.brands.find((x) => x.id === v.brandId)!;
  const needsOk = b.pmode === "safe" || (b.pmode === "medium" && v.satire);
  const mine = d.queue.filter((q) => q.brandId === b.id);
  const { label: when, at } = nextSlot(b, [...mine.map((q) => q.when), ...mine.flatMap((q) => (q.at ? [q.at] : []))]);
  d.queue.unshift({ id: newId("post"), brandId: b.id, title: v.title, account: v.account, when, at, videoId: v.id,
    status: needsOk ? "wait" : "sched", caption: v.postText, edited: false, sample: false });
  v.status = "approved"; await save();
  return { needsOk, when };
}

// Prompt videos skip the schedule: approving one posts it now.
async function postPromptVideo(v: Video) {
  const d = await db();
  const q: QueueItem = { id: newId("post"), brandId: v.brandId, title: v.title, account: v.account, when: "Now", at: new Date().toISOString(), videoId: v.id,
    status: "sched", caption: v.postText, edited: false, sample: false, posting: true };
  // Instagram publishing is shelved for now (Cenker, 2026-11-29): without a connection the video is approved and waits in the queue.
  const r = await publishNow(d, v.brandId, v.id, v.postText, q.id);
  const waiting = "error" in r;
  if (waiting) Object.assign(q, { posting: false, when: "Approved" });
  d.queue.unshift(q); v.status = "approved"; await save();
  return { ok: true as const, posted: !waiting };
}

// ---- autopilot -------------------------------------------------------------------------------------
// On each of the brand's posting days it makes perDay videos, one at a time: best fresh idea -> script (with web check for
// news) -> video straight away -> posting queue by mode. Always on for brands that finished setup (Sude, 2026-11-28);
// only an admin can pause a brand. STUDIO_AUTOPILOT=off stops it for the whole server. A day never gets more than perDay attempts plus 2 retries.
// Automatic generation is disabled until Cenker approves it.
function autopilotDisabled(): boolean { return true; }
const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const AUTO_BUSY = new Set<string>();
const today = () => new Date().toDateString();
const todayName = () => DAY_NAMES[(new Date().getDay() + 6) % 7];
function autopilotState(b: Brand) {
  const d = cache();
  const mine = (d?.videos ?? []).filter((v) => v.brandId === b.id && v.auto && new Date(v.createdAt).toDateString() === today());
  const made = mine.filter((v) => v.status !== "failed").length;
  return { on: b.setupDone, postingDay: b.days.includes(todayName()), target: b.perDay, made, failed: mine.length - made,
    working: AUTO_BUSY.has(b.id), paused: autopilotDisabled(), adminPaused: Boolean(b.adminPaused) };
}
let dbRef: Awaited<ReturnType<typeof db>> | null = null;
const cache = () => dbRef;
async function autopilotBrand(b: Brand, now = false) {
  if (AUTO_BUSY.has(b.id) || autopilotDisabled()) return;
  const d = (dbRef = await db());
  if (b.adminPaused || !b.setupDone || (!now && !b.days.includes(todayName()))) return;
  const st = autopilotState(b);
  if (st.made >= b.perDay || st.made + st.failed >= b.perDay + 2) return;
  AUTO_BUSY.add(b.id);
  try {
    let idea = pickIdea(d.ideas, b.id);
    if (!idea) { await suggestIdeas(b); idea = pickIdea(d.ideas, b.id); }
    if (!idea) { console.log(`autopilot ${b.name}: no topics today`); return; }
    if (idea.status !== "written") await writeIdea(idea, b, cleanBrief({ research: !idea.topic.classic }));
    const pkg = idea.pkg as PromptPackage | undefined;
    if (idea.status !== "written" || !pkg) { console.log(`autopilot ${b.name}: ${idea.topic.label} ${idea.status}`); return; }
    const v = newVideo(b, idea, pkg, "render", true);
    d.videos.unshift(v); await save();
    await new Promise<void>((done) => startStage(v, pkg, "render", async () => { if (v.status === "ready") await queueVideo(v); done(); }));
  } catch (e) { console.error("autopilot", b.name, (e as Error).message); }
  finally { AUTO_BUSY.delete(b.id); }
}
function pickIdea(ideas: Idea[], brandId: string) {
  return ideas.filter((i) => i.brandId === brandId && (i.status === "suggested" || i.status === "written") && !(dbRef?.videos ?? []).some((v) => v.ideaId === i.id))
    .sort((a, c) => Number(c.status === "written") - Number(a.status === "written") || c.topic.score - a.topic.score)[0];
}
async function autopilotTick() {
  const d = (dbRef = await db());
  for (const b of d.brands) if (b.setupDone && !b.adminPaused) await autopilotBrand(b).catch(() => {});
}
if (!autopilotDisabled()) {
  setTimeout(() => void autopilotTick(), 30_000);
  setInterval(() => void autopilotTick(), Number(process.env.STUDIO_AUTOPILOT_EVERY_MS) || 10 * 60_000).unref();
}

const DAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
// Per-post views (Instagram: insights permission; TikTok: video.list), refreshed at most hourly.
async function refreshInsights(jobs: { mediaId?: string; accountId: string; platform?: string; insights?: Record<string, number>; insightsAt?: string }[]) {
  const d = await db();
  let changed = false;
  const fresh = (j: (typeof jobs)[number]) => j.mediaId && !(j.insightsAt && Date.now() - Date.parse(j.insightsAt) < 3600_000);
  // TikTok: one video list per account, matched by post id.
  if (!FAKE_TT) for (const a of d.social.filter((x) => x.platform === "tiktok" && x.tokenEnc && x.status === "connected" && x.scopes.includes("video.list"))) {
    const mine = jobs.filter((j) => j.accountId === a.id && fresh(j));
    if (!mine.length) continue;
    try {
      const byId = new Map((await ttVideos(unseal(a.tokenEnc!))).map((v) => [v.id, v]));
      for (const j of mine) { const v = byId.get(j.mediaId!); if (v) j.insights = { views: v.views, likes: v.likes, comments: v.comments, shares: v.shares }; j.insightsAt = new Date().toISOString(); }
      changed = true;
    } catch (e) { console.error("tiktok stats:", (e as Error).message); }
  }
  if (FAKE_IG) { if (changed) await save(); return; }
  for (const j of jobs.slice(0, 30)) {
    if ((j.platform ?? "instagram") !== "instagram" || !fresh(j)) continue;
    const a = d.social.find((x) => x.id === j.accountId);
    if (!a?.tokenEnc) continue;
    try { j.insights = await reelInsights(j.mediaId!, unseal(a.tokenEnc)); j.insightsAt = new Date().toISOString(); changed = true; }
    catch (e) { console.error("insights:", (e as Error).message); j.insightsAt = new Date().toISOString(); }
  }
  if (changed) await save();
}
