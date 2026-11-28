"use client";
import { useEffect, useRef } from "react";

// Lav lambası: kütleler metaball alanıyla birleşip ayrılır. Düşük çözünürlükte hesaplanır,
// tarayıcı büyütürken yumuşatır; kenar koyu, göbek açık kalır (airbrush).
type Kutle = { kenar: number[]; gobek: number[]; r: number; ax: number; ay: number; px: number; py: number; fx: number; fy: number; cx: number; cy: number };
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const K = (kenar: string, gobek: string, r: number, cx: number, cy: number, ax: number, ay: number, px: number, py: number): Kutle => ({
  kenar: hex(kenar), gobek: hex(gobek), r, cx, cy, ax, ay, px, py, fx: Math.random() * 6, fy: Math.random() * 6,
});
const KUTLELER = [
  // mavi kütle ve onu besleyen damlalar
  K("#2a67c9", "#cfe8df", 0.16, 0.14, 0.2, 0.1, 0.14, 97, 131),
  K("#2a67c9", "#cfe8df", 0.1, 0.26, 0.36, 0.14, 0.12, 71, 89),
  K("#2a67c9", "#d6ece4", 0.07, 0.06, 0.48, 0.1, 0.16, 59, 113),
  // kiremit
  K("#df6b3a", "#f6e1d2", 0.14, 0.9, 0.6, 0.08, 0.18, 121, 103),
  K("#df6b3a", "#f6e1d2", 0.08, 0.78, 0.4, 0.12, 0.16, 67, 97),
  // lavanta
  K("#8a6cc4", "#ece6f4", 0.15, 0.46, 1.0, 0.2, 0.08, 89, 143),
  K("#8a6cc4", "#ece6f4", 0.07, 0.6, 0.82, 0.14, 0.14, 61, 79),
  // yosun
  K("#55704a", "#dde8d3", 0.1, 0.68, 0.06, 0.12, 0.1, 151, 109),
  K("#55704a", "#dde8d3", 0.06, 0.58, 0.2, 0.1, 0.12, 73, 91),
];

export default function Lav() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    let W = 0, H = 0, img: ImageData;
    const boyut = () => {
      const oran = innerWidth / innerHeight;
      W = 200;
      H = Math.max(1, Math.round(W / oran));
      c.width = W;
      c.height = H;
      img = ctx.createImageData(W, H);
    };
    const hareket = matchMedia("(prefers-reduced-motion: reduce)");
    let id = 0, son = 0, sure = 0;
    const ciz = () => {
      const s = (sure / 1000) * 0.7;
      const m = Math.min(W, H);
      const b = KUTLELER.map((k) => ({
        x: (k.cx + k.ax * Math.sin((s * 2 * Math.PI) / k.px + k.fx)) * W,
        y: (k.cy + k.ay * Math.cos((s * 2 * Math.PI) / k.py + k.fy)) * H,
        r2: (k.r * m * 1.15) ** 2,
        k,
      }));
      const d = img.data;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const bx = 0.06 * m * Math.sin(y * 0.045 + s * 0.11) + 0.03 * m * Math.sin((x + y) * 0.09 - s * 0.07);
          const by = 0.06 * m * Math.cos(x * 0.04 - s * 0.09) + 0.03 * m * Math.cos((x - y) * 0.08 + s * 0.05);
          let f = 0, kr = 0, kg = 0, kb = 0, gr = 0, gg = 0, gb = 0;
          for (const o of b) {
            // alan hafifçe bükülür: kenar daire değil akışkan kalır
            const dx = x - o.x + bx, dy = y - o.y + by;
            const v = o.r2 / (dx * dx + dy * dy + 1);
            f += v;
            kr += o.k.kenar[0] * v; kg += o.k.kenar[1] * v; kb += o.k.kenar[2] * v;
            gr += o.k.gobek[0] * v; gg += o.k.gobek[1] * v; gb += o.k.gobek[2] * v;
          }
          const i = (y * W + x) * 4;
          // f≈1 kenar; içi açık göbek, dışı kâğıda eriyen hale
          const ic = Math.min(1, Math.max(0, (f - 0.95) / 1.6));
          const a = Math.min(1, Math.max(0, (f - 0.4) / 0.6));
          d[i] = (kr + (gr - kr) * ic) / f;
          d[i + 1] = (kg + (gg - kg) * ic) / f;
          d[i + 2] = (kb + (gb - kb) * ic) / f;
          d[i + 3] = a * a * a * 230;
        }
      ctx.putImageData(img, 0, 0);
    };
    const kare = (simdi: number) => {
      id = requestAnimationFrame(kare);
      if (simdi - son < 50) return; // yavaş hareket için yaklaşık 20 kare/sn
      sure += simdi - son;
      son = simdi;
      ciz();
    };
    const yenidenBoyutlandir = () => {
      boyut();
      ciz();
    };
    const hareketiAyarla = () => {
      cancelAnimationFrame(id);
      if (hareket.matches) return;
      son = performance.now();
      id = requestAnimationFrame(kare);
    };
    yenidenBoyutlandir();
    hareketiAyarla();
    addEventListener("resize", yenidenBoyutlandir);
    hareket.addEventListener("change", hareketiAyarla);
    return () => {
      cancelAnimationFrame(id);
      removeEventListener("resize", yenidenBoyutlandir);
      hareket.removeEventListener("change", hareketiAyarla);
    };
  }, []);
  return <canvas ref={ref} className="lav" aria-hidden />;
}
