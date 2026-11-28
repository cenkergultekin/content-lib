"use client";
// "Your plan so far": a compact card with one row per setup step. Click a row to jump to that step.
import type { ReactNode } from "react";
import { ANIMAL_NAMES, DAYS, MODES, STYLE_NAMES, type Brand, type Options } from "../lib";
import { STEPS } from "../sections";
import { MascotArt } from "../ui";

const ICON: Record<string, ReactNode> = {
  brand: <path d="M4 7h16v12H4zM8 7V5h8v2" />,
  topics: <path d="M4 12h4l2-6 4 12 2-6h4" />,
  formats: <><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M11 10l3 2-3 2z" /></>,
  inside: <><circle cx="12" cy="9" r="4" /><path d="M5 20c1.5-3.5 4-5 7-5s5.5 1.5 7 5" /></>,
  posting: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
};
const Ico = ({ k }: { k: string }) => <svg className="pi" viewBox="0 0 24 24" aria-hidden="true">{ICON[k]}</svg>;

function Chips({ items, max = 4 }: { items: string[]; max?: number }) {
  const extra = items.length - max;
  return <span className="pchips">{items.slice(0, max).map((t) => <span key={t}>{t}</span>)}{extra > 0 && <span className="more">+{extra}</span>}</span>;
}
const market = (m: string) => (m === "TR" ? "Turkey" : m);

type Row = { k: string; done: boolean; warn?: string; body: ReactNode };
function rows(b: Brand, opt: Options): Row[] {
  const fm = b.fmts.map((id) => opt.formats.find((f) => f.id === id)?.name).filter((x): x is string => Boolean(x));
  const styles = Object.keys(b.styles).filter((k) => b.styles[k]).map((k) => STYLE_NAMES[k]);
  const mode = MODES.find((m) => m[0] === b.pmode)?.[1] ?? "";
  const none = <span className="pnone">Not chosen yet</span>;
  return [
    { k: "brand", done: Boolean(b.name && b.tones.length), body: <>
      {b.tones.length ? <Chips items={b.tones} /> : none}
      {b.markets.length > 0 && <span className="psub">For {b.markets.map(market).join(" and ")}</span>}</> },
    { k: "topics", done: b.cats.length > 0, warn: !b.cats.length ? "Pick at least one topic" : undefined, body: <>
      {b.cats.length ? <Chips items={b.cats.includes("All") ? ["All topics"] : b.cats} /> : none}
      <span className="psub">{b.fallback ? `Classic stories on quiet days (${b.ctops.length})` : "Skip quiet days"}</span></> },
    { k: "formats", done: true, body: fm.length ? <Chips items={fm} max={3} /> : <span className="psub">Any format that fits the topic</span> },
    { k: "inside", done: styles.length > 0, body: <>
      <span className="pmascot">{b.mascot.kind === "animal" ? <MascotArt className="pm" kind="animal" animal={b.mascot.animal} colors={b.colors} /> : null}
        {b.mascot.kind === "animal" ? ANIMAL_NAMES[b.mascot.animal] : b.mascot.kind === "own" ? "Your own character" : "No mascot"}</span>
      {b.mascot.kind !== "none" && b.mascot.desc.trim() && <span className="psub">{b.mascot.desc.trim().slice(0, 80)}</span>}
      {styles.length ? <Chips items={styles} max={3} /> : none}</> },
    { k: "posting", done: b.days.length > 0, warn: !b.days.length ? "Pick at least one day" : undefined, body: <>
      <span className="pweek"><b>{b.perDay * b.days.length}</b> videos a week</span>
      <span className="pdays">{DAYS.map((d) => <i key={d} className={b.days.includes(d) ? "on" : ""} title={d}>{d[0]}</i>)}</span>
      <span className="pchips"><span>{mode}</span><span className={b.autopilot ? "hot" : ""}>Autopilot {b.autopilot ? "on" : "off"}</span></span></> },
  ];
}

function Card({ b, opt, step, go }: { b: Brand; opt: Options; step: number; go: (i: number) => void }) {
  return <div className="plan">
    <div className="phead">
      <span className="plogo" style={{ background: b.logo ? "var(--bg)" : b.colors[2] || "var(--heat)" }}>{b.logo ? <img src={b.logo} alt="" /> : (b.name || "?").slice(0, 1).toUpperCase()}</span>
      <div><b>{b.name || "Your brand"}</b><span className="pdots">{b.colors.slice(0, 3).map((c, i) => <i key={i} style={{ background: c }} />)}</span></div>
    </div>
    <ol className="prows">{rows(b, opt).map((r, i) => <li key={r.k}>
      <button type="button" className={"prow" + (i === step ? " cur" : "")} onClick={() => go(i)} aria-current={i === step ? "step" : undefined}>
        <Ico k={r.k} />
        <span className="pmain"><span className="pt">{STEPS[i][1]}</span>{r.body}</span>
        <span className={"pst" + (r.done ? " ok" : r.warn ? " warn" : "")} title={r.warn ?? (r.done ? "Done" : "Not chosen yet")} aria-label={r.warn ?? (r.done ? "Done" : "Not chosen yet")} />
      </button></li>)}</ol>
  </div>;
}

export function PlanCard({ mobile, ...p }: { b: Brand; opt: Options; step: number; go: (i: number) => void; mobile?: boolean }) {
  if (!mobile) return <aside className="osum"><h2>Your plan so far</h2><Card {...p} /></aside>;
  const left = rows(p.b, p.opt).filter((x) => !x.done).length;
  return <details className="plan-m">
    <summary><span><b>Your plan</b> · {p.b.perDay * p.b.days.length} videos a week · {left ? `${left} step${left > 1 ? "s" : ""} left` : "all set"}</span></summary>
    <Card {...p} />
  </details>;
}
