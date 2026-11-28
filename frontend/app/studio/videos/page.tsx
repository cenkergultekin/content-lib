"use client";
import { useCallback, useEffect, useState } from "react";
import { api, modelName, usd, type Autopilot, type Me, type Video } from "../lib";
import Link from "next/link";
import { Modal, Shell, VideoPhone, useToast } from "../ui";

const STEP: Record<string, string> = { queued: "Starting…", storyboard: "Drawing the characters and storyboard…", characters: "Drawing the characters…",
  clip: "Making the video…", captions: "Adding captions…", done: "Finishing…" };
// "shot:2:4" = 2 of 4 scenes are done (each scene is made on its own).
const stepText = (s: string) => { const m = s.match(/^shot:(\d+):(\d+)$/); return m ? `Making the video… scene ${Number(m[1]) + 1} of ${m[2]}` : STEP[s] ?? "Working…"; };

export default function Videos() {
  return <Shell title="Videos" sub="Your 15-second vertical videos. Autopilot sends finished ones to the posting queue; videos you made yourself wait for your approval here.">{(me) => <Rack me={me} />}</Shell>;
}
function Rack({ me }: { me: Me }) {
  const [vids, setVids] = useState<Video[] | null>(null);
  const [toast, say] = useToast();
  const [ask, setAsk] = useState<Video | null>(null);
  const [captions, setCaptions] = useState(true);
  const [auto, setAuto] = useState<Autopilot | null>(null);
  const admin = me.user.role === "admin";
  const loadAuto = useCallback(() => { if (!admin) api<Autopilot>("/autopilot").then(setAuto).catch(() => {}); }, [admin]);
  useEffect(() => { loadAuto(); const t = setInterval(loadAuto, 5000); return () => clearInterval(t); }, [loadAuto]);
  useEffect(() => { if (auto?.working) { const t = setInterval(load, 5000); return () => clearInterval(t); } }, [auto?.working]);
  useEffect(() => { api<{ captions: boolean }>("/status").then((s) => setCaptions(s.captions !== false)).catch(() => {}); }, []);
  const load = useCallback(() => api<{ videos: Video[] }>("/videos").then((r) => setVids(r.videos)), []);
  useEffect(() => { load(); }, [load]);
  async function render(v: Video) {
    setAsk(null);
    try { await api(`/videos/${v.id}/render`, { confirm: true }); say("Video started"); } catch (e) { say((e as Error).message); }
    load();
  }
  useEffect(() => { if (!vids?.some((v) => v.status === "making")) return; const t = setInterval(load, 3000); return () => clearInterval(t); }, [vids, load]);
  if (!vids) return <span className="spin dark" />;
  // Brands don't switch this: videos are made automatically on posting days unless an admin or the server pauses it.
  const running = auto ? auto.on && !auto.paused && !auto.adminPaused : false;
  const bar = auto && <div className="autobar">
    <span><i className={"dot" + (running ? " on" : "")} /><b>Automatic videos</b></span>
    <span className="note">{!running ? "Paused right now. You can still pick an idea in Ideas and make it yourself."
      : auto.working ? "Making a video right now…" : !auto.postingDay ? "Today isn't one of your posting days." : `${auto.made} of ${auto.target} videos made today.`}</span>
    {running && <button className="btn" disabled={auto.working || auto.made >= auto.target}
      onClick={async () => { try { await api("/autopilot/run", {}); say("Making the next video"); setTimeout(() => { loadAuto(); load(); }, 800); } catch (e) { say((e as Error).message); } }}>
      {auto.working ? <><span className="spin" /> Working…</> : "Make the next one now"}</button>}
  </div>;
  if (!vids.length) return <>{bar}<div className="empty">No videos yet. {running ? "New videos show up here as they are made." : "Pick an idea in Ideas and press \"Make video\"."}</div>{toast}</>;
  return <>{bar}{admin && !captions && <p className="err" style={{ marginBottom: 14 }}>This computer&apos;s ffmpeg can&apos;t draw text, so videos come out without on-screen captions. Run <code>brew install ffmpeg-full</code> and restart the backend to turn them on.</p>}
  <div className="rack">{vids.map((v) => <div key={v.id} className="vid">
    {v.status === "making" ? <div className="phone"><div className="gen"><span className="spin" /><span>{stepText(v.step)}</span></div></div>
      : v.status === "review" || (v.status === "failed" && !v.hasFile && v.hasStoryboard) ? <a className="sboard" href={`/api/studio/videos/${v.id}/storyboard`} target="_blank" rel="noreferrer">
          <div><img src={`/api/studio/videos/${v.id}/storyboard`} alt="Storyboard: one still per shot" /></div><span>Storyboard · open full size</span></a>
      : v.status === "failed" ? <div className="phone"><div className="gen"><span>Something went wrong</span></div></div>
      : <VideoPhone id={v.id} title={v.title} />}
    <div><b>{v.title}</b>{me.user.role === "admin" && <div className="note">{v.brand}</div>}<div className="note">{v.account}{v.satire ? " · satire only" : ""}</div></div>
    {v.auto && <span className="tag" style={{ justifySelf: "start" }}>Made by autopilot</span>}
    {admin && <div className="meta"><span>{v.status === "review" ? "Spent so far" : "Estimated cost"} <b>{usd(v.estUsd)}</b></span>
      {v.routes?.length ? <span>Made with <b>{[...new Set(v.routes)].map(modelName).join(" + ")}</b></span> : null}</div>}
    {v.error && <p className="err">{v.error}</p>}
    {v.status === "ready" && <div className="acts"><button className="btn ghost" onClick={async () => { await api(`/videos/${v.id}/discard`, {}); load(); }}>Discard</button>
      <button className="btn" onClick={async () => { try { const r = await api<{ needsOk: boolean; when: string }>(`/videos/${v.id}/approve`, {}); say(r.needsOk ? `In the queue for ${r.when}, waiting for the final OK` : `Scheduled for ${r.when}`); load(); } catch (e) { say((e as Error).message); } }}>Approve</button></div>}
    {v.status === "review" && <><p className="note">Happy with the characters and shots? The video uses them as they are.</p>
      <button className="btn heat" onClick={() => setAsk(v)}>Make the video{admin ? ` · ~${usd(v.renderUsd)}` : ""}</button>
      <button className="btn ghost" onClick={async () => { await api(`/videos/${v.id}/discard`, {}); load(); }}>Discard</button></>}
    {v.status === "approved" && <span className="status s-sched" style={{ justifySelf: "start" }}>In the posting queue</span>}
    {v.status === "failed" && <button className="btn ghost" onClick={async () => { await api(`/videos/${v.id}/discard`, {}); load(); }}>Remove</button>}
  </div>)}</div>
  {ask && <Modal onClose={() => setAsk(null)}>
    <h2>Make the video?</h2>
    {admin && <p>This uses fal credits: about <b>{usd(ask.renderUsd)}</b>.</p>}
    <p className="note">The video uses the characters and shots from this storyboard.</p>
    <div className="acts"><button className="btn ghost" onClick={() => setAsk(null)}>Cancel</button><button className="btn heat" onClick={() => render(ask)}>Yes, make it</button></div>
  </Modal>}
  {toast}</>;
}
