// Instagram API with Instagram Login (Business Login for Instagram): connect a Creator/Business account and publish Reels.
// Docs: developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login
// Tokens are AES-256-GCM encrypted at rest and never logged, returned to the browser or put in a URL we build for the browser.
// STUDIO_FAKE_INSTAGRAM=1 replaces every Meta call with a local simulation (for trying the flow without a Meta app).
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const FAKE_IG = process.env.STUDIO_FAKE_INSTAGRAM === "1";
const env = (k: string) => process.env[k]?.trim() || "";
export const IG = {
  appId: () => env("INSTAGRAM_APP_ID"),
  secret: () => env("INSTAGRAM_APP_SECRET"),
  redirect: () => env("INSTAGRAM_REDIRECT_URI"),
  configId: () => env("INSTAGRAM_CONFIG_ID"),
  version: () => env("INSTAGRAM_API_VERSION") || "v27.0",
  frontend: () => (env("FRONTEND_URL") || "http://127.0.0.1:3240").replace(/\/$/, ""),
  // Where Meta downloads the MP4 from: a public HTTPS origin that reaches this backend (directly or through the frontend proxy).
  publicBase: () => (env("PUBLIC_MEDIA_URL") || env("FRONTEND_URL") || "").replace(/\/$/, ""),
};
export const REQUIRED_SCOPES = ["instagram_business_basic", "instagram_business_content_publish"];
// Views and reach need the insights permission (asked by default; INSTAGRAM_INSIGHTS=0 leaves it out). It is part of App Review.
export const INSIGHTS_SCOPE = "instagram_business_manage_insights";
export const scopes = () => [...REQUIRED_SCOPES, ...(env("INSTAGRAM_INSIGHTS") === "0" ? [] : [INSIGHTS_SCOPE])];
export const usesUnifiedLogin = () => !FAKE_IG && Boolean(IG.configId());
export const configured = () => FAKE_IG || Boolean(IG.appId() && IG.secret() &&
  (usesUnifiedLogin() ? IG.redirect().startsWith("https://") && env("STUDIO_SECRET") : IG.redirect()));
export const DAILY_LIMIT = Number(env("INSTAGRAM_DAILY_LIMIT")) || 25; // Meta allows 50 published posts per 24 h

// ---- secrets ------------------------------------------------------------------------------------
function key() {
  const base = env("STUDIO_SECRET") || IG.secret() || "contenthub-dev-only-key";
  return createHash("sha256").update("contenthub:" + base).digest();
}
export function seal(text: string) {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64url")).join(".");
}
export function unseal(box: string) {
  const [iv, tag, enc] = box.split(".").map((p) => Buffer.from(p, "base64url"));
  const d = createDecipheriv("aes-256-gcm", key(), iv); d.setAuthTag(tag);
  return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
}
// Unguessable, expiring link to one video file, for Meta to download.
export function mediaSig(videoId: string, exp: number) {
  return createHmac("sha256", key()).update(`media:${videoId}:${exp}`).digest("base64url");
}
export function mediaUrl(videoId: string, ttlSec = 3 * 3600) {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  return `${IG.publicBase()}/api/media/${videoId}.mp4?exp=${exp}&sig=${mediaSig(videoId, exp)}`;
}
export function mediaOk(videoId: string, exp: string | null, sig: string | null) {
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  const a = Buffer.from(mediaSig(videoId, Number(exp))), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}

// ---- OAuth state (one use, 10 minutes) --------------------------------------------------------------
const states = new Map<string, { userId: string; brandId: string; platform: "instagram" | "tiktok"; returnHome: boolean; exp: number }>();
export function newState(userId: string, brandId: string, platform: "instagram" | "tiktok" = "instagram", returnHome = false) {
  const s = randomBytes(24).toString("base64url");
  for (const [k, v] of states) if (v.exp < Date.now()) states.delete(k);
  states.set(s, { userId, brandId, platform, returnHome, exp: Date.now() + 10 * 60_000 });
  return s;
}
export function takeState(s: string | null) {
  if (!s) return null;
  const v = states.get(s); states.delete(s);
  return v && v.exp > Date.now() ? v : null;
}
export function authorizeUrl(state: string) {
  if (FAKE_IG) return `/api/integrations/instagram/callback?code=fake-code&state=${encodeURIComponent(state)}`;
  if (usesUnifiedLogin()) {
    const url = new URL("https://www.facebook.com/dialog/oauth");
    url.search = new URLSearchParams({ client_id: IG.appId(), config_id: IG.configId(),
      redirect_uri: IG.redirect(), response_type: "code", prompt: "login", state }).toString();
    return url.toString();
  }
  const u = new URL("https://www.instagram.com/oauth/authorize");
  u.search = new URLSearchParams({ client_id: IG.appId(), redirect_uri: IG.redirect(), response_type: "code", scope: scopes().join(","), state, enable_fb_login: "false" }).toString();
  return u.toString();
}

// ---- Graph API --------------------------------------------------------------------------------------
export class IgError extends Error {
  constructor(message: string, public code?: number, public status?: number) { super(message); }
  get revoked() { return this.code === 190 || this.status === 401; }
}
async function call(url: string, init: RequestInit = {}) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  const j = await r.json().catch(() => ({})) as Record<string, any>;
  if (!r.ok || j.error) {
    const e = j.error ?? {};
    // Only Meta's message and code: never the request URL (it can hold a token).
    throw new IgError(String(e.message || e.error_message || j.error_message || `Instagram answered HTTP ${r.status}`).slice(0, 300), Number(e.code ?? j.code) || undefined, r.status);
  }
  return j;
}
const graph = (path: string, unified = false) =>
  `https://graph.${unified ? "facebook" : "instagram"}.com/${IG.version()}/${path}`;
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export async function connectUnified(code: string) {
  const exchange = new URL(graph("oauth/access_token", true));
  exchange.search = new URLSearchParams({ client_id: IG.appId(), client_secret: IG.secret(),
    redirect_uri: IG.redirect(), code }).toString();
  // Keep provider errors away from logs, since the exchange request contains credentials.
  const response = await call(exchange.toString()).catch(() => { throw new Error("Meta code exchange failed."); });
  const token = response.access_token;
  if (typeof token !== "string" || !token) throw new Error("Meta did not return a token.");

  const headers = bearer(token);
  const info = await call(graph("me?fields=client_business_id", true), { headers });
  const businessId = String(info.client_business_id ?? "");
  if (!/^\d+$/.test(businessId)) throw new Error("Meta did not return a business portfolio.");

  const accounts = new Map<string, string>();
  let after: string | undefined;
  do {
    const query = new URLSearchParams({ fields: "id,username" });
    if (after) query.set("after", after);
    const page = await call(graph(`me/assigned_instagram_accounts?${query}`, true), { headers });
    for (const account of page.data ?? []) {
      if (typeof account.id === "string" && /^\d+$/.test(account.id) && typeof account.username === "string") {
        accounts.set(account.id, account.username);
      }
    }
    const next = page.paging?.cursors?.after;
    if (!page.paging?.next || !next || next === after) break;
    after = next;
  } while (after);
  const expiresIn = Number(response.expires_in);
  return { token, businessId, configId: IG.configId(), accounts, expiresIn };
}

export async function exchangeCode(code: string) {
  if (FAKE_IG) return { token: "fake-short", userId: "17841400000000001", permissions: scopes() };
  const body = new FormData();
  for (const [k, v] of Object.entries({ client_id: IG.appId(), client_secret: IG.secret(), grant_type: "authorization_code", redirect_uri: IG.redirect(), code })) body.set(k, v);
  const j = await call("https://api.instagram.com/oauth/access_token", { method: "POST", body });
  const d = Array.isArray(j.data) ? j.data[0] : j; // Meta's example wraps it in data[0]
  const perms = Array.isArray(d.permissions) ? d.permissions : String(d.permissions ?? "").split(",").filter(Boolean);
  return { token: String(d.access_token), userId: String(d.user_id), permissions: perms as string[] };
}
export async function longLived(short: string) {
  if (FAKE_IG) return { token: "fake-long-" + randomBytes(6).toString("hex"), expiresIn: 60 * 86400 };
  const u = new URL("https://graph.instagram.com/access_token");
  u.search = new URLSearchParams({ grant_type: "ig_exchange_token", client_secret: IG.secret(), access_token: short }).toString();
  const j = await call(u.toString());
  return { token: String(j.access_token), expiresIn: Number(j.expires_in) || 60 * 86400 };
}
export async function refresh(token: string) {
  if (FAKE_IG) return { token, expiresIn: 60 * 86400 };
  const u = new URL("https://graph.instagram.com/refresh_access_token");
  u.search = new URLSearchParams({ grant_type: "ig_refresh_token", access_token: token }).toString();
  const j = await call(u.toString());
  return { token: String(j.access_token), expiresIn: Number(j.expires_in) || 60 * 86400 };
}
export async function me(token: string) {
  if (FAKE_IG) return { userId: "17841400000000001", username: "contenthub.test", accountType: "BUSINESS", picture: "", followers: null, mediaCount: null };
  const j = await call(graph("me") + "?fields=user_id,username,account_type,profile_picture_url", { headers: bearer(token) });
  const d = Array.isArray(j.data) ? j.data[0] : j;
  const counts = await accountCounts(token).catch(() => ({ followers: null, mediaCount: null }));
  return { userId: String(d.user_id ?? d.id), username: String(d.username ?? ""), accountType: String(d.account_type ?? ""), picture: String(d.profile_picture_url ?? ""), ...counts };
}
// Followers and post count (basic permission). Asked separately so a missing field never breaks the connect step.
export async function accountCounts(token: string, unifiedAccountId?: string): Promise<{ followers: number | null; mediaCount: number | null }> {
  if (FAKE_IG) return { followers: null, mediaCount: null };
  const j = await call(graph(unifiedAccountId ?? "me", Boolean(unifiedAccountId)) + "?fields=followers_count,media_count", { headers: bearer(token) });
  const d = Array.isArray(j.data) ? j.data[0] : j;
  return { followers: d.followers_count ?? null, mediaCount: d.media_count ?? null };
}

// Reels: container -> poll status_code -> media_publish -> permalink.
const fakeContainers = new Map<string, number>();
export async function createReel(igUserId: string, token: string, videoUrl: string, caption: string, unified = false) {
  if (FAKE_IG) { const id = "fake-container-" + randomBytes(4).toString("hex"); fakeContainers.set(id, Date.now()); return id; }
  const body = new URLSearchParams({ media_type: "REELS", video_url: videoUrl, caption });
  const j = await call(graph(`${igUserId}/media`, unified), { method: "POST", headers: bearer(token), body });
  return String(j.id);
}
export async function containerStatus(containerId: string, token: string, unified = false): Promise<string> {
  if (FAKE_IG) return Date.now() - (fakeContainers.get(containerId) ?? 0) > 4000 ? "FINISHED" : "IN_PROGRESS";
  const j = await call(graph(containerId, unified) + "?fields=status_code", { headers: bearer(token) });
  return String(j.status_code ?? "");
}
export async function publishReel(igUserId: string, token: string, containerId: string, unified = false) {
  if (FAKE_IG) return "fake-media-" + randomBytes(4).toString("hex");
  const j = await call(graph(`${igUserId}/media_publish`, unified), { method: "POST", headers: bearer(token), body: new URLSearchParams({ creation_id: containerId }) });
  return String(j.id);
}
export async function permalink(mediaId: string, token: string, unified = false) {
  if (FAKE_IG) return `https://www.instagram.com/reel/${mediaId}/`;
  const j = await call(graph(mediaId, unified) + "?fields=id,permalink", { headers: bearer(token) });
  return String(j.permalink ?? "");
}
// Account totals for the last 7 days (views, reach, profile views); only with the insights permission.
export async function accountInsights(igUserId: string, token: string) {
  if (FAKE_IG) return { views: null, reach: null, profileViews: null } as Record<string, number | null>;
  const until = Math.floor(Date.now() / 1000), since = until - 7 * 86400;
  const out: Record<string, number | null> = { views: null, reach: null, profileViews: null };
  // One metric per call, so one unsupported metric doesn't hide the others.
  for (const [k, metric] of [["views", "views"], ["reach", "reach"], ["profileViews", "profile_views"]] as const) {
    try {
      const j = await call(graph(`${igUserId}/insights`) + `?metric=${metric}&period=day&metric_type=total_value&since=${since}&until=${until}`, { headers: bearer(token) });
      const m = (j.data ?? [])[0];
      out[k] = m ? Number(m.total_value?.value ?? (m.values ?? []).reduce((s: number, v: any) => s + Number(v.value ?? 0), 0)) : null;
    } catch { /* metric not available for this account or version */ }
  }
  return out;
}
// Views/reach of one Reel; only with the insights permission.
export async function reelInsights(mediaId: string, token: string) {
  const j = await call(graph(`${mediaId}/insights`) + "?metric=views,reach,likes,comments,shares,saved", { headers: bearer(token) });
  return Object.fromEntries((j.data ?? []).map((m: any) => [m.name, Number(m.values?.[0]?.value ?? m.total_value?.value ?? 0)])) as Record<string, number>;
}

// Meta's signed_request (deauthorize and data deletion callbacks).
export function parseSignedRequest(sr: string | null) {
  if (!sr || !IG.secret()) return null;
  const [sig, payload] = sr.split(".");
  if (!sig || !payload) return null;
  const want = createHmac("sha256", IG.secret()).update(payload).digest();
  const got = Buffer.from(sig.replace(/-/g, "+").replace(/_/g, "/"), "base64");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try { return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { user_id?: string | number; algorithm?: string }; } catch { return null; }
}
