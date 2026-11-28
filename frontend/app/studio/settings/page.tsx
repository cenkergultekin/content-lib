"use client";
import { useEffect, useRef, useState } from "react";
import { api, type Brand, type Options } from "../lib";
import { STEPS, Section } from "../sections";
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
    if (loaded && ["mascot", "connect-instagram", "connect-tiktok"].includes(id)) document.getElementById(id)?.scrollIntoView();
  }, [loaded]);
  const set = (p: Partial<Brand>) => {
    if (!b) return;
    const next = { ...b, ...p }; setB(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => api("/brand", next).then(() => say("Saved")).catch((e) => say((e as Error).message)), 600);
  };
  return <Shell title="Settings" sub="Everything you chose at sign-up. Changes save as you go.">{() => !b || !opt ? <span className="spin dark" /> : <>
    <SocialAccounts say={say} />
    {STEPS.map(([k, name]) => <div key={k} id={k === "inside" ? "mascot" : undefined} className="card setsec"><h2 style={{ marginBottom: 12 }}>{name}</h2><Section k={k} b={b} set={set} opt={opt} /></div>)}
    {toast}
  </>}</Shell>;
}
