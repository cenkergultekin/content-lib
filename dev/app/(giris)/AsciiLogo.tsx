"use client";

import { useEffect, useRef } from "react";
import styles from "./giris.module.css";

export default function AsciiLogo() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const logo = new Image();
    const size = 54;
    const mask = document.createElement("canvas");
    mask.width = mask.height = size;
    const pixels = mask.getContext("2d", { willReadFrequently: true });
    if (!pixels) return;
    let data: Uint8ClampedArray | null = null;
    let frame = 0;
    let updated = -1;
    const symbols = "01/+:*=";
    const draw = (time: number) => {
      if (!data) return;
      const step = Math.floor(time / 105);
      if (step !== updated) {
        updated = step;
        ctx.clearRect(0, 0, 540, 540);
        ctx.font = "8px monospace";
        ctx.textAlign = "center";
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const alpha = data[(y * size + x) * 4 + 3] / 255;
            if (alpha < 0.2) continue;
            const seed = (x * 13 + y * 17 + Math.floor(step / 4) * ((x + y) % 3)) % symbols.length;
            const wave = (Math.sin((y - step) * 0.22 + x * 0.13) + 1) / 2;
            ctx.fillStyle = "rgba(224, 239, 199, " + ((0.38 + wave * 0.57) * alpha) + ")";
            ctx.fillText(symbols[seed], x * 10 + 5, y * 10 + 8);
          }
        }
      }
      if (!preference.matches) frame = requestAnimationFrame(draw);
    };
    const restart = () => {
      cancelAnimationFrame(frame);
      updated = -1;
      draw(preference.matches ? 0 : performance.now());
    };
    logo.onload = () => {
      pixels.drawImage(logo, 0, 0, size, size);
      data = pixels.getImageData(0, 0, size, size).data;
      restart();
      canvas.dataset.ready = "true";
    };
    logo.src = "/logo.svg";
    preference.addEventListener("change", restart);
    return () => {
      cancelAnimationFrame(frame);
      logo.onload = null;
      preference.removeEventListener("change", restart);
    };
  }, []);

  return <div className={styles.logo} role="img" aria-label="Content Play">
    <canvas ref={ref} width={540} height={540} aria-hidden="true" />
  </div>;
}
