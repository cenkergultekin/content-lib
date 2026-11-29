"use client";
import { useEffect, useRef, useState } from "react";
import { api, type Brand, type Me, type Options } from "../lib";
import { SETUP_STEPS as STEPS, SetupStep, ready } from "./steps";

const Arrow = ({ back }: { back?: boolean }) =>
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={back ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></svg>;

export default function Setup() {
  const [b, setB] = useState<Brand | null>(null), [opt, setOpt] = useState<Options | null>(null);
  const [step, setStep] = useState(0), [reach, setReach] = useState(0), [err, setErr] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    api<Me>("/me").then((m) => { if (m.user.role !== "brand") location.href = "/studio/home"; else setB(m.brand && { ...m.brand,
      // Demo defaults: the fal brand works in generative media; everyone here came from the hackathon unless they say otherwise.
      field: m.brand.field || (m.brand.name.trim().toLowerCase() === "fal" ? "Generative media" : undefined),
      heard: m.brand.heard || "Hackathon" }); });
    api<Options>("/options").then(setOpt);
  }, []);
  if (!b || !opt) return <div className="empty" style={{ margin: 40 }}><span className="spin dark" /> Loading…</div>;
  const set = (p: Partial<Brand>) => {
    const next = { ...b, ...p }; setB(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => api("/brand", next).catch((e) => setErr((e as Error).message)), 500);
  };
  const [k, , title] = STEPS[step];
  const ok = ready(k, b), last = step === STEPS.length - 1;
  const go = (i: number) => { setStep(i); setReach((r) => Math.max(r, i)); scrollTo(0, 0); };
  async function next() {
    if (!ok) return;
    if (!last) { go(step + 1); return; }
    clearTimeout(timer.current);
    try { await api("/brand", { ...b, setupDone: true }); location.href = "/studio/home"; } catch (e) { setErr((e as Error).message); }
  }
  return <div className="onb onb2">
    <div className="aura onb-aura" aria-hidden="true"><i className="glow ga" /><i className="aura-grain" /></div>
    <nav className="srail" aria-label="Setup steps"><div className="tsmark"><img src="/contenthub-icon.svg" alt="" />ContentHub</div>
      <div className="srail-brand">{b.logo ? <img src={b.logo} alt="" /> : <span>{(b.name || "?").slice(0, 1)}</span>}<b>{b.name || "Your brand"}</b></div>
      {STEPS.map((s, i) => {
        const open = i <= reach;
        const state = i === step ? "cur" : i < reach || i < step ? "done" : open ? "" : "locked";
        return <button key={s[0]} className={state} disabled={!open} aria-current={i === step ? "step" : undefined} onClick={() => go(i)}>
          <i>{state === "done" && <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}</i>{s[1]}</button>;
      })}</nav>
    <div className={"obody step-" + k}>
      <div className="steps-bar" aria-hidden="true">{STEPS.map((s, i) => <i key={s[0]} className={i < step ? "done" : i === step ? "cur" : ""} />)}</div>
      <h1>{title}</h1>
      <SetupStep k={k} b={b} set={set} opt={opt} />
      {err && <p className="err" style={{ marginTop: 12 }}>{err}</p>}
      <div className="obar">
      <span className="obar-back">{step > 0 && <button className="arrow-btn" aria-label="Previous step" onClick={() => go(step - 1)}><Arrow back /></button>}</span>
      {last
        ? <button className="btn heat" disabled={!ok} onClick={next}>Start making videos</button>
        : <button className="arrow-btn next" aria-label="Next step" disabled={!ok} onClick={next}><Arrow /></button>}
      </div>
    </div>
  </div>;
}
