"use client";
import { useEffect, useRef, useState } from "react";
import { api, type Brand, type Options } from "../lib";
import { STEPS, Section, InsideSec } from "../sections";
import { Shell, useToast } from "../ui";
import { SocialAccounts } from "../social";

const tabs = [["social", "Social"], ["brand", "Brand"], ["topics", "Topics"], ["formats", "Formats"], ["inside", "Style"], ["posting", "Posting"]] as const;
type Tab = typeof tabs[number][0];
function tabFor(hash: string): Tab {
  if (["social", "connect-instagram", "connect-tiktok"].includes(hash)) return "social";
  const id = hash.replace(/^settings-/, "");
  return tabs.some(([key]) => key === id) ? id as Tab : "social";
}
export default function Settings() {
  const [b, setB] = useState<Brand | null>(null), [opt, setOpt] = useState<Options | null>(null), [tab, setTab] = useState<Tab>("social");
  const [toast, say] = useToast();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const hash = location.hash.slice(1);
    if (hash === "mascot") { location.replace("/studio/mascot"); return; }
    setTab(tabFor(hash));
    api<{ brand: Brand }>("/brand").then((r) => setB(r.brand)).catch((e) => say((e as Error).message));
    api<Options>("/options").then(setOpt).catch((e) => say((e as Error).message));
  }, []);
  const set = (p: Partial<Brand>) => {
    if (!b) return;
    const next = { ...b, ...p }; setB(next); clearTimeout(timer.current);
    timer.current = setTimeout(() => api("/brand", next).then(() => say("Saved")).catch((e) => say((e as Error).message)), 600);
  };
  const section = STEPS.find(([k]) => k === tab);
  return <Shell title="Settings">{() => !b || !opt ? <span className="spin dark" /> : <div className="settings-page">
    <nav className="settings-nav" aria-label="Settings sections">{tabs.map(([key, name]) => <button key={key} type="button" className={tab === key ? "on" : ""} aria-pressed={tab === key} onClick={() => { setTab(key); history.replaceState(null, "", key === "social" ? "#social" : `#settings-${key}`); }}>{name}</button>)}</nav>
    {tab === "social" ? <SocialAccounts say={say} /> : section && <section className="card setsec settings-content"><h2>{section[1]}</h2>{tab === "inside" ? <InsideSec b={b} set={set} opt={opt} part="styles" /> : <Section k={tab} b={b} set={set} opt={opt} />}</section>}
    {toast}
  </div>}</Shell>;
}
