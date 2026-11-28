"use client";
import { useEffect, useRef, useState } from "react";
import { api, type Me } from "./lib";

// Videos the product actually made, served from public/showcase (kept out of git).
const REELS = [[1, 4, 7, 10], [2, 5, 8], [3, 6, 9]];
const ADMIN_DEMO = { email: "admin@trendstudio.app", password: "demo1234" };

export default function Login() {
  const [email, setEmail] = useState(""), [pw, setPw] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState<"" | "form" | "demo">("");
  useEffect(() => { fetch("/api/studio/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((m: Me | null) => { if (m) location.href = "/studio/home"; }); }, []);
  async function go(body: object, who: "form" | "demo") {
    setErr(""); setBusy(who);
    try { await api("/login", body); location.href = "/studio/home"; }
    catch (x) { setErr((x as Error).message); setBusy(""); }
  }
  return <div className="entry">
    <section className="reel-wall" aria-label="Videos made with ContentHub">
      <div className="reel-cols" aria-hidden="true">{REELS.map((col, c) =>
        <div key={c} className={"reel-col rc" + c}>{[...col, ...col].map((n, i) =>
          <video key={i} src={`/showcase/${n}.mp4`} poster={`/showcase/${n}.jpg`} autoPlay muted loop playsInline preload="metadata"
            onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />)}</div>)}</div>
      <div className="reel-copy">
        <div><h1>Today&apos;s trends, posted by tonight</h1>
          <p>Short videos for your brand, made from what is rising right now.</p></div>
      </div>
    </section>
    <div className="entry-side">
    <div className="aura" aria-hidden="true"><i className="glow ga" /><i className="glow gb" /><i className="aura-grain" /></div>
    <form className="entry-form" onSubmit={(e) => { e.preventDefault(); go({ email, password: pw }, "form"); }}>
      <h2 className="entry-mark"><img src="/contenthub-icon.svg" alt="" />ContentHub</h2>
      <label className="ofield">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
      <label className="ofield">Password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required autoComplete="current-password" /></label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn heat" disabled={!!busy}>{busy === "form" ? <span className="spin" /> : "Sign in"}</button>
      <div className="entry-demo">
        <button type="button" className="demo-bar" disabled={!!busy} onClick={() => go(ADMIN_DEMO, "demo")}>
          <PixelField />
          <span className="demo-bar-label">{busy === "demo" ? <span className="spin" /> : <>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="M6.376 18.91a6 6 0 0 1 11.249.003" /><circle cx="12" cy="11" r="4" /></svg>Admin</>}</span>
        </button>
      </div>
    </form>
    </div>
  </div>;
}

// fal-style pixel field: cells blink in and out, denser toward the right, and the pattern slowly drifts left.
function PixelField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    const S = 8, colors = ["#9ff3ff", "#3cc9dd", "#0f6f7f", "#e6fdff", "#1b8fa3"];
    let cols = 0, rows = 0, on: Float32Array = new Float32Array(0), tone: Uint8Array = new Uint8Array(0), raf = 0, last = 0, shift = 0;
    const size = () => {
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(r.width / S) + 1; rows = Math.ceil(r.height / S);
      on = new Float32Array(cols * rows); tone = new Uint8Array(cols * rows).map(() => Math.floor(Math.random() * colors.length));
    };
    const density = (x: number) => Math.pow(Math.max(0, x / cols), 2.2) * 0.5;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 90) return;
      last = t; shift += 0.35;
      if (shift >= 1) { shift = 0; for (let y = 0; y < rows; y++) { for (let x = 0; x < cols - 1; x++) { on[y * cols + x] = on[y * cols + x + 1]; tone[y * cols + x] = tone[y * cols + x + 1]; } on[y * cols + cols - 1] = Math.random() < density(cols - 1) ? 1 : 0; tone[y * cols + cols - 1] = Math.floor(Math.random() * colors.length); } }
      for (let i = 0; i < cols * rows; i++) {
        const x = i % cols, d = density(x);
        if (on[i] > 0) { if (Math.random() < 0.07) on[i] = 0; }
        else if (Math.random() < d * 0.15) { on[i] = 1; tone[i] = Math.floor(Math.random() * colors.length); }
      }
      const w = cv.clientWidth, h = cv.clientHeight; ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < cols * rows; i++) if (on[i] > 0) {
        const x = i % cols, y = (i / cols) | 0;
        ctx.fillStyle = colors[tone[i]];
        if (tone[i] === 3 && (x + y) % 5 === 0) { ctx.beginPath(); ctx.arc(x * S - shift * S + S / 2, y * S + S / 2, S / 2, 0, 7); ctx.fill(); }
        else ctx.fillRect(x * S - shift * S, y * S, S, S);
      }
    };
    size();
    for (let i = 0; i < cols * rows; i++) if (Math.random() < density(i % cols)) on[i] = 1;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) { last = -1e9; draw(0); cancelAnimationFrame(raf); } else raf = requestAnimationFrame(draw);
    addEventListener("resize", size);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); };
  }, []);
  return <canvas ref={ref} className="demo-bar-pixels" aria-hidden="true" />;
}
