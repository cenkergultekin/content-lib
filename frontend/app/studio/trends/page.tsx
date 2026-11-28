"use client";
import { useEffect, useState } from "react";
import { api, type Topic } from "../lib";
import { Shell, TopicRow } from "../ui";

type T = { available: boolean; generatedAt: string | null; topics: Topic[]; byStage: Record<string, number> | null };
export default function Trends() {
  const [t, setT] = useState<T | null>(null), [cat, setCat] = useState("All");
  useEffect(() => { api<T>("/trends").then(setT); }, []);
  return <Shell title="Trend radar" sub="Rising topics from our trend data (US and Turkey), grouped into the categories brands pick. Skipped topics are already filtered out.">{() => !t ? <span className="spin dark" /> : !t.available ?
    <div className="empty">No trend data on this computer yet. Run <code>npm run trends:topic-pilot</code>, then cleanup and momentum.</div> : <>
      <div className="row" style={{ flexWrap: "wrap", marginBottom: 14 }}>
        <div className="niches">{["All", ...new Set(t.topics.map((x) => x.category))].map((c) => <button key={c} className={"chip" + (cat === c ? " on" : "")} onClick={() => setCat(c)}>{c}</button>)}</div>
        {t.generatedAt && <span className="note" style={{ marginLeft: "auto" }}>Data from {new Date(t.generatedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>}
      </div>
      {t.byStage && <div className="kpis">{["emerging", "rising", "peaking", "declining"].map((s) => <div key={s} className="step"><div className="k">{t.byStage![s] ?? 0}</div><div className="l">{s} topics (all markets)</div></div>)}</div>}
      <div className="card"><div className="list">{t.topics.filter((x) => cat === "All" || x.category === cat).map((x) => <TopicRow key={x.id} t={x} />)}</div></div>
    </>}</Shell>;
}
