"use client";
// Settings > Social accounts: connect Instagram (official Instagram Login), auto-publish, test Reel, disconnect.
import { useCallback, useEffect, useState } from "react";
import { api, num, type PublishJob, type SocialAccount, type Video } from "./lib";

type List = { configured: boolean; test: boolean; publicMedia: boolean; accounts: SocialAccount[]; jobs: PublishJob[] };
const MSG: Record<string, [boolean, string]> = {
  connected: [true, "Instagram is connected."],
  denied: [false, "You didn't allow access on Instagram, so nothing was connected."],
  scopes: [false, "Instagram didn't give permission to post. Connect again and allow both options."],
  setup: [false, "Instagram isn't set up on this server yet (the app ID and secret are missing)."],
  error: [false, "Connecting Instagram didn't work. Please try again."],
};
const STATUS: Record<string, string> = { queued: "Waiting", processing: "Instagram is processing the video…", publishing: "Publishing…", published: "Published", failed: "Failed", cancelled: "Cancelled" };

async function call<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const r = await fetch(path, { method, cache: "no-store", headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Something went wrong (" + r.status + ").");
  return j as T;
}

export function SocialAccounts({ say }: { say: (m: string) => void }) {
  const [l, setL] = useState<List | null>(null);
  const [msg, setMsg] = useState<[boolean, string] | null>(null);
  const [job, setJob] = useState<PublishJob | null>(null);
  const load = useCallback(() => call<List>("/api/integrations/instagram/accounts").then(setL).catch((e) => say(e.message)), [say]);
  useEffect(() => {
    load();
    const p = new URLSearchParams(location.search).get("ig");
    if (p) { setMsg(MSG[p] ?? MSG.error); history.replaceState(null, "", location.pathname + "#social"); document.getElementById("social")?.scrollIntoView(); }
  }, [load]);
  useEffect(() => {
    if (!job || ["published", "failed", "cancelled"].includes(job.status)) return;
    const t = setTimeout(() => call<PublishJob>(`/api/publish-jobs/${job.id}`).then(setJob).catch(() => {}), 4000);
    return () => clearTimeout(t);
  }, [job]);

  async function testReel(a: SocialAccount) {
    try {
      const { videos } = await api<{ videos: Video[] }>("/videos");
      const v = videos.find((x) => x.hasFile);
      if (!v) return say("Make a video first, then publish it as a test.");
      if (!confirm(`Post "${v.title}" to @${a.username} on Instagram now? It will be public.`)) return;
      const r = await call<{ jobId: string; status: string }>(`/api/integrations/instagram/accounts/${a.id}/publish`, "POST", { contentId: v.id, caption: v.postText });
      setJob({ id: r.jobId, accountId: a.id, videoId: v.id, status: r.status as PublishJob["status"], error: null, permalink: null, createdAt: "", updatedAt: "" });
    } catch (e) { say((e as Error).message); }
  }

  return <div id="social" className="card setsec">
    <h2 style={{ marginBottom: 6 }}>Social accounts</h2>
    <p className="note" style={{ marginBottom: 12 }}>Connect the accounts we post to. We never see your password; you approve access on Instagram itself. Your account needs to be a Creator or Business account.</p>
    {msg && <p className={msg[0] ? "okmsg" : "err"} style={{ marginBottom: 10 }}>{msg[1]}</p>}
    {l?.test && <p className="note" style={{ marginBottom: 10 }}>Test mode: Instagram is simulated on this server. Nothing is really posted.</p>}
    <div className="socials">
      {l?.accounts.map((a) => <div key={a.id} className="soc">
        <div className="av">{a.picture ? <img src={a.picture} alt="" /> : a.username.slice(0, 1).toUpperCase()}</div>
        <div><b>@{a.username}</b><div className="note">Instagram · {a.accountType.toLowerCase()}{a.followers != null ? ` · ${num(a.followers)} followers` : ""}
          {a.status === "reconnect_required" ? " · needs to be reconnected" : ""}</div>
          <label className="check" style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6, fontSize: 14 }}>
            <input type="checkbox" checked={a.autoPublish} disabled={a.status !== "connected"} onChange={async (e) => {
              try { await call(`/api/integrations/instagram/accounts/${a.id}`, "PATCH", { autoPublish: e.target.checked }); say(e.target.checked ? "Auto-publish on" : "Auto-publish off"); load(); }
              catch (err) { say((err as Error).message); } }} />
            Auto-publish scheduled posts here</label></div>
        <div className="acts" style={{ flexDirection: "column" }}>
          {a.status === "reconnect_required" ? <a className="btn heat" href="/api/integrations/instagram/connect">Reconnect</a>
            : <button className="btn ghost" onClick={() => testReel(a)}>Publish test Reel</button>}
          <button className="btn ghost" onClick={async () => { if (!confirm(`Disconnect @${a.username}? Scheduled posts stop going there.`)) return;
            await call(`/api/integrations/instagram/accounts/${a.id}`, "DELETE").catch((e) => say(e.message)); load(); }}>Disconnect</button>
        </div>
      </div>)}
      {job && <p className={job.status === "failed" ? "err" : "note"}>Test Reel: {STATUS[job.status]}{job.error ? ` (${job.error})` : ""}
        {job.permalink && <> · <a href={job.permalink} target="_blank" rel="noreferrer">See it on Instagram</a></>}</p>}
      <div className="soc">
        <div className="av">IG</div>
        <div><b>Instagram</b><div className="note">{l && !l.configured ? "Not available on this server yet." : "Post Reels to your Instagram."}</div></div>
        <a className={"btn heat" + (l && !l.configured ? " soon" : "")} href="/api/integrations/instagram/connect" aria-disabled={l ? !l.configured : true}>{l?.accounts.length ? "Connect another" : "Connect Instagram"}</a>
      </div>
      <div className="soc soon">
        <div className="av" style={{ background: "#111" }}>TT</div>
        <div><b>TikTok</b><div className="note">Coming soon.</div></div>
        <span className="note">Soon</span>
      </div>
    </div>
  </div>;
}
