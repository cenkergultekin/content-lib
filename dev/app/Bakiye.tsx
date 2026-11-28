"use client";
// fal kredi barı: 15 sn'de bir okunur, düşüşü yumuşak bir geçişle gösterir.
import { useEffect, useState } from "react";

type B = { bakiye?: number; baslangic: number; hata?: string };

export default function Bakiye() {
  const [b, setB] = useState<B | null>(null);
  useEffect(() => {
    let dur = false;
    const oku = async () => {
      try {
        const j: B = await (await fetch("/api/bakiye", { cache: "no-store" })).json();
        if (!dur) setB(j);
      } catch {}
    };
    oku();
    const t = setInterval(oku, 15000);
    return () => {
      dur = true;
      clearInterval(t);
    };
  }, []);
  if (!b || b.bakiye === undefined) return null;
  const oran = Math.max(0, Math.min(1, b.bakiye / b.baslangic));
  return (
    <div className="bakiye" title={`fal kredisi, başlangıç $${b.baslangic.toFixed(2)}`}>
      <span className="bakiye-sayi">${b.bakiye.toFixed(2)}</span>
      <span className="bakiye-bar" role="meter" aria-label="fal kredisi" aria-valuemin={0} aria-valuemax={b.baslangic} aria-valuenow={b.bakiye}>
        <span style={{ transform: `scaleX(${oran})`, background: oran < 0.2 ? "#d2491e" : "#241a17" }} />
      </span>
    </div>
  );
}
