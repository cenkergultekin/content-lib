"use client";
import { useCallback, useEffect, useState } from "react";
import { api, type Me, type QueueItem } from "../lib";
import { Shell, VideoPhone, useToast } from "../ui";

export default function Queue() {
  return <Shell title="Posting queue" sub="What goes out and when. With Instagram connected and auto-publish on, scheduled posts go out on their own.">{(me) => <List me={me} />}</Shell>;
}
function List({ me }: { me: Me }) {
  const [items, setItems] = useState<QueueItem[] | null>(null);
  const [edit, setEdit] = useState<Record<string, string>>({});
  const [toast, say] = useToast();
  const load = useCallback(() => api<{ items: QueueItem[] }>("/queue").then((r) => setItems(r.items)), []);
  useEffect(() => { load(); }, [load]);
  if (!items) return <span className="spin dark" />;
  const wait = items.filter((q) => q.status === "wait"), rest = items.filter((q) => q.status !== "wait");
  async function saveCap(q: QueueItem) {
    try { await api(`/queue/${q.id}/caption`, { caption: edit[q.id] }); setEdit(({ [q.id]: _, ...r }) => r); say("Caption saved"); load(); } catch (e) { say((e as Error).message); }
  }
  return <>
    <div className="card" style={{ marginBottom: 18 }}><div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}><h2>Needs your OK</h2><span className="note">You can edit the post caption. The video stays as it was made.</span></div>
      <div className="list">{wait.length ? wait.map((q) => <div key={q.id} className="qcard">
        {q.videoId ? <VideoPhone id={q.videoId} small /> : <div className="phone qthumb" style={{ background: "linear-gradient(160deg,#1b2047,#ff6a4d)" }} />}
        <div className="qmain"><b>{q.title}</b>{q.sample && <span className="later">Sample</span>}<div className="note">{me.user.role === "admin" ? q.brand + " · " : ""}{q.account} · {q.when}</div>
          {q.id in edit ? <>
            <label className="ofield" style={{ marginTop: 8 }}>Post caption<textarea rows={3} maxLength={2200} value={edit[q.id]} onChange={(e) => setEdit({ ...edit, [q.id]: e.target.value })} /></label>
            <div className="note">{edit[q.id].length} / 2,200 characters</div>
            <div className="acts" style={{ marginTop: 8, maxWidth: 320 }}><button className="btn ghost" onClick={() => setEdit(({ [q.id]: _, ...r }) => r)}>Cancel</button><button className="btn" onClick={() => saveCap(q)}>Save caption</button></div>
          </> : <><p className="qcap">{q.caption}</p><button className="linkbtn" onClick={() => setEdit({ ...edit, [q.id]: q.caption })}>Edit caption</button>{q.edited && <span className="note"> · edited</span>}</>}
        </div>
        <div className="qact"><button className="btn heat" disabled={q.id in edit} onClick={async () => { await api(`/queue/${q.id}/approve`, {}); say("Approved and scheduled"); load(); }}>Approve and post</button></div>
      </div>) : <p className="note">Nothing waiting for you right now.</p>}</div></div>
    <div className="card"><h2>Scheduled and posted</h2>
      {rest.length ? <table className="stack" style={{ marginTop: 8 }}><thead><tr><th>Video</th>{me.user.role === "admin" && <th>Brand</th>}<th>Account</th><th>When</th><th>Post caption</th><th>Status</th></tr></thead>
        <tbody>{rest.map((q) => <tr key={q.id}><td>{q.title}{q.sample ? " (sample)" : ""}</td>{me.user.role === "admin" && <td>{q.brand}</td>}<td className="n">{q.account}</td><td className="n">{q.when}</td><td className="note">{q.caption}</td>
          <td><span className={"status " + (q.status === "live" ? "s-live" : q.publishError ? "s-wait" : "s-sched")}>{q.status === "live" ? "Posted" : q.posting ? "Posting…" : "Scheduled"}</span>
            {q.permalink && <div><a className="linkbtn" href={q.permalink} target="_blank" rel="noreferrer">Open on Instagram</a></div>}
            {q.publishError && <div className="err" style={{ fontSize: 12 }}>{q.publishError}</div>}</td></tr>)}</tbody></table>
        : <p className="note" style={{ marginTop: 8 }}>Nothing scheduled yet.</p>}</div>
    {toast}
  </>;
}
