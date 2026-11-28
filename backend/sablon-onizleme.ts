// npx tsx sablon-onizleme.ts  ->  20 template'in gözden geçirme sayfası: her template için havuzdaki en çok izlenen yerel örnekten
// 6 karelik şerit, sablonlar.ts bilgileri. Çıktı ciktilar/sablon-onizleme/index.html (git dışı; örnek kareler başkalarının işi, ürüne girmez).
import "./lib/env";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BACKEND_ROOT } from "./config.mjs";
import { havuz, videoYolu } from "./lib/kaynak";
import { sayi } from "./lib/brain";
import { SABLONLAR } from "./lib/sablonlar";

const K = path.join(BACKEND_ROOT, "ciktilar", "sablon-onizleme");
mkdirSync(K, { recursive: true });
const l = havuz();
const sure = (v: string) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", v]).toString().trim());

const MODEL: Record<string, string> = { "h3-reference": "H3", "omni-flash-1-2-reference": "Omni 1.2" };
const TIP: Record<string, string> = {
  "stilize-insansi": "Pixar insansı",
  "gercekci-giydirilmis": "gerçekçi, giydirilmiş",
  "gercekci-dogal": "gerçekçi, doğal",
  "obje-kafali": "obje kafalı",
  "cizgi-insan": "çizgi film insan",
};
const ANLATIM: Record<string, string> = { "seslendirme-diyalog": "seslendirme + diyalog", altyazi: "kısa altyazı", sessiz: "sessiz" };
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const bloklar: string[] = [];
for (const s of SABLONLAR) {
  const ornek = l
    .filter((k) => k.kategori === s.id && videoYolu(k.id))
    .sort((a, b) => sayi(b.views) - sayi(a.views));
  const o = ornek[0];
  let gorsel = "";
  if (o) {
    const v = videoYolu(o.id)!;
    const d = sure(v);
    const dosya = `${s.id}.jpg`;
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", v, "-vf", `fps=6/${d},scale=-2:360,tile=6x1`, "-frames:v", "1", "-q:v", "4", path.join(K, dosya)]);
    gorsel = `<img src="${dosya}" alt="">`;
  }
  bloklar.push(`<section id="${s.id}">
  <div class="serit">${gorsel || `<div class="bos">havuzda yerel örnek yok</div>`}</div>
  <div class="bilgi">
    <h2>${esc(s.etiket)}</h2>
    <p class="grup">${esc(s.grup)}, <code>${s.id}</code></p>
    <dl>
      <dt>karakter</dt><dd>${TIP[s.karakter_tipi]}, ${esc(s.karakter)}</dd>
      <dt>anlatım</dt><dd>${ANLATIM[s.anlatim]}</dd>
      <dt>model</dt><dd>${MODEL[s.klip]}, ${s.sure} sn, hareket ${s.hareket}</dd>
      <dt>viral</dt><dd>${esc(s.viral_sure)}${o ? `, en iyisi ${o.views}` : ""}</dd>
    </dl>
    <p class="kalip">${esc(s.kalip)}</p>
    <p class="kalip">${esc(s.hikaye)}</p>
    <div class="cekim">${s.cekimler.map((c) => `<p>${esc(c)}</p>`).join("")}</div>
    <p class="varyant">${s.varyantlar.map((v) => esc(v.ad)).join(" / ")}</p>
  </div>
</section>`);
  console.log(`${s.id}: ${o ? `${o.id} ${o.views}` : "örnek yok"}`);
}

writeFileSync(
  path.join(K, "index.html"),
  `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Template'ler</title>
<style>
:root{--zemin:#f4efe6;--yazi:#241a17;--vurgu:#d2491e;--silik:#7a6e66}
*{box-sizing:border-box}body{margin:0;background:var(--zemin);color:var(--yazi);font:15px/1.45 "Segoe UI",system-ui,sans-serif}
main{max-width:1500px;margin:0 auto;padding:40px 32px 80px}
h1{font-size:44px;letter-spacing:-.02em;margin:0 0 36px}
section{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:32px;padding:28px 0;border-top:1px solid #d9cfc2}
.serit img{width:100%;display:block;border-radius:6px}
.bos{height:200px;display:grid;place-items:center;background:#e9e1d5;color:var(--silik);border-radius:6px}
h2{font-size:26px;margin:0;letter-spacing:-.01em}
.grup{margin:2px 0 14px;color:var(--silik)}.grup code{font-size:12px}
dl{display:grid;grid-template-columns:76px 1fr;gap:4px 12px;margin:0 0 12px}dt{color:var(--silik)}dd{margin:0}
.kalip{margin:0 0 10px}
.cekim{margin:0 0 10px;color:#4a3f39}.cekim p{margin:0 0 3px}
.varyant{margin:0;color:var(--vurgu)}
@media(max-width:900px){section{grid-template-columns:1fr}}
</style></head><body><main><h1>Template'ler</h1>
${bloklar.join("\n")}
</main></body></html>`,
);
console.log(path.join(K, "index.html"));
