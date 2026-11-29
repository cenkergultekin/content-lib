"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DAYS, MODES, api, dayLabel, num, type Brand, type Me, type QueueItem, type Stats, type Topic, type Video } from "../lib";
import { SocialIcon } from "../social-icon";
import { Shell, TopicRow } from "../ui";

type Dash = { brand: Brand; topics: { available: boolean; generatedAt: string | null; topics: Topic[] };
  counts: { wait: number; sched: number; live: number; perWeek: number; making: number; ready: number; ideas: number }; queue: QueueItem[] };

export default function Home() {
  return <Shell>{(me) => me.user.role === "admin" ? <><header className="top"><h1>Overview</h1></header><Admin /></> : <BrandHome me={me} />}</Shell>;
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
  const acc = st?.connected ?? [];
  const followers = st?.followers ?? null;
  const net = (p: string) => (p === "tiktok" ? "TikTok" : "Instagram");
  const who = acc.map((a) => `@${a.username} (${net(a.platform)})`).join(", ");
  const max = Math.max(1, ...(st?.days ?? []).map((x) => (st?.insights ? x.views ?? 0 : x.posts)));
  return <div className="brand-dashboard">
    <header className="home-greeting"><h1>Hi {me.brand?.name ?? "there"}</h1>
    {st && <div className="connect-platforms">
      {(["instagram", "tiktok"] as const).filter(p => !acc.some(a => a.platform === p)).map(p =>
        p === "instagram"
          ? <a key={p} href="/api/integrations/instagram/connect" aria-label="Connect Instagram" className="platform-button platform-instagram">
            <SocialIcon platform={p} />Connect
          </a>
          : <Link key={p} href="/studio/settings#connect-tiktok" aria-label="Connect TikTok" className="platform-button platform-tiktok">
            <SocialIcon platform={p} />Connect
          </Link>)}
    </div>}
    </header>
    {st?.reconnect.length ? <p className="err" style={{ marginBottom: 14 }}>@{st.reconnect.join(", @")} needs to be reconnected. <Link href="/studio/settings#social">Reconnect</Link></p> : null}
    {acc.some((a) => a.platform === "tiktok" && a.privateOnly) ? <p className="note" style={{ marginBottom: 14 }}>TikTok posts go up as private (only you see them) until TikTok approves our app, so TikTok views stay low for now.</p> : null}
    <div className="home-spread">
      {waiting.length > 0 && <section className="home-proof">
        <header><h2>Ready to review</h2>{waiting.length > 4 && <Link href="/studio/queue">See all ({waiting.length})</Link>}</header>
        <div className="proof-strip">{waiting.slice(0, 4).map(q =>
          <Link className="proof" href="/studio/queue" key={q.id} aria-label={q.title}>
            <div className="proof-frame">{q.videoId
              ? <video muted playsInline preload="metadata" src={`/api/studio/videos/${q.videoId}/file`} />
              : <i className="proof-art" aria-hidden="true" />}</div>
            <strong>{q.title}</strong><small>{q.when}</small>
          </Link>
        )}</div>
      </section>}
    <div className="card dashboard-week"><div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}><h2>Next 7 days</h2>
      <span className="note">{b.perDay} per posting day · {MODES.find((m) => m[0] === b.pmode)?.[1]} mode</span></div>
      <div className="week">{week.map((w) => <div key={w.name + w.date} className={"day" + (w.today ? " today" : "")}><h4>{w.name}<span>{w.date}</span></h4>
        {Array.from(new Set(w.posts.map(post => post.status))).map(status =>
          <span key={status} className="note">{w.posts.filter(post => post.status === status).length} {status === "wait" ? "to review" : status === "live" ? "posted" : "scheduled"}</span>)}
        {w.on && b.perDay > w.posts.length && <span className="note">{b.perDay - w.posts.length} planned</span>}
        {!w.on && !w.posts.length && <span className="note">Off</span>}</div>)}</div></div>
    </div>

    {acc.length > 0 && <div className="kpis">
      <Kpi k={st?.insights ? num(st.views) : "–"} l="views" sub={!acc.length ? "" : !st?.insights ? "needs the insights permission" : st.views == null ? "no numbers reported yet" : st.accountViews7d != null ? "last 7 days, all accounts" : "on posts we made"} />
      <Kpi k={st?.insights ? num(st.reach) : "–"} l="accounts reached" sub={!acc.length ? "" : !st?.insights ? "needs the insights permission" : st.reach == null ? "no numbers reported yet" : st.accountReach7d != null ? "last 7 days (Instagram)" : "on posts we made"} />
      <Kpi k={num(followers)} l="followers" sub={acc.length ? who : ""} />
      <Kpi k={st ? String(st.publishedWeek) : "…"} l="posts published this week" sub={st ? `${st.published} in total` : ""} />
    </div>}
    {st && (st.published > 0 || st.days.some(day => (day.views ?? 0) > 0)) && <div className="grid2">
      <div className="card"><div className="row" style={{ justifyContent: "space-between" }}><h2>Last 7 days</h2><span className="note">{st?.insights ? "views per day" : "posts per day"}</span></div>
        <div className="bars7">{(st?.days ?? []).map((x, i) => { const v = st?.insights ? x.views ?? 0 : x.posts;
          return <div key={i} title={`${x.day}: ${st?.insights ? num(x.views) + " views" : x.posts + " posts"}`}><i style={{ height: `${Math.max(3, (v / max) * 100)}%` }} /><span>{x.day}</span></div>; })}</div>
        {st && !st.published && <p className="note">No posts yet.</p>}</div>
      <div className="card"><div className="row" style={{ justifyContent: "space-between" }}><h2>Latest posts</h2><Link className="linkbtn" href="/studio/queue">Posting queue</Link></div>
        {st?.top.length ? <div className="list">{st.top.map((t) => <div key={t.videoId} className="item" style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}>
          <div><div className="t">{t.title}</div><div className="s">{new Date(t.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}{t.permalink ? <> · <a href={t.permalink} target="_blank" rel="noreferrer">Open on {net(t.platform)}</a></> : null}</div></div>
          <div className="mom">{t.views != null ? num(t.views) : "–"}<small>views</small></div></div>)}</div>
          : <p className="note" style={{ marginTop: 10 }}>No published posts yet.</p>}</div>
    </div>}
  </div>;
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
