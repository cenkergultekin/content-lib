// Direct Instagram Reel publishing with a token from the Meta dashboard (Instagram API setup > Generate token).
// The MP4 is uploaded to fal storage for a public HTTPS URL, so no tunnel or PUBLIC_MEDIA_URL is needed.
import { readFileSync } from "node:fs";
import { fal } from "@fal-ai/client";
import "../config.mjs";

const V = () => process.env.INSTAGRAM_API_VERSION?.trim() || "v27.0";
export const envToken = () => process.env.INSTAGRAM_ACCESS_TOKEN?.trim() || "";

async function call(url: string, init: RequestInit = {}) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(60_000) });
  const j = (await r.json().catch(() => ({}))) as Record<string, any>;
  if (!r.ok || j.error) throw new Error(String(j.error?.message || `Instagram HTTP ${r.status}`).slice(0, 300));
  return j;
}
// Instagram-login tokens use graph.instagram.com; unified (Facebook-login) tokens use graph.facebook.com.
let host = "instagram";
export const igHost = () => host;
const g = (p: string) => `https://graph.${host}.com/${V()}/${p}`;
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

export async function falPublicUrl(file: string) {
  fal.config({ credentials: process.env.FAL_KEY });
  return fal.storage.upload(new Blob([readFileSync(file)], { type: "video/mp4" }));
}

export async function igAccount(token: string) {
  try {
    host = "instagram";
    const j = await call(g("me") + "?fields=user_id,username,account_type", { headers: auth(token) });
    return { id: String(j.user_id ?? j.id), username: String(j.username ?? "") };
  } catch (first) {
    host = "facebook";
    const a = await call(g("me/assigned_instagram_accounts") + "?fields=id,username", { headers: auth(token) }).catch(() => null);
    const acc = a?.data?.[0] ?? (await call(g("me/accounts") + "?fields=instagram_business_account{id,username}", { headers: auth(token) }).catch(() => null))
      ?.data?.find((p: any) => p.instagram_business_account)?.instagram_business_account;
    if (!acc?.id) { host = "instagram"; throw first; }
    return { id: String(acc.id), username: String(acc.username ?? "") };
  }
}

// container -> poll until FINISHED -> media_publish -> permalink
export async function publishFile(file: string, caption: string, token = envToken(), log: (s: string) => void = () => {}) {
  if (!token) throw new Error("INSTAGRAM_ACCESS_TOKEN is missing in .env.");
  const acc = await igAccount(token);
  log(`account @${acc.username}`);
  const url = await falPublicUrl(file);
  log("uploaded " + url);
  const c = await call(g(`${acc.id}/media`), { method: "POST", headers: auth(token),
    body: new URLSearchParams({ media_type: "REELS", video_url: url, caption, share_to_feed: "true" }) });
  const started = Date.now();
  for (;;) {
    await new Promise((r) => setTimeout(r, 4000));
    const s = await call(g(c.id) + "?fields=status_code,status", { headers: auth(token) });
    log("status " + s.status_code);
    if (s.status_code === "FINISHED") break;
    if (s.status_code === "ERROR" || s.status_code === "EXPIRED") throw new Error(`Instagram could not process the video: ${s.status ?? s.status_code}`);
    if (Date.now() - started > 5 * 60_000) throw new Error("Instagram took too long to process the video.");
  }
  const m = await call(g(`${acc.id}/media_publish`), { method: "POST", headers: auth(token), body: new URLSearchParams({ creation_id: c.id }) });
  const p = await call(g(m.id) + "?fields=permalink", { headers: auth(token) }).catch(() => ({ permalink: "" }));
  return { mediaId: String(m.id), permalink: String(p.permalink ?? ""), username: acc.username };
}
