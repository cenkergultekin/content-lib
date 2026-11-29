"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { STYLE_NAMES, api, modelName, usd, type Brief, type Estimate, type FormatOptions, type Idea, type Me, type Topic } from "../lib";
import { Modal, Shell, Stage, useToast } from "../ui";

type WriteAsk = { idea: Idea; brief: Brief; options: FormatOptions | null; estimate: Estimate | null; testMode: boolean; linesText: string };
type MakeAsk = { idea: Idea; storyboard: boolean };
const NEW_BRIEF = (i: Idea): Brief => ({ direction: "", audio: "auto", model: "template", parts: 1, lines: [], research: !i.topic.classic });
const AUDIO: [Brief["audio"], string][] = [["auto", "Let the format decide"], ["captions", "On-screen text"], ["dialogue", "Characters talk"], ["silent", "Sound only"]];

export default function Ideas() {
  return <Shell title="Ideas">{(me) => <IdeaList me={me} />}</Shell>;
}

function parseLines(text: string) {
  const rows = text.split(/\r?\n/).filter((l) => l.trim());
  const lines = rows.map((l) => { const c = l.indexOf(":"); return { speaker: c < 0 ? "" : l.slice(0, c).trim(), line: c < 0 ? l.trim() : l.slice(c + 1).trim() }; });
  return { lines, bad: lines.some((l) => !l.speaker || !l.line) };
}

function IdeaList({ me }: { me: Me }) {
  const [ideas, setIdeas] = useState<Idea[] | null>(null);
  const [topics, setTopics] = useState<{ available: boolean; generatedAt: string | null; topics: Topic[] } | null>(null);
  const [busy, setBusy] = useState("");
  const [write, setWrite] = useState<WriteAsk | null>(null);
  const [make, setMake] = useState<MakeAsk | null>(null);
  const [toast, say] = useToast();
  const load = useCallback(() => api<{ ideas: Idea[] }>("/ideas").then((r) => setIdeas(r.ideas)), []);
  useEffect(() => {
    load();
    const loadTopics = () => api<{ available: boolean; generatedAt: string | null; topics: Topic[] }>("/trends").then(setTopics).catch(() => {});
    loadTopics(); const first = setTimeout(loadTopics, 15000), timer = setInterval(loadTopics, 60000);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [load]);
  useEffect(() => { if (!ideas?.some((i) => i.status === "writing")) return; const t = setInterval(load, 4000); return () => clearInterval(t); }, [ideas, load]);
  const isAdmin = me.user.role === "admin";

  async function find() {
    setBusy("find");
    try { const r = await api<{ added: number }>("/ideas/suggest", {}); say(r.added ? `${r.added} new ideas` : "No new topics right now"); await load(); }
    catch (e) { say((e as Error).message); }
    setBusy("");
  }
  // Re-price whenever the person changes an option (free, no AI call).
  async function price(ask: WriteAsk) {
    try {
      const r = await api<{ estimate: Estimate; testMode: boolean; options: FormatOptions }>(`/ideas/${ask.idea.id}/estimate`, { brief: ask.brief });
      setWrite((w) => w && w.idea.id === ask.idea.id ? { ...w, estimate: r.estimate, options: r.options, testMode: r.testMode } : w);
    } catch (e) { say((e as Error).message); }
  }
  function askWrite(i: Idea) {
    const ask: WriteAsk = { idea: i, brief: NEW_BRIEF(i), options: null, estimate: null, testMode: false, linesText: "" };
    setWrite(ask); price(ask);
  }
  function change(patch: Partial<Brief>, linesText?: string) {
    if (!write) return;
    const next = { ...write, brief: { ...write.brief, ...patch }, linesText: linesText ?? write.linesText };
    setWrite(next); price(next);
  }
  async function runWrite(w: WriteAsk) {
    setWrite(null); setBusy(w.idea.id);
    try { await api(`/ideas/${w.idea.id}/write`, { confirm: true, brief: w.brief }); say("Script written"); }
    catch (e) { say((e as Error).message); }
    await load(); setBusy("");
  }
  async function runMake(m: MakeAsk) {
    setMake(null); setBusy(m.idea.id);
    try { await api(`/ideas/${m.idea.id}/make`, { confirm: true, storyboard: m.storyboard }); say(m.storyboard ? "Storyboard started. Follow it in Videos" : "Video started. Follow it in Videos"); await load(); }
    catch (e) { say((e as Error).message); }
    setBusy("");
  }

  if (!ideas) return <span className="spin dark" />;
  return <>
    <div className="row" style={{ marginBottom: 16, flexWrap: "wrap" }}>
      {!isAdmin && <button className="btn heat" onClick={find} disabled={busy === "find"}>{busy === "find" ? <><span className="spin" /> Looking…</> : "Find new ideas"}</button>}
    </div>
    <section className="ideas-preview">
      {topics?.topics.length ? <><div className="ideas-preview-head"><h2>Recent topics</h2>{topics.generatedAt && <span>Observed {new Date(topics.generatedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>}</div>
        <div className="ideas-topics">{topics.topics.slice(0, 6).map((t) => <div className="ideas-topic" key={t.id}><span>{t.category}</span><strong>{t.name}</strong><small>{t.why || t.about}</small></div>)}</div></>
        : !ideas.length && <p className="ideas-empty">{topics && !topics.available ? "Trend data is unavailable." : "No matching trends yet."}</p>}
    </section>
    {ideas.length > 0 && <div className="pairs">{ideas.map((i) => <IdeaCard key={i.id} i={i} isAdmin={isAdmin} busy={busy === i.id}
        onWrite={() => askWrite(i)} onMake={() => setMake({ idea: i, storyboard: true })}
        onDismiss={async () => { await api(`/ideas/${i.id}/dismiss`, {}); load(); }} />)}</div>}
    {write && <WriteModal w={write} admin={isAdmin} change={change} onClose={() => setWrite(null)} onGo={() => runWrite(write)} />}
    {make && <MakeModal m={make} admin={isAdmin} set={setMake} onGo={() => runMake(make)} />}
    {toast}
  </>;
}

function IdeaCard({ i, isAdmin, busy, onWrite, onMake, onDismiss }: { i: Idea; isAdmin: boolean; busy: boolean; onWrite: () => void; onMake: () => void; onDismiss: () => void }) {
  const s = i.script;
  return <article className="idea">
    <div>
      {isAdmin && <p className="note" style={{ marginBottom: 4 }}>{i.brand}</p>}
      <div className="eq"><span>{i.topic.label}</span><em>in the format</em><span>{i.fmt?.name ?? i.formatId}</span></div>
      <p className="note" style={{ marginTop: 8 }}>{i.topic.about}</p>
      <div className="row" style={{ marginTop: 10, flexWrap: "wrap", gap: 8 }}>
        <Stage s={i.topic.stage} /><span className="note">{i.topic.category}{i.topic.classic ? "" : ` · heat ${i.topic.score}`}{i.topic.tier === "satire_only" ? " · satire only" : ""}</span>
        <span className="tag">{STYLE_NAMES[i.style] ?? i.style}</span>
      </div>
      {s && <div className="blk" style={{ marginTop: 14 }}>
        <h3>{s.title}</h3>
        <p style={{ marginTop: 4 }}>{s.story || s.logline}</p>
        {s.hook && <p className="note" style={{ marginTop: 6 }}>Hook: {s.hook}</p>}
        {s.research && <div className="facts">
          <b>{s.research.status === "match" ? "Checked on the web" : "Web check found no matching event"}</b>
          <p>{s.research.status === "match" ? s.research.fact : "The story is fiction built around the topic."}</p>
          {s.research.sources.length > 0 && <ul>{s.research.sources.slice(0, 4).map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noreferrer">{x.title || x.url}</a></li>)}</ul>}
        </div>}
        {s.characters.length > 0 && <p className="note" style={{ marginTop: 8 }}>Cast: {s.characters.map((c) => c.name).join(", ")}</p>}
        <ol className="shotlist">{s.shots.map((x) => <li key={x.n}><b>{x.beat}</b>: {x.action}
          {s.dialogue.filter((l) => l.shot === x.n).map((l, k) => <div key={k} className="line">{l.speaker}: &ldquo;{l.line}&rdquo;</div>)}</li>)}</ol>
        {s.captions.length > 0 && <p className="note" style={{ marginTop: 8 }}>On-screen text: {s.captions.map((c) => `"${c.text}"`).join(" · ")}</p>}
        {s.brand && <p className="note" style={{ marginTop: 6 }}>Brand moment: {s.brand.how}</p>}
        <p className="qcap" style={{ marginTop: 8 }}>{s.postText}</p>
        {s.warnings.length > 0 && <details style={{ marginTop: 6 }}><summary className="note">{s.warnings.length} notes from the checker</summary><ul className="shotlist">{s.warnings.map((w) => <li key={w}>{w}</li>)}</ul></details>}
      </div>}
      {i.error && <p className="err" style={{ marginTop: 10 }}>{i.error}</p>}
    </div>
    <div className="side">
      {s ? <>
        <div className="kv"><span>AI fit score</span><b>{s.fit?.score ?? "?"}/100</b></div>
        <p className="note">{s.fit?.why}</p>
        <div className="kv"><span>Length</span><b>{s.seconds}s</b></div>
        {isAdmin && <>
        <div className="kv"><span>Video model</span><b>{modelName(s.video)}</b></div>
        {s.fallback && <div className="kv"><span>Backup model</span><b>{modelName(s.fallback)}</b></div>}
        <div className="kv"><span>Script cost</span><b>{usd(i.llmUsd)}</b></div></>}
        {isAdmin && s.cost && <details><summary className="note">Video cost breakdown</summary>
          <div className="kv"><span>Characters ({modelName(s.image)})</span><b>{usd(s.cost.characters)}</b></div>
          <div className="kv"><span>Storyboard stills</span><b>{usd(s.cost.storyboard)}</b></div>
          <div className="kv"><span>Video, {s.cost.seconds}s</span><b>{usd(s.cost.video)}</b></div>
        </details>}
      </> : <div className="kv"><span>Script</span><b>Not written yet</b></div>}
      {i.status === "suggested" || i.status === "failed" ? <>
        <button className="btn heat" disabled={busy} onClick={onWrite}>{busy ? <span className="spin" /> : i.status === "failed" ? "Try again" : "Write script"}</button>
        <button className="btn ghost" onClick={onDismiss}>Not for us</button>
      </> : i.status === "writing" ? <button className="btn" disabled><span className="spin" /> Writing…</button>
        : i.status === "written" ? (i.videoId ? <Link className="btn" href="/studio/videos">See the video</Link> :
          <button className="btn heat" disabled={busy} onClick={onMake}>{busy ? <span className="spin" /> : isAdmin ? <>Make video <span className="cost">from ~{usd(s?.cost?.storyboardStep ?? s?.mediaUsd)}</span></> : "Make video"}</button>)
        : <p className="note">Skipped by the safety check.</p>}
    </div>
  </article>;
}

function WriteModal({ w, admin, change, onClose, onGo }: { w: WriteAsk; admin: boolean; change: (p: Partial<Brief>, linesText?: string) => void; onClose: () => void; onGo: () => void }) {
  const o = w.options, b = w.brief;
  const omniRoute = b.model === "omni" || (b.model === "template" && o?.omni);
  const parsed = parseLines(w.linesText);
  const blocked = b.audio === "dialogue" && parsed.bad;
  return <Modal onClose={onClose}>
    <h2>Write the script</h2>
    <p className="note">{w.idea.topic.label} in the format {w.idea.fmt?.name}, 15 seconds.{o?.analyses ? ` The writer studies ${o.analyses} real viral videos of this format first.` : ""}</p>
    <div className="brief">
      <label>Your direction <span className="note">(optional)</span>
        <textarea rows={2} maxLength={2000} placeholder="e.g. end on a twist, make the boss the villain, keep it wholesome" value={b.direction} onChange={(e) => change({ direction: e.target.value })} /></label>
      <label>How the story is told
        <select value={b.audio} onChange={(e) => change({ audio: e.target.value as Brief["audio"] })}>
          {AUDIO.filter(([k]) => k !== "dialogue" || omniRoute).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select></label>
      {b.audio === "dialogue" && <label>Lines <span className="note">(optional, one per row as Name: line)</span>
        <textarea rows={3} maxLength={5000} placeholder={"Mom: You forgot the cake?\nKid: I ate it."} value={w.linesText}
          onChange={(e) => { const p = parseLines(e.target.value); change({ lines: p.bad ? [] : p.lines }, e.target.value); }} />
        {parsed.bad && <span className="err">Write each row as Name: line</span>}</label>}
      {admin && <label>Video model
        <select value={b.model} onChange={(e) => {
          const m = e.target.value as Brief["model"];
          const dialogueOk = m === "omni" || (m === "template" && o?.omni);
          change({ model: m, audio: !dialogueOk && b.audio === "dialogue" ? "auto" : b.audio });
        }}>
          <option value="template">The format&apos;s own ({modelName(o?.defaultModel)})</option>
          {o && !o.omni && o.omniAvailable && <option value="omni">Gemini Omni (talking characters)</option>}
          {o?.fluxAvailable && <option value="flux">FLUX 3 Max (one still per shot, animated)</option>}
        </select></label>}
      {!w.idea.topic.classic && <label className="check"><input type="checkbox" checked={b.research} onChange={(e) => change({ research: e.target.checked })} />
        <span>Check the real story on the web first</span></label>}
    </div>
    {admin && <><p>This uses fal credits: about <b>{w.estimate ? usd(w.estimate.llmUsd) : "…"}</b>.</p>
    <p className="note">{w.testMode ? "Test mode is on, so nothing will actually be spent." :
      `One AI call (${(w.estimate?.model ?? "").replace("anthropic/", "")}) through fal${w.estimate?.researchUsd ? ", plus a short web search" : ""}. Nothing is filmed yet.`}</p></>}
    <div className="acts"><button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn heat" disabled={(admin && !w.estimate) || blocked} onClick={onGo}>Write it</button></div>
  </Modal>;
}

function MakeModal({ m, admin, set, onGo }: { m: MakeAsk; admin: boolean; set: (m: MakeAsk | null) => void; onGo: () => void }) {
  const s = m.idea.script!, c = s.cost;
  const satire = s.safety?.tier === "satire_only";
  return <Modal onClose={() => set(null)}>
    <h2>Make the video</h2>
    <div className="choice">
      <button type="button" className={m.storyboard ? "on" : ""} onClick={() => set({ ...m, storyboard: true })}>
        <b>Storyboard first</b><span>Draws the characters and one still per shot. You look, then OK the video.</span>
        {admin && <em>now ~{usd(c?.storyboardStep)} · video later ~{usd(c?.afterStoryboard)}</em>}</button>
      <button type="button" disabled={satire} className={!m.storyboard ? "on" : ""} onClick={() => set({ ...m, storyboard: false })}>
        <b>Straight to video</b><span>{satire ? "Satire topics always get a storyboard first." : "Characters, then the video, no stop in between."}</span>
        {admin && <em>~{usd(c?.direct ?? s.mediaUsd)}</em>}</button>
    </div>
    {admin && <p className="note">{modelName(s.video)}, {s.seconds}s{s.fallback ? `. If it fails, ${modelName(s.fallback)} takes over` : ""}.</p>}
    <div className="acts"><button className="btn ghost" onClick={() => set(null)}>Cancel</button>
      <button className="btn heat" onClick={onGo}>{m.storyboard ? "Draw the storyboard" : "Make it"}</button></div>
  </Modal>;
}
