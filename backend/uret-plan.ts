// npx tsx uret-plan.ts <paket.json> [--karakter "Ad=dosya.png"]... [--sb-son] [--dry-run]
// Prompt ajanının paketinden video: karakter görselleri (verilmeyenler seedream ile sheet_prompt'tan) -> tek klip çağrısı
// (paketin rotası: H3 ya da Omni reference) -> altyazı (template altyazılıysa) ya da --sb-son ile yavaş çekim siyah-beyaz son.
// Storyboard karesi kullanılmaz. --dry-run para harcamaz, klip girdisini ve tahmini maliyeti yazar.
// Çıktı ciktilar/uretim/<paket adı>/: karakter-*.png, ham.mp4, sonuc.mp4, maliyet.json
import "./lib/env";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { BACKEND_ROOT } from "./config.mjs";
import type { PromptPackage } from "./lib/prompt-agent";
import { calis, indir, refUri, klipGirdisi, kullanim } from "./lib/klip";
import { altyaziBas, sbSon, type Satir } from "./lib/kurgu";

const { values: a, positionals } = parseArgs({
  allowPositionals: true,
  options: { karakter: { type: "string", multiple: true }, "sb-son": { type: "boolean" }, "dry-run": { type: "boolean" } },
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
const refDosya: string[] = [];
for (const [i, ch] of p.characters.entries()) {
  const hazir = verilen[ch.name];
  if (hazir && existsSync(hazir)) {
    refDosya.push(hazir);
    continue;
  }
  const r = await calis(IMG, { prompt: ch.sheet_prompt, image_size: "portrait_4_3" });
  refDosya.push(await indir(r.images[0].url, path.join(K, `karakter-${i + 1}.png`)));
  console.log(`karakter ${i + 1}: ${ch.name}`);
}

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
