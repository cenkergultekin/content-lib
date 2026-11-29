// Social accounts and publishing: Instagram and TikTok (:p = instagram | tiktok).
//   GET    /api/integrations/:p/connect        start OAuth (302)
//   GET    /api/integrations/:p/callback       finish OAuth and return to Studio
//   GET    /api/integrations/:p/accounts       connected accounts (no tokens)
//   PATCH  /api/integrations/:p/accounts/:id   { autoPublish }
//   POST   /api/integrations/:p/accounts/:id/publish   { contentId, caption } -> 202 { jobId, status }
//   DELETE /api/integrations/:p/accounts/:id   disconnect
//   POST   /api/integrations/instagram/deauthorize | data-deletion   Meta callbacks (signed_request)
//   GET    /api/publish-jobs/:id                      job status
//   GET    /api/media/:videoId.mp4?exp&sig            the video file, for Meta to download (signed, expiring)
import { createReadStream, existsSync, statSync } from "node:fs";
import { Readable } from "node:stream";
import { db, newId, save, sessionUser, type PublishJob, type QueueItem, type SocialAccount, type User } from "../../lib/studio";
import { videoFile } from "../../lib/studio-make";
import * as ig from "../../lib/instagram";
import * as tt from "../../lib/tiktok";
import { envToken, falPublicUrl, igAccount, igHost } from "../../lib/ig-direct";

type Platform = "instagram" | "tiktok";
const NAME: Record<Platform, string> = { instagram: "Instagram", tiktok: "TikTok" };

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });
function back(q: string, platform: Platform, returnHome = false) {
  const origin = process.env.FRONTEND_URL?.trim() ? ig.IG.frontend() : "";
  const studio = `${origin}/studio`;
  const location = returnHome ? `${studio}/home?net=${platform}&${q}` : `${studio}/settings?net=${platform}&${q}#social`;
  return new Response(null, { status: 302, headers: { location, "cache-control": "no-store" } });
}
const tokenOf = (r: Request) => r.headers.get("cookie")?.match(/ts_session=([a-f0-9]+)/)?.[1] ?? null;
const now = () => new Date().toISOString();
const demoUser = (u: User) => ["admin@trendstudio.app", "brand@fal.ai"].includes(u.email.toLowerCase());
export function canAccessSocialAccount(user: User, account: SocialAccount) {
  if (account.instagramBusiness) return !demoUser(user) && account.userId === user.id;
  return user.role === "admin" || account.brandId === user.brandId;
}

export function accountView(a: SocialAccount) {
  const { tokenEnc: _t, refreshEnc: _r, instagramBusiness: _business, ...rest } = a;
  return { ...rest, insights: a.platform === "tiktok" ? a.scopes.includes("video.list") : a.scopes.includes(ig.INSIGHTS_SCOPE),
    privateOnly: a.platform === "tiktok" && !tt.audited() };
}
const jobView = (j: PublishJob) => ({ id: j.id, accountId: j.accountId, videoId: j.videoId, status: j.status, error: j.error ?? null, platform: j.platform ?? "instagram", privacy: j.privacy ?? null,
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
    for (const a of d.social.filter((x) => x.platform === "instagram" && x.platformUserId === String(data.user_id))) disconnect(d, a);
    if (path.endsWith("data-deletion")) d.social = d.social.filter((x) => !(x.platform === "instagram" && x.platformUserId === String(data.user_id)));
    await save();
    const code = newId("del");
    return json(path.endsWith("data-deletion") ? { url: `${ig.IG.frontend()}/studio`, confirmation_code: code } : { ok: true });
  }

  const u = await sessionUser(tokenOf(request));
  const net = path.match(/^\/api\/integrations\/(instagram|tiktok)\//)?.[1] as Platform | undefined;
  const returnHome = net === "instagram" && url.searchParams.get("return") === "home";
  if (net && request.method === "GET" && path === `/api/integrations/${net}/callback`) {
    const st = ig.takeState(url.searchParams.get("state"));
    if (!st || st.platform !== net) return back("ig=error&reason=state", net, net === "instagram");
    const finish = (q: string) => back(q, net, st.returnHome);
    if (net === "instagram" && ig.usesUnifiedLogin() && (!u || u.id !== st.userId || demoUser(u))) {
      return finish("ig=error&reason=signin");
    }
    if (net === "instagram" && ig.usesUnifiedLogin() && u?.brandId !== st.brandId) {
      return finish("ig=error&reason=brand");
    }
    if (url.searchParams.get("error")) return finish("ig=denied");
    const code = url.searchParams.get("code");
    if (!code) return finish("ig=error&reason=code");
    try {
      const d = await db();
      const t = now();
      const upsert = (platformUserId: string) => {
        let a = d.social.find((x) => x.brandId === st.brandId && x.platform === net && x.platformUserId === platformUserId);
        if (!a) { a = { id: newId("soc"), brandId: st.brandId, userId: st.userId, platform: net, platformUserId, username: "", accountType: "", tokenEnc: null, scopes: [],
          tokenExpiresAt: null, tokenIssuedAt: null, status: "connected", autoPublish: false, createdAt: t, updatedAt: t }; d.social.push(a); }
        return a;
      };
      if (net === "instagram" && ig.usesUnifiedLogin()) {
        const connected = await ig.connectUnified(code);
        if (!connected.accounts.size) return finish("ig=error&reason=account");
        const tokenEnc = ig.seal(connected.token);
        for (const [id, username] of connected.accounts) {
          const account = upsert(id);
          Object.assign(account, {
            userId: st.userId, username, accountType: account.accountType || "Professional", tokenEnc,
            instagramBusiness: { businessId: connected.businessId, configId: connected.configId },
            scopes: ["instagram_basic", "instagram_content_publish"], tokenIssuedAt: t,
            tokenExpiresAt: connected.expiresIn > 0 ? new Date(Date.now() + connected.expiresIn * 1000).toISOString() : null,
            statsAt: undefined, status: "connected", autoPublish: false, test: undefined, updatedAt: t,
          });
        }
      } else if (net === "instagram") {
        const short = await ig.exchangeCode(code);
        if (ig.REQUIRED_SCOPES.some((s) => !short.permissions.includes(s))) return finish("ig=scopes");
        const long = await ig.longLived(short.token);
        const who = await ig.me(long.token);
        Object.assign(upsert(who.userId), { userId: st.userId, username: who.username, accountType: who.accountType, picture: who.picture, tokenEnc: ig.seal(long.token),
          scopes: short.permissions, tokenIssuedAt: t, tokenExpiresAt: new Date(Date.now() + long.expiresIn * 1000).toISOString(), status: "connected",
          followers: who.followers, mediaCount: who.mediaCount, instagramBusiness: undefined,
          statsAt: undefined, test: ig.FAKE_IG || undefined, updatedAt: t });
      } else {
        const tok = await tt.ttExchange(code);
        const granted = tok.scopes.length ? tok.scopes : (url.searchParams.get("scopes") ?? "").split(",").filter(Boolean);
        if (!granted.includes("video.publish") || !granted.includes("user.info.basic")) return finish("ig=scopes");
        const who = await tt.ttUser(tok.access);
        Object.assign(upsert(tok.openId || who.openId), { userId: st.userId, username: who.username, accountType: who.displayName, picture: who.avatar,
          tokenEnc: ig.seal(tok.access), refreshEnc: ig.seal(tok.refresh), scopes: granted, tokenIssuedAt: t,
          tokenExpiresAt: new Date(Date.now() + tok.expiresIn * 1000).toISOString(), refreshExpiresAt: new Date(Date.now() + tok.refreshExpiresIn * 1000).toISOString(),
          status: "connected", followers: who.followers, mediaCount: who.videos, likes: who.likes, statsAt: undefined, test: tt.FAKE_TT || undefined, updatedAt: t });
      }
      await save();
      return finish("ig=connected");
    } catch (e) {
      if (net === "instagram" && ig.usesUnifiedLogin()) console.error("Instagram Unified Login failed.");
      else console.error(`${net} connect failed:`, (e as Error).message);
      return finish("ig=error&reason=exchange");
    }
  }
  if (!u) return net && path.endsWith("/connect") ? back("ig=error&reason=signin", net, returnHome) : json({ error: "Please sign in." }, 401);
  const d = await db();
  const brandId = (x: User) => (x.role === "admin" ? url.searchParams.get("brand") ?? x.brandId : x.brandId);
  const mine = (a: SocialAccount) => canAccessSocialAccount(u, a);
  const instagramReady = ig.configured() && (!ig.usesUnifiedLogin() || !demoUser(u));

  if (net && route === `GET /api/integrations/${net}/connect`) {
    const b = net === "instagram" && ig.usesUnifiedLogin() ? u.brandId : brandId(u);
    if (!b) return back("ig=error&reason=brand", net, returnHome);
    if (net === "instagram" ? !instagramReady : !tt.ttConfigured()) return back("ig=setup", net, returnHome);
    const state = ig.newState(u.id, b, net, returnHome);
    return new Response(null, { status: 302, headers: { location: net === "instagram" ? ig.authorizeUrl(state) : tt.ttAuthorizeUrl(state, ig.IG.frontend()), "cache-control": "no-store" } });
  }
  // One list for both networks (the path's network only names the endpoint).
  if (net && route === `GET /api/integrations/${net}/accounts`) {
    return json({ configured: { instagram: instagramReady, tiktok: tt.ttConfigured() }, test: { instagram: ig.FAKE_IG, tiktok: tt.FAKE_TT },
      tiktokPrivateOnly: !tt.audited(), publicMedia: Boolean(ig.IG.publicBase()) || ig.FAKE_IG,
      accounts: d.social.filter((a) => mine(a) && a.status !== "disconnected" && (u.role !== "admin" || !url.searchParams.get("brand") || a.brandId === url.searchParams.get("brand"))).map(accountView),
      jobs: d.publishJobs.filter((j) => u.role === "admin" || j.brandId === u.brandId).slice(0, 20).map(jobView) });
  }
  const acc = path.match(/^\/api\/integrations\/(?:instagram|tiktok)\/accounts\/(soc_[a-f0-9]+)(\/publish)?$/);
  if (acc) {
    const a = d.social.find((x) => x.id === acc[1] && mine(x) && x.status !== "disconnected");
    if (!a) return json({ error: "Not found." }, 404);
    if (request.method === "PATCH" && !acc[2]) {
      const b = await request.json().catch(() => ({})) as { autoPublish?: unknown };
      if (typeof b.autoPublish !== "boolean") return json({ error: "Send autoPublish true or false." }, 400);
      if (b.autoPublish && a.instagramBusiness) return json({ error: "This Instagram connection supports manual publishing only." }, 409);
      if (b.autoPublish && a.status !== "connected") return json({ error: "Reconnect this account first." }, 409);
      a.autoPublish = b.autoPublish; a.updatedAt = now(); await save();
      return json({ account: accountView(a) });
    }
    if (request.method === "DELETE" && !acc[2]) {
      if (a.platform === "tiktok" && a.tokenEnc) await tt.ttRevoke(ig.unseal(a.tokenEnc));
      disconnect(d, a); await save(); return json({ ok: true });
    }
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
  Object.assign(a, { tokenEnc: null, refreshEnc: null, autoPublish: false, status: "disconnected", updatedAt: now() });
}
const today = (j: PublishJob) => j.status === "published" && Date.now() - Date.parse(j.updatedAt) < 86400_000;
function enqueue(d: Db, a: SocialAccount, videoId: string, caption: string, queueId?: string): { job: PublishJob } | { error: string } {
  if (a.status !== "connected" || !a.tokenEnc) return { error: `Reconnect ${NAME[a.platform]} first.` };
  const idemKey = `${a.id}:${videoId}`;
  const old = d.publishJobs.find((j) => j.idemKey === idemKey && j.status !== "failed" && j.status !== "cancelled");
  if (old) return { job: old }; // the same video never goes to the same account twice
  if (d.publishJobs.filter((j) => j.accountId === a.id && today(j)).length >= ig.DAILY_LIMIT) return { error: `Daily limit of ${ig.DAILY_LIMIT} posts reached for @${a.username}.` };
  const t = now();
  const job: PublishJob = { id: newId("pub"), accountId: a.id, brandId: a.brandId, videoId, queueId, caption, idemKey, status: "queued", platform: a.platform, createdAt: t, updatedAt: t };
  d.publishJobs.unshift(job);
  return { job };
}

// Post right away to every connected account of the brand (prompt videos: approve means publish now).
export async function publishNow(d: Db, brandId: string, videoId: string, caption: string, queueId?: string) {
  await envAccount(d);
  const targets = d.social.filter((x) => x.brandId === brandId && x.status === "connected" && x.platform === "instagram");
  if (!targets.length) return { error: "Connect Instagram first." };
  const errors: string[] = [];
  for (const a of targets) { const r = enqueue(d, a, videoId, caption, queueId); if ("error" in r) errors.push(r.error); }
  void tick();
  return errors.length === targets.length ? { error: errors.join(" ") } : { ok: true };
}

// ---- worker: publish jobs, auto-publish due posts, refresh tokens ----------------------------------------
let running = false;
export async function tick() {
  if (running) return; running = true;
  try {
    const d = await db();
    await envAccount(d);
    autoPublishDue(d);
    for (const j of d.publishJobs.filter((x) => x.status === "queued" || x.status === "processing" || x.status === "publishing")) await step(d, j);
    await refreshTokens(d);
    await save();
  } catch (e) { console.error("publish worker:", (e as Error).message); }
  finally { running = false; }
}
// A token from the Meta dashboard (INSTAGRAM_ACCESS_TOKEN) connects the first brand's Instagram without the OAuth round trip.
let envChecked = "";
async function envAccount(d: Db) {
  const token = envToken();
  if (!token || envChecked === token || !d.brands[0]) return;
  envChecked = token;
  try {
    const acc = await igAccount(token), b = d.brands[0];
    const user = d.users.find((x) => x.brandId === b.id);
    let a = d.social.find((x) => x.brandId === b.id && x.platform === "instagram" && x.platformUserId === acc.id);
    const t = now();
    if (!a) { a = { id: newId("acc"), brandId: b.id, userId: user?.id ?? "", platform: "instagram", platformUserId: acc.id, username: acc.username,
      accountType: "BUSINESS", tokenEnc: null, scopes: ig.REQUIRED_SCOPES, tokenExpiresAt: null, tokenIssuedAt: t, status: "connected", autoPublish: true, createdAt: t, updatedAt: t };
      d.social.push(a); }
    Object.assign(a, { tokenEnc: ig.seal(token), status: "connected", autoPublish: true, test: false, instagramBusiness: igHost() === "facebook" ? { businessId: "", configId: "" } : undefined, username: acc.username, updatedAt: t });
    console.log(`instagram: @${acc.username} connected from INSTAGRAM_ACCESS_TOKEN`);
  } catch (e) { console.error("instagram env token:", (e as Error).message); }
}
// Scheduled posts whose time has come go to every connected account of the brand with auto-publish on.
function autoPublishDue(d: Db) {
  for (const q of d.queue as QueueItem[]) {
    if (q.status !== "sched" || q.sample || q.posting || !q.videoId || !q.at || Date.parse(q.at) > Date.now()) continue;
    const targets = d.social.filter((x) => x.brandId === q.brandId && x.status === "connected" && x.autoPublish && !x.instagramBusiness);
    if (!targets.length) continue;
    const errors: string[] = [];
    for (const a of targets) { const r = enqueue(d, a, q.videoId, q.caption, q.id); if ("error" in r) errors.push(r.error); }
    q.posting = errors.length < targets.length; q.publishError = errors.length ? errors.join(" ") : undefined;
  }
}
async function step(d: Db, j: PublishJob) {
  const a = d.social.find((x) => x.id === j.accountId);
  const fail = (msg: string) => {
    Object.assign(j, { status: "failed", error: msg.slice(0, 300), updatedAt: now() });
    const q = d.queue.find((x) => x.id === j.queueId);
    if (q) { q.posting = false; q.publishError = j.error; }
  };
  if (!a?.tokenEnc || a.status !== "connected") return fail(`The ${NAME[a?.platform ?? "instagram"]} account is no longer connected.`);
  const token = ig.unseal(a.tokenEnc);
  if (a.platform === "tiktok") return stepTikTok(d, j, a, token, fail);
  if (Boolean(a.test) !== ig.FAKE_IG) return fail("Reconnect Instagram for the current server mode.");
  const unified = Boolean(a.instagramBusiness);
  try {
    if (j.status === "queued") {
      if (j.containerId) { j.status = "processing"; return; } // never create a second container for the same job
      // Without a public origin, the file goes to fal storage for a public HTTPS URL Meta can download.
      const src = ig.IG.publicBase() || ig.FAKE_IG ? ig.mediaUrl(j.videoId) : await falPublicUrl(videoFile(j.videoId));
      j.containerId = await ig.createReel(a.platformUserId, token, src, j.caption, unified);
      Object.assign(j, { status: "processing", firstAttemptAt: now(), updatedAt: now() });
      return;
    }
    if (j.status === "processing") {
      const code = await ig.containerStatus(j.containerId!, token, unified);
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
      j.mediaId = await ig.publishReel(a.platformUserId, token, j.containerId!, unified);
      j.permalink = await ig.permalink(j.mediaId, token, unified).catch(() => undefined);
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
const live = (d: Db, j: PublishJob) => {
  const q = d.queue.find((x) => x.id === j.queueId);
  if (q) Object.assign(q, { status: "live", posting: false, permalink: q.permalink ?? j.permalink, publishedAt: now(), publishError: undefined });
};
// TikTok Direct Post: creator_info -> privacy -> FILE_UPLOAD -> poll status.
async function stepTikTok(d: Db, j: PublishJob, a: SocialAccount, token: string, fail: (m: string) => void) {
  try {
    if (j.status === "queued") {
      if (j.publishId) { j.status = "processing"; return; } // never upload the same job twice
      const info = await tt.ttCreatorInfo(token);
      const privacy = tt.pickPrivacy(info.privacy);
      j.privacy = privacy;
      const r = await tt.ttDirectPost(token, videoFile(j.videoId), j.caption, privacy, { commentOff: info.commentOff, duetOff: info.duetOff, stitchOff: info.stitchOff });
      Object.assign(j, { publishId: r.publishId, status: "processing", firstAttemptAt: now(), updatedAt: now() });
      return;
    }
    if (j.status === "processing") {
      const s = await tt.ttStatus(token, j.publishId!);
      j.lastCheckAt = now();
      if (s.status === "FAILED") return fail(`TikTok could not post the video${s.failReason ? ` (${s.failReason})` : ""}.`);
      if (s.status === "PUBLISH_COMPLETE") {
        if (s.postIds[0]) { j.mediaId = s.postIds[0]; j.permalink = a.username ? `https://www.tiktok.com/@${a.username}/video/${s.postIds[0]}` : undefined; }
        Object.assign(j, { status: "published", updatedAt: now() });
        live(d, j);
        return;
      }
      if (Date.now() - Date.parse(j.firstAttemptAt ?? j.createdAt) > 15 * 60_000) return fail("TikTok took too long to process the video.");
    }
  } catch (e) {
    const err = e as tt.TtError;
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
    if (a.platform === "tiktok") { await refreshTikTok(a, left); continue; }
    if (left <= 0) { a.status = "reconnect_required"; a.autoPublish = false; continue; }
    if (a.instagramBusiness) continue;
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
// TikTok access tokens last ~24 h; refresh when under 30 minutes are left. The refresh token rotates.
async function refreshTikTok(a: SocialAccount, left: number) {
  if (left > 30 * 60_000) return;
  if (!a.refreshEnc || (a.refreshExpiresAt && Date.parse(a.refreshExpiresAt) < Date.now())) { a.status = "reconnect_required"; a.autoPublish = false; return; }
  try {
    const r = await tt.ttRefresh(ig.unseal(a.refreshEnc));
    Object.assign(a, { tokenEnc: ig.seal(r.access), refreshEnc: ig.seal(r.refresh), tokenIssuedAt: now(), updatedAt: now(),
      tokenExpiresAt: new Date(Date.now() + r.expiresIn * 1000).toISOString(), refreshExpiresAt: new Date(Date.now() + r.refreshExpiresIn * 1000).toISOString() });
  } catch (e) {
    if ((e as tt.TtError).revoked) { a.status = "reconnect_required"; a.autoPublish = false; }
    console.error(`refresh tiktok @${a.username}:`, (e as Error).message);
  }
}
// Account numbers for the dashboard, at most every 30 minutes. Only real numbers from the network: a missing one stays empty.
export async function refreshCounts(a: SocialAccount) {
  if (!a.tokenEnc || a.status !== "connected") return;
  if (a.platform === "instagram" ? ig.FAKE_IG : tt.FAKE_TT) return;
  if (a.statsAt && Date.now() - Date.parse(a.statsAt) < 30 * 60_000) return;
  const token = ig.unseal(a.tokenEnc);
  try {
    if (a.platform === "tiktok") {
      const who = await tt.ttUser(token);
      Object.assign(a, { followers: who.followers, likes: who.likes, mediaCount: who.videos });
      if (a.scopes.includes("video.list")) {
        const week = Date.now() / 1000 - 7 * 86400;
        const vids = await tt.ttVideos(token).catch(() => null);
        if (vids) a.views7d = vids.filter((v) => v.created >= week).reduce((s, v) => s + v.views, 0);
      }
    } else {
      Object.assign(a, await ig.accountCounts(token, a.instagramBusiness ? a.platformUserId : undefined));
      if (a.scopes.includes(ig.INSIGHTS_SCOPE)) {
        const ins = await ig.accountInsights(a.platformUserId, token);
        Object.assign(a, { views7d: ins.views ?? undefined, reach7d: ins.reach ?? undefined, profileViews7d: ins.profileViews ?? undefined });
      }
    }
    a.statsAt = now(); await save();
  } catch (e) { if ((e as ig.IgError).revoked) { a.status = "reconnect_required"; a.autoPublish = false; await save(); } }
}
if (process.env.STUDIO_PUBLISHER !== "off") setInterval(() => void tick(), Number(process.env.STUDIO_PUBLISH_EVERY_MS) || 60_000).unref();
