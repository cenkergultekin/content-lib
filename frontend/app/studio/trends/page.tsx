"use client";
import { useEffect, useState } from "react";
import { api, type Topic } from "../lib";
import { Shell, Stage } from "../ui";

type T = { available: boolean; generatedAt: string | null; topics: Topic[]; byStage: Record<string, number> | null; mine?: boolean };
export default function Trends() {
  const [t, setT] = useState<T | null>(null), [cat, setCat] = useState("All"), [error, setError] = useState("");
  useEffect(() => {
    const load = () => api<T>("/trends").then((data) => { setT(data); setError(""); }).catch((e) => setError((e as Error).message));
    load(); const first = setTimeout(load, 15000), timer = setInterval(load, 60000);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, []);
  const topics = t?.topics.filter((x) => cat === "All" || x.category === cat) ?? [];
  return <Shell title="Trends">{() => error ? <p className="err">{error}</p> : !t ? <span className="spin dark" /> : !t.available ?
    <div className="trends-empty">Trend data is unavailable.</div> : <div className="trends-view">
      <div className="trends-toolbar"><div className="niches">{["All", ...new Set(t.topics.map((x) => x.category))].map((c) => <button key={c} className={"chip" + (cat === c ? " on" : "")} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
        {t.generatedAt && <span className="trends-date">Observed {new Date(t.generatedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>}</div>
      {topics.length ? <div className="trend-list">{topics.map((x) => <article key={x.id} className="trend-row">
        <div className="trend-copy"><h2>{x.name}</h2><div className="trend-meta"><Stage s={x.stage} /><span>{x.category}</span>{x.markets.length > 0 && <span>{x.markets.join(", ")}</span>}</div>{x.why && <p>{x.why}</p>}</div>
        <div className="trend-score"><strong>{x.score}</strong><span>heat</span></div>
      </article>)}</div> : <div className="trends-empty">No matching trends yet.</div>}
    </div>}</Shell>;
}
