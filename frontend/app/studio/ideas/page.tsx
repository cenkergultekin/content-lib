"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { STYLE_NAMES, api, usd, type Idea, type Me } from "../lib";
import { Modal, Shell, Stage, useToast } from "../ui";

type Confirm = { idea: Idea; kind: "write" | "make"; usd: number; note: string };

export default function Ideas() {
  return <Shell title="Ideas" sub="Each idea is one rising topic in one of your formats. Finding ideas is free. Writing a script and making a video use fal credits, and always ask you first.">{(me) => <IdeaList me={me} />}</Shell>;
}

function IdeaList({ me }: { me: Me }) {
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [busy, setBusy] = useState(""), [confirm, setConfirm] = useState<Confirm | null>(null);
  const [toast, say] = useToast();
  const load = useCallback(() => api<{ ideas: Idea[] }>("/ideas").then((r) => setIdeas(r.ideas)), []);
  useEffect(() => { load(); }, [load]);
  const isAdmin = me.user.role === "admin";

  async function find() {
    setBusy("find");
    try { const r = await api<{ added: number }>("/ideas/suggest" + (isAdmin && me.user.brandId ? "" : ""), {}); say(r.added ? `${r.added} new ideas` : "No new topics right now"); await load(); }
    catch (e) { say((e as Error).message); }
    setBusy("");
  }
  async function askWrite(i: Idea) {
    setBusy(i.id);
    try { const r = await api<{ estimate: { llmUsd: number; model: string }; testMode: boolean }>(`/ideas/${i.id}/estimate`, {});
      setConfirm({ idea: i, kind: "write", usd: r.estimate.llmUsd, note: r.testMode ? "Test mode is on, so nothing will actually be spent." : `One AI call (${r.estimate.model.replace("anthropic/", "")}) through fal.` }); }
    catch (e) { say((e as Error).message); }
    setBusy("");
  }
  async function run(c: Confirm) {
    setConfirm(null); setBusy(c.idea.id);
    try {
      if (c.kind === "write") { await api(`/ideas/${c.idea.id}/write`, { confirm: true }); say("Script written"); }
      else { await api(`/ideas/${c.idea.id}/make`, { confirm: true }); say("Video started. Follow it in Videos"); }
      await load();
    } catch (e) { say((e as Error).message); }
    setBusy("");
  }

  if (!ideas) return <span className="spin dark" />;
  return <>
    <div className="row" style={{ marginBottom: 16, flexWrap: "wrap" }}>
      {!isAdmin && <button className="btn heat" onClick={find} disabled={busy === "find"}>{busy === "find" ? <><span className="spin" /> Looking…</> : "Find new ideas"}</button>}
      <span className="cost free">Free</span><span className="note">Uses today&apos;s trend data and your topics and formats.</span>
    </div>
    {!ideas.length ? <div className="empty">No ideas yet.{!isAdmin && " Press \"Find new ideas\"."}</div> :
      <div className="pairs">{ideas.map((i) => <article key={i.id} className="idea">
        <div>
          {isAdmin && <p className="note" style={{ marginBottom: 4 }}>{i.brand}</p>}
          <div className="eq"><span>{i.topic.label}</span><em>in the format</em><span>{i.fmt?.name ?? i.formatId}</span></div>
          <p className="note" style={{ marginTop: 8 }}>{i.topic.about}</p>
          <div className="row" style={{ marginTop: 10, flexWrap: "wrap", gap: 8 }}>
            <Stage s={i.topic.stage} /><span className="note">{i.topic.category}{i.topic.classic ? "" : ` · heat ${i.topic.score}`}{i.topic.tier === "satire_only" ? " · satire only" : ""}</span>
            <span className="tag">{STYLE_NAMES[i.style] ?? i.style}</span>{i.fmt && <span className="note">{i.fmt.seconds}s</span>}
          </div>
          {i.script && <div className="blk" style={{ marginTop: 14 }}>
            <h3>{i.script.title}</h3><p style={{ marginTop: 4 }}>{i.script.logline}</p>
            <ol className="shotlist">{i.script.shots.map((s) => <li key={s.n}><b>{s.beat}</b>: {s.action}</li>)}</ol>
            {i.script.captions.length > 0 && <p className="note" style={{ marginTop: 8 }}>On-screen text: {i.script.captions.map((c) => `"${c.text}"`).join(" · ")}</p>}
            {i.script.brand && <p className="note" style={{ marginTop: 6 }}>Brand moment: {i.script.brand.how}</p>}
            <p className="qcap" style={{ marginTop: 8 }}>{i.script.postText}</p>
            {i.script.warnings.length > 0 && <details style={{ marginTop: 6 }}><summary className="note">{i.script.warnings.length} notes from the checker</summary><ul className="shotlist">{i.script.warnings.map((w) => <li key={w}>{w}</li>)}</ul></details>}
          </div>}
          {i.error && <p className="err" style={{ marginTop: 10 }}>{i.error}</p>}
        </div>
        <div className="side">
          {i.script ? <>
            <div className="kv"><span>AI fit score</span><b>{i.script.fit?.score ?? "?"}/100</b></div>
            <p className="note">{i.script.fit?.why}</p>
            <div className="kv"><span>Length</span><b>{i.script.seconds}s</b></div>
            <div className="kv"><span>Script cost</span><b>{usd(i.llmUsd)}</b></div>
          </> : <div className="kv"><span>Script</span><b>Not written yet</b></div>}
          {i.status === "suggested" || i.status === "failed" ? <>
            <button className="btn heat" disabled={busy === i.id} onClick={() => askWrite(i)}>{busy === i.id ? <span className="spin" /> : "Write script"}</button>
            <button className="btn ghost" onClick={async () => { await api(`/ideas/${i.id}/dismiss`, {}); load(); }}>Not for us</button>
          </> : i.status === "writing" ? <button className="btn" disabled><span className="spin" /> Writing…</button>
            : i.status === "written" ? (i.videoId ? <Link className="btn" href="/studio/videos">See the video</Link> :
              <button className="btn heat" disabled={busy === i.id} onClick={() => setConfirm({ idea: i, kind: "make", usd: i.script?.mediaUsd ?? 0, note: `Character picture plus one ${i.script?.seconds}s video clip (${i.script?.video}) on fal.` })}>{busy === i.id ? <span className="spin" /> : <>Make video <span className="cost">~{usd(i.script?.mediaUsd)}</span></>}</button>)
            : <p className="note">Skipped by the safety check.</p>}
        </div>
      </article>)}</div>}
    {confirm && <Modal onClose={() => setConfirm(null)}>
      <h2>{confirm.kind === "write" ? "Write the script?" : "Make the video?"}</h2>
      <p>This uses fal credits: about <b>{usd(confirm.usd)}</b>.</p><p className="note">{confirm.note}</p>
      <div className="acts"><button className="btn ghost" onClick={() => setConfirm(null)}>Cancel</button><button className="btn heat" onClick={() => run(confirm)}>Yes, {confirm.kind === "write" ? "write it" : "make it"}</button></div>
    </Modal>}
    {toast}
  </>;
}
