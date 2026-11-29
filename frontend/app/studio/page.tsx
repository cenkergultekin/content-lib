"use client";
import { useEffect, useState } from "react";
import { api, type Me } from "./lib";
import { PixelField } from "./ui";

// Videos the product actually made, served by the backend from medya/showcase (kept out of git).
const REELS = [[1, 4, 7, 10], [2, 5, 8], [3, 6, 9]];
// The fal button opens the fal brand account and walks through setup step by step.
const FAL_DEMO = { email: "brand@fal.ai", password: "demo1234" };

export default function Login() {
  const [email, setEmail] = useState(""), [pw, setPw] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState<"" | "form" | "demo">("");
  useEffect(() => { fetch("/api/studio/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((m: Me | null) => { if (m) location.href = "/studio/home"; }); }, []);
  async function go(body: object, who: "form" | "demo", to = "/studio/home") {
    setErr(""); setBusy(who);
    try { await api("/login", body); location.href = to; }
    catch (x) { setErr((x as Error).message); setBusy(""); }
  }
  return <div className="entry">
    <section className="reel-wall" aria-label="Videos made with ContentHub">
      <div className="reel-cols" aria-hidden="true">{REELS.map((col, c) =>
        <div key={c} className={"reel-col rc" + c}>{[...col, ...col].map((n, i) =>
          <video key={i} src={`/api/studio/showcase/${n}.mp4`} poster={`/api/studio/showcase/${n}.jpg`} autoPlay muted loop playsInline preload="metadata"
            onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />)}</div>)}</div>
      <div className="reel-copy">
        <div className="entry-mark reel-mark"><img src="/contenthub-icon.svg" alt="" />ContentHub</div>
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
        <button type="button" className="demo-bar" disabled={!!busy} onClick={() => go(FAL_DEMO, "demo", "/studio/setup")}>
          <PixelField />
          <span className="demo-bar-label">{busy === "demo" ? <span className="spin" /> : "fal"}</span>
        </button>
      </div>
    </form>
    </div>
  </div>;
}
