"use client";
// The five brand setup sections. Used step by step in /studio/setup and all together in /studio/settings.
import { useEffect, useRef, useState } from "react";
import { ANIMAL_DESC, ANIMAL_NAMES, mascotPic, DAYS, MAX_PER_DAY, MODES, STYLE_NAMES, api, logoColors, shrinkImage, usd, type Brand, type Options } from "./lib";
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

export const FIELDS = ["Investor", "Developer", "Generative media", "Finance", "Marketing", "E-commerce"];
function Dropdown({ label, value, options, placeholder, onChange }: { label: string; value: string; options: string[]; placeholder: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false), [up, setUp] = useState(false);
  useEffect(() => { if (!open) return; const off = () => setOpen(false); addEventListener("click", off); return () => removeEventListener("click", off); }, [open]);
  return <div className={"dd" + (up ? " up" : "")}>
    <span>{label}</span>
    <button type="button" className={"dd-btn" + (value ? "" : " empty")} aria-haspopup="listbox" aria-expanded={open} onClick={(e) => { e.stopPropagation(); setUp(innerHeight - e.currentTarget.getBoundingClientRect().bottom < 300); setOpen(!open); }}>
      {value || placeholder}<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    {open && <ul className="dd-menu" role="listbox" aria-label={label}>{options.map((o) =>
      <li key={o}><button type="button" role="option" aria-selected={o === value} className={o === value ? "on" : ""} onClick={() => { onChange(o); setOpen(false); }}>{o}</button></li>)}</ul>}
  </div>;
}

function BrandSec({ b, set }: { b: Brand; set: Set }) {
  const [menu, setMenu] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!menu) return; const off = () => setMenu(false); addEventListener("click", off); return () => removeEventListener("click", off); }, [menu]);
  async function upload(f?: File) {
    if (!f) return;
    const logo = await shrinkImage(f); const colors = await logoColors(logo);
    set(colors ? { logo, colors } : { logo });
  }
  return <>
    <div className="brand-id">
      <div className="logo-wrap">
        <button type="button" className={"logo-tile" + (b.logo ? " has" : "")} aria-label={b.logo ? "Logo options" : "Upload logo"} aria-expanded={b.logo ? menu : undefined}
          onClick={(e) => { e.stopPropagation(); if (b.logo) setMenu(!menu); else file.current?.click(); }}>
          {b.logo ? <img src={b.logo} alt="" /> : <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="4" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" /></svg>}
        </button>
        {menu && <div className="logo-menu" role="menu">
          <button type="button" role="menuitem" onClick={() => { setMenu(false); file.current?.click(); }}>Change</button>
          <button type="button" role="menuitem" className="danger" onClick={() => { setMenu(false); set({ logo: "" }); }}>Remove</button>
        </div>}
        <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      <label className="brand-name"><span>Brand name</span><input value={b.name} onChange={(e) => set({ name: e.target.value })} placeholder="Your brand" /></label>
    </div>
    <div className="blk"><h3>Sound</h3><div className="chips">
      {["Witty", "Nerdy", "Bold", "Wholesome", "Chaotic", "Premium"].map((t) => <Chip key={t} on={b.tones.includes(t)} onClick={() => set({ tones: toggle(b.tones, t) })}>{t}</Chip>)}
    </div></div>
    <div className="blk"><h3>Audience</h3><div className="chips">
      {[["US", "US"], ["TR", "Turkey"]].map(([k, l]) => <Chip key={k} on={b.markets.includes(k)} onClick={() => set({ markets: toggle(b.markets, k) })}>{l}</Chip>)}
    </div></div>
    <div className="blk"><Dropdown label="Field" value={b.field ?? ""} options={FIELDS} placeholder="Choose your field" onChange={(field) => set({ field })} /></div>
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

const SCENE: Record<string, string> = { "Animal Story": "radial-gradient(circle at 50% 60%,#c98b4a 0 16%,transparent 17%),linear-gradient(180deg,#9fd3f0,#4f9a4f 70%)",
  "Drama": "radial-gradient(circle at 30% 60%,#e8432a 0 14%,transparent 15%),radial-gradient(circle at 70% 55%,#f6c945 0 12%,transparent 13%),linear-gradient(180deg,#3a0f2a,#7a1f4a)",
  Cockroach: "radial-gradient(circle at 50% 75%,#e9e2d0 0 8%,transparent 30%),linear-gradient(180deg,#3b3b3b,#7a6f5d 60%,#2a2a2a)",
  Absurd: "radial-gradient(ellipse at 50% 80%,#7ed957 0 30%,transparent 31%),linear-gradient(180deg,#bfe3ff,#e9f6ff)",
  "Game Ads": "linear-gradient(90deg,#1b2047 0 50%,#ff6a4d 50%)", "With people": "linear-gradient(160deg,#ffd36b,#ff8a65)" };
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
  const [tab, setTab] = useState<"pick" | "suggest" | "upload">(b.mascot.kind === "own" ? "upload" : "pick");
  const [text, setText] = useState("");
  const [sug, setSug] = useState<{ summary: string; picks: { animal: string; why: string }[]; usd: number | null } | null>(null);
  const [busy, setBusy] = useState(false), [making, setMaking] = useState(false), [err, setErr] = useState("");
  const m = b.mascot;
  const pickAnimal = (animal: string) => set({ mascot: { ...m, kind: "animal", animal } });
  // The picture shown is the one that belongs to the current choice (made for this animal, or uploaded for your own).
  const pic = mascotPic(b);
  async function create() {
    setMaking(true); setErr("");
    try { const r = await api<{ brand: Brand }>("/mascot/create", {}); set({ mascot: r.brand.mascot }); }
    catch (e) { setErr((e as Error).message); }
    setMaking(false);
  }
  async function upload(f: File | undefined) {
    if (!f) return;
    setMaking(true); setErr("");
    try { const r = await api<{ brand: Brand }>("/mascot/upload", { image: await shrinkImage(f, 1024) }); set({ mascot: r.brand.mascot }); }
    catch (e) { setErr((e as Error).message); }
    setMaking(false);
  }
  return <>
    <div className="mascwrap"><div>
      <h3>Your mascot</h3><p className="note" style={{ margin: "4px 0 12px" }}>A character that shows up in your videos. Pick an animal and we make it as a soft 3D mascot in your brand colors, or upload your own.</p>
      <div className="seg" style={{ marginBottom: 14 }}>{([["pick", "Pick an animal"], ["suggest", "Suggest one for me"], ["upload", "Upload your own"]] as const).map(([k, l]) => <button type="button" key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === "pick" && <div className="mascs">{opt.animals.map((a) => <button type="button" key={a} className={"opt masc" + (m.kind === "animal" && m.animal === a ? " on" : "")} onClick={() => pickAnimal(a)}>
        <MascotArt className="pic" kind="animal" animal={a} colors={b.colors} /><div className="tx"><b>{ANIMAL_NAMES[a]}</b><span>{ANIMAL_DESC[a]}</span></div></button>)}</div>}
      {tab === "upload" && <div className="mup">
        <label className="btn heat" style={{ cursor: "pointer" }}>{making ? <><span className="spin" /> Uploading…</> : pic && m.kind === "own" ? "Upload a different picture" : "Upload a picture"}
          <input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={making} onChange={(e) => upload(e.target.files?.[0])} /></label>
        <p className="note" style={{ marginTop: 8 }}>A clear picture of your character on a plain background works best. We use it as the reference every time it appears in a video.</p></div>}
      {tab === "suggest" && <>
        <div className="row" style={{ flexWrap: "wrap", alignItems: "flex-end" }}>
          <label className="ofield" style={{ flex: 1, minWidth: 200 }}>Your website or a few words about your brand<input value={text} onChange={(e) => setText(e.target.value)} placeholder="fal.ai" /></label>
          <button type="button" className="btn heat" disabled={busy || !text.trim()} onClick={async () => {
            setBusy(true); setErr("");
            try { setSug(await api("/mascot/suggest", { text })); } catch (e) { setErr((e as Error).message); }
            setBusy(false);
          }}>{busy ? <><span className="spin" /> Reading…</> : "Suggest mascots"}</button>
        </div>
        {sug && <><p className="note" style={{ margin: "12px 0 8px" }}>{sug.summary}</p><div className="list">{sug.picks.map((p, i) => <div key={p.animal} className="sugg">
          <MascotArt className="pic" kind="animal" animal={p.animal} colors={b.colors} />
          <div><b>{ANIMAL_NAMES[p.animal]}{i === 0 && <> <span className="tag">Best match</span></>}</b><p className="note" style={{ margin: "4px 0 8px" }}>{p.why}</p>
            <button type="button" className={"btn" + (m.animal === p.animal && m.kind === "animal" ? " ghost" : "")} disabled={m.animal === p.animal && m.kind === "animal"} onClick={() => pickAnimal(p.animal)}>{m.animal === p.animal && m.kind === "animal" ? "Selected" : "Use this one"}</button></div>
        </div>)}</div></>}
      </>}
      {err && <p className="err" style={{ marginTop: 8 }}>{err}</p>}
      <div className="row" style={{ marginTop: 14, flexWrap: "wrap" }}>
        <button type="button" className="linkbtn" onClick={() => set({ mascot: { ...m, kind: "none" } })}>No mascot</button>
      </div>
    </div>
    <div className="mstage">
      {making && m.kind === "animal" ? <div className="mpic mwait"><span className="spin dark" /><span className="note">Making your mascot… about 30 seconds</span></div>
        : pic ? <img className="mpic" src={pic} alt={m.kind === "animal" ? ANIMAL_NAMES[m.animal] : "Your mascot"} />
        : <MascotArt className="mlive" kind={m.kind} animal={m.animal} colors={b.colors} />}
      <b>{m.kind === "animal" ? ANIMAL_NAMES[m.animal] : m.kind === "own" ? "Your own character" : "No mascot"}</b>
      {m.kind === "animal" && <button type="button" className={"btn" + (pic ? " ghost" : " heat")} disabled={making} onClick={create}>{pic ? "Try another" : "Create my mascot"}</button>}
      <span className="note">{m.kind === "none" ? "Your brand shows up in other ways." : m.kind === "own" ? (pic ? "This picture is used in your videos." : "Upload a picture of your character.")
        : pic ? "This is how it appears in your videos." : "Sketch only. Press Create to see the real one in your colors."}</span></div></div>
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
    <div className="blk" style={{ marginTop: 0 }}><h3>How much do you want to check?</h3>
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
    ["Posting", `${MODES.find((m) => m[0] === b.pmode)?.[1]} · ${b.perDay * b.days.length} videos a week`]];
}
export { usd };
