"use client";
import { useEffect, useRef, useState } from "react";
import { api, type Brand, type Me, type Options } from "../lib";
import { STEPS, Section } from "../sections";
import { PlanCard } from "./plan";
import { useToast } from "../ui";

export default function Setup() {
  const [b, setB] = useState<Brand | null>(null), [opt, setOpt] = useState<Options | null>(null);
  const [step, setStep] = useState(0), [err, setErr] = useState("");
  const [toast, say] = useToast();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    api<Me>("/me").then((m) => { if (m.user.role !== "brand") location.href = "/studio/home"; else setB(m.brand); });
    api<Options>("/options").then(setOpt);
  }, []);
  if (!b || !opt) return <div className="empty" style={{ margin: 40 }}><span className="spin dark" /> Loading…</div>;
  const set = (p: Partial<Brand>) => {
    const next = { ...b, ...p }; setB(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => api("/brand", next).catch((e) => setErr((e as Error).message)), 500);
  };
  const [k, , title, lead] = STEPS[step];
  const go = (i: number) => { setStep(i); scrollTo(0, 0); };
  async function next() {
    if (step === 1 && !b!.cats.length && !b!.fallback) { say("Pick at least one topic, or turn on classic stories"); return; }
    if (step < STEPS.length - 1) { setStep(step + 1); scrollTo(0, 0); return; }
    clearTimeout(timer.current);
    try { await api("/brand", { ...b, setupDone: true }); location.href = "/studio/home"; } catch (e) { setErr((e as Error).message); }
  }
  return <div className="onb">
    <div className="aura onb-aura" aria-hidden="true"><i className="glow ga" /><i className="aura-grain" /></div>
    <nav className="srail" aria-label="Setup steps"><div className="tsmark"><img src="/contenthub-icon.svg" alt="" />ContentHub</div>
      {STEPS.map((s, i) => <button key={s[0]} className={i === step ? "cur" : i < step ? "done" : ""} onClick={() => setStep(i)}><i />{s[1]}</button>)}</nav>
    <div className="obody"><div className="prog"><i style={{ width: ((step + 1) / STEPS.length) * 100 + "%" }} /></div>
      <PlanCard mobile b={b} opt={opt} step={step} go={go} />
      <h1>{title}</h1><p className="lead">{lead}</p>
      <Section k={k} b={b} set={set} opt={opt} />
      {err && <p className="err" style={{ marginTop: 12 }}>{err}</p>}</div>
    <PlanCard b={b} opt={opt} step={step} go={go} />
    <div className="obar"><button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button><button className="btn heat" onClick={next}>{step === STEPS.length - 1 ? "Start making videos" : "Next"}</button></div>
    {toast}
  </div>;
}
