"use client";
import { useEffect, useState } from "react";
import { api, type Me } from "./lib";

export default function Login() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState(""), [pw, setPw] = useState(""), [brand, setBrand] = useState("");
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { fetch("/api/studio/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((m: Me | null) => { if (m) location.href = "/studio/home"; }); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      await api(mode === "in" ? "/login" : "/signup", mode === "in" ? { email, password: pw } : { email, password: pw, brand });
      location.href = "/studio/home";
    } catch (x) { setErr((x as Error).message); setBusy(false); }
  }
  return <div className="login2">
    <div className="art" style={{ background: "#121316", color: "#fff", padding: "clamp(24px,5vw,64px)", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 24 }}>
      <div className="tsmark" style={{ padding: 0 }}><img src="/contenthub-icon.svg" alt="" />ContentHub</div>
      <div><h1 style={{ fontSize: "clamp(30px,4vw,48px)", maxWidth: "14ch" }}>Turn today&apos;s trends into posts by tonight</h1>
        <p style={{ color: "#c7c9cf", maxWidth: "44ch", marginTop: 12 }}>Spot what&apos;s rising, pair it with a viral format, and get ready-to-post videos with your brand woven in.</p></div>
      <span style={{ color: "#8a8d95", fontSize: 13 }}>Made with fal</span>
    </div>
    <form onSubmit={submit} style={{ padding: "clamp(24px,5vw,64px)", display: "flex", flexDirection: "column", justifyContent: "center", gap: 14, maxWidth: 520, width: "100%", margin: "auto" }}>
      <div className="seg"><button type="button" className={mode === "in" ? "on" : ""} onClick={() => setMode("in")}>Sign in</button><button type="button" className={mode === "up" ? "on" : ""} onClick={() => setMode("up")}>New brand</button></div>
      <h2 style={{ fontSize: 28 }}>{mode === "in" ? "Welcome back" : "Create your brand account"}</h2>
      {mode === "up" && <label className="ofield">Brand name<input value={brand} onChange={(e) => setBrand(e.target.value)} required /></label>}
      <label className="ofield">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
      <label className="ofield">Password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={mode === "up" ? 6 : 1} autoComplete={mode === "in" ? "current-password" : "new-password"} /></label>
      {err && <p className="err">{err}</p>}
      <button className="btn heat" disabled={busy}>{busy ? <span className="spin" /> : mode === "in" ? "Sign in" : "Create account"}</button>
      {mode === "in" && <p className="guess">Demo accounts: <b>brand@fal.ai</b> (brand) and <b>admin@trendstudio.app</b> (admin), password <b>demo1234</b>.</p>}
    </form>
  </div>;
}
