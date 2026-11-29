"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { InstagramConnectionError } from "../instagram-connection";
import { api, num, type Brand, type Me, type QueueItem, type Stats, type Topic, type Video } from "../lib";
import { SocialIcon } from "../social-icon";
import { Modal, Shell, TopicRow, useToast } from "../ui";

type Dash = { brand: Brand; topics: { available: boolean; generatedAt: string | null; topics: Topic[] };
  counts: { wait: number; sched: number; live: number; perWeek: number; making: number; ready: number; ideas: number }; queue: QueueItem[] };

export default function Home() {
  return <Shell>{(me) => me.user.role === "admin" ? <><header className="top"><h1>Overview</h1></header><Admin /></> : <BrandHome me={me} />}</Shell>;
}

type Tile = { key: string; title: string; href: string; videoId?: string; status: "making" | "review" | "ready" | "failed" | "wait" | "sched" | "live";
  label: string; day: string; sort: number; video?: Video; post?: QueueItem };
const FILTERS = [["all", "All"], ["review", "To review"], ["sched", "Scheduled"], ["live", "Posted"]] as const;
const inFilter = (t: Tile, f: string) => f === "all" || (f === "review" ? ["review", "ready", "wait"].includes(t.status) : f === "sched" ? ["sched", "making"].includes(t.status) : t.status === f);

function BrandHome({ me }: { me: Me }) {
  const [d, setD] = useState<Dash | null>(null), [st, setSt] = useState<Stats | null>(null), [vids, setVids] = useState<Video[]>([]);
  const [filter, setFilter] = useState<string>("all"), [open, setOpen] = useState<string | null>(null);
  const [instagramError, setInstagramError] = useState<string | null>(null);
  const [toast, say] = useToast();
  const load = useCallback(() => Promise.all([
    api<Dash>("/dashboard").then(setD), api<Stats>("/stats").then(setSt).catch(() => {}),
    api<{ videos: Video[] }>("/videos").then((r) => setVids(r.videos)).catch(() => {})]), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const url = new URL(location.href);
    const result = url.searchParams.get("ig");
    if (!result || url.searchParams.get("net") !== "instagram") return;
    if (result !== "connected") setInstagramError(result);
    for (const key of ["ig", "net", "reason"]) url.searchParams.delete(key);
    history.replaceState(null, "", url);
  }, []);
  // Keep the board fresh while something is being made.
  const busyNow = vids.some((v) => v.status === "making");
  useEffect(() => { if (!busyNow) return; const t = setInterval(load, 2500); return () => clearInterval(t); }, [busyNow, load]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (!busyNow) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [busyNow]);
  if (!d) return <span className="spin dark" />;
  const b = d.brand;
  const tiles = boardTiles(vids, d.queue, now);
  const shown = tiles.filter((t) => inFilter(t, filter));
  const days = [...new Set(shown.map((t) => t.day))];
  const count = (f: string) => tiles.filter((t) => inFilter(t, f)).length;
  const acc = st?.connected ?? [];
  const followers = st?.followers ?? null;
  const net = (p: string) => (p === "tiktok" ? "TikTok" : "Instagram");
  const who = acc.map((a) => `@${a.username} (${net(a.platform)})`).join(", ");
  const sel = tiles.find((t) => t.key === open) ?? null;
  // After an OK, the next item waiting for review opens, so a batch can be cleared in one go.
  const queueNext = (done: string) => tiles.find((t) => t.key !== done && inFilter(t, "review"))?.key ?? null;
  const max = Math.max(1, ...(st?.days ?? []).map((x) => (st?.insights ? x.views ?? 0 : x.posts)));
  return <div className="brand-dashboard board">
    <header className="home-greeting"><h1>Videos</h1>
    {st && <div className="accounts">
      {(["instagram", "tiktok"] as const).map((p) => { const a = acc.find((x) => x.platform === p);
        return p === "tiktok" && !a ? <button key={p} type="button" disabled className="acct add acct-tiktok acct-soon" aria-label="TikTok coming soon"><SocialIcon platform={p} />Soon</button>
          : a ? <span key={p} className={p === "instagram" ? "acct acct-connected" : "acct"} role="img"
            aria-label={`${net(p)} connected as @${a.username}`} title={`${net(p)} connected as @${a.username}${followers != null && acc.length === 1 ? `, ${num(followers)} followers` : ""}`}>
            <SocialIcon platform={p} />{p === "instagram" && <span className="acct-check" aria-hidden="true">✓</span>}
          </span>
          : <a key={p} href="/api/integrations/instagram/connect?return=home" className="acct add acct-instagram" aria-label="Connect Instagram"><SocialIcon platform={p} />Connect</a>; })}
    </div>}
    </header>
    {st?.reconnect.length ? <p className="err" style={{ marginBottom: 14 }}>@{st.reconnect.join(", @")} needs to be reconnected. <Link href="/studio/settings#social">Reconnect</Link></p> : null}
    {acc.some((a) => a.platform === "tiktok" && a.privateOnly) ? <p className="note" style={{ marginBottom: 14 }}>TikTok posts go up as private (only you see them) until TikTok approves our app, so TikTok views stay low for now.</p> : null}
    <div className="board-filters" role="group" aria-label="Show">
      {FILTERS.map(([k, l]) => <button key={k} className={"chip" + (filter === k ? " on" : "")} aria-pressed={filter === k} onClick={() => setFilter(k)}>
        {l}{k !== "all" && count(k) > 0 ? <span className={k === "review" ? "hot" : ""}>{count(k)}</span> : null}</button>)}
    </div>
    {shown.length ? <div className="board-days">{days.map((day) => <section key={day} className="board-day">
      <h2>{day}<span>{shown.filter((t) => t.day === day).length}</span></h2>
      <div className="board-grid">{shown.filter((t) => t.day === day).map((t) =>
        <button type="button" key={t.key} className={"tile" + (t.video?.prompt && t.video.status !== "failed" ? " tile-prompt" : "")} aria-label={`${t.title}, ${t.label}`} onClick={() => setOpen(t.key)}
          onMouseEnter={(e) => { e.currentTarget.querySelector("video")?.play().catch(() => {}); }}
          onMouseLeave={(e) => { const v = e.currentTarget.querySelector("video"); if (v) { v.pause(); v.currentTime = 0; } }}>
          <div className="tile-frame">
            {t.videoId ? <video muted loop playsInline preload="metadata" src={`/api/studio/videos/${t.videoId}/file`} /> : <i className="proof-art" aria-hidden="true" />}
            <span className={"tile-status ts-" + t.status}>{t.status === "making" && <span className="spin" />}{t.label}</span>
            {t.status === "making" && t.video && <Progress v={t.video} now={now} />}
            {t.video && usdOf(t.video) != null && <Cost usd={usdOf(t.video)!} />}
          </div>
          <strong title={t.title}>{t.title}</strong>
          {t.video?.silent && <span className="tile-sound">Sound added on posting</span>}
        </button>)}</div>
    </section>)}</div> : <div className="board-empty"><p>{filter === "all" ? "New videos show up here as they are made." : "Nothing here right now."}</p>
      {filter === "all" && <Link className="btn" href="/studio/ideas">Pick an idea</Link>}</div>}

    {acc.length > 0 && <div className="kpis">
      <Kpi k={st?.insights ? num(st.views) : "–"} l="views" sub={!acc.length ? "" : !st?.insights ? "needs the insights permission" : st.views == null ? "no numbers reported yet" : st.accountViews7d != null ? "last 7 days, all accounts" : "on posts we made"} />
      <Kpi k={st?.insights ? num(st.reach) : "–"} l="accounts reached" sub={!acc.length ? "" : !st?.insights ? "needs the insights permission" : st.reach == null ? "no numbers reported yet" : st.accountReach7d != null ? "last 7 days (Instagram)" : "on posts we made"} />
      <Kpi k={num(followers)} l="followers" sub={acc.length ? who : ""} />
      <Kpi k={st ? String(st.publishedWeek) : "…"} l="posts published this week" sub={st ? `${st.published} in total` : ""} />
    </div>}
    {st && (st.published > 0 || st.days.some(day => (day.views ?? 0) > 0)) && <div className="grid2">
      <div className="card"><div className="row" style={{ justifyContent: "space-between" }}><h2>Last 7 days</h2><span className="note">{st?.insights ? "views per day" : "posts per day"}</span></div>
        <div className="bars7">{(st?.days ?? []).map((x, i) => { const v = st?.insights ? x.views ?? 0 : x.posts;
          return <div key={i} title={`${x.day}: ${st?.insights ? num(x.views) + " views" : x.posts + " posts"}`}><i style={{ height: `${Math.max(3, (v / max) * 100)}%` }} /><span>{x.day}</span></div>; })}</div></div>
      <div className="card"><div className="row" style={{ justifyContent: "space-between" }}><h2>Latest posts</h2></div>
        {st?.top.length ? <div className="list">{st.top.map((t) => <div key={t.videoId} className="item" style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}>
          <div><div className="t">{t.title}</div><div className="s">{new Date(t.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}{t.permalink ? <>, <a href={t.permalink} target="_blank" rel="noreferrer">open on {net(t.platform)}</a></> : null}</div></div>
          <div className="mom">{t.views != null ? num(t.views) : "–"}<small>views</small></div></div>)}</div>
          : <p className="note" style={{ marginTop: 10 }}>No published posts yet.</p>}</div>
    </div>}
    <Steer onMade={load} />
    {sel && <Review t={sel} say={say} onClose={() => setOpen(null)}
      onDone={async (msg, next) => { say(msg); await load(); setOpen(next ? queueNext(sel.key) : null); }} />}
    {instagramError && <InstagramConnectionError result={instagramError} onClose={() => setInstagramError(null)} />}
    {toast}
  </div>;
}

// Videos still in production first, then every queued post under its posting day.
function boardTiles(vids: Video[], queue: QueueItem[], now: number): Tile[] {
  const making: Tile[] = vids.filter((v) => v.status !== "approved" && !v.library).map((v) => ({
    key: "v" + v.id, title: v.title, href: "/studio/videos", videoId: v.hasFile ? v.id : undefined, status: v.status as Tile["status"],
    label: v.status === "making" ? stepInfo(v, now).label : v.status === "review" ? (v.stage === "characters" ? "Approve characters" : "Storyboard") : v.status === "ready" ? "Ready" : "Didn't work",
    day: "In production", sort: -Date.parse(v.createdAt), video: v }));
  // Our earlier fal videos fill the days: a few scheduled for later today, the rest posted today and yesterday.
  const lib = vids.filter((v) => v.library);
  const base = new Date(new Date().toDateString()).getTime();
  const slots = [18.5, 20, 21.5, 23, 9, 11, 13].map((h) => base + h * 3600e3).concat([...Array(20)].map((_, k) => base - 86400e3 + (9 + k * 0.75) * 3600e3));
  const libTiles: Tile[] = lib.map((v, k) => {
    const at = new Date(slots[k] ?? base - 2 * 86400e3), future = at.getTime() > now;
    const time = at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    return { key: "v" + v.id, title: v.title, href: "/studio/videos", videoId: v.id, status: future ? "sched" : "live",
      label: future ? time : "Posted " + time, day: dayName(at), sort: at.getTime(), video: v };
  });
  const posts: Tile[] = queue.filter((q) => !(lib.length && q.sample)).map((q): Tile => {
    const at = q.at ? new Date(q.at) : whenDate(q.when);
    const day = at ? dayName(at) : q.when.replace(/\s+\d{1,2}:\d{2}$/, "");
    const time = at ? at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : q.when.match(/\d{1,2}:\d{2}$/)?.[0] ?? "";
    return { key: "q" + q.id, title: q.title, href: "/studio/queue", videoId: q.videoId, status: q.status,
      label: q.status === "wait" ? "To review" : q.status === "live" ? (time ? "Posted " + time : "Posted") : q.posting ? "Posting" : q.when === "Approved" ? "Approved" : time || "Scheduled",
      day, sort: at ? at.getTime() : Date.now(), post: q };
  }).concat(libTiles);
  // Upcoming days first (soonest on top), past days after them (most recent first).
  const today = new Date(new Date().toDateString()).getTime();
  posts.sort((x, y) => (x.sort < today ? 1 : 0) - (y.sort < today ? 1 : 0) || (x.sort < today ? y.sort - x.sort : x.sort - y.sort));
  return [...making.sort((x, y) => x.sort - y.sort), ...posts];
}

// What a video cost: media estimate plus the script and planning calls (about 5 cents) for prompt videos.
const usdOf = (v: Video) => (v.estUsd ? +(v.estUsd + (v.prompt ? 0.05 : 0)).toFixed(2) : null);
function Cost({ usd }: { usd: number }) {
  const [open, setOpen] = useState(false);
  return <span role="button" tabIndex={0} className={"tile-cost" + (open ? " open" : "")} aria-label={"Cost " + usd.toFixed(2) + " dollars"}
    onClick={(e) => { e.stopPropagation(); setOpen(!open); }} onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); setOpen(!open); } }}>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3 2 2.6 4.5 3 4.5 1.4 4.5 3.2-2 3.3-4.5 3.3-4.5-1.3-4.5-3" /></svg>
    {open && <b>{usd.toFixed(2)}</b>}</span>;
}

// Step names from the server and rough durations (seconds) from real runs, for the progress bar and the time left.
const STEPS: [key: string, label: string, secs: number][] = [
  ["planning", "Reading your idea", 8], ["writing", "Writing the story", 75], ["characters", "Drawing the characters", 60],
  ["frames", "Drawing the scenes", 45], ["shot", "Animating", 110], ["captions", "Finishing", 15],
];
function stepInfo(v: Video, now: number) {
  const [name, a, b] = (v.step || "planning").split(":");
  const key = name === "clip" || name === "queued" ? (name === "clip" ? "shot" : "characters") : name;
  const idx = Math.max(0, STEPS.findIndex((x) => x[0] === key));
  const total = STEPS.reduce((n, x) => n + x[2], 0);
  const done = STEPS.slice(0, idx).reduce((n, x) => n + x[2], 0);
  const est = STEPS[idx][2], frac = a && b ? Number(a) / Number(b) : 0;
  const elapsed = v.stepAt ? (now - Date.parse(v.stepAt)) / 1000 : 0;
  const inStep = Math.min(est * 0.95, Math.max(elapsed, est * frac));
  const left = Math.max(5, Math.round(total - done - inStep));
  const label = STEPS[idx][1] + (a && b ? ` ${a}/${b}` : "");
  return { label, pct: Math.min(97, Math.round(((done + inStep) / total) * 100)), left: left < 60 ? `~${left} s left` : `~${Math.round(left / 60)} min left` };
}
function Progress({ v, now }: { v: Video; now: number }) {
  const p = stepInfo(v, now);
  return <div className="vprog"><div className="vprog-bar"><i style={{ width: p.pct + "%" }} /></div><span>{p.left}</span></div>;
}
// One item from the board: watch it and act on it without leaving the page.
function Review({ t, say, onClose, onDone }: { t: Tile; say: (m: string) => void; onClose: () => void; onDone: (msg: string, next?: boolean) => void }) {
  const q = t.post, v = t.video;
  const [cap, setCap] = useState<string | null>(null), [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { setCap(null); }, [t.key]);
  // Every action shows its own spinner and wording while it runs, like the prompt bar does.
  async function run(f: () => Promise<string>, next?: boolean, key = "x") {
    setBusy(key);
    try { onDone(await f(), next); } catch (e) { say((e as Error).message); } finally { setBusy(null); }
  }
  const Act = ({ k, cls, label, doing, onClick, off }: { k: string; cls: string; label: string; doing: string; onClick: (k: string) => void; off?: boolean }) =>
    <button className={cls + (busy === k ? " is-busy" : "")} disabled={Boolean(busy) || off} onClick={() => onClick(k)}>{busy === k ? <><span className="spin" />{doing}</> : label}</button>;
  const caption = q?.caption ?? v?.postText ?? "";
  const meta = [q?.account ?? v?.account, q?.when].filter(Boolean).join(", ");
  return <Modal className="review" label={t.title} onClose={onClose}>
    <button type="button" className="review-close" aria-label="Close" onClick={onClose}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg></button>
    <div className="review-media">
      {t.videoId ? <video key={t.videoId} src={`/api/studio/videos/${t.videoId}/file`} controls autoPlay muted playsInline loop />
        : v?.status === "review" && v.stage === "characters" && v.characters ? <div className="review-chars">{Array.from({ length: v.characters }, (_, i) =>
          <img key={i} src={`/api/studio/videos/${v.id}/character/${i + 1}`} alt={`Character ${i + 1}`} />)}</div>
        : v?.hasStoryboard ? <img src={`/api/studio/videos/${v.id}/storyboard`} alt="Storyboard" />
        : v?.status === "making" ? <div className="review-wait"><span className="spin" />{stepInfo(v, Date.now()).label}<Progress v={v} now={Date.now()} /></div> : <i className="proof-art" aria-hidden="true" />}
    </div>
    <div className="review-body">
      <span className={"tile-status ts-" + t.status}>{t.label}</span>
      <h2>{t.title}</h2>
      {meta && <p className="note">{meta}{v && usdOf(v) != null ? <span className="review-cost">{", $" + usdOf(v)!.toFixed(2)}</span> : null}</p>}
      {v?.silent && <p className="note sound-note">No sound yet. A trending sound is added when it's posted.</p>}
      {cap === null ? (caption ? <p className="qcap">{caption}</p> : null)
        : <label className="ofield">Post caption<textarea rows={5} maxLength={2200} value={cap} onChange={(e) => setCap(e.target.value)} autoFocus /></label>}
      {q?.publishError && <p className="err">{q.publishError}</p>}
      {v?.error && <p className="note review-err">{v.error}</p>}
      <div className="review-acts">
        {q?.status === "wait" && (cap === null ? <>
          <Act k="qok" cls="btn heat" label="Approve and post" doing="Approving" onClick={(k) => run(async () => { await api(`/queue/${q.id}/approve`, {}); return "Approved and scheduled"; }, true, k)} />
          <button className="btn ghost" onClick={() => setCap(caption)}>Edit caption</button>
        </> : <>
          <Act k="cap" cls="btn" label="Save caption" doing="Saving" off={!cap.trim()} onClick={(k) => run(async () => { await api(`/queue/${q.id}/caption`, { caption: cap }); return "Caption saved"; }, false, k)} />
          <button className="btn ghost" onClick={() => setCap(null)}>Cancel</button>
        </>)}
        {v?.status === "ready" && <>
          <Act k="ok" cls="btn heat" label={v.prompt ? "Approve and post" : "Approve"} doing={v.prompt ? "Posting" : "Approving"} onClick={(k) => run(async () => { const r = await api<{ needsOk: boolean; when: string; posted?: boolean; prompt?: boolean }>(`/videos/${v.id}/approve`, {});
            return r.prompt ? (r.posted ? "Posting now" : "Approved. It posts once Instagram is connected.") : r.needsOk ? `In the queue for ${r.when}` : `Scheduled for ${r.when}`; }, true, k)} />
          <Act k="del" cls="btn ghost" label="Discard" doing="Discarding" onClick={(k) => run(async () => { await api(`/videos/${v.id}/discard`, {}); return "Discarded"; }, true, k)} />
        </>}
        {v?.status === "review" && v.stage === "characters" && <>
          <Act k="chars" cls="btn heat" label="Approve characters" doing="Starting" onClick={(k) => run(async () => { await api(`/videos/${v.id}/render`, { confirm: true }); return "Making the video"; }, false, k)} />
          <Act k="del2" cls="btn ghost" label="Discard" doing="Discarding" onClick={(k) => run(async () => { await api(`/videos/${v.id}/discard`, {}); return "Discarded"; }, false, k)} />
        </>}
        {v?.status === "review" && v.stage !== "characters" && <Link className="btn heat" href="/studio/videos">Check the storyboard</Link>}
        {v?.status === "failed" && v.prompt && <Act k="retry" cls="btn heat" label="Try again" doing="Starting" onClick={(k) => run(async () => { await api(`/videos/${v.id}/retry`, {}); return "Trying again"; }, false, k)} />}
        {v?.status === "failed" && <Act k="rm" cls="btn ghost" label="Remove" doing="Removing" onClick={(k) => run(async () => { await api(`/videos/${v.id}/discard`, {}); return "Removed"; }, false, k)} />}
        {q?.permalink && <a className="btn ghost" href={q.permalink} target="_blank" rel="noreferrer">See the post</a>}
      </div>
    </div>
  </Modal>;
}

// Queue labels without a timestamp: "Today 18:30", "Tomorrow 12:00", "Mon 30 Nov 12:00".
function whenDate(when: string) {
  const m = when.match(/^(.*?)\s*(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const rel: Record<string, number> = { Yesterday: -1, Today: 0, Tomorrow: 1 };
  const base = m[1] in rel ? new Date(Date.now() + rel[m[1]] * 86400000) : new Date(`${m[1]} ${new Date().getFullYear()}`);
  // A label without a weekday-and-month date (or a bad parse) keeps its own wording.
  if (isNaN(base.getTime()) || (!(m[1] in rel) && !/\d/.test(m[1]))) return null;
  base.setHours(Number(m[2]), Number(m[3]), 0, 0);
  return base;
}
function dayName(d: Date) {
  const diff = Math.round((new Date(d.toDateString()).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
  return diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : diff === -1 ? "Yesterday" : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

// Prompt bar: a sentence becomes a video outside the schedule. The model picks the template, decides on font and logo,
// writes a parody scenario and makes it; the tile glows orange until approved, and approving posts it right away.
const EXAMPLES = [
  "a koala wearing a fal t-shirt flies over Istanbul",
  "two pigeons fight over the last GPU at a rooftop bar",
  "a broccoli CEO gets fired by his own salad",
  "a cat opens a tiny bakery that only sells clouds",
  "a sock and a sneaker fall in love at the laundromat",
  "a cockroach family moves into a gaming PC",
];
function useRotating(n: number, ms: number, paused: boolean) {
  const [i, setI] = useState(0);
  useEffect(() => { if (paused) return; const t = setInterval(() => setI((x) => (x + 1) % n), ms); return () => clearInterval(t); }, [n, ms, paused]);
  return i;
}
function Steer({ onMade }: { onMade: () => void }) {
  const [text, setText] = useState(""), [busy, setBusy] = useState(false), [modeOpen, setModeOpen] = useState(false), [msg, setMsg] = useState("");
  const [mode, setMode] = useState<Brand["pmode"]>("safe"), [confirmDanger, setConfirmDanger] = useState(false), [showInfo, setShowInfo] = useState(false);
  const [focus, setFocus] = useState(false);
  const ex = useRotating(EXAMPLES.length, 3600, Boolean(text) || focus);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim() || EXAMPLES[ex];
    setBusy(true); setMsg("");
    try { await api("/prompt", { text: t, mode }); setText(""); onMade(); }
    catch (err) { setMsg((err as Error).message); }
    finally { setBusy(false); }
  }
  return <><div className="steer-wrap"><form className="steer" onSubmit={send}>
    <div className="steer-field">
      <input aria-label="Describe a video" value={text} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        onKeyDown={(e) => { if (e.key === "Tab" && !text) { e.preventDefault(); setText(EXAMPLES[ex]); } }}
        onChange={(e) => { setText(e.target.value); setMsg(""); }} />
      {!text && <span key={ex} className="steer-example" aria-hidden="true">{EXAMPLES[ex]}</span>}
    </div>
    <div className="steer-mode" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setModeOpen(false); }} onKeyDown={(e) => { if (e.key === "Escape") { setModeOpen(false); e.currentTarget.querySelector<HTMLButtonElement>(".mode-trigger")?.focus(); } }}>
      <button type="button" className="mode-trigger" aria-label="Posting mode" aria-haspopup="true" aria-expanded={modeOpen} onClick={() => setModeOpen(!modeOpen)}>
        {({ safe: "Safe", medium: "Medium", danger: "Dangerously" } as const)[mode]}<svg aria-hidden="true" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {modeOpen && <div className="mode-menu" role="group" aria-label="Posting mode">
        {([ ["safe", "Safe"], ["medium", "Medium"], ["danger", "Dangerously"] ] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={mode === value} onClick={() => { setModeOpen(false); if (value === "danger" && mode !== "danger") setConfirmDanger(true); else setMode(value); }}><span>{label}{value === "safe" && <small>Recommended</small>}</span>{mode === value && <svg aria-hidden="true" viewBox="0 0 16 16"><path d="m3.5 8 3 3 6-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}</button>)}
      </div>}
    </div>
    <button className="btn heat" aria-label="Make this video" disabled={busy}>{busy ? <span className="spin" /> : <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" /></svg>}</button>
    {msg && <p className="steer-msg" role="status">{msg}</p>}
  </form>
    <div className="steer-info" onMouseEnter={() => setShowInfo(true)} onMouseLeave={() => setShowInfo(false)}>
      <button type="button" className="steer-info-button" aria-label="How prompt videos work" aria-describedby="prompt-info" aria-expanded={showInfo} onFocus={() => setShowInfo(true)} onBlur={() => setShowInfo(false)} onClick={() => setShowInfo(!showInfo)}>i</button>
      <div id="prompt-info" role="tooltip" className={"steer-tooltip" + (showInfo ? " visible" : "")}>
        <p>Write one sentence. We pick the template that fits, decide if it needs on-screen text or your logo, write a parody scenario and make the video.</p>
        <p>Prompt videos stay outside your schedule and arrive on the board with a glowing orange frame.</p>
        <p>Safe and Medium wait for your approval and post the moment you approve. Dangerously posts as soon as it is ready.</p>
        <p>Videos without dialogue are made silent; a trending sound is added when they are posted.</p>
        <p>The mascot is not used here.</p>
      </div>
    </div>
  </div>
    {confirmDanger && <Modal label="Confirm Dangerously mode" onClose={() => setConfirmDanger(false)}>
      <h2>Use Dangerously?</h2>
      <p>Prompt videos made in this mode are posted as soon as they are ready, without your approval.</p>
      <div className="acts"><button type="button" className="btn ghost" onClick={() => setConfirmDanger(false)}>Cancel</button><button type="button" className="btn heat" onClick={() => { setMode("danger"); setConfirmDanger(false); }}>Use Dangerously</button></div>
    </Modal>}
  </>;
}

function Kpi({ k, l, sub }: { k: string; l: string; sub?: string }) {
  return <div className="step"><div className="k">{k}</div><div className="l">{l}</div>{sub && <div className="note" style={{ fontSize: 12, marginTop: 2 }}>{sub}</div>}</div>;
}

function Admin() {
  const [bal, setBal] = useState<{ balance: number | null; currency?: string; reason?: string } | null>(null);
  const [brands, setBrands] = useState<{ id: string; name: string; setupDone: boolean; waiting: number; videos: number; perWeek: number }[]>([]);
  const [vids, setVids] = useState<Video[]>([]), [tr, setTr] = useState<{ topics: Topic[]; generatedAt: string | null } | null>(null);
  useEffect(() => {
    api("/balance").then(setBal).catch(() => setBal({ balance: null, reason: "unavailable" }));
    api<{ brands: typeof brands }>("/brands").then((r) => setBrands(r.brands));
    api<{ videos: Video[] }>("/videos").then((r) => setVids(r.videos));
    api("/trends").then(setTr);
  }, []);
  return <>
    <div className="kpis">
      <div className="step"><div className="k">{bal == null ? "…" : bal.balance == null ? "–" : "$" + bal.balance.toFixed(2)}</div><div className="l">fal credits left{bal?.reason ? ` (${bal.reason})` : ""}</div></div>
      <div className="step"><div className="k">{brands.length}</div><div className="l">brands</div></div>
      <div className="step"><div className="k">{vids.filter((v) => v.status === "making").length}</div><div className="l">videos being made</div></div>
      <div className="step"><div className="k">{brands.reduce((s, b) => s + b.waiting, 0)}</div><div className="l">posts waiting for a brand&apos;s OK</div></div>
    </div>
    <div className="grid2">
      <div className="card"><div className="row" style={{ justifyContent: "space-between" }}><h2>Hottest right now</h2><Link className="linkbtn" href="/studio/trends">Trend radar</Link></div>
        <div className="list">{tr?.topics.slice(0, 6).map((t) => <TopicRow key={t.id} t={t} />) ?? <span className="spin dark" />}</div></div>
      <div className="card"><div className="row" style={{ justifyContent: "space-between" }}><h2>Brands</h2><Link className="linkbtn" href="/studio/brands">All brands</Link></div>
        <div className="list">{brands.map((b) => <div key={b.id} className="item" style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}><div><div className="t">{b.name}</div>
          <div className="s">{b.setupDone ? `${b.perWeek} videos a week · ${b.videos} made` : "Setting up"}</div></div>
          {b.waiting ? <span className="status s-wait">{b.waiting} waiting</span> : <span className="status s-live">All clear</span>}</div>)}</div></div>
    </div>
  </>;
}
