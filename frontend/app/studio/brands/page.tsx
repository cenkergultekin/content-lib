"use client";
import { useEffect, useState } from "react";
import { MODES, api } from "../lib";
import { Shell } from "../ui";

type Row = { id: string; name: string; cats: string[]; pmode: string; perWeek: number; mascot: string; videos: number; setupDone: boolean; waiting: number; paused?: boolean };
export default function Brands() {
  const [rows, setRows] = useState<Row[] | null>(null), [serverOff, setServerOff] = useState(false), [err, setErr] = useState("");
  const load = () => api<{ brands: Row[]; serverOff?: boolean }>("/brands").then((r) => { setRows(r.brands); setServerOff(Boolean(r.serverOff)); });
  useEffect(() => { load(); }, []);
  const pause = async (b: Row) => { setErr(""); try { await api(`/brands/${b.id}/pause`, { paused: !b.paused }); load(); } catch (e) { setErr((e as Error).message); } };
  return <Shell title="Brands" sub="Every subscriber, what they chose and how their videos are doing.">{() => !rows ? <span className="spin dark" /> :
    <>{serverOff && <p className="err" style={{ marginBottom: 12 }}><b>Autopilot is paused on this server.</b> No brand gets automatic videos until the server is started without STUDIO_AUTOPILOT=off.</p>}
    {err && <p className="err" style={{ marginBottom: 12 }}>{err}</p>}
    <div className="card"><table className="stack"><thead><tr><th>Brand</th><th>Topics</th><th>Posting</th><th>Mascot</th><th>Videos made</th><th>Status</th><th>Autopilot</th></tr></thead>
      <tbody>{rows.map((b) => <tr key={b.id}><td><b>{b.name}</b></td><td>{b.cats.includes("All") ? "All topics" : b.cats.join(", ") || "–"}</td><td className="n">{MODES.find((m) => m[0] === b.pmode)?.[1]} · {b.perWeek}/week</td><td>{b.mascot || "None"}</td><td className="n">{b.videos}</td>
        <td><span className={"status " + (!b.setupDone ? "s-wait" : b.waiting ? "s-sched" : "s-live")}>{!b.setupDone ? "Setting up" : b.waiting ? `${b.waiting} waiting` : "Active"}</span></td>
        <td><button type="button" className="btn ghost" onClick={() => pause(b)}>{b.paused ? "Resume" : "Pause"}</button>{b.paused && <span className="note"> paused</span>}</td></tr>)}</tbody></table></div></>}</Shell>;
}
