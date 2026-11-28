// Template kurgusu (ffmpeg, ücretsiz): altyazılı template'lerde altyazı, altyazısızlarda varyant olarak yavaş çekim siyah-beyaz son.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

// Videodaki gerçek kesmeler (sahne değişimi). Model kesmeleri plandaki saniyeye koymayabilir.
export function kesmeler(video: string): number[] {
  const log = spawnSync("ffmpeg", ["-hide_banner", "-i", video, "-vf", "select='gt(scene,0.32)',showinfo", "-an", "-f", "null", "-"], { encoding: "utf-8" }).stderr ?? "";
  return [...log.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));
}

// Satırı ekrana sığacak parçalara böler (1080 genişlikte ~26 karakter).
function sar(metin: string, en = 26) {
  const satirlar: string[] = [];
  for (const kelime of metin.split(/\s+/)) {
    const son = satirlar.at(-1);
    if (son && (son + " " + kelime).length <= en) satirlar[satirlar.length - 1] = son + " " + kelime;
    else satirlar.push(kelime);
  }
  return satirlar;
}

// 1080x1920'ye ölçekler, satırları alt üçte bire basar; uzun satır alt alta kırılır.
// drawtext yoksa (macOS): her altyazı tools/altyazi.swift ile şeffaf bir PNG'ye çizilir ve ffmpeg overlay ile basılır.
// Araç bir kez derlenir (ciktilar/.arac/altyazi); swiftc de yoksa video altyazısız yazılır.
const ARAC_KAYNAK = fileURLToPath(new URL("../tools/altyazi.swift", import.meta.url));
const ARAC = path.join(path.dirname(ARAC_KAYNAK), "..", "ciktilar", ".arac", "altyazi");
function pngAraci(): string | null {
  if (existsSync(ARAC) && statSync(ARAC).mtimeMs >= statSync(ARAC_KAYNAK).mtimeMs) return ARAC;
  try {
    mkdirSync(path.dirname(ARAC), { recursive: true });
    execFileSync("swiftc", ["-O", "-o", ARAC, ARAC_KAYNAK], { stdio: ["ignore", "ignore", "pipe"] });
    return ARAC;
  } catch { return null; }
}
function pngIleBas(girdi: string, cikti: string, satirlar: Satir[], sessiz: boolean, arac: string) {
  const klasor = mkdtempSync(path.join(tmpdir(), "altyazi-"));
  try {
    const pngler = satirlar.map(([, , t], i) => {
      const png = path.join(klasor, `${i}.png`);
      execFileSync(arac, [png, "", ...sar(t)]);
      return png;
    });
    const zincir = satirlar.map(([a, b], i) => `[${i === 0 ? "t" : `o${i - 1}`}][${i + 1}:v]overlay=0:0:enable='between(t,${a},${b})'${i === satirlar.length - 1 ? "" : `[o${i}]`}`);
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", girdi, ...pngler.flatMap((p) => ["-i", p]), "-filter_complex",
      `[0:v]scale=1080:1920,setsar=1[t];${zincir.join(";")}`, "-c:v", "libx264", "-crf", "20", ...(sessiz ? ["-an"] : ["-map", "0:a?", "-c:a", "aac"]), cikti]);
  } finally { rmSync(klasor, { recursive: true, force: true }); }
}

export function altyaziBas(girdi: string, cikti: string, satirlar: Satir[], sessiz = false) {
  if (satirlar.length && !CAPTION_FFMPEG) {
    const arac = pngAraci();
    if (arac) return pngIleBas(girdi, cikti, satirlar, sessiz, arac);
    console.warn("uyarı: ffmpeg'de drawtext yok, video altyazısız yazıldı (brew install ffmpeg-full)");
    satirlar = [];
  }
  const bin = satirlar.length ? CAPTION_FFMPEG! : "ffmpeg";
  const yazi = satirlar
    .flatMap(([a, b, t]) => {
      const parcalar = sar(t);
      return parcalar.map((p, i) => `drawtext=fontfile='${FONT}':text='${kacis(p)}':fontsize=64:fontcolor=white:borderw=5:bordercolor=black:x=(w-text_w)/2:y=h*0.76-${(parcalar.length - 1 - i) * 80}:enable='between(t,${a},${b})'`);
    })
    .join(",");
  execFileSync(bin, ["-v", "error", "-y", "-i", girdi, "-vf", `scale=1080:1920,setsar=1${yazi ? "," + yazi : ""}`, "-c:v", "libx264", "-crf", "20", ...(sessiz ? ["-an"] : ["-c:a", "aac"]), cikti]);
}

// Videonun sesini müzikle değiştirir; müzik video boyuna kesilir, sonda 1,2 sn kısılır.
export function muzikEkle(video: string, muzik: string, cikti: string) {
  const t = sure(video);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", video, "-i", muzik, "-filter_complex",
    `[1:a]atrim=0:${t},asetpts=PTS-STARTPTS,apad,atrim=0:${t},afade=t=in:d=0.15,afade=t=out:st=${Math.max(0, t - 1.2)}:d=1.2,volume=0.9[a]`,
    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", cikti]);
}

// Konuya ait müzik, konuşma ve efektlerin altında ayrı bir katman olarak kalır.
export function muzikKaristir(video: string, muzik: string, cikti: string, konusma: Satir[] = []) {
  const probe = (args: string[]) => execFileSync("ffprobe", ["-v", "error", ...args, "-of", "csv=p=0", video], { encoding: "utf8" }).trim();
  if (!probe(["-select_streams", "a:0", "-show_entries", "stream=index"])) return muzikEkle(video, muzik, cikti);
  const t = Number(probe(["-select_streams", "v:0", "-show_entries", "stream=duration"])) || sure(video);
  const replik = konusma
    .filter(([start, end]) => Number.isFinite(start) && Number.isFinite(end) && end > start)
    .map(([start, end]) => `between(t,${Math.max(0, start - 0.12)},${end + 0.18})`)
    .join("+") || "0";
  const zincir = [
    `[0:a:0]volume='if(${replik},1,0.40)':eval=frame[orijinal]`,
    `[1:a:0]aformat=sample_rates=48000:channel_layouts=stereo,atrim=duration=${t},asetpts=PTS-STARTPTS,apad=whole_dur=${t},afade=d=0.09,afade=t=out:st=${Math.max(0, t - 0.48)}:d=0.48,volume='if(${replik},0.23,0.72)':eval=frame[muzik]`,
    "[orijinal][muzik]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95:level=0:latency=1[ses]",
  ].join(";");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", video, "-i", muzik, "-filter_complex", zincir,
    "-map", "0:v:0", "-map", "[ses]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", String(t), "-movflags", "+faststart", cikti]);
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
