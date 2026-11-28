"use client";
import { useEffect, useState } from "react";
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
          <span className="demo-bar-label">{busy === "demo" ? <span className="spin" /> : "Admin demo"}</span>
        </button>
      </div>
    </form>
    </div>
  </div>;
}

// fal-style pixel field: squares get denser toward the right edge. Fixed seed, so it never shifts between renders.
function PixelField() {
  const cols = 44, rows = 12, cells: { x: number; y: number; c: string }[] = [];
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
    const t = x / cols;
    if (rand() < Math.pow(t, 2.2) * 0.85) cells.push({ x, y, c: ["#9ff3ff", "#3cc9dd", "#0f6f7f", "#e6fdff"][Math.floor(rand() * 4)] });
  }
  return <svg className="demo-bar-pixels" viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    {cells.map((p, i) => <rect key={i} x={p.x} y={p.y} width="1" height="1" fill={p.c} />)}
  </svg>;
}
