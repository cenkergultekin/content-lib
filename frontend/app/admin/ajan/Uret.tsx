"use client";

import { useEffect, useState } from "react";
import { turAdi } from "@/lib/turAdi";

type Ornek = { id: string; views: string };
type Mode = "safe" | "medium" | "full";
type Job = {
  id: string; phase: string; error?: string; frames?: (string | null)[]; video?: string;
  plan?: { shots: { n: number; action: string; dialogue?: { speaker: string; line: string }[]; caption?: string }[] };
};

const modes: { id: Mode; label: string }[] = [
  { id: "safe", label: "Safe" }, { id: "medium", label: "Medium" }, { id: "full", label: "Full" },
];
const status: Record<string, string> = {
  planning: "Senaryo yazılıyor", research: "Araştırılıyor", preview: "Storyboard üretiliyor", review: "Onay bekliyor",
  rendering: "Video üretiliyor", rejected: "Reddedildi", skipped: "Konu üretime alınmadı",
};
const running = (phase?: string) => ["planning", "research", "preview", "rendering"].includes(phase ?? "");

export default function Uret({ turler }: { turler: { id: string; ornekler: Ornek[] }[] }) {
  const [tur, setTur] = useState<string>();
  const [mode, setMode] = useState<Mode>("medium");
  const [job, setJob] = useState<Job>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const secili = turler.find((t) => t.id === tur);

  useEffect(() => {
    if (!job?.id || !running(job.phase)) return;
    const timer = setTimeout(async () => {
      const r = await fetch(`/api/ajan?id=${job.id}`, { cache: "no-store" }).catch(() => null);
      if (r?.ok) setJob(await r.json()); else setJob({ ...job });
    }, 2500);
    return () => clearTimeout(timer);
  }, [job]);

  async function post(url: string, body: object) {
    setBusy(true);
    setError("");
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.hata);
      setJob(j);
    } catch (e) { setError(e instanceof Error ? e.message : "İstek tamamlanamadı."); }
    finally { setBusy(false); }
  }

  function sec(id: string) {
    setTur(id);
    setJob(undefined);
    setError("");
  }

  const kareSayisi = job?.plan?.shots.length ?? 4;
  const kareler = job?.frames?.length ? job.frames : Array.from({ length: kareSayisi }, () => null);
  const gridVar = job && (job.phase !== "planning" && job.phase !== "research" ? job.phase !== "plan" : true) && job.phase !== "failed" && job.phase !== "skipped";

  return <div className="uret">
    <ul className="uret-turler">
      {turler.map((t) => <li key={t.id}>
        <button type="button" aria-pressed={t.id === tur} onClick={() => sec(t.id)}>{turAdi(t.id)}</button>
      </li>)}
    </ul>

    {secili && <section className="uret-secim">
      {secili.ornekler.length > 0 && <div className="uret-ornekler">
        {secili.ornekler.map((o) => <video key={o.id} src={`/api/video/${o.id}#t=1`} muted loop playsInline preload="metadata"
          onMouseEnter={(e) => e.currentTarget.play().catch(() => {})} onMouseLeave={(e) => e.currentTarget.pause()} />)}
      </div>}
      <div className="uret-eylem">
        <div className="uret-mod" role="radiogroup" aria-label="Erişim">
          {modes.map((m) => <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)}>{m.label}</button>)}
        </div>
        <button type="button" className="uret-generate" disabled={busy || running(job?.phase)}
          onClick={() => void post("/api/ajan", { tur, mode })}>Generate</button>
      </div>
    </section>}

    {error && <p role="alert">{error}</p>}
    {job && <section className="uret-is">
      {status[job.phase] && <p className="uret-durum" data-suruyor={running(job.phase) || undefined}>{status[job.phase]}</p>}
      {job.error && <p role="alert">{job.error}</p>}
      {job.phase === "plan" && job.plan && <ul className="uret-plan">{job.plan.shots.map((s) =>
        <li key={s.n}>{s.action}{s.dialogue?.map((d, i) => <q key={i}>{d.speaker}: {d.line}</q>)}</li>)}</ul>}
      {gridVar && <div className="uret-grid">
        {kareler.map((src, i) => src
          ? <img key={i} src={src} alt={`Sahne ${i + 1}`} />
          : <div key={i} className="uret-bos" aria-label="Üretiliyor" />)}
      </div>}
      {job.phase === "review" && <div className="uret-onay">
        <button type="button" disabled={busy} onClick={() => void post(`/api/ajan?id=${job.id}`, {})}>Approve</button>
        <button type="button" disabled={busy} onClick={() => void post(`/api/ajan?id=${job.id}`, { action: "reject" })}>Reject</button>
      </div>}
      {job.phase === "rendering" && <div className="uret-video uret-bos" aria-label="Video üretiliyor" />}
      {job.video && <video className="uret-video" src={job.video} controls autoPlay playsInline />}
    </section>}
  </div>;
}
