"use client";
import { useEffect, useState } from "react";
import { api, type Me } from "./lib";

// Videos the product actually made, served from public/showcase (kept out of git).
const REELS = [[1, 4, 7, 10], [2, 5, 8], [3, 6, 9]];
const DEMO = { brand: "brand@fal.ai", admin: "admin@trendstudio.app", password: "demo1234" };

export default function Login() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState(""), [pw, setPw] = useState(""), [brand, setBrand] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState<"" | "form" | "demo">("");
  useEffect(() => { fetch("/api/studio/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((m: Me | null) => { if (m) location.href = "/studio/home"; }); }, []);
  async function go(path: string, body: object, who: "form" | "demo") {
    setErr(""); setBusy(who);
    try { await api(path, body); location.href = "/studio/home"; }
    catch (x) { setErr((x as Error).message); setBusy(""); }
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    go(mode === "in" ? "/login" : "/signup", mode === "in" ? { email, password: pw } : { email, password: pw, brand }, "form");
  }
  const swap = (m: "in" | "up") => { setMode(m); setErr(""); };
  return <div className="entry">
    <section className="reel-wall" aria-label="Videos made with ContentHub">
      <div className="reel-cols" aria-hidden="true">{REELS.map((col, c) =>
        <div key={c} className={"reel-col rc" + c}>{[...col, ...col].map((n, i) =>
          <video key={i} src={`/showcase/${n}.mp4`} poster={`/showcase/${n}.jpg`} autoPlay muted loop playsInline preload="metadata"
            onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />)}</div>)}</div>
      <div className="reel-copy">
        <div className="tsmark"><img src="/contenthub-icon.svg" alt="" />ContentHub</div>
        <div><h1>Today&apos;s trends, posted by tonight</h1>
          <p>Short videos for your brand, made from what is rising right now.</p></div>
      </div>
    </section>
    <div className="entry-side">
    <div className="aura" aria-hidden="true"><i className="glow ga" /><i className="glow gb" /><i className="glow gc" /><i className="aura-grain" /></div>
    <form className="entry-form" onSubmit={submit}>
      <h2>{mode === "in" ? "Sign in" : "Create your brand"}</h2>
      {mode === "up" && <label className="ofield">Brand name<input value={brand} onChange={(e) => setBrand(e.target.value)} required autoComplete="organization" /></label>}
      <label className="ofield">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
      <label className="ofield">Password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={mode === "up" ? 6 : 1} autoComplete={mode === "in" ? "current-password" : "new-password"} /></label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn heat" disabled={!!busy}>{busy === "form" ? <span className="spin" /> : mode === "in" ? "Sign in" : "Create account"}</button>
      <p className="entry-swap">{mode === "in"
        ? <>New here? <button type="button" onClick={() => swap("up")}>Create a brand account</button></>
        : <>Have an account? <button type="button" onClick={() => swap("in")}>Sign in</button></>}</p>
      {mode === "in" && <div className="entry-demo">
        <button type="button" className="btn ghost" disabled={!!busy} onClick={() => go("/login", { email: DEMO.brand, password: DEMO.password }, "demo")}>
          {busy === "demo" ? <span className="spin dark" /> : "Try the demo"}</button>
        <button type="button" className="entry-admin" disabled={!!busy} onClick={() => go("/login", { email: DEMO.admin, password: DEMO.password }, "demo")}>Admin demo</button>
      </div>}
    </form>
    </div>
  </div>;
}
