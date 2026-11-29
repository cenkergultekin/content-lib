"use client";
import { useEffect, useRef, useState } from "react";
import { api, type Brand, type Options } from "../lib";
import { STEPS, Section, InsideSec } from "../sections";
import { Shell, useToast } from "../ui";
import { SocialAccounts } from "../social";

export default function Settings() {
  const [b, setB] = useState<Brand | null>(null), [opt, setOpt] = useState<Options | null>(null);
  const [toast, say] = useToast();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { api<{ brand: Brand }>("/brand").then((r) => setB(r.brand)); api<Options>("/options").then(setOpt); }, []);
  const loaded = Boolean(b && opt);
  useEffect(() => {
    const id = location.hash.slice(1);
    if (id === "mascot") { location.replace("/studio/mascot"); return; }
    if (loaded && ["connect-instagram", "connect-tiktok"].includes(id)) document.getElementById(id)?.scrollIntoView();
  }, [loaded]);
  const set = (p: Partial<Brand>) => {
    if (!b) return;
    const next = { ...b, ...p }; setB(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => api("/brand", next).then(() => say("Saved")).catch((e) => say((e as Error).message)), 600);
  };
  return <Shell title="Settings">{() => !b || !opt ? <span className="spin dark" /> : <>
    <nav className="settings-nav" aria-label="Settings sections"><a href="#social">Social</a>{STEPS.map(([k, name]) => <a key={k} href={`#settings-${k}`}>{name}</a>)}</nav>
    <SocialAccounts say={say} />
    {STEPS.map(([k, name]) => <section key={k} id={`settings-${k}`} className="card setsec"><h2 style={{ marginBottom: 12 }}>{name}</h2>{k === "inside" ? <InsideSec b={b} set={set} opt={opt} part="styles" /> : <Section k={k} b={b} set={set} opt={opt} />}</section>)}
    {toast}
  </>}</Shell>;
}
