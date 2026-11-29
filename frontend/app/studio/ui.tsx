"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { api, type Me, type Topic } from "./lib";

// ---- shell: left rail, title, test-mode bar --------------------------------------------------
const BRAND_NAV = [
  ["/studio/home", "Videos"],
  ["/studio/ideas", "Ideas"],
  ["/studio/trends", "Trends"],
  ["/studio/settings#mascot", "Mascot"],
  ["/studio/settings", "Settings"],
];
// The board, production and publishing views all belong to the Videos item.
const VIDEO_PATHS = ["/studio/home", "/studio/videos", "/studio/queue"];
const ADMIN_NAV = [["/studio/home", "Overview"], ["/studio/trends", "Trend radar"], ["/studio/ideas", "Ideas"], ["/studio/videos", "Videos"], ["/studio/queue", "Posting queue"], ["/studio/brands", "Brands"]];

// Icons from Lucide, ISC license: https://lucide.dev/license
const navIcons: Record<string, React.ReactNode> = {
  "/studio/home": <><rect width="7" height="9" x="3" y="3" rx="1.5" /><rect width="7" height="5" x="14" y="3" rx="1.5" /><rect width="7" height="9" x="14" y="12" rx="1.5" /><rect width="7" height="5" x="3" y="16" rx="1.5" /></>,
  "/studio/settings#mascot": <><circle cx="5.5" cy="9.5" r="1.5" /><circle cx="9" cy="5.5" r="1.5" /><circle cx="15" cy="5.5" r="1.5" /><circle cx="18.5" cy="9.5" r="1.5" /><path d="M8.5 14c1-1.4 2-2 3.5-2s2.5.6 3.5 2l1.7 2.4c1.4 2-.5 4.4-2.8 3.6l-1.2-.4a4 4 0 0 0-2.4 0l-1.2.4c-2.3.8-4.2-1.6-2.8-3.6z" /></>,
  "/studio/trends": <><path d="M12 16v5" /><path d="M16 14.639V21" /><path d="M20 10.656V21" /><path d="m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15" /><path d="M4 18.463V21" /><path d="M8 14.656V21" /></>,
  "/studio/ideas": <><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" /><path d="M9 18h6" /><path d="M10 22h4" /></>,
  "/studio/videos": <><path d="m12.296 3.464 3.02 3.956" /><path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z" /><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="m6.18 5.276 3.1 3.899" /></>,
  "/studio/settings": <><path d="M14 17H5" /><path d="M19 7h-9" /><circle cx="17" cy="17" r="3" /><circle cx="7" cy="7" r="3" /></>,
};
function NavIcon({ href }: { href: string }) {
  const icon = navIcons[href];
  return icon ? <svg className="nav-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icon}</svg> : null;
}

export function useMe() {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => { api<Me>("/me").then(setMe).catch(() => {}); }, []);
  return [me, setMe] as const;
}

const StudioContext = createContext<Me | null>(null);

export function StudioFrame({ children }: { children: React.ReactNode }) {
  const [me] = useMe();
  const [test, setTest] = useState(false);
  const path = usePathname();
  const router = useRouter();
  const standalone = path === "/studio" || path === "/studio/setup";
  useEffect(() => { api<{ testMode: boolean }>("/status").then(s => setTest(s.testMode)).catch(() => {}); }, []);
  useEffect(() => {
    if (me?.user.role === "brand" && me.brand && !me.brand.setupDone && path !== "/studio/setup") router.replace("/studio/setup");
  }, [me, path, router]);
  if (standalone) return <>{children}</>;
  if (!me) return <div className="app-loading" role="status" aria-label="Loading"><span className="spin dark" /></div>;
  const nav = me.user.role === "admin" ? ADMIN_NAV : BRAND_NAV;
  return <StudioContext.Provider value={me}>
    {test && <div className="testbar">Test mode: no AI or fal calls, scripts and videos are placeholders. Nothing is spent.</div>}
    <div className={me.user.role === "brand" ? "app warm" : "app"}>
      {me.user.role === "brand" && <div className="aura app-aura" aria-hidden="true"><i className="glow ga" /><i className="aura-grain" /></div>}
      <nav className={me.user.role === "brand" ? "rail brand-rail" : "rail"} aria-label="Screens">
        <div className="tsmark"><img src="/contenthub-icon.svg" alt="ContentHub" /><span>ContentHub</span></div>
        {nav.map(([href, label]) => {
          const active = path === href || (me.user.role === "brand" && href === "/studio/home" && VIDEO_PATHS.includes(path));
          return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={active ? "on" : ""}>
            {me.user.role === "brand" && <NavIcon href={href} />}<span>{label}</span>
          </Link>;
        })}
        <div className="who">
          {me.user.role === "brand"
            ? <span className="avatar" title={`${me.brand?.name ?? "Brand"}, ${me.user.email}`}>{me.brand?.logo ? <img src={me.brand.logo} alt="" /> : (me.brand?.name ?? "B").slice(0, 1).toUpperCase()}</span>
            : <><span><b>Admin</b></span><span>{me.user.email}</span></>}
          <button aria-label="Sign out" title="Sign out" onClick={async () => { await api("/logout", {}); location.href = "/studio"; }}>
            {me.user.role === "brand"
              ? <svg className="nav-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /></svg>
              : "Sign out"}
          </button>
        </div>
      </nav>
      {children}
    </div>
  </StudioContext.Provider>;
}

export function Shell({ title, sub, actions, children }: { title?: string | ((me: Me) => string); sub?: string; actions?: React.ReactNode; children: (me: Me) => React.ReactNode; badge?: Record<string, number> }) {
  const me = useContext(StudioContext);
  const path = usePathname();
  if (!me) return null;
  return <>
      <main>
        {title && <div className="top"><div><h1>{typeof title === "function" ? title(me) : title}</h1>{sub && <p>{sub}</p>}</div>{actions}</div>}
        {me.user.role === "brand" && ["/studio/videos", "/studio/queue"].includes(path) &&
          <nav className="video-views" aria-label="Videos">
            {[["/studio/home", "All"], ["/studio/videos", "Production"], ["/studio/queue", "Publishing"]].map(([href, label]) =>
              <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>)}
          </nav>}
        {children(me)}
      </main>
  </>;
}

// ---- small pieces -----------------------------------------------------------------------------
export function Stage({ s }: { s: string }) {
  const cls = ["emerging", "rising", "peaking", "declining"].includes(s) ? "st-" + s : "st-declining";
  return <span className={"stage " + cls}>{s === "classic" ? "Classic" : s[0].toUpperCase() + s.slice(1)}</span>;
}
export function TopicRow({ t }: { t: Topic }) {
  return <div className="item" style={{ gridTemplateColumns: "minmax(0,1fr) 64px" }}>
    <div>
      <div className="t">{t.name}</div>
      <div className="s"><Stage s={t.stage} />{t.category}{t.markets.length ? ", " + t.markets.join(", ") : ""}{t.satire ? ", satire only" : ""}</div>
      {t.why && <div className="s" style={{ marginTop: 2 }}>{t.why}</div>}
    </div>
    <div className="mom">{t.score}<small>heat</small></div>
  </div>;
}

export function Modal({ children, onClose, className, label }: { children: React.ReactNode; onClose: () => void; className?: string; label?: string }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);
  return <div className={"modal" + (className ? " " + className : "")} role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.target === e.currentTarget && onClose()}><div>{children}</div></div>;
}

export function useToast() {
  const [msg, setMsg] = useState("");
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(""), 2600); return () => clearTimeout(t); }, [msg]);
  return [<div key="toast" className={"toast" + (msg ? " show" : "")} role="status">{msg}</div>, setMsg] as const;
}

export function VideoPhone({ id, title, small }: { id: string; title?: string; small?: boolean }) {
  return <div className={"phone" + (small ? " qthumb" : "")}>
    <video src={`/api/studio/videos/${id}/file`} controls={!small} preload="metadata" playsInline muted={small} aria-label={title ?? "Video"} />
  </div>;
}

// ---- mascot drawing (placeholder for the real 3D look), in the brand's colors ------------------
const SHAPES: Record<string, { ears: string; beak?: boolean; feet?: boolean; nose?: boolean; whisk?: boolean; tent?: boolean; patch?: boolean; spots?: boolean }> = {
  falcon: { ears: "tuft", beak: true }, fox: { ears: "tri", nose: true }, penguin: { ears: "none", beak: true, feet: true },
  cat: { ears: "tri", nose: true, whisk: true }, octopus: { ears: "none", tent: true }, panda: { ears: "round", patch: true, nose: true },
  cheetah: { ears: "round", spots: true, nose: true },
};
const mix = (h: string, t: number, to: number) => { const n = parseInt(h.slice(1), 16); return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (to - c) * t).toString(16).padStart(2, "0")).join(""); };
const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
export function mascotSvg(animal: string, colors: string[], uid = "") {
  const a = SHAPES[animal] ?? SHAPES.fox;
  const [c1, c2, c3] = [colors[0] ?? "#121316", colors[1] ?? "#ffffff", colors[2] ?? "#ff6a4d"];
  const dark = lum(c1) < 0.25, g = "g" + animal + c1.slice(1) + c2.slice(1) + uid.replace(/[^a-zA-Z0-9_-]/g, "");
  const hi = dark ? mix(c1, 0.3, 255) : mix(c1, 0.15, 255), lo = dark ? c1 : mix(c1, 0.35, 0);
  const patchCol = lum(c1) < 0.25 ? mix(c1, 0.45, 255) : "#1b1d22";
  const ears = a.ears === "tri" ? `<path d="M34 40 30 12 54 32Z M86 40 90 12 66 32Z" fill="url(#${g})"/><path d="M36 34 34 20 47 31Z M84 34 86 20 73 31Z" fill="${c2}" opacity=".8"/>`
    : a.ears === "round" ? `<circle cx="36" cy="30" r="11" fill="${a.patch ? patchCol : `url(#${g})`}"/><circle cx="84" cy="30" r="11" fill="${a.patch ? patchCol : `url(#${g})`}"/>`
    : a.ears === "tuft" ? `<path d="M54 24q6-16 10 0q4-12 8 2" fill="url(#${g})"/>` : "";
  const tent = a.tent ? [24, 40, 56, 72, 88].map((x) => `<path d="M${x} 86q-4 18 6 22" stroke="url(#${g})" stroke-width="10" fill="none" stroke-linecap="round"/>`).join("") : "";
  const spots = a.spots ? [[42, 62], [78, 66], [60, 90], [46, 88], [80, 88], [66, 52]].map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${mix(c1, 0.5, 0)}"/>`).join("") : "";
  const patch = a.patch ? `<ellipse cx="47" cy="58" rx="10" ry="12" fill="${patchCol}" transform="rotate(-20 47 58)"/><ellipse cx="73" cy="58" rx="10" ry="12" fill="${patchCol}" transform="rotate(20 73 58)"/>` : "";
  const eye = (x: number) => `<circle cx="${x}" cy="58" r="8" fill="#fff" stroke="#0003"/><circle cx="${x + 1}" cy="59" r="5" fill="#121316"/><circle cx="${x + 3}" cy="56" r="2" fill="#fff"/>`;
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="${g}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></radialGradient></defs>
  <ellipse cx="60" cy="110" rx="34" ry="6" fill="#0003"/>${tent}${ears}<ellipse cx="60" cy="68" rx="36" ry="40" fill="url(#${g})"/><ellipse cx="60" cy="84" rx="22" ry="20" fill="${c2}" opacity=".9"/>
  <ellipse cx="46" cy="44" rx="10" ry="6" fill="#fff" opacity=".25"/>${spots}${patch}${eye(47)}${eye(71)}
  ${a.beak ? `<path d="M54 68h12l-6 9z" fill="${c3}"/>` : ""}${a.nose ? `<ellipse cx="60" cy="70" rx="4" ry="3" fill="#1b1d22"/>` : ""}
  <path d="M34 94q26 10 52 0l-2 7q-24 8-48 0z" fill="${c3}"/>
  ${a.whisk ? '<path d="M30 70h18M30 76h18M72 70h18M72 76h18" stroke="#9a9ea7" stroke-width="1.5"/>' : ""}${a.feet ? `<ellipse cx="48" cy="106" rx="8" ry="4" fill="${c3}"/><ellipse cx="72" cy="106" rx="8" ry="4" fill="${c3}"/>` : ""}</svg>`;
}
const OTHER: Record<string, string> = {
  own: '<svg viewBox="0 0 120 120"><rect x="22" y="22" width="76" height="76" rx="18" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="8 7" opacity=".5"/><path d="M60 44v32M44 60h32" stroke="currentColor" stroke-width="6" stroke-linecap="round" opacity=".7"/></svg>',
  none: '<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" stroke-width="5" opacity=".45"/><path d="M36 84 84 36" stroke="currentColor" stroke-width="5" opacity=".45"/></svg>',
};
export function MascotArt({ kind, animal, colors, className }: { kind: string; animal: string; colors: string[]; className?: string }) {
  // Each copy needs its own gradient id: with a shared id, url(#id) points at the first copy on the page,
  // and when that copy is hidden (e.g. the collapsed phone plan) the other copies lose their body color.
  const uid = useId();
  const html = kind === "animal" ? mascotSvg(animal, colors, uid) : OTHER[kind] ?? OTHER.none;
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

// fal-style pixel field: cells blink in and out, denser toward the right, and the pattern slowly drifts left.
export function PixelField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    const S = 8, colors = ["#9ff3ff", "#3cc9dd", "#0f6f7f", "#e6fdff", "#1b8fa3"];
    let cols = 0, rows = 0, on: Float32Array = new Float32Array(0), tone: Uint8Array = new Uint8Array(0), raf = 0, last = 0, shift = 0;
    const density = (x: number) => Math.pow(Math.max(0, x / cols), 2.2) * 0.5;
    const size = () => {
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(r.width / S) + 1; rows = Math.ceil(r.height / S);
      on = new Float32Array(cols * rows); tone = new Uint8Array(cols * rows).map(() => Math.floor(Math.random() * colors.length));
      for (let i = 0; i < cols * rows; i++) if (Math.random() < density(i % cols)) on[i] = 1;
      paint();
    };
    const paint = () => {
      const w = cv.clientWidth, h = cv.clientHeight; ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < cols * rows; i++) if (on[i] > 0) {
        const x = i % cols, y = (i / cols) | 0;
        ctx.fillStyle = colors[tone[i]];
        if (tone[i] === 3 && (x + y) % 5 === 0) { ctx.beginPath(); ctx.arc(x * S - shift * S + S / 2, y * S + S / 2, S / 2, 0, 7); ctx.fill(); }
        else ctx.fillRect(x * S - shift * S, y * S, S, S);
      }
    };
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
      paint();
    };
    size();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!still) raf = requestAnimationFrame(draw);
    const observer = new ResizeObserver(size);
    observer.observe(cv);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); };
  }, []);
  return <canvas ref={ref} className="demo-bar-pixels" aria-hidden="true" />;
}
