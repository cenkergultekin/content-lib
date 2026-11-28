"use client";

import { useEffect, useState, type CSSProperties, type FormEvent } from "react";

type Access = "safe" | "medium" | "full";
type Options = { omni: boolean; multipart: boolean; omniAvailable: boolean; fluxAvailable: boolean; maxParts: number; seconds: number };
type Shot = { n: number; duration_s: number; action: string; caption?: string; dialogue?: { speaker: string; line: string }[] };
type TextCall = { stage: "dna" | "research" | "plan"; model: string; input?: number; output?: number; reportedUsd?: number; estimatedUsd?: number; searches?: number };
type Job = {
  id: string; phase: string; mode: Access; error?: string; reason?: string;
  research?: { status: "match" | "no_match"; fact?: string; sources: { url: string; title: string }[] };
  renderRoutes?: string[];
  textCalls?: TextCall[];
  storyboard?: string; video?: string; package?: string;
  plan?: {
    idea: { title: string; logline: string; story?: string };
    route: { video_model: string; image_model: string };
    media_cost?: { character_usd: number; storyboard_usd: number; video_usd: number; billed_video_seconds: number };
    shots: Shot[];
  };
};

const phaseText: Record<string, string> = {
  research: "Konu kaynaklarda araştırılıyor",
  planning: "Hikâye planlanıyor",
  preview: "Karakterler ve storyboard hazırlanıyor",
  review: "Video onayı bekleniyor",
  rendering: "Video üretiliyor",
  skipped: "Konu üretime alınmadı",
};
const progressing = (phase?: string) => ["research", "planning", "preview", "rendering"].includes(phase ?? "");
const stageName = { dna: "Referans çözümleme", research: "Web araştırması", plan: "Senaryo ve promptlar" };
const dollars = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "USD", maximumFractionDigits: 4 });

export default function Ajan({ tur, referans, renk, ilkKonu }: { tur: string; referans?: string; renk: string; ilkKonu?: string }) {
  const [open, setOpen] = useState(Boolean(ilkKonu));
  const [options, setOptions] = useState<Options>();
  const [mode, setMode] = useState<Access>("safe");
  const [model, setModel] = useState("template");
  const [audio, setAudio] = useState("auto");
  const [parts, setParts] = useState(1);
  const [job, setJob] = useState<Job>();
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const key = ["ajan", tur, referans, ilkKonu].filter(Boolean).join(":");

  useEffect(() => {
    const id = sessionStorage.getItem(key);
    if (!id) return;
    setOpen(true);
    const controller = new AbortController();
    fetch("/api/ajan?id=" + encodeURIComponent(id), { signal: controller.signal })
      .then(async (response) => { if (response.ok) setJob(await response.json()); }).catch(() => {});
    return () => controller.abort();
  }, [key]);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    fetch("/api/ajan?tur=" + encodeURIComponent(tur), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Bu tarzın model bilgisi alınamadı.");
        setOptions(await response.json());
      }).catch((error) => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [open, tur]);

  const id = job?.id;
  const phase = job?.phase;
  useEffect(() => {
    if (!id || !progressing(phase)) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const response = await fetch("/api/ajan?id=" + id, { signal: controller.signal });
        if (response.ok) setJob(await response.json());
      } catch { /* Anlık bağlantı hatasında sonraki kontrol çalışır. */ }
      if (!controller.signal.aborted) timer = setTimeout(poll, 2500);
    }
    timer = setTimeout(poll, 2500);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [id, phase]);

  async function send(url: string, input: object) {
    setSending(true);
    setError("");
    try {
      const response = await fetch(url, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.hata);
      setJob(result);
      sessionStorage.setItem(key, result.id);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Ajan isteği tamamlanamadı.");
    } finally { setSending(false); }
  }

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const lines = String(fields.get("replikler") ?? "").split(/\r?\n/).filter((line) => line.trim()).map((line) => {
      const cut = line.indexOf(":");
      return cut < 0 ? { speaker: "", line } : { speaker: line.slice(0, cut), line: line.slice(cut + 1) };
    });
    if (lines.some(({ speaker, line }) => !speaker.trim() || !line.trim())) {
      setError("Her satırı Karakter: Replik biçiminde yaz.");
      return;
    }
    void send("/api/ajan", { tur, reference: referans, topic: fields.get("konu"), direction: fields.get("tarif"), mode, model, audio, parts, lines, research: fields.has("arastir") });
  }

  const omni = model === "omni" || (model === "template" && options?.omni);
  const maximum = (model !== "template" || options?.multipart) ? options?.maxParts ?? 1 : 1;
  return (
    <div className="ajan" style={{ "--ajan-renk": renk } as CSSProperties}>
      <button className="eylem" style={{ background: renk }} type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {referans ? "Bu örnekle üret" : "Ajanla üret"}
      </button>
      {open && <>
        <form onSubmit={start}>
          <label>Konu<input name="konu" defaultValue={ilkKonu} maxLength={2000} /></label>
          <label>Hikâye ve tarz<textarea name="tarif" rows={3} maxLength={4000} /></label>
          <label className="ajan-arastir"><input name="arastir" type="checkbox" defaultChecked={Boolean(ilkKonu)} />Konuyu web’de araştır</label>
          <div className="ajan-secimler">
            <label>Erişim<select value={mode} onChange={(e) => setMode(e.target.value as Access)}>
              <option value="safe">Safe · Yalnız plan</option>
              <option value="medium">Medium · Storyboard ve onay</option>
              <option value="full">Full Access · Videoya kadar</option>
            </select></label>
            <label>Model<select value={model} onChange={(e) => {
              setModel(e.target.value);
              if ((e.target.value === "flux" || (e.target.value === "template" && !options?.omni)) && audio === "dialogue") setAudio("auto");
              if (e.target.value === "template" && !options?.multipart) setParts(1);
            }}>
              <option value="template">Tarzın modeli</option>
              {!options?.omni && options?.omniAvailable && <option value="omni">Gemini Omni 1.2</option>}
              {options?.fluxAvailable && <option value="flux">FLUX 3 Max</option>}
            </select></label>
            <label>Anlatım<select value={audio} onChange={(e) => setAudio(e.target.value)}>
              <option value="auto">Otomatik</option>
              {omni && <option value="dialogue">Diyalog</option>}
              <option value="captions">Altyazı</option>
              <option value="silent">Sessiz</option>
            </select></label>
            {maximum > 1 && <label>Klip sayısı<select value={parts} onChange={(e) => setParts(Number(e.target.value))}>
              {Array.from({ length: maximum }, (_, i) => <option key={i} value={i + 1}>{i + 1} · {(i + 1) * (options?.seconds ?? 0)} sn</option>)}
            </select></label>}
          </div>
          {audio === "dialogue" && <label>Replikler<textarea name="replikler" rows={3} maxLength={5500} placeholder="Karakter: Replik" /></label>}
          <button type="submit" className="eylem" style={{ background: renk }} disabled={sending || progressing(phase) || !options}>
            {mode === "safe" ? "Planla" : mode === "medium" ? "Storyboard hazırla" : "Videoyu üret"}
          </button>
        </form>

        {error && <p role="alert">{error}</p>}
        {job && <article className="storyboard">
          {phaseText[job.phase] && <p role="status">{phaseText[job.phase]}</p>}
          {job.error && <p role="alert">{job.error}</p>}
          {job.phase === "skipped" && job.reason && <p>{job.reason}</p>}
          {job.research && <div>
            <p>{job.research.fact ?? "Kaynaklarda bu temaya doğrudan uyan olay bulunamadı. Hikâye kurmaca."}</p>
            {job.research.sources.length > 0 && <ul>{job.research.sources.map(({ url, title }) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{title}</a></li>)}</ul>}
          </div>}
          {job.plan && <>
            <h2>{job.plan.idea.title}</h2>
            <p>{job.plan.idea.story || job.plan.idea.logline}</p>
            <p className="sb-kunye">{job.plan.route.video_model}</p>
            <details open={job.phase === "plan"}>
              <summary>Çekim planı</summary>
              <ol>{job.plan.shots.map((shot) => <li key={shot.n}>
                {shot.action} <small>· {shot.duration_s} sn</small>
                {shot.dialogue?.map((line, i) => <div key={i}>{line.speaker}: {line.line}</div>)}
                {shot.caption && <div>{shot.caption}</div>}
              </li>)}</ol>
            </details>
          </>}
          {(job.textCalls?.length || job.plan?.media_cost) ? <details>
            <summary>Maliyet</summary>
            <ul className="ajan-maliyet">
              {job.textCalls?.map((call, i) => <li key={i}>
                {stageName[call.stage]} · {call.model}
                {call.input !== undefined && call.output !== undefined && <> · {call.input} giriş / {call.output} çıkış tokenı</>}
                {call.searches !== undefined && <> · {call.searches} arama</>}
                {" · "}{call.reportedUsd !== undefined ? dollars.format(call.reportedUsd) + " sağlayıcı bildirimi" :
                  call.estimatedUsd !== undefined ? dollars.format(call.estimatedUsd) + " tahmin" : "tutar bildirilmedi"}
              </li>)}
              {job.plan?.media_cost && <>
                <li>Karakterler · {job.plan.route.image_model} · {dollars.format(job.plan.media_cost.character_usd)} tahmin</li>
                <li>Storyboard · {job.plan.route.image_model} · {dollars.format(job.plan.media_cost.storyboard_usd)} tahmin</li>
                <li>Video · {job.plan.route.video_model} · {job.plan.media_cost.billed_video_seconds} sn · {dollars.format(job.plan.media_cost.video_usd)} tahmin</li>
              </>}
            </ul>
          </details> : null}
          {job.storyboard && <a href={job.storyboard} target="_blank" rel="noreferrer"><img className="ajan-kareler" src={job.storyboard} alt="Storyboard kareleri" /></a>}
          {job.phase === "review" && <button className="eylem" style={{ background: renk }} type="button" disabled={sending} onClick={() => void send("/api/ajan?id=" + job.id, {})}>Onayla ve üret</button>}
          {job.renderRoutes?.length ? <p className="sb-kunye">Üretimde kullanılan model · {[...new Set(job.renderRoutes)].join(" + ")}</p> : null}
          {job.video && <video className="ajan-video" controls playsInline src={job.video} />}
          {job.package && <a href={job.package} download>Planı indir</a>}
        </article>}
      </>}
    </div>
  );
}
