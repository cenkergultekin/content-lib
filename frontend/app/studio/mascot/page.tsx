"use client";
import { useEffect, useRef, useState } from "react";
import { api, type Brand, type Options } from "../lib";
import { InsideSec } from "../sections";
import { Shell, useToast } from "../ui";

export default function MascotPage() {
  const [brand, setBrand] = useState<Brand | null>(null), [options, setOptions] = useState<Options | null>(null);
  const [toast, say] = useToast();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { api<{ brand: Brand }>("/brand").then((r) => setBrand(r.brand)).catch((e) => say((e as Error).message)); api<Options>("/options").then(setOptions).catch((e) => say((e as Error).message)); }, []);
  const set = (patch: Partial<Brand>) => {
    if (!brand) return;
    const next = { ...brand, ...patch }; setBrand(next); clearTimeout(timer.current);
    timer.current = setTimeout(() => api("/brand", next).then(() => say("Saved")).catch((e) => say((e as Error).message)), 600);
  };
  return <Shell title="Mascot">{() => !brand || !options ? <span className="spin dark" /> : <div className="mascot-page"><InsideSec b={brand} set={set} opt={options} part="mascot" />{toast}</div>}</Shell>;
}
