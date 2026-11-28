"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DAYS, MODES, api, dayLabel, num, type Brand, type Me, type QueueItem, type Stats, type Topic, type Video } from "../lib";
import { Shell, TopicRow, VideoPhone } from "../ui";

type Dash = { brand: Brand; topics: { available: boolean; generatedAt: string | null; topics: Topic[] };
  counts: { wait: number; sched: number; live: number; perWeek: number; making: number; ready: number; ideas: number }; queue: QueueItem[] };

export default function Home() {
  return <Shell title="Dashboard">{(me) => me.user.role === "admin" ? <Admin /> : <BrandHome me={me} />}</Shell>;
}

function BrandHome({ me }: { me: Me }) {
  const [d, setD] = useState<Dash | null>(null), [st, setSt] = useState<Stats | null>(null);
  useEffect(() => { api<Dash>("/dashboard").then(setD); api<Stats>("/stats").then(setSt).catch(() => {}); }, []);
  if (!d) return <span className="spin dark" />;
  const b = d.brand;
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(Date.now() + i * 86400000), name = DAYS[(date.getDay() + 6) % 7], label = dayLabel(i);
    return { name, date: date.getDate(), on: b.days.includes(name), today: i === 0,
      posts: d.queue.filter((q) => q.at ? new Date(q.at).toDateString() === date.toDateString() : q.when.startsWith(label + " ")) };
  });
  const waiting = d.queue.filter((q) => q.status === "wait");
  const showReview = b.pmode === "safe" || waiting.length > 0;
  const acc = st?.connected ?? [];
  const followers = st?.followers ?? null;
  const net = (p: string) => (p === "tiktok" ? "TikTok" : "Instagram");
  const who = acc.map((a) => `@${a.username} (${net(a.platform)})`).join(", ");
  const max = Math.max(1, ...(st?.days ?? []).map((x) => (st?.insights ? x.views ?? 0 : x.posts)));
  return <>
    <p className="note" style={{ margin: "-12px 0 16px" }}>Hi {me.brand?.name}. How your accounts are doing and what goes out next.</p>
    {st?.reconnect.length ? <p className="err" style={{ marginBottom: 14 }}>@{st.reconnect.join(", @")} needs to be reconnected. <Link href="/studio/settings#social">Reconnect</Link></p> : null}
    {acc.some((a) => a.platform === "tiktok" && a.privateOnly) ? <p className="note" style={{ marginBottom: 14 }}>TikTok posts go up as private (only you see them) until TikTok approves our app, so TikTok views stay low for now.</p> : null}
    {st && !acc.length ? <div className="connect card">
      <div><h2>Connect Instagram or TikTok to see your numbers</h2><p className="note">Views, followers and what we post for you show up here once your account is connected.</p></div>
      <Link className="btn heat" href="/studio/settings#social">Connect an account</Link></div> : null}
    <div className="kpis">
      <Kpi k={st?.insights ? num(st.views) : "–"} l="views" sub={!acc.length ? "connect an account" : !st?.insights ? "needs the insights permission" : st.views == null ? "no numbers reported yet" : st.accountViews7d != null ? "last 7 days, all accounts" : "on posts we made"} />
      <Kpi k={st?.insights ? num(st.reach) : "–"} l="accounts reached" sub={!acc.length ? "connect an account" : !st?.insights ? "needs the insights permission" : st.reach == null ? "no numbers reported yet" : st.accountReach7d != null ? "last 7 days (Instagram)" : "on posts we made"} />
      <Kpi k={num(followers)} l="followers" sub={acc.length ? who : "connect an account"} />
      <Kpi k={st ? String(st.publishedWeek) : "…"} l="posts published this week" sub={st ? `${st.published} in total` : ""} />
    </div>
    <div className="grid2">
      <div className="card"><div className="row" style={{ justifyContent: "space-between" }}><h2>Last 7 days</h2><span className="note">{st?.insights ? "views per day" : "posts per day"}</span></div>
        <div className="bars7">{(st?.days ?? []).map((x, i) => { const v = st?.insights ? x.views ?? 0 : x.posts;
          return <div key={i} title={`${x.day}: ${st?.insights ? num(x.views) + " views" : x.posts + " posts"}`}><i style={{ height: `${Math.max(3, (v / max) * 100)}%` }} /><span>{x.day}</span></div>; })}</div>
        {st && !st.published && <p className="note">Nothing posted yet. Published Reels show up here.</p>}</div>
      <div className="card"><div className="row" style={{ justifyContent: "space-between" }}><h2>Latest posts</h2><Link className="linkbtn" href="/studio/queue">Posting queue</Link></div>
        {st?.top.length ? <div className="list">{st.top.map((t) => <div key={t.videoId} className="item" style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}>
          <div><div className="t">{t.title}</div><div className="s">{new Date(t.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}{t.permalink ? <> · <a href={t.permalink} target="_blank" rel="noreferrer">Open on {net(t.platform)}</a></> : null}</div></div>
          <div className="mom">{t.views != null ? num(t.views) : "–"}<small>views</small></div></div>)}</div>
          : <p className="note" style={{ marginTop: 10 }}>No published posts yet.</p>}</div>
    </div>
    <div className="card" style={{ marginTop: 18 }}><div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}><h2>Next 7 days</h2>
      <span className="note">{b.autopilot ? "Autopilot on" : "Autopilot off"} · {b.perDay} per posting day · {MODES.find((m) => m[0] === b.pmode)?.[1]} mode</span></div>
      <div className="week">{week.map((w) => <div key={w.name + w.date} className={"day" + (w.today ? " today" : "")}><h4>{w.name}<span>{w.date}</span></h4>
        {!w.on ? <span className="note">Off</span> : Array.from({ length: Math.max(b.perDay, w.posts.length) }, (_, j) => {
          const p = w.posts[j];
          return p ? <div key={j} className={"slot " + (p.status === "wait" ? "sl-wait" : p.status === "live" ? "sl-live" : "sl-sched")} title={p.title}>{p.status === "wait" ? "Needs OK" : p.status === "live" ? "Posted" : "Scheduled"}</div>
            : <div key={j} className="slot sl-make">{b.autopilot ? "Planned" : "Open"}</div>;
        })}</div>)}</div></div>
    {showReview && <div className="card" style={{ marginTop: 18 }}><div className="row" style={{ justifyContent: "space-between" }}><h2>Ready to review</h2><Link className="linkbtn" href="/studio/queue">See all</Link></div>
      {waiting.length ? <div className="waitrack">{waiting.slice(0, 4).map((q) => <Link key={q.id} href="/studio/queue" className="vid" style={{ textDecoration: "none", color: "inherit" }}>
        {q.videoId ? <VideoPhone id={q.videoId} title={q.title} small /> : <div className="phone" />}<b style={{ fontSize: 13 }}>{q.title}</b><span className="note">{q.when}</span></Link>)}</div>
        : <p className="note" style={{ marginTop: 10 }}>Nothing waiting for your OK.</p>}</div>}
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
