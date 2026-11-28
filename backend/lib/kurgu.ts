// Template kurgusu (ffmpeg, ücretsiz): altyazılı template'lerde altyazı, altyazısızlarda varyant olarak yavaş çekim siyah-beyaz son.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

// Kalın font: CAPTION_FONT ile verilebilir; yoksa işletim sistemine göre ilk bulunan (Windows, macOS, Linux).
const FONT = (() => {
  const aday = [process.env.CAPTION_FONT, "C:/Windows/Fonts/arialbd.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "/Library/Fonts/Arial Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"].filter(Boolean) as string[];
  const f = aday.find((x) => existsSync(x)) ?? aday[0];
  return f.replace(/^([A-Za-z]):/, "$1\\:");
})();
export type Satir = [bas: number, son: number, metin: string];

// Altyazı için drawtext (libfreetype) gerekir. Homebrew'un "ffmpeg" paketinde yok, "ffmpeg-full" paketinde var.
// FFMPEG_CAPTIONS ile yol verilebilir; yoksa ffmpeg-full, yoksa PATH'teki ffmpeg. Hiçbiri drawtext içermiyorsa
// video altyazısız yazılır (ücretli klip boşa gitmesin) ve uyarı basılır.
const CAPTION_FFMPEG = (() => {
  const aday = [process.env.FFMPEG_CAPTIONS, "/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg", "/usr/local/opt/ffmpeg-full/bin/ffmpeg", "ffmpeg"].filter(Boolean) as string[];
  for (const bin of aday) {
    if (bin !== "ffmpeg" && !existsSync(bin)) continue;
    try { if (/\bdrawtext\b/.test(execFileSync(bin, ["-hide_banner", "-filters"], { encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }))) return bin; }
    catch { /* sonraki aday */ }
  }
  return null;
})();
export const altyaziVar = () => CAPTION_FFMPEG !== null;

const kacis = (t: string) => t.replace(/\\/g, "\\\\").replace(/'/g, "\u2019").replace(/:/g, "\\:").replace(/%/g, "\\%");

export function sure(video: string) {
  return Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video]).toString().trim());
}

// Model çıktılarının çözünürlüğü, kare hızı ve ses biçimi farklı olabilir.
export function klipleriBirlestir(girdiler: string[], cikti: string) {
  const sureler = girdiler.map(sure);
  const filtreler = girdiler.flatMap((girdi, i) => {
    const sesVar = execFileSync("ffprobe", ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=index", "-of", "csv=p=0", girdi]).toString().trim();
    const ses = sesVar ? `[${i}:a:0]aresample=48000,aformat=channel_layouts=stereo,apad,` : "anullsrc=r=48000:cl=stereo,";
    return [
      `[${i}:v:0]scale=720:1280,setsar=1,fps=30,format=yuv420p,setpts=PTS-STARTPTS[v${i}]`,
      `${ses}atrim=duration=${sureler[i]},asetpts=PTS-STARTPTS[a${i}]`,
    ];
  });
  filtreler.push(girdiler.map((_, i) => `[v${i}][a${i}]`).join("") + `concat=n=${girdiler.length}:v=1:a=1[v][a]`);
  execFileSync("ffmpeg", ["-v", "error", "-y", ...girdiler.flatMap((girdi) => ["-i", girdi]), "-filter_complex", filtreler.join(";"),
    "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "18", "-c:a", "aac", cikti]);
  return sureler;
}

// 1080x1920'ye ölçekler, satırları alt üçte bire basar.
export function altyaziBas(girdi: string, cikti: string, satirlar: Satir[], sessiz = false) {
  if (satirlar.length && !CAPTION_FFMPEG) {
    console.warn("uyarı: ffmpeg'de drawtext yok, video altyazısız yazıldı (brew install ffmpeg-full)");
    satirlar = [];
  }
  const bin = satirlar.length ? CAPTION_FFMPEG! : "ffmpeg";
  const yazi = satirlar
    .map(([a, b, t]) => `drawtext=fontfile='${FONT}':text='${kacis(t)}':fontsize=64:fontcolor=white:borderw=5:bordercolor=black:x=(w-text_w)/2:y=h*0.78:enable='between(t,${a},${b})'`)
    .join(",");
  execFileSync(bin, ["-v", "error", "-y", "-i", girdi, "-vf", `scale=1080:1920,setsar=1${yazi ? "," + yazi : ""}`, "-c:v", "libx264", "-crf", "20", ...(sessiz ? ["-an"] : ["-c:a", "aac"]), cikti]);
}

// Son `sn` saniye yarı hızda ve siyah-beyaz; ses de yavaşlar ve kısılarak biter. Sonuç: video + sn saniye uzar.
export function sbSon(girdi: string, cikti: string, sn = 3, sessiz = false) {
  const t = sure(girdi);
  const k = Math.max(0, t - sn);
  const f = [
    `[0:v]trim=0:${k},setpts=PTS-STARTPTS,scale=1080:1920,setsar=1[v0]`,
    `[0:v]trim=${k}:${t},setpts=2*(PTS-STARTPTS),scale=1080:1920,setsar=1,hue=s=0,eq=contrast=1.15[v1]`,
    ...(sessiz ? ["[v0][v1]concat=n=2:v=1:a=0[v]"] : [`[0:a]atrim=0:${k},asetpts=PTS-STARTPTS[a0]`,
    `[0:a]atrim=${k}:${t},asetpts=PTS-STARTPTS,atempo=0.5,afade=t=out:st=${sn * 2 - 1.5}:d=1.5[a1]`,
      "[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]"]),
  ].join(";");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", girdi, "-filter_complex", f, "-map", "[v]", ...(sessiz ? ["-an"] : ["-map", "[a]", "-c:a", "aac"]), "-c:v", "libx264", "-crf", "20", cikti]);
}
