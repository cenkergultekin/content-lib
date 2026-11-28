// TikTok Login Kit (web) + Content Posting API (Direct Post, FILE_UPLOAD) + Display API stats.
// Docs: developers.tiktok.com/doc/login-kit-web, content-posting-api-reference-direct-post, ...-media-transfer-guide,
// tiktok-api-v2-get-user-info, tiktok-api-v2-video-list, oauth-user-access-token-management.
// Until TikTok audits the app, Direct Post only accepts private (SELF_ONLY) posts; TIKTOK_AUDITED=1 lifts that here.
// STUDIO_FAKE_TIKTOK=1 replaces every TikTok call with a local simulation.
import { randomBytes } from "node:crypto";
import { openSync, readSync, closeSync, statSync } from "node:fs";

export const FAKE_TT = process.env.STUDIO_FAKE_TIKTOK === "1";
const env = (k: string) => process.env[k]?.trim() || "";
export const TT = { key: () => env("TIKTOK_CLIENT_KEY"), secret: () => env("TIKTOK_CLIENT_SECRET"), redirect: () => env("TIKTOK_REDIRECT_URI") };
export const TT_SCOPES = ["user.info.basic", "user.info.profile", "user.info.stats", "video.list", "video.publish"];
export const ttConfigured = () => FAKE_TT || Boolean(TT.key() && TT.secret() && TT.redirect());
export const audited = () => env("TIKTOK_AUDITED") === "1";
const API = "https://open.tiktokapis.com";

export class TtError extends Error {
  constructor(message: string, public code?: string, public status?: number) { super(message); }
  get revoked() { return this.code === "access_token_invalid" || this.code === "invalid_grant" || this.status === 401; }
}
async function call(path: string, init: RequestInit & { token?: string; form?: Record<string, string>; body2?: unknown } = {}) {
  const headers: Record<string, string> = {};
  let body: BodyInit | undefined;
  if (init.form) { headers["Content-Type"] = "application/x-www-form-urlencoded"; body = new URLSearchParams(init.form); }
  else if (init.body2 !== undefined) { headers["Content-Type"] = "application/json; charset=UTF-8"; body = JSON.stringify(init.body2); }
  if (init.token) headers.Authorization = `Bearer ${init.token}`;
  const r = await fetch(API + path, { method: init.method ?? (body ? "POST" : "GET"), headers, body, signal: AbortSignal.timeout(30_000) });
  const j = await r.json().catch(() => ({})) as Record<string, any>;
  const err = j.error && typeof j.error === "object" ? j.error : null;
  if (!r.ok || (err && err.code && err.code !== "ok") || (typeof j.error === "string" && j.error)) {
    const code = err?.code ?? j.error;
    throw new TtError(String(err?.message || j.error_description || code || `TikTok answered HTTP ${r.status}`).slice(0, 300), code, r.status);
  }
  return j;
}

export function ttAuthorizeUrl(state: string, frontend: string) {
  if (FAKE_TT) return `${frontend}/api/integrations/tiktok/callback?code=fake-code&scopes=${TT_SCOPES.join(",")}&state=${encodeURIComponent(state)}`;
  const u = new URL("https://www.tiktok.com/v2/auth/authorize/");
  u.search = new URLSearchParams({ client_key: TT.key(), scope: TT_SCOPES.join(","), response_type: "code", redirect_uri: TT.redirect(), state }).toString();
  return u.toString();
}
export type TtTokens = { access: string; refresh: string; expiresIn: number; refreshExpiresIn: number; openId: string; scopes: string[] };
const tokens = (j: Record<string, any>): TtTokens => {
  const d = j.data && j.data.access_token ? j.data : j;
  return { access: String(d.access_token), refresh: String(d.refresh_token), expiresIn: Number(d.expires_in) || 7200,
    refreshExpiresIn: Number(d.refresh_expires_in) || 180 * 86400, openId: String(d.open_id ?? ""), scopes: String(d.scope ?? "").split(",").filter(Boolean) };
};
export async function ttExchange(code: string): Promise<TtTokens> {
  if (FAKE_TT) return { access: "fake-access-" + randomBytes(4).toString("hex"), refresh: "fake-refresh", expiresIn: 86400, refreshExpiresIn: 365 * 86400, openId: "fake-open-id", scopes: TT_SCOPES };
  return tokens(await call("/v2/oauth/token/", { form: { client_key: TT.key(), client_secret: TT.secret(), code, grant_type: "authorization_code", redirect_uri: TT.redirect() } }));
}
// Refresh tokens rotate: always store the new one.
export async function ttRefresh(refresh: string): Promise<TtTokens> {
  if (FAKE_TT) return { access: "fake-access-" + randomBytes(4).toString("hex"), refresh, expiresIn: 86400, refreshExpiresIn: 365 * 86400, openId: "fake-open-id", scopes: TT_SCOPES };
  return tokens(await call("/v2/oauth/token/", { form: { client_key: TT.key(), client_secret: TT.secret(), grant_type: "refresh_token", refresh_token: refresh } }));
}
export async function ttRevoke(access: string) {
  if (FAKE_TT) return;
  await call("/v2/oauth/revoke/", { form: { client_key: TT.key(), client_secret: TT.secret(), token: access } }).catch(() => {});
}
export async function ttUser(access: string) {
  if (FAKE_TT) return { openId: "fake-open-id", username: "contenthub.test", displayName: "ContentHub test", avatar: "", followers: null as number | null, likes: null as number | null, videos: null as number | null };
  const j = await call("/v2/user/info/?fields=open_id,username,display_name,avatar_url,follower_count,likes_count,video_count", { token: access });
  const u = j.data?.user ?? {};
  return { openId: String(u.open_id ?? ""), username: String(u.username ?? u.display_name ?? ""), displayName: String(u.display_name ?? ""), avatar: String(u.avatar_url ?? ""),
    followers: u.follower_count ?? null, likes: u.likes_count ?? null, videos: u.video_count ?? null };
}
export async function ttCreatorInfo(access: string) {
  if (FAKE_TT) return { privacy: ["PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "SELF_ONLY"], maxSeconds: 600, commentOff: false, duetOff: false, stitchOff: false, username: "contenthub.test" };
  const j = await call("/v2/post/publish/creator_info/query/", { token: access, body2: {} });
  const d = j.data ?? {};
  return { privacy: (d.privacy_level_options ?? []) as string[], maxSeconds: Number(d.max_video_post_duration_sec) || 0, commentOff: Boolean(d.comment_disabled),
    duetOff: Boolean(d.duet_disabled), stitchOff: Boolean(d.stitch_disabled), username: String(d.creator_username ?? "") };
}
// Unaudited apps may only post privately. With the audit done, post publicly when the account allows it.
export function pickPrivacy(options: string[]) {
  if (audited() && options.includes("PUBLIC_TO_EVERYONE")) return "PUBLIC_TO_EVERYONE";
  if (options.includes("SELF_ONLY")) return "SELF_ONLY";
  return options[0] ?? "SELF_ONLY";
}
// Direct Post with FILE_UPLOAD (no domain verification needed). Files up to 64 MB go in one chunk.
export async function ttDirectPost(access: string, file: string, caption: string, privacy: string, flags: { commentOff: boolean; duetOff: boolean; stitchOff: boolean }) {
  const size = statSync(file).size;
  const MB = 1024 * 1024;
  const chunk = size <= 64 * MB ? size : 10 * MB;
  const count = size <= 64 * MB ? 1 : Math.floor(size / chunk);
  if (FAKE_TT) return { publishId: "fake-publish-" + randomBytes(4).toString("hex") };
  const init = await call("/v2/post/publish/video/init/", { token: access, body2: {
    post_info: { title: caption.slice(0, 2200), privacy_level: privacy, disable_comment: flags.commentOff, disable_duet: flags.duetOff, disable_stitch: flags.stitchOff,
      is_aigc: true, brand_content_toggle: false, brand_organic_toggle: false },
    source_info: { source: "FILE_UPLOAD", video_size: size, chunk_size: chunk, total_chunk_count: count },
  } });
  const publishId = String(init.data?.publish_id ?? ""), uploadUrl = String(init.data?.upload_url ?? "");
  if (!publishId || !uploadUrl) throw new TtError("TikTok gave no upload address.");
  const fd = openSync(file, "r");
  try {
    for (let i = 0; i < count; i++) {
      const start = i * chunk, end = i === count - 1 ? size - 1 : start + chunk - 1; // the last chunk takes the remainder
      const buf = Buffer.alloc(end - start + 1);
      readSync(fd, buf, 0, buf.length, start);
      const r = await fetch(uploadUrl, { method: "PUT", body: buf, signal: AbortSignal.timeout(120_000),
        headers: { "Content-Type": "video/mp4", "Content-Length": String(buf.length), "Content-Range": `bytes ${start}-${end}/${size}` } });
      if (r.status !== 201 && r.status !== 206) throw new TtError(`TikTok upload failed (HTTP ${r.status}).`, undefined, r.status);
    }
  } finally { closeSync(fd); }
  return { publishId };
}
const fakeStarted = new Map<string, number>();
export async function ttStatus(access: string, publishId: string) {
  if (FAKE_TT) { if (!fakeStarted.has(publishId)) fakeStarted.set(publishId, Date.now());
    return Date.now() - fakeStarted.get(publishId)! > 4000 ? { status: "PUBLISH_COMPLETE", failReason: "", postIds: [] as string[] } : { status: "PROCESSING_UPLOAD", failReason: "", postIds: [] as string[] }; }
  const j = await call("/v2/post/publish/status/fetch/", { token: access, body2: { publish_id: publishId } });
  const d = j.data ?? {};
  // TikTok spells the field "publicaly_available_post_id"; ids are kept as strings.
  return { status: String(d.status ?? ""), failReason: String(d.fail_reason ?? ""), postIds: ((d.publicaly_available_post_id ?? d.publicly_available_post_id ?? []) as unknown[]).map(String) };
}
// Views etc. of the account's latest public videos.
export async function ttVideos(access: string) {
  if (FAKE_TT) return [] as { id: string; views: number; likes: number; comments: number; shares: number; created: number }[];
  const j = await call("/v2/video/list/?fields=id,title,view_count,like_count,comment_count,share_count,create_time", { token: access, body2: { max_count: 20 } });
  return ((j.data?.videos ?? []) as any[]).map((v) => ({ id: String(v.id), views: Number(v.view_count ?? 0), likes: Number(v.like_count ?? 0),
    comments: Number(v.comment_count ?? 0), shares: Number(v.share_count ?? 0), created: Number(v.create_time ?? 0) }));
}
