"use client";
import { useEffect, useState } from "react";
import { MODES, api } from "../lib";
import { Shell } from "../ui";

type Row = { id: string; name: string; cats: string[]; pmode: string; perWeek: number; mascot: string; videos: number; setupDone: boolean; waiting: number };
export default function Brands() {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => { api<{ brands: Row[] }>("/brands").then((r) => setRows(r.brands)); }, []);
  return <Shell title="Brands" sub="Every subscriber, what they chose and how their videos are doing.">{() => !rows ? <span className="spin dark" /> :
    <div className="card"><table className="stack"><thead><tr><th>Brand</th><th>Topics</th><th>Posting</th><th>Mascot</th><th>Videos made</th><th>Status</th></tr></thead>
      <tbody>{rows.map((b) => <tr key={b.id}><td><b>{b.name}</b></td><td>{b.cats.includes("All") ? "All topics" : b.cats.join(", ") || "–"}</td><td className="n">{MODES.find((m) => m[0] === b.pmode)?.[1]} · {b.perWeek}/week</td><td>{b.mascot || "None"}</td><td className="n">{b.videos}</td>
        <td><span className={"status " + (!b.setupDone ? "s-wait" : b.waiting ? "s-sched" : "s-live")}>{!b.setupDone ? "Setting up" : b.waiting ? `${b.waiting} waiting` : "Active"}</span></td></tr>)}</tbody></table></div>}</Shell>;
}
