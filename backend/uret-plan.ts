// npx tsx uret-plan.ts <paket.json> [--karakter "Ad=dosya.png"]... [--storyboard] [--onaylandi] [--sb-son] [--dry-run] [--yalniz-karakter]
// --yalniz-karakter karakter referanslarını ve sheet’lerini üretir, klip çağrısı yapmaz.
// Prompt ajanının paketinden video: karakter görselleri (verilmeyenler seedream ile sheet_prompt'tan) -> klip çağrıları
// (paketin rotası: H3 ya da Omni reference) -> altyazı (template altyazılıysa) ya da --sb-son ile yavaş çekim siyah-beyaz son.
// Adımlar: karakter sayfası -> storyboard (isteğe bağlı, varsayılan kapalı; yalnız onay için, modele gitmez; satire_only konuda zorunlu onay)
// -> generation. --dry-run para harcamaz, klip girdisini ve tahmini maliyeti yazar.
// Çıktı ciktilar/uretim/<paket adı>/: karakter-*.png, klip-*.mp4 (çok parçalı), ham.mp4, sonuc.mp4, maliyet.json
import "./lib/env";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { parseArgs } from "node:util";
import { BACKEND_ROOT } from "./config.mjs";
import type { PromptPackage } from "./lib/prompt-agent";
import { calis, indir, refUri, klipGirdisi, kullanim } from "./lib/klip";
import { karakterKareleri, karakterOnGirdisi, karakterPartileri, karakterSheetGirdisi, seedreamEdit } from "./lib/karakter";
import { altyaziBas, klipleriBirlestir, sbSon, type Satir } from "./lib/kurgu";

const { values: a, positionals } = parseArgs({
  allowPositionals: true,
  options: { karakter: { type: "string", multiple: true }, "sb-son": { type: "boolean" }, "dry-run": { type: "boolean" }, storyboard: { type: "boolean" }, onaylandi: { type: "boolean" }, "yalniz-karakter": { type: "boolean" } },
});
const paketYolu = positionals[0];
if (!paketYolu) throw new Error("kullanım: npx tsx uret-plan.ts <paket.json> [--karakter Ad=dosya] [--sb-son] [--dry-run] [--yalniz-karakter]");
const p: PromptPackage = JSON.parse(readFileSync(paketYolu, "utf-8"));
const klipler = a["yalniz-karakter"] ? [] : p.clips ?? [p.clip];
if (p.status !== "ok" || (!a["yalniz-karakter"] && (!klipler.length || klipler.some((klip) => !klip?.prompt || !Number.isFinite(klip.seconds) || klip.seconds <= 0)))) {
  throw new Error(`paket üretilemez: status ${p.status}, geçerli klip prompt'u gerekli`);
}
const toplamSure = klipler.reduce((toplam, klip) => toplam + klip.seconds, 0);

const K = path.join(BACKEND_ROOT, "ciktilar", "uretim", path.basename(paketYolu, ".json"));
mkdirSync(K, { recursive: true });
const verilen = Object.fromEntries((a.karakter ?? []).map((x) => x.split("=") as [string, string]));
const IMG = p.route.image_endpoint || "bytedance/seedream/v5.5/text-to-image";
const girdiler = (refler: string[]) => klipler.map((klip) => klipGirdisi(p.route.video_endpoint, klip.prompt, refler, klip.seconds));

if (a["dry-run"]) {
  const uretilecek = p.characters.filter((ch) => !verilen[ch.name]).length;
  if (a["yalniz-karakter"]) {
    console.log(`karakter: ${p.characters.length}; aday üretim: ${uretilecek}; kare modeli: ${IMG}; turnaround: ${seedreamEdit(IMG) ? "var" : "yok"}`);
    process.exit(0);
  }
  console.log(`klip: ${p.route.video_endpoint}, ${klipler.length} klip, ${toplamSure} sn; karakter görseli: ${p.characters.length} (${uretilecek} üretilecek, ${IMG})`);
  console.log(`tahmini medya: ~$${p.estimated_media_usd}; altyazı: ${p.caption ? "var" : a["sb-son"] ? "yok, siyah-beyaz son" : "yok"}`);
  for (const { prompt, ...girdi } of girdiler(p.characters.map(() => "<ref>"))) {
    console.log(JSON.stringify(girdi, null, 1));
    console.log(`\n${prompt}`);
  }
  process.exit(0);
}

const once = a["yalniz-karakter"] ? {} : await kullanim();

// 1) Karakter sayfası: verilen dosya, ya da bu klasörde daha önce üretilmiş olan (onaydan sonra yeniden üretilmez), yoksa seedream.
const videoKareleri = seedreamEdit(IMG) && p.input?.template?.id ? karakterKareleri(p.input.template.id) : [];
const refDosya = await karakterPartileri(p.characters, async (ch, i) => {
  const onceki = path.join(K, `karakter-${i + 1}.png`);
  const hazir = verilen[ch.name] && existsSync(verilen[ch.name]) ? verilen[ch.name] : existsSync(onceki) ? onceki : null;
  if (hazir) {
    return hazir;
  }
  const on = path.join(K, `karakter-${i + 1}-on.png`);
  const sheet = path.join(K, `karakter-${i + 1}-sheet.png`);
  if (!existsSync(on)) {
    const girdi = karakterOnGirdisi(IMG, ch.sheet_prompt || ch.look, videoKareleri);
    const r = await calis(girdi.endpoint, girdi.input);
    if (!r.images?.[0]?.url) throw new Error(`ön karakter görseli dönmedi: ${ch.name}`);
    renameSync(await indir(r.images[0].url, `${on}.${randomUUID()}.part`), on);
  }
  const girdi = !existsSync(sheet) && karakterSheetGirdisi(IMG, ch.look, refUri(on));
  if (girdi) {
    const r = await calis(girdi.endpoint, girdi.input);
    if (!r.images?.[0]?.url) throw new Error(`karakter sheet'i dönmedi: ${ch.name}`);
    renameSync(await indir(r.images[0].url, `${sheet}.${randomUUID()}.part`), sheet);
  }
  console.log(`karakter ${i + 1}: ${ch.name} · ${existsSync(sheet) ? sheet : on}`);
  return on;
});

if (a["yalniz-karakter"]) process.exit(0);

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

// Aynı karakter referansları her klibe gider. Tamamlanan çok parçalı klipler yeniden kullanılabilir.
const ham = path.join(K, "ham.mp4");
const hamKlipler: string[] = [];
for (const [i, girdi] of girdiler(refDosya.map(refUri)).entries()) {
  const kimlik = createHash("sha256").update(JSON.stringify([p.route.video_endpoint, girdi])).digest("hex").slice(0, 16);
  const dosya = klipler.length === 1 ? ham : path.join(K, `klip-${i + 1}-${kimlik}.mp4`);
  if (klipler.length === 1 || !existsSync(dosya)) {
    const r = await calis(p.route.video_endpoint, girdi);
    if (!r.video?.url) throw new Error(JSON.stringify(r).slice(0, 400));
    renameSync(await indir(r.video.url, `${dosya}.${randomUUID()}.part`), dosya);
  }
  hamKlipler.push(dosya);
}
const sureler = klipler.length > 1 ? klipleriBirlestir(hamKlipler, ham) : [toplamSure];
const sonuc = path.join(K, "sonuc.mp4");
const geciciSonuc = path.join(K, `sonuc-${randomUUID()}.mp4`);

function kurguZamani(saniye: number) {
  let planBas = 0;
  let gercekBas = 0;
  for (const [i, klip] of klipler.entries()) {
    if (saniye <= planBas + klip.seconds) return gercekBas + (saniye - planBas) * (sureler[i] / klip.seconds);
    planBas += klip.seconds;
    gercekBas += sureler[i];
  }
  return gercekBas;
}
if (p.caption?.lines?.length) {
  const satirlar: Satir[] = p.caption.lines.map((l) => {
    const s = p.shots.find((x) => x.n === l.shot);
    return [kurguZamani(Number(s?.start_s ?? 0)), kurguZamani(Number(s?.end_s ?? toplamSure)) + (s?.n === p.shots.length ? 0.3 : 0), l.text];
  });
  altyaziBas(ham, geciciSonuc, satirlar);
} else if (a["sb-son"]) sbSon(ham, geciciSonuc, 3);
else altyaziBas(ham, geciciSonuc, []);
renameSync(geciciSonuc, sonuc);

await new Promise((x) => setTimeout(x, 30000));
const sonra = await kullanim();
const fark = Object.fromEntries(Object.keys(sonra).map((k) => [k, +((sonra[k] ?? 0) - (once[k] ?? 0)).toFixed(3)]).filter(([, v]) => (v as number) > 0.001));
writeFileSync(path.join(K, "maliyet.json"), JSON.stringify(fark, null, 1));
console.log(`maliyet ${JSON.stringify(fark)}\n${sonuc}`);
