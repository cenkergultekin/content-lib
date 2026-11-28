"use client";
import { useCallback, useEffect, useState } from "react";
import { api, usd, type Me, type Video } from "../lib";
import { Shell, VideoPhone, useToast } from "../ui";

const STEP: Record<string, string> = { queued: "Starting…", characters: "Drawing the characters…", clip: "Making the video clip…", captions: "Adding captions…", done: "Finishing…" };

export default function Videos() {
  return <Shell title="Videos" sub="Vertical 9:16 videos, length set by the format. Approve a video to send it to the posting queue.">{(me) => <Rack me={me} />}</Shell>;
}
function Rack({ me }: { me: Me }) {
  const [vids, setVids] = useState<Video[] | null>(null);
  const [toast, say] = useToast();
  const load = useCallback(() => api<{ videos: Video[] }>("/videos").then((r) => setVids(r.videos)), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (!vids?.some((v) => v.status === "making")) return; const t = setInterval(load, 3000); return () => clearInterval(t); }, [vids, load]);
  if (!vids) return <span className="spin dark" />;
  if (!vids.length) return <div className="empty">No videos yet. Write a script in Ideas, then press &quot;Make video&quot;.</div>;
  return <><div className="rack">{vids.map((v) => <div key={v.id} className="vid">
    {v.status === "making" ? <div className="phone"><div className="gen"><span className="spin" /><span>{STEP[v.step] ?? "Working…"}</span></div></div>
      : v.status === "failed" ? <div className="phone"><div className="gen"><span>Something went wrong</span></div></div>
      : <VideoPhone id={v.id} title={v.title} />}
    <div><b>{v.title}</b>{me.user.role === "admin" && <div className="note">{v.brand}</div>}<div className="note">{v.account}{v.satire ? " · satire only" : ""}</div></div>
    <div className="meta"><span>Estimated cost <b>{usd(v.estUsd)}</b></span></div>
    {v.error && <p className="err">{v.error}</p>}
    {v.status === "ready" && <div className="acts"><button className="btn ghost" onClick={async () => { await api(`/videos/${v.id}/discard`, {}); load(); }}>Discard</button>
      <button className="btn" onClick={async () => { try { const r = await api<{ needsOk: boolean; when: string }>(`/videos/${v.id}/approve`, {}); say(r.needsOk ? `In the queue for ${r.when}, waiting for the final OK` : `Scheduled for ${r.when}`); load(); } catch (e) { say((e as Error).message); } }}>Approve</button></div>}
    {v.status === "approved" && <span className="status s-sched" style={{ justifySelf: "start" }}>In the posting queue</span>}
    {v.status === "failed" && <button className="btn ghost" onClick={async () => { await api(`/videos/${v.id}/discard`, {}); load(); }}>Remove</button>}
  </div>)}</div>{toast}</>;
}
