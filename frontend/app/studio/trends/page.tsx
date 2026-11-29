"use client";
import { useEffect, useState } from "react";
import { api, type Topic } from "../lib";
import { Shell, Stage } from "../ui";

type T = { available: boolean; generatedAt: string | null; topics: Topic[]; byStage: Record<string, number> | null; mine?: boolean };
type TT = { id: string; name: string; about: string; soon: boolean; videos: number; views: number | null; viralRate: number | null };
const short = (n: number) => n >= 1e9 ? `${+(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${Math.round(n / 1e6)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n);

export default function Trends() {
  const [t, setT] = useState<T | null>(null), [cat, setCat] = useState("All"), [error, setError] = useState("");
  const [tt, setTt] = useState<TT[]>([]), [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    const load = () => api<T>("/trends").then((data) => { setT(data); setError(""); }).catch((e) => setError((e as Error).message));
    load(); const first = setTimeout(load, 15000), timer = setInterval(load, 60000);
    api<{ topics: TT[] }>("/template-topics").then((r) => setTt(r.topics)).catch(() => {});
    return () => { clearTimeout(first); clearInterval(timer); };
  }, []);
  const topics = t?.topics.filter((x) => cat === "All" || x.category === cat) ?? [];
  return <Shell title="Trends">{() => <div className="trends-split">
    {error ? <p className="err">{error}</p> : !t ? <span className="spin dark" /> : !t.available ?
      <div className="trends-empty">Trend data is unavailable.</div> : <div className="trends-view">
        <div className="trends-toolbar"><div className="niches">{["All", ...new Set(t.topics.map((x) => x.category))].map((c) => <button key={c} className={"chip" + (cat === c ? " on" : "")} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
          {t.generatedAt && <span className="trends-date">Observed {new Date(t.generatedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>}</div>
        {topics.length ? <div className="trend-list">{topics.map((x) => <article key={x.id} className="trend-row">
          <div className="trend-copy"><h2>{x.name}</h2><div className="trend-meta"><Stage s={x.stage} /><span>{x.category}</span>{x.markets.length > 0 && <span>{x.markets.join(", ")}</span>}</div>{x.why && <p>{x.why}</p>}</div>
          <div className="trend-score"><strong>{x.score}</strong><span>heat</span></div>
        </article>)}</div> : <div className="trends-empty">No matching trends yet.</div>}
      </div>}
    {tt.length > 0 && <aside className="ttopics" aria-label="Template topics">
      <h2>Templates</h2>
      {tt.map((x) => { const on = open === x.id;
        return <div key={x.id} className={"ttopic" + (on ? " on" : "") + (x.soon ? " soon" : "")}>
          <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : x.id)}>
            <span>{x.name}</span><b>{x.soon ? "Coming soon" : x.views ? short(x.views) : "–"}</b>
            <svg aria-hidden="true" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          {on && <div className="ttopic-body"><p>{x.about}</p>
            {!x.soon && <dl><div><dt>Views</dt><dd>{x.views ? short(x.views) : "–"}</dd></div><div><dt>Viral rate</dt><dd>{x.viralRate ? `${Math.round(x.viralRate)}x` : "–"}</dd></div><div><dt>Videos</dt><dd>{x.videos}</dd></div></dl>}
          </div>}
        </div>; })}
    </aside>}
  </div>}</Shell>;
}
