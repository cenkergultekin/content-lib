// npx tsx uret-plan.ts <paket.json> [--karakter "Ad=dosya.png"]... [--storyboard] [--onaylandi] [--sb-son] [--dry-run] [--yalniz-karakter]
// --yalniz-karakter karakter referanslarını ve sheet’lerini üretir, klip çağrısı yapmaz.
// Prompt ajanının paketinden video: karakter görselleri (verilmeyenler seedream ile sheet_prompt'tan) -> klip çağrıları
// (paketin rotası: H3 ya da Omni reference) -> altyazı (template altyazılıysa) ya da --sb-son ile yavaş çekim siyah-beyaz son.
// Adımlar: karakter sayfası -> storyboard (isteğe bağlı, varsayılan kapalı; yalnız onay için, modele gitmez; satire_only konuda zorunlu onay)
// -> generation. --dry-run para harcamaz, klip girdisini ve tahmini maliyeti yazar.
// Çıktı ciktilar/uretim/<paket adı>/: karakter-*.png, klip-*.mp4 (çok parçalı), ham.mp4, sonuc.mp4, maliyet.json
import "./lib/env";
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { parseArgs } from "node:util";
import { BACKEND_ROOT } from "./config.mjs";
import { clipPrompt, type PromptPackage, type Shot } from "./lib/prompt-agent";
import { FLUX_VIDEO, OMNI_VIDEO, ModelUnavailable, calis, gorselCalis, karakterCalis, fluxGirdisi, indir, refUri, klipGirdisi, kullanim } from "./lib/klip";
import { karakterKareleri, karakterOnGirdisi, karakterPartileri, karakterSheetGirdisi, seedreamEdit } from "./lib/karakter";
import { yazDetay } from "./lib/llm";
import { altyaziBas, kesmeler, klipleriBirlestir, muzikEkle, muzikKaristir, sbSon, sure, type Satir } from "./lib/kurgu";
import { resolveTopicSound } from "./lib/topic-sound";

const { values: a, positionals } = parseArgs({
  allowPositionals: true,
  options: { karakter: { type: "string", multiple: true }, "karakter-sheet": { type: "string", multiple: true }, ses: { type: "string" }, "sb-son": { type: "boolean" }, "dry-run": { type: "boolean" }, storyboard: { type: "boolean" }, "maliyet-atla": { type: "boolean" }, onaylandi: { type: "boolean" }, "yalniz-karakter": { type: "boolean" } },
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
const verilenSheet = Object.fromEntries((a["karakter-sheet"] ?? []).map((x) => x.split("=") as [string, string]));
const IMG = p.route.image_endpoint || "bytedance/seedream/v5.5/text-to-image";
const fluxAna = p.route.video_endpoint === FLUX_VIDEO;
const kareninYolu = (shot: Shot) => path.join(K, `storyboard-${shot.n}.png`);
const fluxPrompt = (shot: Shot) => `${shot.video_prompt.replace(/\s*\(Image \d+\)/gi, "")} Keep the characters and world from the opening frame. Continuous shot. No speech, no lip movement, no on-screen text.`;

if (a["dry-run"]) {
  const uretilecek = p.characters.filter((ch) => !verilen[ch.name]).length;
  if (a["yalniz-karakter"]) {
    console.log(`karakter: ${p.characters.length}; aday üretim: ${uretilecek}; kare modeli: ${IMG}; turnaround: ${seedreamEdit(IMG) ? "var" : "yok"}`);
    process.exit(0);
  }
  console.log(`klip: ${p.route.video_endpoint}, ${klipler.length} klip, ${toplamSure} sn; karakter görseli: ${p.characters.length} (${uretilecek} üretilecek, ${IMG})`);
  console.log(`tahmini medya: ~$${p.estimated_media_usd}; altyazı: ${p.caption ? "var" : a["sb-son"] ? "yok, siyah-beyaz son" : "yok"}`);
  const girdiler = fluxAna
    ? p.shots.map((shot) => fluxGirdisi(fluxPrompt(shot), `<storyboard-${shot.n}>`, shot.duration_s))
    : klipler.map((klip) => klipGirdisi(p.route.video_endpoint, klip.prompt, p.characters.map(() => "<ref>"), klip.seconds));
  for (const { prompt, ...girdi } of girdiler) {
    console.log(JSON.stringify(girdi, null, 1));
    console.log(`\n${prompt}`);
  }
  process.exit(0);
}

if (a["maliyet-atla"] && !a.storyboard && !a["yalniz-karakter"] && (p.safety?.tier !== "satire_only" || a.onaylandi) && existsSync(path.join(K, "sonuc.mp4"))) process.exit(0);

const once = (a["yalniz-karakter"] || a["maliyet-atla"]) ? {} : await kullanim();

// 1) Karakter sayfası: verilen dosya, ya da bu klasörde daha önce üretilmiş olan (onaydan sonra yeniden üretilmez), yoksa seedream.
const videoKareleri = seedreamEdit(IMG) && p.input?.template?.id ? karakterKareleri(p.input.template.id, p.input.brief?.reference) : [];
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
    // İçerik filtresi viral referans karelerini reddederse aynı karakter yalnız tarifle bir kez daha denenir.
    const r = await karakterCalis(girdi.endpoint, girdi.input).catch(async (e) => {
      if (!/content_policy_violation/.test((e as Error).message)) throw e;
      console.log(`karakter ${i + 1}: içerik filtresi, referanssız yeniden deneniyor`);
      const yalin = karakterOnGirdisi(IMG, ch.sheet_prompt || ch.look, []);
      return karakterCalis(yalin.endpoint, yalin.input).catch(async (e2) => {
        if (!/content_policy_violation/.test((e2 as Error).message)) throw e2;
        // Filtre tarifi bilinen bir karaktere benzetiyor (ör. takım elbiseli tilki): Haiku türü ya da kıyafeti değiştirip yeniden tarif eder.
        const yeni = (await yazDetay("Rewrite this cartoon character description so it cannot be mistaken for any famous film, animation or game character. Change the species or the outfit, whichever makes it most original, keep the name, personality and story role, same length. Reply with the description only.",
          ch.look, { model: "anthropic/claude-haiku-5.5", effort: "off", maxTokens: 400 })).metin.trim();
        console.log(`karakter ${i + 1}: yeniden tarif: ${yeni.slice(0, 160)}`);
        ch.look = yeni; ch.sheet_prompt = yeni;
        writeFileSync(path.join(K, `karakter-${i + 1}-tarif.txt`), yeni);
        const son = karakterOnGirdisi(IMG, yeni, []);
        return karakterCalis(son.endpoint, son.input);
      });
    });
    if (!r.images?.[0]?.url) throw new Error(`ön karakter görseli dönmedi: ${ch.name}`);
    renameSync(await indir(r.images[0].url, `${on}.${randomUUID()}.part`), on);
  }
  const girdi = !existsSync(sheet) && karakterSheetGirdisi(IMG, ch.look, refUri(on));
  if (girdi) {
    const r = await karakterCalis(girdi.endpoint, girdi.input);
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

// Sahneye özel ek referans (ör. laptop ekranındaki arayüz): paket.ek_referans = [{ shots: [2, 3], file: "...png", label: "the laptop screen" }].
// Karakter referanslarından sonra eklenir; prompta "Image N is <label>" yazılır.
type EkRef = { shots: number[]; file: string; label: string };
const ekRefler = ((p as unknown as { ek_referans?: EkRef[] }).ek_referans ?? []).filter((e) => existsSync(e.file));
function ekRef(shot: Shot, ilk: number) {
  const ekler = ekRefler.filter((e) => e.shots.includes(shot.n));
  return { uri: ekler.map((e) => refUri(e.file)), not: ekler.map((e, i) => ` Image ${ilk + i + 1} is ${e.label}; show it exactly as in that image.`).join("") };
}
// İçerik filtresi bir kare ya da klip metnini reddederse: Haiku metni yeniden tarif edilen karakterlerle ve filtreyi
// tetikleyebilecek kısımlar (ünlü karaktere benzeyen kostüm, şiddet, korku) çıkarılmış haliyle yeniden yazar; bir kez daha denenir.
const filtre = (e: unknown) => /content_policy_violation/.test(e instanceof Error ? e.message : String(e));
async function guvenliMetin(metin: string) {
  const tarifler = p.characters.map((ch, i) => {
    const f = path.join(K, `karakter-${i + 1}-tarif.txt`);
    return `${ch.name}: ${existsSync(f) ? readFileSync(f, "utf-8") : ch.look}`;
  }).join("\n");
  const r = await yazDetay(`A content filter rejected this image or video prompt. Rewrite it so it passes: keep the scene, action and camera, describe each character only with the descriptions below, remove anything that could resemble a famous film, cartoon or game character, and soften violence, injury or fear. Same length. Reply with the prompt only.
Characters:
${tarifler}`,
    metin, { model: "anthropic/claude-haiku-5.5", effort: "off", maxTokens: 900 });
  console.log(`filtre: metin yeniden yazıldı`);
  return r.metin.trim() || metin;
}
let karelerHazir = 0;
async function storyboard() {
  const edit = seedreamEdit(IMG) ?? IMG.replace(/text-to-image$/, "edit");
  const refler = refDosya.map((on, i) => {
    const provided = verilenSheet[p.characters[i].name];
    const sheet = provided && existsSync(provided) ? provided : path.join(K, `karakter-${i + 1}-sheet.png`);
    return refUri(existsSync(sheet) ? sheet : on);
  });
  const serit = path.join(K, "storyboard.jpg");
  if (existsSync(serit) && p.shots.every((shot) => existsSync(kareninYolu(shot)))) return;
  const kareler = await karakterPartileri(p.shots, async (s) => {
    const hedef = kareninYolu(s);
    if (existsSync(hedef)) return hedef;
    const ek = ekRef(s, refler.length);
    const prompt = `${s.image_prompt} Vertical 9:16. Each character reference is one character turnaround, not multiple characters. Render a single full-frame story still, never a grid or repeated copies. Preserve material, face and outfit from the references.${ek.not}`;
    const tum = [...refler, ...ek.uri];
    const girdi = tum.length ? { image_urls: tum } : {};
    const uc = refler.length ? edit : IMG;
    const r = await gorselCalis(uc, { prompt, ...girdi, image_size: "portrait_16_9" }).catch(async (e) => {
      if (!filtre(e)) throw e;
      return gorselCalis(uc, { prompt: await guvenliMetin(prompt), ...girdi, image_size: "portrait_16_9" });
    });
    if (!r.images?.[0]?.url) throw new Error(`Storyboard karesi dönmedi: ${s.n}`);
    renameSync(await indir(r.images[0].url, `${hedef}.${randomUUID()}.part`), hedef);
    console.log(`kare hazır ${++karelerHazir}/${p.shots.length}`);
    return hedef;
  });
  const geciciSerit = path.join(K, `storyboard-${randomUUID()}.jpg`);
  const yukseklik = kareler.length > 8 ? 540 : 900;
  execFileSync("ffmpeg", ["-v", "error", "-y", ...kareler.flatMap((k) => ["-i", k]), "-filter_complex",
    `${kareler.map((_, i) => `[${i}]scale=-2:${yukseklik}[k${i}]`).join(";")};${kareler.map((_, i) => `[k${i}]`).join("")}hstack=${kareler.length}`, geciciSerit]);
  renameSync(geciciSerit, serit);
}

if ((a.storyboard || orta) && !a.onaylandi) {
  await storyboard();
  console.log(`storyboard: ${path.join(K, "storyboard.jpg")}\nonaydan sonra: npx tsx uret-plan.ts ${paketYolu} --onaylandi`);
  process.exit(0);
}

const ham = path.join(K, "ham.mp4");
const hamKlipler: string[] = [];
const gercekRotalar: string[] = [];
const fluxCekimleri = new Set<number>();
const refler = refDosya.map(refUri);

async function render(endpoint: string, input: ReturnType<typeof klipGirdisi> | ReturnType<typeof fluxGirdisi>) {
  const kimlik = createHash("sha256").update(JSON.stringify([endpoint, input])).digest("hex").slice(0, 16);
  const dosya = path.join(K, `klip-${kimlik}.mp4`);
  if (!existsSync(dosya)) {
    const r = await calis(endpoint, input);
    if (!r.video?.url) throw new Error("Model video dosyası döndürmedi.");
    renameSync(await indir(r.video.url, `${dosya}.${randomUUID()}.part`), dosya);
  }
  return dosya;
}

// Videonun sesini whisper ile kelime kelime zamanlar; plandaki repliklerin kelimeleri bu zamanlara sırayla oturur
// (kelime sayısı çok farklıysa duyulan metin yazılır). Parça: en çok 4 kelime, 0,6 sn sessizlik ya da noktalama yeni parça açar.
async function konusmaAltyazisi(video: string, replikler: string[]): Promise<Satir[]> {
  const kayit = path.join(K, "altyazi-kelime.json");
  let kelimeler: { timestamp: [number, number]; text: string }[];
  if (existsSync(kayit)) kelimeler = JSON.parse(readFileSync(kayit, "utf-8"));
  else {
    const mp3 = execFileSync("ffmpeg", ["-v", "error", "-i", video, "-vn", "-ac", "1", "-ar", "16000", "-b:a", "48k", "-f", "mp3", "pipe:1"]);
    const r = await calis("fal-ai/whisper", { audio_url: `data:audio/mpeg;base64,${mp3.toString("base64")}`, chunk_level: "word", task: "transcribe" });
    kelimeler = (r.chunks ?? []).filter((c: { timestamp: number[] }) => Number.isFinite(c.timestamp?.[0]) && Number.isFinite(c.timestamp?.[1]));
    if (!kelimeler.length) throw new Error("konuşma bulunamadı");
    writeFileSync(kayit, JSON.stringify(kelimeler));
  }
  // Whisper cümlenin ilk kelimesine sessizliği de katar: kelime en çok 1 sn sürer.
  kelimeler = kelimeler.map((k) => ({ ...k, timestamp: [Math.max(k.timestamp[0], k.timestamp[1] - 1), k.timestamp[1]] as [number, number] }));
  // Sahne bazlı üretimde yalnız repliği olan sahnelerdeki kelimeler sayılır (model başka sahnede ses çıkarırsa altyazı olmaz).
  const sahneOf = (t: number) => araliklar ? [...araliklar].find(([, [a, b]]) => t >= a && t < b) : undefined;
  if (araliklar) kelimeler = kelimeler.filter((k) => { const s = sahneOf(k.timestamp[0]); return s && p.shots.find((x) => x.n === s[0])?.dialogue?.length; });
  const plan = replikler.join(" ").split(/\s+/).filter(Boolean);
  // Duyulan kelimeler plandaki repliğe sırayla eşlenir; modelin fazladan söylediği ya da tekrarladığı kelime altyazı olmaz.
  // Eşleşme planın yarısını tutmazsa (model bambaşka konuştuysa) duyulan metin yazılır.
  const sade = (t: string) => t.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").replace(/[^\p{L}\p{N}]/gu, "");
  const ayni = (a: string, b: string) => sade(a) === sade(b);
  let j = 0;
  const eslesen = kelimeler.map((k, i) => {
    const ileri = plan.slice(j, j + 3).findIndex((w) => ayni(w, k.text));
    if (ileri >= 0) { j += ileri + 1; return plan[j - 1]; }
    // Model kelimeyi farklı telaffuz ettiyse ("poor" → "pur"): sonraki duyulan kelime planın bir sonrakini tutuyorsa ya da replik sonuysa bu, planın sıradaki kelimesidir.
    const sonraki = kelimeler[i + 1];
    if (j < plan.length && (sonraki ? ayni(plan[j + 1] ?? "", sonraki.text) : j === plan.length - 1)) return plan[j++];
    return "";
  });
  const yakin = j >= plan.length * 0.5;
  const metin = yakin ? eslesen : kelimeler.map((k) => k.text.trim());
  const satirlar: Satir[] = [];
  let bas = 0, son = 0, parca: string[] = [];
  const kapat = () => { if (parca.length) satirlar.push([bas, son + 0.2, parca.join(" ")]); parca = []; };
  let sahne: number | undefined;
  kelimeler.forEach((k, i) => {
    if (!metin[i]) return;
    const buSahne = sahneOf(k.timestamp[0])?.[0];
    if (parca.length && (parca.length >= 4 || k.timestamp[0] - son > 0.6 || /[.!?…]$/.test(parca.at(-1)!) || buSahne !== sahne)) kapat();
    if (!parca.length) { bas = k.timestamp[0]; sahne = buSahne; }
    parca.push(metin[i]);
    son = k.timestamp[1];
  });
  kapat();
  // Parçalar üst üste binmez ve kendi sahnesinin sonunu aşmaz.
  return satirlar.map(([a, b, t], i) => {
    const sonraki = satirlar[i + 1]?.[0] ?? Infinity;
    const sahneSonu = sahneOf(a)?.[1][1] ?? Infinity;
    return [a, Math.min(b, sonraki - 0.05, sahneSonu), t] as Satir;
  });
}

// Sahne bazlı üretim (Omni ve FLUX): her çekim ayrı bir 5 sn video isteği, kesilmeden art arda eklenir.
// Kesmede ölecek saniyeler bilerek göze alınır; karşılığında her sahne kendi başlangıcından, replik kendi sahnesinde (Cenker, 2026-11-28).
const SAHNE_SN = 5;
const cekimBazli = [FLUX_VIDEO, OMNI_VIDEO].includes(p.route.video_endpoint);
let araliklar: Map<number, [number, number]> | null = null;
let sbHazir: Promise<void> | undefined;
async function sahneUret(endpoint: string, shot: Shot) {
  if (endpoint === FLUX_VIDEO) {
    await (sbHazir ??= storyboard());
    const metin = fluxPrompt(shot), kare = refUri(kareninYolu(shot));
    return render(endpoint, fluxGirdisi(metin, kare, SAHNE_SN)).catch(async (e) => {
      if (!filtre(e)) throw e;
      return render(endpoint, fluxGirdisi(await guvenliMetin(metin), kare, SAHNE_SN));
    });
  }
  const tek = { ...shot, start_s: 0, end_s: SAHNE_SN, duration_s: SAHNE_SN };
  const ek = ekRef(shot, refler.length);
  const metin = clipPrompt({ shots: [tek], characters: p.characters }, p.input.template) + ek.not;
  return render(endpoint, klipGirdisi(endpoint, metin, [...refler, ...ek.uri], SAHNE_SN)).catch(async (e) => {
    if (!filtre(e)) throw e;
    return render(endpoint, klipGirdisi(endpoint, await guvenliMetin(metin), [...refler, ...ek.uri], SAHNE_SN));
  });
}
if (cekimBazli) {
  const primary = p.route.video_endpoint;
  const fallback = p.route.fallback_video_endpoint;
  let hazir = 0; // ilerleme satırı (Studio "sahne 2/4" gösterir)
  const sahneler = await karakterPartileri(p.shots, async (shot) => {
    const bitti = <T,>(r: T) => (console.log(`çekim hazır ${++hazir}/${p.shots.length}`), r);
    try { return bitti({ dosya: await sahneUret(primary, shot), rota: primary }); }
    catch (error) {
      if (!fallback || (primary !== OMNI_VIDEO && !(error instanceof ModelUnavailable))) throw error;
      console.log(`Çekim ${shot.n}: ${primary} → ${fallback} (${error instanceof Error ? error.message : error})`);
      return bitti({ dosya: await sahneUret(fallback, shot), rota: fallback });
    }
  });
  const cekimSureleri = klipleriBirlestir(sahneler.map((s) => s.dosya), ham);
  araliklar = new Map();
  let t = 0;
  p.shots.forEach((shot, i) => {
    araliklar!.set(shot.n, [t, t + cekimSureleri[i]]);
    t += cekimSureleri[i];
    gercekRotalar.push(sahneler[i].rota);
    if (sahneler[i].rota === FLUX_VIDEO) fluxCekimleri.add(shot.n);
  });
}

let global = 0;
for (const [i, klip] of (cekimBazli ? [] : klipler).entries()) {
  const offset = global;
  global += klip.seconds;
  const sahneler = p.shots.filter((s) => (s.start_s ?? 0) >= offset && (s.start_s ?? 0) < global);
  async function modelle(endpoint: string) {
    if (endpoint === FLUX_VIDEO) {
      await storyboard();
      const kesitler = await karakterPartileri(sahneler, async (shot) => {
        const kaynak = await render(endpoint, fluxGirdisi(fluxPrompt(shot), refUri(kareninYolu(shot)), shot.duration_s));
        const kesit = path.join(K, `kesit-${shot.n}-${path.basename(kaynak)}`);
        if (!existsSync(kesit)) execFileSync("ffmpeg", ["-v", "error", "-y", "-i", kaynak, "-t", String(shot.duration_s), "-an", "-c:v", "libx264", kesit]);
        return kesit;
      });
      const toplu = path.join(K, `flux-klip-${i + 1}.mp4`);
      klipleriBirlestir(kesitler, toplu);
      sahneler.forEach((s) => fluxCekimleri.add(s.n));
      return toplu;
    }
    const prompt = fluxAna ? clipPrompt({
      shots: sahneler.map((s) => ({ ...s, start_s: (s.start_s ?? offset) - offset, end_s: (s.end_s ?? global) - offset })),
      characters: p.characters,
    }, p.input.template) : klip.prompt;
    return render(endpoint, klipGirdisi(endpoint, prompt, refler, klip.seconds));
  }
  const primary = p.route.video_endpoint;
  const fallback = p.route.fallback_video_endpoint;
  let used = primary;
  const result = await modelle(primary).catch((error) => {
    // Omni her hatada (422 doğrulama, içerik flag'i, FAILED, boş video) FLUX'a düşer; diğer rotalar yalnız erişim hatasında.
    if (!fallback || (primary !== OMNI_VIDEO && !(error instanceof ModelUnavailable))) throw error;
    used = fallback;
    console.log(`Klip ${i + 1}: ${primary} → ${fallback} (${error instanceof Error ? error.message : error})`);
    return modelle(fallback);
  });
  gercekRotalar.push(used);
  hamKlipler.push(result);
}
if (hamKlipler.length === 1) copyFileSync(hamKlipler[0], ham);
const sureler = cekimBazli ? [] : klipler.length > 1 ? klipleriBirlestir(hamKlipler, ham) : [sure(ham)];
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
const altyazi = p.caption?.lines?.length ? p.caption.lines : p.shots
  .filter((s) => fluxCekimleri.has(s.n) && s.dialogue?.length)
  .map((s) => ({ shot: s.n, text: s.dialogue!.map((line) => line.line).join(" / ") }));
const sessiz = p.sound?.mute_model_audio || gercekRotalar.every((endpoint) => endpoint === FLUX_VIDEO);
let konusma: Satir[] = [];
if (altyazi.length) {
  // Plandaki çekim sınırı, 1,5 sn içindeki gerçek kesmeye oturur; altyazı bir sonraki sahneye taşmaz.
  const cuts = araliklar ? [] : kesmeler(ham);
  const oturt = (t: number) => {
    const yakin = cuts.reduce((en, c) => Math.abs(c - t) < Math.abs(en - t) ? c : en, Infinity);
    return Math.abs(yakin - t) <= 1.5 ? yakin : t;
  };
  const sinir = (t: number) => t <= 0.01 ? 0 : oturt(kurguZamani(t));
  const plandan: Satir[] = altyazi.map((l) => {
    const aralik = araliklar?.get(l.shot);
    if (aralik) return [aralik[0], aralik[1] + 0.2, l.text] as Satir;
    const s = p.shots.find((x) => x.n === l.shot);
    const son = s?.n === p.shots.length ? kurguZamani(toplamSure) + 0.3 : sinir(Number(s?.end_s ?? toplamSure));
    return [sinir(Number(s?.start_s ?? 0)), son, l.text];
  });
  // Konuşan videoda altyazı, sesin kelime zamanlarından: yalnız söylendiği anda görünür.
  const satirlar = !sessiz && gercekRotalar.some((e) => e !== FLUX_VIDEO)
    ? await konusmaAltyazisi(ham, altyazi.map((l) => l.text)).catch((e) => (console.log(`Konuşma zamanlaması alınamadı, plan zamanı kullanılıyor: ${e.message}`), plandan))
    : plandan;
  if (!sessiz) konusma = satirlar.filter(([start, end]) => p.shots.some((shot) => {
    if (!shot.dialogue?.length) return false;
    const [first, last] = araliklar?.get(shot.n) ?? [kurguZamani(Number(shot.start_s)), kurguZamani(Number(shot.end_s))];
    return start < last && end > first;
  }));
  altyaziBas(ham, geciciSonuc, satirlar, sessiz);
} else if (a["sb-son"]) sbSon(ham, geciciSonuc, 3, sessiz);
else altyaziBas(ham, geciciSonuc, [], sessiz);
writeFileSync(path.join(K, "klip-rotalari.json"), JSON.stringify(gercekRotalar));
// A soundtrack backed by the topic's trend clips takes precedence over the template's example audio.
// Sude's trend sound: the topic's trend clip, else the template's example audio. If it fails or finds nothing,
// Cenker's rule applies: a video without dialogue stays silent (Cenker, 2026-11-29). Music is never generated.
const konusmali = p.shots.some((s) => (s.dialogue ?? []).length > 0);
let sesEklendi = false;
try {
  const konuSesi = await resolveTopicSound(p.input?.topic).catch(() => null);
  const sablonSesi = a.ses && existsSync(a.ses) && !konusmali ? a.ses : null;
  if (konuSesi || sablonSesi) {
    const sesli = path.join(K, `sonuc-ses-${randomUUID()}.mp4`);
    if (konuSesi) {
      muzikKaristir(geciciSonuc, konuSesi.file, sesli, konusma);
      const { id, title, artist } = konuSesi;
      writeFileSync(path.join(K, "konu-sesi.json"), JSON.stringify({ id, title, artist }));
      console.log(`konu sesi: ${title} · ${artist}`);
    } else if (sablonSesi) {
      muzikEkle(geciciSonuc, sablonSesi, sesli);
      console.log(`şablon sesi: ${sablonSesi}`);
    }
    renameSync(sesli, geciciSonuc);
    sesEklendi = true;
  }
} catch (e) { console.log(`trend sesi eklenemedi, sessiz kalıyor: ${(e as Error).message.slice(0, 160)}`); }
if (sesEklendi) writeFileSync(path.join(K, "ses-eklendi"), "1");
renameSync(geciciSonuc, sonuc);

if (a["maliyet-atla"]) process.exit(0);
await new Promise((x) => setTimeout(x, 30000));
const sonra = await kullanim();
const fark = Object.fromEntries(Object.keys(sonra).map((k) => [k, +((sonra[k] ?? 0) - (once[k] ?? 0)).toFixed(3)]).filter(([, v]) => (v as number) > 0.001));
writeFileSync(path.join(K, "maliyet.json"), JSON.stringify(fark, null, 1));
console.log(`maliyet ${JSON.stringify(fark)}\n${sonuc}`);
