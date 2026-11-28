// npx tsx uret-plan.ts <paket.json> [--karakter "Ad=dosya.png"]... [--storyboard] [--onaylandi] [--sb-son] [--dry-run]
// Prompt ajanının paketinden video: karakter görselleri (verilmeyenler seedream ile sheet_prompt'tan) -> tek klip çağrısı
// (paketin rotası: H3 ya da Omni reference) -> altyazı (template altyazılıysa) ya da --sb-son ile yavaş çekim siyah-beyaz son.
// Adımlar: karakter sayfası -> storyboard (isteğe bağlı, varsayılan kapalı; yalnız onay için, modele gitmez; satire_only konuda zorunlu onay)
// -> generation. --dry-run para harcamaz, klip girdisini ve tahmini maliyeti yazar.
// Çıktı ciktilar/uretim/<paket adı>/: karakter-*.png, ham.mp4, sonuc.mp4, maliyet.json
import "./lib/env";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { parseArgs } from "node:util";
import { BACKEND_ROOT } from "./config.mjs";
import type { PromptPackage } from "./lib/prompt-agent";
import { calis, indir, refUri, klipGirdisi, kullanim } from "./lib/klip";
import { altyaziBas, sbSon, type Satir } from "./lib/kurgu";

const { values: a, positionals } = parseArgs({
  allowPositionals: true,
  options: { karakter: { type: "string", multiple: true }, "sb-son": { type: "boolean" }, "dry-run": { type: "boolean" }, storyboard: { type: "boolean" }, onaylandi: { type: "boolean" } },
});
const paketYolu = positionals[0];
if (!paketYolu) throw new Error("kullanım: npx tsx uret-plan.ts <paket.json> [--karakter Ad=dosya] [--sb-son] [--dry-run]");
const p: PromptPackage = JSON.parse(readFileSync(paketYolu, "utf-8"));
if (p.status !== "ok" || !p.clip?.prompt) throw new Error(`paket üretilemez: status ${p.status}, klip prompt'u ${p.clip?.prompt ? "var" : "yok"}`);

const K = path.join(BACKEND_ROOT, "ciktilar", "uretim", path.basename(paketYolu, ".json"));
mkdirSync(K, { recursive: true });
const verilen = Object.fromEntries((a.karakter ?? []).map((x) => x.split("=") as [string, string]));
const IMG = p.route.image_endpoint || "bytedance/seedream/v5.5/text-to-image";
const girdi0 = klipGirdisi(p.route.video_endpoint, p.clip.prompt, p.characters.map(() => "<ref>"), p.clip.seconds);

if (a["dry-run"]) {
  const uretilecek = p.characters.filter((ch) => !verilen[ch.name]).length;
  console.log(`klip: ${p.route.video_endpoint}, ${p.clip.seconds} sn; karakter görseli: ${p.characters.length} (${uretilecek} üretilecek, ${IMG})`);
  console.log(`tahmini medya: ~$${p.estimated_media_usd}; altyazı: ${p.caption ? "var" : a["sb-son"] ? "yok, siyah-beyaz son" : "yok"}`);
  console.log(JSON.stringify({ ...girdi0, prompt: undefined }, null, 1));
  console.log(`\n${p.clip.prompt}`);
  process.exit(0);
}

const once = await kullanim();

// 1) Karakter sayfası: verilen dosya, ya da bu klasörde daha önce üretilmiş olan (onaydan sonra yeniden üretilmez), yoksa seedream.
const refDosya: string[] = [];
for (const [i, ch] of p.characters.entries()) {
  const onceki = path.join(K, `karakter-${i + 1}.png`);
  const hazir = verilen[ch.name] && existsSync(verilen[ch.name]) ? verilen[ch.name] : existsSync(onceki) ? onceki : null;
  if (hazir) {
    refDosya.push(hazir);
    continue;
  }
  const r = await calis(IMG, { prompt: ch.sheet_prompt, image_size: "portrait_4_3" });
  refDosya.push(await indir(r.images[0].url, onceki));
  console.log(`karakter ${i + 1}: ${ch.name}`);
}

// 2) Storyboard (isteğe bağlı, varsayılan kapalı): yalnız kullanıcı onayı için, video modeline gönderilmez.
// Konu "satire_only" (orta risk) ise storyboard otomatik çıkar ve onay gelene kadar video üretilmez.
const orta = p.safety?.tier === "satire_only";
if ((a.storyboard || orta) && !a.onaylandi) {
  const edit = IMG.replace(/text-to-image$/, "edit");
  const refler = refDosya.map(refUri);
  const kareler = await Promise.all(
    p.shots.map(async (s) => {
      const r = await calis(edit, { prompt: `${s.image_prompt} Vertical 9:16, characters exactly as in the reference images.`, image_urls: refler, image_size: "portrait_16_9" });
      return indir(r.images[0].url, path.join(K, `storyboard-${s.n}.png`));
    }),
  );
  const serit = path.join(K, "storyboard.jpg");
  execFileSync("ffmpeg", ["-v", "error", "-y", ...kareler.flatMap((k) => ["-i", k]), "-filter_complex", `${kareler.map((_, i) => `[${i}]scale=-2:900[k${i}]`).join(";")};${kareler.map((_, i) => `[k${i}]`).join("")}hstack=${kareler.length}`, serit]);
  console.log(`storyboard ${orta ? "(konu satire_only, onay gerekli)" : ""}: ${serit}\nonaydan sonra: npx tsx uret-plan.ts ${paketYolu} --onaylandi`);
  process.exit(0);
}

// 3) Generation: tek klip çağrısı, referans yalnız karakter görselleri.
const r = await calis(p.route.video_endpoint, klipGirdisi(p.route.video_endpoint, p.clip.prompt, refDosya.map(refUri), p.clip.seconds));
if (!r.video?.url) throw new Error(JSON.stringify(r).slice(0, 400));
const ham = await indir(r.video.url, path.join(K, "ham.mp4"));
const sonuc = path.join(K, "sonuc.mp4");
if (p.caption?.lines?.length) {
  const satirlar: Satir[] = p.caption.lines.map((l) => {
    const s = p.shots.find((x) => x.n === l.shot);
    return [Number(s?.start_s ?? 0), Number(s?.end_s ?? p.clip.seconds) + (s?.n === p.shots.length ? 0.3 : 0), l.text];
  });
  altyaziBas(ham, sonuc, satirlar);
} else if (a["sb-son"]) sbSon(ham, sonuc, 3);
else altyaziBas(ham, sonuc, []);

await new Promise((x) => setTimeout(x, 30000));
const sonra = await kullanim();
const fark = Object.fromEntries(Object.keys(sonra).map((k) => [k, +((sonra[k] ?? 0) - (once[k] ?? 0)).toFixed(3)]).filter(([, v]) => (v as number) > 0.001));
writeFileSync(path.join(K, "maliyet.json"), JSON.stringify(fark, null, 1));
console.log(`maliyet ${JSON.stringify(fark)}\n${sonuc}`);
