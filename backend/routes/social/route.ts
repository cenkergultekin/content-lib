// Social accounts and publishing (Instagram for now).
//   GET    /api/integrations/instagram/connect        start OAuth (302 to Instagram)
//   GET    /api/integrations/instagram/callback       finish OAuth, back to Settings
//   GET    /api/integrations/instagram/accounts       connected accounts (no tokens)
//   PATCH  /api/integrations/instagram/accounts/:id   { autoPublish }
//   POST   /api/integrations/instagram/accounts/:id/publish   { contentId, caption } -> 202 { jobId, status }
//   DELETE /api/integrations/instagram/accounts/:id   disconnect
//   POST   /api/integrations/instagram/deauthorize | data-deletion   Meta callbacks (signed_request)
//   GET    /api/publish-jobs/:id                      job status
//   GET    /api/media/:videoId.mp4?exp&sig            the video file, for Meta to download (signed, expiring)
import { createReadStream, existsSync, statSync } from "node:fs";
import { Readable } from "node:stream";
import { db, newId, save, sessionUser, type PublishJob, type QueueItem, type SocialAccount, type User } from "../../lib/studio";
import { videoFile } from "../../lib/studio-make";
import * as ig from "../../lib/instagram";

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });
const back = (q: string) => new Response(null, { status: 302, headers: { location: `${ig.IG.frontend()}/studio/settings?${q}#social` } });
const tokenOf = (r: Request) => r.headers.get("cookie")?.match(/ts_session=([a-f0-9]+)/)?.[1] ?? null;
const now = () => new Date().toISOString();

export function accountView(a: SocialAccount) {
  const { tokenEnc: _t, ...rest } = a;
  return { ...rest, insights: a.scopes.includes(ig.INSIGHTS_SCOPE) };
}
const jobView = (j: PublishJob) => ({ id: j.id, accountId: j.accountId, videoId: j.videoId, status: j.status, error: j.error ?? null,
  permalink: j.permalink ?? null, mediaId: j.mediaId ?? null, createdAt: j.createdAt, updatedAt: j.updatedAt });

export async function social(request: Request, path: string): Promise<Response> {
  const url = new URL(request.url);
  const route = request.method + " " + path;

  // Public: the signed video link Meta downloads from.
  const media = path.match(/^\/api\/media\/(vid_[a-f0-9]+)\.mp4$/);
  if (media && (request.method === "GET" || request.method === "HEAD")) {
    if (!ig.mediaOk(media[1], url.searchParams.get("exp"), url.searchParams.get("sig"))) return new Response("Forbidden", { status: 403 });
    const f = videoFile(media[1]);
    if (!existsSync(f)) return new Response("Not found", { status: 404 });
    const size = statSync(f).size;
    const range = request.headers.get("range")?.match(/bytes=(\d*)-(\d*)/);
    const start = range?.[1] ? Number(range[1]) : 0, end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    const headers = { "content-type": "video/mp4", "accept-ranges": "bytes", "content-length": String(end - start + 1), "cache-control": "private, max-age=3600",
      ...(range ? { "content-range": `bytes ${start}-${end}/${size}` } : {}) };
    if (request.method === "HEAD") return new Response(null, { status: range ? 206 : 200, headers });
    return new Response(Readable.toWeb(createReadStream(f, { start, end })) as ReadableStream, { status: range ? 206 : 200, headers });
  }

  // Meta callbacks: deauthorize / data deletion.
  if (route === "POST /api/integrations/instagram/deauthorize" || route === "POST /api/integrations/instagram/data-deletion") {
    const form = new URLSearchParams(await request.text());
    const data = ig.parseSignedRequest(form.get("signed_request"));
    if (!data?.user_id) return json({ error: "Bad signed_request." }, 400);
    const d = await db();
    for (const a of d.social.filter((x) => x.platformUserId === String(data.user_id))) disconnect(d, a);
    if (path.endsWith("data-deletion")) d.social = d.social.filter((x) => x.platformUserId !== String(data.user_id));
    await save();
    const code = newId("del");
    return json(path.endsWith("data-deletion") ? { url: `${ig.IG.frontend()}/studio`, confirmation_code: code } : { ok: true });
  }

  const u = await sessionUser(tokenOf(request));
  if (route === "GET /api/integrations/instagram/callback") {
    const st = ig.takeState(url.searchParams.get("state"));
    if (!st) return back("ig=error&reason=state");
    if (url.searchParams.get("error")) return back("ig=denied");
    const code = url.searchParams.get("code");
    if (!code) return back("ig=error&reason=code");
    try {
      const short = await ig.exchangeCode(code);
      const missing = ig.REQUIRED_SCOPES.filter((s) => !short.permissions.includes(s));
      if (missing.length) return back("ig=scopes");
      const long = await ig.longLived(short.token);
      const who = await ig.me(long.token);
      const d = await db();
      const t = now();
      let a = d.social.find((x) => x.brandId === st.brandId && x.platform === "instagram" && x.platformUserId === who.userId);
      if (!a) { a = { id: newId("soc"), brandId: st.brandId, userId: st.userId, platform: "instagram", platformUserId: who.userId, username: who.username,
        accountType: who.accountType, tokenEnc: null, scopes: [], tokenExpiresAt: null, tokenIssuedAt: null, status: "connected", autoPublish: false, createdAt: t, updatedAt: t };
        d.social.push(a); }
      Object.assign(a, { userId: st.userId, username: who.username, accountType: who.accountType, picture: who.picture, tokenEnc: ig.seal(long.token),
        scopes: short.permissions, tokenIssuedAt: t, tokenExpiresAt: new Date(Date.now() + long.expiresIn * 1000).toISOString(), status: "connected",
        followers: who.followers, mediaCount: who.mediaCount, statsAt: t, test: ig.FAKE_IG || undefined, updatedAt: t });
      await save();
      return back("ig=connected");
    } catch (e) {
      console.error("instagram connect failed:", (e as Error).message);
      return back("ig=error&reason=exchange");
    }
  }
  if (!u) return route.startsWith("GET /api/integrations/instagram/connect") ? back("ig=error&reason=signin") : json({ error: "Please sign in." }, 401);
  const d = await db();
  const brandId = (x: User) => (x.role === "admin" ? url.searchParams.get("brand") ?? x.brandId : x.brandId);
  const mine = (a: SocialAccount) => u.role === "admin" || a.brandId === u.brandId;

  if (route === "GET /api/integrations/instagram/connect") {
    const b = brandId(u);
    if (!b) return back("ig=error&reason=brand");
    if (!ig.configured()) return back("ig=setup");
    return new Response(null, { status: 302, headers: { location: ig.authorizeUrl(ig.newState(u.id, b)) } });
  }
  if (route === "GET /api/integrations/instagram/accounts") {
    return json({ configured: ig.configured(), test: ig.FAKE_IG, publicMedia: Boolean(ig.IG.publicBase()) || ig.FAKE_IG,
      accounts: d.social.filter((a) => mine(a) && a.status !== "disconnected" && (u.role !== "admin" || !url.searchParams.get("brand") || a.brandId === url.searchParams.get("brand"))).map(accountView),
      jobs: d.publishJobs.filter((j) => u.role === "admin" || j.brandId === u.brandId).slice(0, 20).map(jobView) });
  }
  const acc = path.match(/^\/api\/integrations\/instagram\/accounts\/(soc_[a-f0-9]+)(\/publish)?$/);
  if (acc) {
    const a = d.social.find((x) => x.id === acc[1] && mine(x) && x.status !== "disconnected");
    if (!a) return json({ error: "Not found." }, 404);
    if (request.method === "PATCH" && !acc[2]) {
      const b = await request.json().catch(() => ({})) as { autoPublish?: unknown };
      if (typeof b.autoPublish !== "boolean") return json({ error: "Send autoPublish true or false." }, 400);
      if (b.autoPublish && a.status !== "connected") return json({ error: "Reconnect this account first." }, 409);
      a.autoPublish = b.autoPublish; a.updatedAt = now(); await save();
      return json({ account: accountView(a) });
    }
    if (request.method === "DELETE" && !acc[2]) { disconnect(d, a); await save(); return json({ ok: true }); }
    if (request.method === "POST" && acc[2]) {
      const b = await request.json().catch(() => ({})) as { contentId?: unknown; caption?: unknown };
      const v = d.videos.find((x) => x.id === b.contentId && (u.role === "admin" || x.brandId === u.brandId));
      if (!v || !existsSync(videoFile(v.id))) return json({ error: "That video isn't finished." }, 400);
      const caption = typeof b.caption === "string" ? b.caption.slice(0, 2200) : v.postText;
      const r = enqueue(d, a, v.id, caption);
      if ("error" in r) return json({ error: r.error }, 409);
      await save();
      void tick();
      return json({ jobId: r.job.id, status: r.job.status }, 202);
    }
  }
  const jobM = path.match(/^\/api\/publish-jobs\/(pub_[a-f0-9]+)$/);
  if (jobM && request.method === "GET") {
    const j = d.publishJobs.find((x) => x.id === jobM[1] && (u.role === "admin" || x.brandId === u.brandId));
    return j ? json(jobView(j)) : json({ error: "Not found." }, 404);
  }
  return json({ error: "Not found." }, 404);
}

type Db = Awaited<ReturnType<typeof db>>;
function disconnect(d: Db, a: SocialAccount) {
  for (const j of d.publishJobs) if (j.accountId === a.id && ["queued", "processing"].includes(j.status)) { j.status = "cancelled"; j.updatedAt = now(); }
  Object.assign(a, { tokenEnc: null, autoPublish: false, status: "disconnected", updatedAt: now() });
}
const today = (j: PublishJob) => j.status === "published" && Date.now() - Date.parse(j.updatedAt) < 86400_000;
function enqueue(d: Db, a: SocialAccount, videoId: string, caption: string, queueId?: string): { job: PublishJob } | { error: string } {
  if (a.status !== "connected" || !a.tokenEnc) return { error: "Reconnect Instagram first." };
  if (!ig.FAKE_IG && !ig.IG.publicBase()) return { error: "Publishing needs a public address for the videos (PUBLIC_MEDIA_URL)." };
  const idemKey = `${a.id}:${videoId}`;
  const old = d.publishJobs.find((j) => j.idemKey === idemKey && j.status !== "failed" && j.status !== "cancelled");
  if (old) return { job: old }; // the same video never goes to the same account twice
  if (d.publishJobs.filter((j) => j.accountId === a.id && today(j)).length >= ig.DAILY_LIMIT) return { error: `Daily limit of ${ig.DAILY_LIMIT} posts reached for @${a.username}.` };
  const t = now();
  const job: PublishJob = { id: newId("pub"), accountId: a.id, brandId: a.brandId, videoId, queueId, caption, idemKey, status: "queued", createdAt: t, updatedAt: t };
  d.publishJobs.unshift(job);
  return { job };
}

// ---- worker: publish jobs, auto-publish due posts, refresh tokens ----------------------------------------
let running = false;
export async function tick() {
  if (running) return; running = true;
  try {
    const d = await db();
    autoPublishDue(d);
    for (const j of d.publishJobs.filter((x) => x.status === "queued" || x.status === "processing" || x.status === "publishing")) await step(d, j);
    await refreshTokens(d);
    await save();
  } catch (e) { console.error("publish worker:", (e as Error).message); }
  finally { running = false; }
}
// Scheduled posts whose time has come go to the brand's Instagram when auto-publish is on.
function autoPublishDue(d: Db) {
  for (const q of d.queue as QueueItem[]) {
    if (q.status !== "sched" || q.sample || q.posting || !q.videoId || !q.at || Date.parse(q.at) > Date.now()) continue;
    const a = d.social.find((x) => x.brandId === q.brandId && x.platform === "instagram" && x.status === "connected" && x.autoPublish);
    if (!a) continue;
    const r = enqueue(d, a, q.videoId, q.caption, q.id);
    if ("error" in r) { q.publishError = r.error; continue; }
    q.posting = true; q.publishError = undefined;
  }
}
async function step(d: Db, j: PublishJob) {
  const a = d.social.find((x) => x.id === j.accountId);
  const fail = (msg: string) => {
    Object.assign(j, { status: "failed", error: msg.slice(0, 300), updatedAt: now() });
    const q = d.queue.find((x) => x.id === j.queueId);
    if (q) { q.posting = false; q.publishError = j.error; }
  };
  if (!a?.tokenEnc || a.status !== "connected") return fail("The Instagram account is no longer connected.");
  const token = ig.unseal(a.tokenEnc);
  try {
    if (j.status === "queued") {
      if (j.containerId) { j.status = "processing"; return; } // never create a second container for the same job
      j.containerId = await ig.createReel(a.platformUserId, token, ig.mediaUrl(j.videoId), j.caption);
      Object.assign(j, { status: "processing", firstAttemptAt: now(), updatedAt: now() });
      return;
    }
    if (j.status === "processing") {
      const code = await ig.containerStatus(j.containerId!, token);
      j.lastCheckAt = now();
      if (code === "ERROR" || code === "EXPIRED") return fail(`Instagram could not process the video (${code}).`);
      if (code === "PUBLISHED") { // already live (e.g. an earlier run timed out after publishing): never publish again
        Object.assign(j, { status: "published", updatedAt: now() });
        const q = d.queue.find((x) => x.id === j.queueId);
        if (q) Object.assign(q, { status: "live", posting: false, publishedAt: now(), publishError: undefined });
        return;
      }
      if (code !== "FINISHED") {
        if (Date.now() - Date.parse(j.firstAttemptAt ?? j.createdAt) > 5 * 60_000) return fail("Instagram took too long to process the video.");
        return;
      }
      if (code === "FINISHED") j.status = "publishing";
    }
    if (j.status === "publishing" && !j.mediaId) {
      j.mediaId = await ig.publishReel(a.platformUserId, token, j.containerId!);
      j.permalink = await ig.permalink(j.mediaId, token).catch(() => undefined);
      Object.assign(j, { status: "published", updatedAt: now() });
      const q = d.queue.find((x) => x.id === j.queueId);
      if (q) Object.assign(q, { status: "live", posting: false, permalink: j.permalink, publishedAt: now(), publishError: undefined });
    }
  } catch (e) {
    const err = e as ig.IgError;
    if (err.revoked) { a.status = "reconnect_required"; a.autoPublish = false; }
    console.error(`publish ${j.id}:`, err.message);
    fail(err.message);
  }
}
// Long-lived tokens last ~60 days; refresh when under 10 days are left (and the token is at least a day old).
async function refreshTokens(d: Db) {
  for (const a of d.social) {
    if (a.status !== "connected" || !a.tokenEnc || !a.tokenExpiresAt) continue;
    const left = Date.parse(a.tokenExpiresAt) - Date.now();
    if (left <= 0) { a.status = "reconnect_required"; a.autoPublish = false; continue; }
    if (left > 10 * 86400_000 || Date.now() - Date.parse(a.tokenIssuedAt ?? a.createdAt) < 86400_000) continue;
    try {
      const r = await ig.refresh(ig.unseal(a.tokenEnc));
      Object.assign(a, { tokenEnc: ig.seal(r.token), tokenIssuedAt: now(), tokenExpiresAt: new Date(Date.now() + r.expiresIn * 1000).toISOString(), updatedAt: now() });
    } catch (e) {
      if ((e as ig.IgError).revoked) { a.status = "reconnect_required"; a.autoPublish = false; }
      console.error(`refresh @${a.username}:`, (e as Error).message);
    }
  }
}
// Followers / post count for the dashboard (basic permission), at most every 30 minutes.
export async function refreshCounts(a: SocialAccount) {
  if (!a.tokenEnc || a.status !== "connected" || ig.FAKE_IG) return;
  if (a.statsAt && Date.now() - Date.parse(a.statsAt) < 30 * 60_000) return;
  try { Object.assign(a, await ig.accountCounts(ig.unseal(a.tokenEnc)), { statsAt: now() }); await save(); }
  catch (e) { if ((e as ig.IgError).revoked) { a.status = "reconnect_required"; a.autoPublish = false; await save(); } }
}
if (process.env.STUDIO_PUBLISHER !== "off") setInterval(() => void tick(), Number(process.env.STUDIO_PUBLISH_EVERY_MS) || 60_000).unref();
