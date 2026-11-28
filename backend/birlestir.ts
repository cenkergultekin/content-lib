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

export function birlestir(klasor: string) {
  const sb = JSON.parse(readFileSync(path.join(klasor, "storyboard.json"), "utf-8"));
  const parcalar: string[] = [];
  sb.sahneler.forEach((s: { ekran_yazisi?: string }, i: number) => {
    const k = path.join(klasor, `klip-${i + 1}.mp4`);
    if (!existsSync(k)) return;
    const hedef = path.join(klasor, `parca-${i + 1}.mp4`);
    const metin = sahneYazisi(s.ekran_yazisi);
    const vf = `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30${
      metin ? `,drawtext=fontfile='${FONT}':text='${metin}':fontcolor=white:fontsize=${Math.min(84, Math.floor(1650 / Math.max(metin.length, 1)))}:borderw=5:bordercolor=black@0.6:x=(w-text_w)/2:y=h*0.16` : ""
    }`;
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
