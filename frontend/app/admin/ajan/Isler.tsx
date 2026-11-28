"use client";

import { useEffect, useState } from "react";
import { turAdi } from "@/lib/turAdi";

type Step = { key: string; done: boolean; count?: string; switched?: string[] };
type Job = {
  id: string; tur: string; phase: string; mode: string; error?: string; created?: string; retryOf?: string; active: boolean;
  steps: Step[]; storyboard?: string; video?: string; renderRoutes?: string[];
  plan?: { idea: { title: string; logline: string }; route: { video_model: string } };
};

const stepName: Record<string, string> = {
  dna: "Video DNA", research: "Araştırma", plan: "Senaryo", character: "Karakter sheet", storyboard: "Storyboard", video: "Video",
};
const short = (model?: string) => model?.split("/").slice(0, 2).join(" ").replace(/-/g, " ");

export default function Isler() {
  const [jobs, setJobs] = useState<Job[]>();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();
    async function poll() {
      try {
        const response = await fetch("/api/ajan?liste=1", { signal: controller.signal, cache: "no-store" });
        if (response.ok) setJobs(await response.json());
      } catch { /* sonraki kontrol */ }
      if (!controller.signal.aborted) timer = setTimeout(poll, 3000);
    }
    void poll();
    return () => { clearTimeout(timer); controller.abort(); };
  }, []);

  if (!jobs) return null;
  return <div className="isler">
    {jobs.map((job) => {
      const current = job.steps.find((s) => !s.done);
      const failed = job.phase === "failed";
      return <section key={job.id} className="is" data-durum={failed ? "hata" : job.phase === "done" ? "bitti" : "suruyor"}>
        <h2>{turAdi(job.tur)}{job.retryOf ? <small className="is-tur"> tekrar</small> : null}</h2>
        <ul className="is-adimlar">
          {job.steps.map((step) => <li key={step.key} data-adim={step.done ? "bitti" : step === current && !failed ? "suruyor" : failed && step === current ? "hata" : "bekliyor"}>
            {stepName[step.key]}{step.count && !step.done && step === current ? ` ${step.count}` : ""}
          </li>)}
        </ul>
        {job.error && <p role="alert">{job.error}</p>}
        {job.steps.find((s) => s.key === "video")?.switched?.map((line) => <p key={line} className="is-gecis">{line}</p>)}
        <div className="is-medya">
          {job.storyboard && <a href={job.storyboard} target="_blank" rel="noreferrer"><img src={job.storyboard} alt="Storyboard" /></a>}
          {job.video && <video controls playsInline preload="metadata" src={job.video} />}
        </div>
        {job.plan && <p className="is-model">{short(job.renderRoutes?.[0] ?? job.plan.route.video_model)}</p>}
      </section>;
    })}
  </div>;
}
