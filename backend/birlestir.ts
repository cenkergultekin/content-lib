// npx tsx birlestir.ts <deneme-klasoru>  ->  klip-*.mp4 dosyalarını 1080x1920 birleştirir, ekran yazısını basar (kompozit kuralı).
// Üretim yapmaz; deneme-h3.ts sonunda da çağrılır.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const FONT = "C\\:/Windows/Fonts/arialbd.ttf";

// "00:01 → 1 CUTS, 2 PIECES; 00:02 → 4 CUTS" gibi bir zaman çizelgesinden son değer; parantez içi not atılır.
export function sahneYazisi(s = "") {
  const son = s.split(";").filter((p) => !/loop|döngü|başa döner/i.test(p)).pop() ?? "";
  return son
    .replace(/\(.*?\)/g, "")
    .replace(/\d{1,2}:\d{2}(\.\d+)?\s*(→|->)\s*/g, "")
    .replace(/[':\\%]/g, " ")
    .trim()
    .slice(0, 40);
}

// Zaman damgalı yazı: "00:03.0 → 12 KESİK / 38 PARÇA; 00:05.0 → 16 KESİK". Damgalar videonun mutlak zamanıdır; sahne içine çevrilir.
export function zamanliYazi(s: string, sahneBas: number, sahneSure: number) {
  const parcalar = s
    .split(";")
    .map((p) => p.match(/(\d{1,2}):(\d{2}(?:\.\d+)?)\s*(?:→|->)\s*(.+)/))
    .filter((m): m is RegExpMatchArray => Boolean(m))
    .map((m) => ({ t: Number(m[1]) * 60 + Number(m[2]) - sahneBas, metin: m[3].replace(/\(.*?\)/g, "").replace(/[:\%']/g, " ").trim().slice(0, 40) }));
  return parcalar.map((p, i) => ({ bas: Math.max(0, p.t), son: i + 1 < parcalar.length ? Math.max(0, parcalar[i + 1].t) : sahneSure + 1, metin: p.metin }));
}

const yaziFiltresi = (metin: string, kosul = "") =>
  `drawtext=fontfile='${FONT}':text='${metin}':fontcolor=white:fontsize=${Math.min(84, Math.floor(1650 / Math.max(metin.length, 1)))}:borderw=5:bordercolor=black@0.6:x=(w-text_w)/2:y=h*0.16${kosul ? `:enable='${kosul}'` : ""}`;

export function birlestir(klasor: string) {
  const sb = JSON.parse(readFileSync(path.join(klasor, "storyboard.json"), "utf-8"));
  const parcalar: string[] = [];
  let bas = 0;
  sb.sahneler.forEach((s: { ekran_yazisi?: string; sure: number }, i: number) => {
    const sahneBas = bas;
    bas += Number(s.sure);
    const k = path.join(klasor, `klip-${i + 1}.mp4`);
    if (!existsSync(k)) return;
    const hedef = path.join(klasor, `parca-${i + 1}.mp4`);
    const zamanli = zamanliYazi(s.ekran_yazisi ?? "", sahneBas, Number(s.sure));
    const metin = sahneYazisi(s.ekran_yazisi);
    const yazilar = zamanli.length
      ? zamanli.map((z) => yaziFiltresi(z.metin, `between(t,${z.bas.toFixed(2)},${z.son.toFixed(2)})`))
      : metin
        ? [yaziFiltresi(metin)]
        : [];
    const vf = ["scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30", ...yazilar].join(",");
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", k, "-vf", vf, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "48000", "-ac", "2", hedef]);
    parcalar.push(hedef);
  });
  const liste = path.join(klasor, "liste.txt");
  writeFileSync(liste, parcalar.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n"));
  const sonuc = path.join(klasor, "sonuc.mp4");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", liste, "-c", "copy", sonuc]);
  return sonuc;
}

if (process.argv[1]?.endsWith("birlestir.ts") && process.argv[2]) console.log(birlestir(path.resolve(process.argv[2])));
