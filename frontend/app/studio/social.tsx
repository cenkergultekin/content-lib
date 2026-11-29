"use client";
// Settings > Social accounts: connect Instagram and TikTok (official logins), auto-publish, test post, disconnect.
import { useCallback, useEffect, useState } from "react";
import { InstagramConnectionError } from "./instagram-connection";
import { SocialIcon } from "./social-icon";
import { api, num, type Platform, type PublishJob, type SocialAccount, type Video } from "./lib";

type List = { configured: Record<Platform, boolean>; test: Record<Platform, boolean>; tiktokPrivateOnly: boolean; publicMedia: boolean; accounts: SocialAccount[]; jobs: PublishJob[] };
const NAME: Record<Platform, string> = { instagram: "Instagram", tiktok: "TikTok" };
const msgFor = (p: Platform, code: string): [boolean, string] => ({
  connected: [true, `${NAME[p]} is connected.`],
  denied: [false, `You didn't allow access on ${NAME[p]}, so nothing was connected.`],
  scopes: [false, `${NAME[p]} didn't give permission to post. Connect again and allow all the options.`],
  setup: [false, `${NAME[p]} isn't set up on this server yet (the app keys are missing).`],
} as Record<string, [boolean, string]>)[code] ?? [false, `Connecting ${NAME[p]} didn't work. Please try again.`];
const STATUS: Record<string, string> = { queued: "Waiting", processing: "Processing the video…", publishing: "Publishing…", published: "Published", failed: "Failed", cancelled: "Cancelled" };

async function call<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const r = await fetch(path, { method, cache: "no-store", headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Something went wrong (" + r.status + ").");
  return j as T;
}

export function SocialAccounts({ say }: { say: (m: string) => void }) {
  const [l, setL] = useState<List | null>(null);
  const [msg, setMsg] = useState<[boolean, string] | null>(null);
  const [instagramError, setInstagramError] = useState<string | null>(null);
  const [job, setJob] = useState<PublishJob | null>(null);
  const load = useCallback(() => call<List>("/api/integrations/instagram/accounts").then(setL).catch((e) => say(e.message)), [say]);
  useEffect(() => {
    load();
    const q = new URLSearchParams(location.search), p = q.get("ig");
    if (p) {
      const platform = q.get("net") === "tiktok" ? "tiktok" : "instagram";
      if (platform === "instagram" && p !== "connected") setInstagramError(p);
      else setMsg(msgFor(platform, p));
      history.replaceState(null, "", location.pathname + "#social");
      document.getElementById("social")?.scrollIntoView();
    }
  }, [load]);
  useEffect(() => {
    if (!job || ["published", "failed", "cancelled"].includes(job.status)) return;
    const t = setTimeout(() => call<PublishJob>(`/api/publish-jobs/${job.id}`).then(setJob).catch(() => {}), 4000);
    return () => clearTimeout(t);
  }, [job]);

  async function testPost(a: SocialAccount) {
    try {
      const { videos } = await api<{ videos: Video[] }>("/videos");
      const v = videos.find((x) => x.hasFile);
      if (!v) return say("Make a video first, then publish it as a test.");
      const who = a.platform === "tiktok" && a.privateOnly ? "It will be private (only you can see it) until TikTok approves the app." : "It will be public.";
      if (!confirm(`Post "${v.title}" to @${a.username} on ${NAME[a.platform]} now? ${who}`)) return;
      const r = await call<{ jobId: string; status: string }>(`/api/integrations/${a.platform}/accounts/${a.id}/publish`, "POST", { contentId: v.id, caption: v.postText });
      setJob({ id: r.jobId, accountId: a.id, videoId: v.id, status: r.status as PublishJob["status"], error: null, permalink: null, platform: a.platform, createdAt: "", updatedAt: "" });
    } catch (e) { say((e as Error).message); }
  }

  const connectRow = (p: Platform) => {
    const ok = l ? l.configured[p] : false, has = l?.accounts.some((a) => a.platform === p);
    return <div className="soc" id={`connect-${p}`} key={"c-" + p}>
      <div className="av" style={p === "tiktok" ? { background: "#111", color: "#fff" } : undefined}><SocialIcon platform={p} /></div>
      <div><b>{NAME[p]}</b><div className="note">{l && !ok ? "Not available on this server yet."
        : p === "tiktok" ? (l?.tiktokPrivateOnly ? "Post videos to your TikTok. For now they're posted as private (only you can see them) until TikTok approves our app." : "Post videos to your TikTok.")
        : "Post Reels to your Instagram (Creator or Business account)."}</div></div>
      <a className={`btn platform-button platform-${p}` + (!ok ? " soon" : "")} href={`/api/integrations/${p}/connect`} aria-disabled={!ok}>{has ? "Connect another" : `Connect ${NAME[p]}`}</a>
    </div>;
  };
  const test = l && (l.test.instagram || l.test.tiktok) ? [l.test.instagram && "Instagram", l.test.tiktok && "TikTok"].filter(Boolean).join(" and ") : "";

  return <div id="social" className="card setsec">
    <h2 style={{ marginBottom: 6 }}>Social accounts</h2>
    <p className="note" style={{ marginBottom: 12 }}>Connect the accounts we post to. We never see your password; you approve access on Instagram or TikTok itself.</p>
    {msg && <p className={msg[0] ? "okmsg" : "err"} style={{ marginBottom: 10 }}>{msg[1]}</p>}
    {instagramError && <InstagramConnectionError result={instagramError} onClose={() => setInstagramError(null)} />}
    {test && <p className="note" style={{ marginBottom: 10 }}>Test mode: {test} is simulated on this server. Nothing is really posted.</p>}
    <div className="socials">
      {l?.accounts.map((a) => <div key={a.id} className="soc">
        <div className="av">{a.picture ? <img src={a.picture} alt="" /> : a.username.slice(0, 1).toUpperCase()}</div>
        <div><b>@{a.username}</b><div className="note">{NAME[a.platform]}{a.platform === "instagram" && a.accountType ? ` · ${a.accountType.toLowerCase()}` : ""}
          {a.followers != null ? ` · ${num(a.followers)} followers` : ""}{a.status === "reconnect_required" ? " · needs to be reconnected" : ""}</div>
          {a.platform === "tiktok" && a.privateOnly && <div className="note">Posts go up as private (only you see them) until TikTok approves the app.</div>}
          <label className="check" style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6, fontSize: 14 }}>
            <input type="checkbox" checked={a.autoPublish} disabled={a.status !== "connected"} onChange={async (e) => {
              try { await call(`/api/integrations/${a.platform}/accounts/${a.id}`, "PATCH", { autoPublish: e.target.checked }); say(e.target.checked ? "Auto-publish on" : "Auto-publish off"); load(); }
              catch (err) { say((err as Error).message); } }} />
            Auto-publish scheduled posts here</label></div>
        <div className="acts" style={{ flexDirection: "column" }}>
          {a.status === "reconnect_required" ? <a className="btn heat" href={`/api/integrations/${a.platform}/connect`}>Reconnect</a>
            : <button className="btn ghost" onClick={() => testPost(a)}>{a.platform === "tiktok" ? "Publish test video" : "Publish test Reel"}</button>}
          <button className="btn ghost" onClick={async () => { if (!confirm(`Disconnect @${a.username}? Scheduled posts stop going there.`)) return;
            await call(`/api/integrations/${a.platform}/accounts/${a.id}`, "DELETE").catch((e) => say(e.message)); load(); }}>Disconnect</button>
        </div>
      </div>)}
      {job && <p className={job.status === "failed" ? "err" : "note"}>Test post: {STATUS[job.status]}{job.error ? ` (${job.error})` : ""}
        {job.status === "published" && job.privacy === "SELF_ONLY" ? " · private, open TikTok to see it" : ""}
        {job.permalink && <> · <a href={job.permalink} target="_blank" rel="noreferrer">See it on {NAME[job.platform ?? "instagram"]}</a></>}</p>}
      {connectRow("instagram")}
      {connectRow("tiktok")}
    </div>
  </div>;
}
