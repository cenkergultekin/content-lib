"use client";
// The five brand setup sections. Used step by step in /studio/setup and all together in /studio/settings.
import { useEffect, useRef, useState } from "react";
import { ANIMAL_DESC, ANIMAL_NAMES, DAYS, MAX_PER_DAY, MODES, STYLE_NAMES, api, logoColors, shrinkImage, usd, type Brand, type Options } from "./lib";
import { MascotArt } from "./ui";

export type Set = (patch: Partial<Brand>) => void;
const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) =>
  <button type="button" className={"chip" + (on ? " on" : "")} aria-pressed={on} onClick={onClick}>{children}</button>;
const Switch = ({ on, onClick, title, note, children }: { on: boolean; onClick: () => void; title: string; note: string; children?: React.ReactNode }) =>
  <div className={"sty" + (on ? " on" : "")} style={{ textAlign: "left" }}>
    <button type="button" className="sw" onClick={onClick} aria-pressed={on} style={{ background: "none", border: 0, padding: 0, width: "100%", textAlign: "left" }}>{title}<span className={"tog" + (on ? " on" : "")} /></button>
    <span className="note">{note}</span>{children}
  </div>;

export const STEPS = [
  ["brand", "Your brand", "Tell us about your brand", "This shapes the voice of every video we make for you."],
  ["topics", "What to talk about", "What should your videos talk about?", "We watch these topics and only use the ones rising right now."],
  ["formats", "Video formats", "Which formats do you like to start with?", "Let's get to know you. A format is how the video is made: pick the ones you like, or leave it empty and we use whichever fits the topic."],
  ["inside", "Brand in the video", "How should your brand appear?", "Pick a mascot and the ways your brand can show up inside a video."],
  ["posting", "Posting", "How and how often should we post?", "You can change all of this later in Settings."],
] as const;

export function Section({ k, b, set, opt }: { k: string; b: Brand; set: Set; opt: Options }) {
  if (k === "brand") return <BrandSec b={b} set={set} />;
  if (k === "topics") return <TopicsSec b={b} set={set} opt={opt} />;
  if (k === "formats") return <FormatsSec b={b} set={set} opt={opt} />;
  if (k === "inside") return <InsideSec b={b} set={set} opt={opt} />;
  return <PostingSec b={b} set={set} />;
}

function BrandSec({ b, set }: { b: Brand; set: Set }) {
  return <>
    <div className="blk" style={{ marginTop: 0 }}><div className="logo-up">
      <div className="lg">{b.logo ? <img src={b.logo} alt="Logo" /> : (b.name || "?").slice(0, 1)}</div>
      <div className="ofield" style={{ flex: 1 }}><label htmlFor="bName">Brand name</label><input id="bName" value={b.name} onChange={(e) => set({ name: e.target.value })} /></div>
      <span className="btn ghost filebtn">Upload logo<input type="file" accept="image/*" aria-label="Upload logo" onChange={async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        const logo = await shrinkImage(f); const colors = await logoColors(logo);
        set(colors ? { logo, colors } : { logo });
      }} /></span>
    </div></div>
    <div className="blk"><h3>How should your brand sound?</h3><div className="chips">
      {["Witty", "Nerdy", "Bold", "Wholesome", "Chaotic", "Premium"].map((t) => <Chip key={t} on={b.tones.includes(t)} onClick={() => set({ tones: toggle(b.tones, t) })}>{t}</Chip>)}
    </div></div>
    <div className="blk"><h3>Where is your audience?</h3><div className="chips">
      {[["US", "US"], ["TR", "Turkey"]].map(([k, l]) => <Chip key={k} on={b.markets.includes(k)} onClick={() => set({ markets: toggle(b.markets, k) })}>{l}</Chip>)}
    </div><p className="note" style={{ marginTop: 6 }}>We pick trends that are hot in these countries and follow each country&apos;s topic rules.</p></div>
  </>;
}

function TopicsSec({ b, set, opt }: { b: Brand; set: Set; opt: Options }) {
  const all = b.cats.includes("All");
  const sw = ["linear-gradient(135deg,#2340ff,#7d8cff)", "linear-gradient(135deg,#18864b,#7ed957)", "linear-gradient(135deg,#c2185b,#ff8a65)", "linear-gradient(135deg,#ff6a4d,#ffc35a)", "linear-gradient(135deg,#121316,#ff6a4d)", "linear-gradient(135deg,#a86500,#ffd36b)", "linear-gradient(135deg,#0b8a8a,#7df9ff)", "linear-gradient(135deg,#3a3d44,#9a9ea7)", "linear-gradient(135deg,#1b2047,#e8432a)", "linear-gradient(135deg,#18864b,#1b2047)"];
  return <>
    <div className="opts">
      <button type="button" className={"opt" + (all ? " on" : "")} aria-pressed={all} onClick={() => set({ cats: all ? [] : ["All"] })}>
        <div className="sw" style={{ background: "conic-gradient(from 200deg,#2340ff,#7ed957,#ffc35a,#ff6a4d,#c2185b,#2340ff)" }} />
        <div className="tx"><b>All topics</b><span>A general account: anything trending in your markets</span></div></button>
      {opt.categories.map((c, i) => <button type="button" key={c.k} className={"opt" + (all || b.cats.includes(c.k) ? " on" : "") + (all ? " incl" : "")} aria-pressed={all || b.cats.includes(c.k)}
        onClick={() => set({ cats: all ? [c.k] : toggle(b.cats, c.k) })}>
      <div className="sw" style={{ background: sw[i % sw.length] }} />{c.flag && <span className="flag">{c.flag}</span>}
      <div className="tx"><b>{c.k}</b><span>{c.d}</span></div></button>)}</div>
    <div className="blk"><h3>Never make videos about</h3><div className="ofield"><input value={b.never} placeholder="Words, separated by commas: e.g. competitor names, alcohol" aria-label="Topics to avoid" onChange={(e) => set({ never: e.target.value })} /></div>
      <p className="skipall">Always skipped for every brand, whatever you pick: wars, disasters and attacks, and for Turkey, Turkish domestic politics.</p></div>
    <div className="blk"><Switch on={b.fallback} onClick={() => set({ fallback: !b.fallback })} title="Classic stories when nothing is trending enough"
      note="Some days nothing in your topics is hot enough. Then we use a timeless story people always watch, so you still get your videos.">
      {b.fallback && <div className="chips" style={{ marginTop: 8 }}>{opt.classicTopics.map((t) => <Chip key={t} on={b.ctops.includes(t)} onClick={() => set({ ctops: toggle(b.ctops, t) })}>{t}</Chip>)}</div>}
    </Switch></div>
  </>;
}

const SCENE: Record<string, string> = { "Animal stories": "radial-gradient(circle at 50% 60%,#c98b4a 0 16%,transparent 17%),linear-gradient(180deg,#9fd3f0,#4f9a4f 70%)",
  "Character drama": "radial-gradient(circle at 30% 60%,#e8432a 0 14%,transparent 15%),radial-gradient(circle at 70% 55%,#f6c945 0 12%,transparent 13%),linear-gradient(180deg,#3a0f2a,#7a1f4a)",
  Cockroach: "radial-gradient(circle at 50% 75%,#e9e2d0 0 8%,transparent 30%),linear-gradient(180deg,#3b3b3b,#7a6f5d 60%,#2a2a2a)",
  Absurd: "radial-gradient(ellipse at 50% 80%,#7ed957 0 30%,transparent 31%),linear-gradient(180deg,#bfe3ff,#e9f6ff)",
  "Game-ad parody": "linear-gradient(90deg,#1b2047 0 50%,#ff6a4d 50%)", "With people": "linear-gradient(160deg,#ffd36b,#ff8a65)" };
function FormatsSec({ b, set, opt }: { b: Brand; set: Set; opt: Options }) {
  const groups = [...new Set(opt.formats.map((f) => f.group))];
  return <>
    <p className="note learnnote">This is your starting point. Over time ContentHub adapts to what you skip, approve and what gets views.</p>
    {groups.map((g) => <div key={g} className="blk" style={{ marginTop: 14 }}><h3>{g}</h3>
      <div className="fmts" style={{ marginTop: 8 }}>{opt.formats.filter((f) => f.group === g).map((f) => <button type="button" key={f.id} className={"opt fmt" + (b.fmts.includes(f.id) ? " on" : "")} aria-pressed={b.fmts.includes(f.id)} onClick={() => set({ fmts: toggle(b.fmts, f.id) })}>
        <div className="mini" style={{ background: SCENE[g] }} /><div className="tx"><b>{f.name}</b><span>{f.d}</span></div></button>)}</div></div>)}
  </>;
}

function InsideSec({ b, set, opt }: { b: Brand; set: Set; opt: Options }) {
  const [tab, setTab] = useState<"pick" | "describe" | "suggest">("pick");
  const [text, setText] = useState("");
  const [sug, setSug] = useState<{ summary: string; picks: { animal: string; why: string }[]; usd: number | null } | null>(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const [saved, setSaved] = useState(false), savedT = useRef<ReturnType<typeof setTimeout>>(undefined);
  const m = b.mascot;
  const pickAnimal = (animal: string) => set({ mascot: { ...m, kind: "animal", animal } });
  return <>
    <div className="mascwrap"><div>
      <h3>Your mascot</h3><p className="note" style={{ margin: "4px 0 12px" }}>An animal character in a soft 3D animated look, in your brand colors. We describe it the same way in every video so it stays recognizable.</p>
      <div className="seg" style={{ marginBottom: 14 }}>{([["pick", "Pick an animal"], ["describe", "Describe it"], ["suggest", "Suggest one for me"]] as const).map(([k, l]) => <button type="button" key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === "pick" && <div className="mascs">{opt.animals.map((a) => <button type="button" key={a} className={"opt masc" + (m.kind === "animal" && m.animal === a ? " on" : "")} onClick={() => pickAnimal(a)}>
        <MascotArt className="pic" kind="animal" animal={a} colors={b.colors} /><div className="tx"><b>{ANIMAL_NAMES[a]}</b><span>{ANIMAL_DESC[a]}</span></div></button>)}</div>}
      {tab === "describe" && <>
        <div className="mbase"><span className="note">Start from</span>
          {opt.animals.map((a) => <button type="button" key={a} className={"chip" + (m.kind === "animal" && m.animal === a ? " on" : "")} aria-pressed={m.kind === "animal" && m.animal === a} onClick={() => pickAnimal(a)}>{ANIMAL_NAMES[a].split(" the ")[1] ?? a}</button>)}
          <button type="button" className={"chip" + (m.kind === "own" ? " on" : "")} aria-pressed={m.kind === "own"} onClick={() => set({ mascot: { ...m, kind: "own" } })}>Our own character</button></div>
        {m.kind === "none" ? <p className="note mwarn">Pick an animal first, or choose &quot;Our own character&quot;.</p> : <>
        <label className="ofield">{m.kind === "own" ? "Describe your character. We draw it from this in every video." : `Extra details for ${ANIMAL_NAMES[m.animal]}. Added every time it's drawn.`}
          <textarea className="mta" rows={3} value={m.desc} placeholder={m.kind === "own" ? "e.g. a friendly robot with a round screen face and orange arms" : "e.g. round glasses, a tiny hoodie, always a bit sleepy"}
            onChange={(e) => { set({ mascot: { ...m, desc: e.target.value } }); setSaved(false); clearTimeout(savedT.current); savedT.current = setTimeout(() => setSaved(true), 700); }} /></label>
        <p className="note msaved" aria-live="polite">{saved && m.desc.trim() ? "Saved" : "\u00a0"}</p></>}</>}
      {tab === "suggest" && <>
        <div className="row" style={{ flexWrap: "wrap", alignItems: "flex-end" }}>
          <label className="ofield" style={{ flex: 1, minWidth: 200 }}>Your website or a few words about your brand<input value={text} onChange={(e) => setText(e.target.value)} placeholder="fal.ai" /></label>
          <button type="button" className="btn heat" disabled={busy || !text.trim()} onClick={async () => {
            setBusy(true); setErr("");
            try { setSug(await api("/mascot/suggest", { text })); } catch (e) { setErr((e as Error).message); }
            setBusy(false);
          }}>{busy ? <><span className="spin" /> Reading…</> : "Suggest mascots"}</button>
        </div>
        {err && <p className="err" style={{ marginTop: 8 }}>{err}</p>}
        {sug && <><p className="note" style={{ margin: "12px 0 8px" }}>{sug.summary}</p><div className="list">{sug.picks.map((p, i) => <div key={p.animal} className="sugg">
          <MascotArt className="pic" kind="animal" animal={p.animal} colors={b.colors} />
          <div><b>{ANIMAL_NAMES[p.animal]}{i === 0 && <> <span className="tag">Best match</span></>}</b><p className="note" style={{ margin: "4px 0 8px" }}>{p.why}</p>
            <button type="button" className={"btn" + (m.animal === p.animal && m.kind === "animal" ? " ghost" : "")} disabled={m.animal === p.animal && m.kind === "animal"} onClick={() => pickAnimal(p.animal)}>{m.animal === p.animal && m.kind === "animal" ? "Selected" : "Use this one"}</button></div>
        </div>)}</div></>}
      </>}
      <div className="row" style={{ marginTop: 14, flexWrap: "wrap" }}>
        <button type="button" className="linkbtn" onClick={() => set({ mascot: { ...m, kind: "own" } })}>Use our own character</button>
        <button type="button" className="linkbtn" onClick={() => set({ mascot: { ...m, kind: "none" } })}>No mascot</button>
      </div>
    </div>
    <div className="mstage">{m.kind === "own" && m.desc.trim() ? <div className="mown">&ldquo;{m.desc.trim()}&rdquo;</div> : <MascotArt className="mlive" kind={m.kind} animal={m.animal} colors={b.colors} />}
      <b>{m.kind === "animal" ? ANIMAL_NAMES[m.animal] : m.kind === "own" ? "Your own character" : "No mascot"}</b>
      {m.kind === "animal" && m.desc.trim() && <span className="mcap">{m.desc.trim()}</span>}
      <span className="note">{m.kind === "none" ? "Your brand shows up in other ways." : m.kind === "own" ? (m.desc.trim() ? "Drawn from your description in every video." : "Describe it in \"Describe it\".") : "Preview drawing. The real 3D look is made with your videos."}</span></div></div>
    <div className="blk"><h3>How your brand shows up</h3><p className="note" style={{ margin: "0 0 4px" }}>We rotate these so your feed never feels like ads.</p>
      <div className="styles">{Object.keys(STYLE_NAMES).filter((k) => k !== "punchline").map((k) => <button type="button" key={k} className={"sty" + (b.styles[k] ? " on" : "")} aria-pressed={b.styles[k]} onClick={() => set({ styles: { ...b.styles, [k]: !b.styles[k] } })} style={{ textAlign: "left" }}>
        <div className="sw">{STYLE_NAMES[k]}<span className="tog" /></div>
        <span className="note">{({ prop: `${b.name || "Your brand"} shows up naturally in the scene: a hoodie, a laptop sticker.`, punch: `The trend sets up the joke, ${b.name || "your brand"} lands it.`, meta: `"This video took seconds to make. Made with ${b.name || "us"}."`, mascot: "Your mascot appears in each day's trend, like a recurring character." } as Record<string, string>)[k]}</span></button>)}</div></div>
  </>;
}

function PostingSec({ b, set }: { b: Brand; set: Set }) {
  const pw = b.perDay * b.days.length;
  const [txt, setTxt] = useState(String(b.perDay));
  useEffect(() => setTxt(String(b.perDay)), [b.perDay]);
  const commit = (v: string) => {
    const n = Math.round(Number(v));
    if (Number.isFinite(n) && n >= 1) set({ perDay: Math.min(MAX_PER_DAY, n) });
    else setTxt(String(b.perDay));
  };
  return <>
    <button type="button" className={"sty autop" + (b.autopilot ? " on" : "")} aria-pressed={Boolean(b.autopilot)} onClick={() => set({ autopilot: !b.autopilot })} style={{ textAlign: "left", width: "100%" }}>
      <div className="sw">Autopilot<span className="tog" /></div>
      <span className="note">{b.autopilot ? "On. Every posting day we pick the hottest topics, write the scripts and make the videos for you, then they go to your posting queue."
        : "Off. Nothing is made until you turn this on or pick an idea yourself."}</span></button>
    <div className="blk"><h3>How much do you want to check?</h3>
    <div className="modes">{MODES.map(([k, n, d]) => <button type="button" key={k} className={"mode" + (b.pmode === k ? " on" : "")} style={{ textAlign: "left" }} onClick={() => set({ pmode: k })}><b>{n}</b><div className="note">{d}</div></button>)}</div></div>
    <div className="blk"><h3>How many videos?</h3><div className="vol"><div>
      <label className="ofield perday" htmlFor="perDay"><span>Videos per posting day</span>
        <input id="perDay" type="number" inputMode="numeric" min={1} max={MAX_PER_DAY} step={1} value={txt}
          onChange={(e) => { setTxt(e.target.value); if (/^\d+$/.test(e.target.value) && Number(e.target.value) >= 1) commit(e.target.value); }}
          onBlur={(e) => commit(e.target.value)} />
        <small className="note">Up to {MAX_PER_DAY} a day. Each video is 15 seconds.</small></label>
      <h3 style={{ margin: "16px 0 8px" }}>Posting days</h3>
      <div className="chips">{DAYS.map((d) => <Chip key={d} on={b.days.includes(d)} onClick={() => set({ days: toggle(b.days, d) })}>{d}</Chip>)}</div></div>
      <div className="card" style={{ textAlign: "center" }}><div className="big">{pw}</div><div className="note">videos a week, about <b>{pw * 4}</b> a month</div></div></div></div>
  </>;
}

export function summary(b: Brand, opt: Options) {
  const fm = b.fmts.map((id) => opt.formats.find((f) => f.id === id)?.name).filter(Boolean);
  return [["Brand", `${b.name || "Not set"}${b.tones.length ? " · " + b.tones.join(", ") : ""}`], ["Audience", b.markets.map((m) => (m === "TR" ? "Turkey" : m)).join(" and ") || "Not set"],
    ["Topics", b.cats.includes("All") ? "All topics" : b.cats.join(", ") || "Pick at least one"], ["Formats", fm.join(", ") || "Any format"],
    ["When nothing is trending", b.fallback ? `Classic stories (${b.ctops.length})` : "Skip that day"],
    ["Mascot", b.mascot.kind === "animal" ? ANIMAL_NAMES[b.mascot.animal] : b.mascot.kind === "own" ? "Your own character" : "No mascot"],
    ["Brand styles", Object.keys(b.styles).filter((k) => b.styles[k]).map((k) => STYLE_NAMES[k]).join(", ") || "None"],
    ["Posting", `${b.autopilot ? "Autopilot on" : "Autopilot off"} · ${MODES.find((m) => m[0] === b.pmode)?.[1]} · ${b.perDay * b.days.length} videos a week`]];
}
export { usd };
