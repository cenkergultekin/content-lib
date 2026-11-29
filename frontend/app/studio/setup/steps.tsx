"use client";
// Setup asks one simple question per screen. Settings keeps the full, detailed sections.
import { ANIMAL_NAMES, DAYS, MAX_PER_DAY, MODES, STYLE_NAMES, type Brand, type Options } from "../lib";
import { Section } from "../sections";
import { MascotArt, PixelField } from "../ui";

type Set = (patch: Partial<Brand>) => void;
const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const Pill = ({ on, onClick, children, big }: { on: boolean; onClick: () => void; children: React.ReactNode; big?: boolean }) =>
  <button type="button" className={"pill" + (on ? " on" : "") + (big ? " big" : "")} aria-pressed={on} onClick={onClick}>{children}</button>;

export const SETUP_STEPS = [
  ["brand", "Your brand", "Tell us about your brand"],
  ["topics", "Topics", "What should your videos talk about?"],
  ["formats", "Formats", "Which kinds of videos do you like?"],
  ["inside", "Mascot", "Pick a mascot"],
  ["posting", "Posting", "How often should we post?"],
  ["heard", "Last one", "Where did you hear about us?"],
] as const;

const HEARD = ["Hackathon", "fal", "e2vc", "FERASET", "X", "LinkedIn", "Instagram", "TikTok", "YouTube", "A friend", "Other"];

// What each step needs before the next one opens.
export const ready = (k: string, b: Brand) =>
  k === "brand" ? Boolean(b.name.trim()) && Boolean(b.field) && b.tones.length > 0 && b.markets.length > 0
  : k === "topics" ? b.cats.length > 0
  : k === "formats" ? b.fmts.length > 0 || b.autoFmt
  : k === "inside" ? b.mascot.kind === "none" || Boolean(b.mascot.animal)
  : k === "posting" ? b.days.length > 0 && b.perDay > 0
  : k === "heard" ? Boolean(b.heard)
  : true;

export function SetupStep({ k, b, set, opt }: { k: string; b: Brand; set: Set; opt: Options }) {
  if (k === "brand") return <Section k="brand" b={b} set={set} opt={opt} />;
  if (k === "topics") return <Topics b={b} set={set} opt={opt} />;
  if (k === "formats") return <Formats b={b} set={set} opt={opt} />;
  if (k === "inside") return <Mascot b={b} set={set} opt={opt} />;
  if (k === "posting") return <Posting b={b} set={set} />;
  return <div className="heard-grid">{HEARD.map((h) => <Pill key={h} big on={b.heard === h} onClick={() => set({ heard: h })}>{h}</Pill>)}</div>;
}

function Topics({ b, set, opt }: { b: Brand; set: Set; opt: Options }) {
  const all = b.cats.includes("All");
  return <>
    <div className="pills">
      <Pill big on={all} onClick={() => set({ cats: all ? [] : ["All"] })}>Everything trending</Pill>
      {opt.categories.map((c) => <Pill key={c.k} big on={!all && b.cats.includes(c.k)} onClick={() => set({ cats: all ? [c.k] : toggle(b.cats, c.k) })}>{c.k}</Pill>)}
    </div>
    <button type="button" className={"switch-row" + (b.fallback ? " on" : "")} aria-pressed={b.fallback} onClick={() => set({ fallback: !b.fallback })}>
      <span>Classic stories on slow days</span><i className="tog" />
    </button>
  </>;
}

function Formats({ b, set, opt }: { b: Brand; set: Set; opt: Options }) {
  const groups = [...new Set(opt.formats.map((f) => f.group))];
  return <>
    <div className="fmt-rows">
      {groups.map((g) => <div key={g} className="fmt-row"><h3>{g}</h3><div className="pills">
      {opt.formats.filter((f) => f.group === g).map((f) =>
        <button type="button" key={f.id} title={f.d} className={"pill sm" + (b.fmts.includes(f.id) ? " on" : "")} aria-pressed={b.fmts.includes(f.id)} onClick={() => set({ fmts: toggle(b.fmts, f.id), autoFmt: false })}>{f.name}</button>)}
    </div></div>)}</div>
    <button type="button" className={"demo-bar surprise" + (b.autoFmt && !b.fmts.length ? " on" : "")} aria-pressed={b.autoFmt && !b.fmts.length}
      onClick={() => set({ fmts: [], autoFmt: !(b.autoFmt && !b.fmts.length) })}>
      <PixelField /><span className="demo-bar-label">Surprise me</span>
    </button>
  </>;
}

function Mascot({ b, set, opt }: { b: Brand; set: Set; opt: Options }) {
  const m = b.mascot;
  return <>
    <div className="mascot-grid">
      {opt.animals.map((a) => {
        const on = m.kind === "animal" && m.animal === a;
        return <button type="button" key={a} className={"mascot-tile" + (on ? " on" : "")} aria-pressed={on} onClick={() => set({ mascot: { ...m, kind: "animal", animal: a } })}>
          <MascotArt className="pic" kind="animal" animal={a} colors={b.colors} /><b>{ANIMAL_NAMES[a]?.split(" the ")[0] ?? a}</b></button>;
      })}
      <button type="button" className={"mascot-tile none" + (m.kind === "none" ? " on" : "")} aria-pressed={m.kind === "none"} onClick={() => set({ mascot: { ...m, kind: "none" } })}>
        <span className="pic" /><b>No mascot</b></button>
    </div>
    <div className="blk"><h3>Your brand in the video</h3><div className="pills">
      {Object.keys(STYLE_NAMES).filter((k) => k !== "punchline").map((k) =>
        <Pill key={k} on={Boolean(b.styles[k])} onClick={() => set({ styles: { ...b.styles, [k]: !b.styles[k] } })}>{STYLE_NAMES[k]}</Pill>)}
    </div></div>
  </>;
}

function Posting({ b, set }: { b: Brand; set: Set }) {
  const week = b.perDay * b.days.length;
  return <>
    <div className="mode-tiles">{MODES.map(([k, n, d]) =>
      <button type="button" key={k} className={"mode-tile" + (b.pmode === k ? " on" : "")} aria-pressed={b.pmode === k} onClick={() => set({ pmode: k })}><b>{n}</b><span>{d}</span></button>)}</div>
    <div className="blk days-blk"><h3>Days</h3><div className="pills">
      {DAYS.map((d) => <Pill key={d} on={b.days.includes(d)} onClick={() => set({ days: toggle(b.days, d) })}>{d}</Pill>)}
    </div></div>
    <div className="blk perday-blk"><h3>Videos a day</h3>
      <div className="stepper">
        <button type="button" aria-label="Fewer" disabled={b.perDay <= 1} onClick={() => set({ perDay: b.perDay - 1 })}>−</button>
        <output>{b.perDay}</output>
        <button type="button" aria-label="More" disabled={b.perDay >= MAX_PER_DAY} onClick={() => set({ perDay: b.perDay + 1 })}>+</button>
        <span className="week-total"><b>{week}</b> a week</span>
      </div></div>
  </>;
}
