"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DAYS, MODES, api, dayLabel, mascotLabel, type Brand, type Me, type QueueItem, type Topic, type Video } from "../lib";
import { MascotArt, Shell, TopicRow, VideoPhone } from "../ui";

type Dash = { brand: Brand; topics: { available: boolean; generatedAt: string | null; topics: Topic[] };
  counts: { wait: number; sched: number; live: number; perWeek: number; making: number; ready: number; ideas: number }; queue: QueueItem[] };

export default function Home() {
  return <Shell title="Dashboard">{(me) => me.user.role === "admin" ? <Admin /> : <BrandHome me={me} />}</Shell>;
}

function BrandHome({ me }: { me: Me }) {
  const [d, setD] = useState<Dash | null>(null), [vids, setVids] = useState<Video[]>([]);
  useEffect(() => { api<Dash>("/dashboard").then(setD); api<{ videos: Video[] }>("/videos").then((r) => setVids(r.videos)); }, []);
  if (!d) return <span className="spin dark" />;
  const b = d.brand;
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(Date.now() + i * 86400000), name = DAYS[(date.getDay() + 6) % 7], label = dayLabel(i);
    return { name, date: date.getDate(), on: b.days.includes(name), today: i === 0, posts: d.queue.filter((q) => q.when.startsWith(label + " ")) };
  });
  const ready = vids.filter((v) => v.status === "ready").slice(0, 3);
  return <>
    <p className="note" style={{ margin: "-12px 0 16px" }}>Hi {me.brand?.name}. Your week at a glance: what goes out, what needs you, and what is rising in your topics.</p>
    <div className="setbar"><MascotArt kind={b.mascot.kind} animal={b.mascot.animal} colors={b.colors} className="mini-masc" />
      <b style={{ marginRight: 4 }}>Your setup</b>{b.cats.map((c) => <span key={c} className="chip">{c}</span>)}
      <span className="chip">{MODES.find((m) => m[0] === b.pmode)?.[1]} mode</span><span className="chip">{d.counts.perWeek} videos a week</span><span className="chip">{mascotLabel(b)}</span>
      <Link className="btn ghost" style={{ marginLeft: "auto", minHeight: 36, padding: "6px 14px" }} href="/studio/settings">Edit settings</Link></div>
    <div className="kpis">{[[d.counts.ideas, "ideas ready to write or make", "/studio/ideas"], [d.counts.making + d.counts.ready, "videos being made or ready to review", "/studio/videos"],
      [d.counts.wait, "posts waiting for your OK", "/studio/queue"], [d.counts.sched, "posts scheduled", "/studio/queue"]].map(([k, l, h]) =>
      <Link key={l as string} href={h as string} className="step" style={{ textDecoration: "none" }}><div className="k">{k}</div><div className="l">{l}</div></Link>)}</div>
    <div className="card"><div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap" }}><h2>Next 7 days</h2><span className="note">{b.perDay} per posting day</span></div>
      <div className="week">{week.map((w) => <div key={w.name + w.date} className={"day" + (w.today ? " today" : "")}><h4>{w.name}<span>{w.date}</span></h4>
        {!w.on ? <span className="note">Off</span> : Array.from({ length: Math.max(b.perDay, w.posts.length) }, (_, j) => {
          const p = w.posts[j];
          return p ? <div key={j} className={"slot " + (p.status === "wait" ? "sl-wait" : p.status === "live" ? "sl-live" : "sl-sched")} title={p.title}>{p.status === "wait" ? "Needs OK" : p.status === "live" ? "Posted" : "Scheduled"}</div>
            : <div key={j} className="slot sl-make">Open</div>;
        })}</div>)}</div></div>
    <div className="grid2" style={{ marginTop: 18 }}>
      <div className="card"><div className="row" style={{ justifyContent: "space-between" }}><h2>Rising in your topics</h2><Link className="linkbtn" href="/studio/ideas">Turn into ideas</Link></div>
        {!d.topics.available ? <p className="note" style={{ marginTop: 10 }}>No trend data on this computer yet. Run the trend collector to fill this.</p>
          : d.topics.topics.length ? <div className="list">{d.topics.topics.slice(0, 5).map((t) => <TopicRow key={t.id} t={t} />)}</div>
          : <p className="note" style={{ marginTop: 10 }}>Nothing rising in your topics right now.{b.fallback ? " New ideas will use your classic stories instead." : ""}</p>}
        {d.topics.generatedAt && <p className="note" style={{ marginTop: 8 }}>Trend data from {new Date(d.topics.generatedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>}</div>
      <div className="card"><div className="row" style={{ justifyContent: "space-between" }}><h2>Ready to review</h2><Link className="linkbtn" href="/studio/videos">See all</Link></div>
        {ready.length ? <div className="waitrack">{ready.map((v) => <div key={v.id} className="vid"><VideoPhone id={v.id} title={v.title} /><b style={{ fontSize: 13 }}>{v.title}</b></div>)}</div>
          : <p className="note" style={{ marginTop: 10 }}>No videos waiting. Make one from Ideas.</p>}</div>
    </div>
  </>;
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
