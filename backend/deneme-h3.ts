// npx tsx deneme-h3.ts <kayit-id> <klip-model-md> [storyboard.json]   (ör. omni-flash-1-1 | h3-max-i2v | h3-max-reference)
// storyboard.json verilirse (senaryo.ts önizlemesi) yeniden yazılmaz, onaylanan storyboard üretilir.
// Bir viral örnek için storyboard -> kare ya da karakter sayfası -> klipler -> birleştirme. Çıktı ciktilar/deneme/<id>-<model>/.
// Para harcar: yalnız Cenker'in onayladığı denemelerde çalıştırılır.
import "./lib/env";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { birlestir } from "./birlestir";
import path from "node:path";
import { havuz } from "./lib/kaynak";
import { oku } from "./lib/brain";
import { storyboardYaz, type Storyboard } from "./lib/pipeline";
import { coz, model } from "./lib/beyinler";
import { anahtar } from "./lib/env";

const [id, klipModel, hazir] = process.argv.slice(2);
if (!id || !klipModel) throw new Error("kullanım: npx tsx deneme-h3.ts <kayit-id> <klip-model-md>");

const H = { Authorization: `Key ${anahtar("FAL_KEY")}`, "Content-Type": "application/json" };
const bakiye = async () =>
  (await (await fetch("https://api.fal.ai/v1/account/billing?expand=credits", { headers: H })).json()).credits?.current_balance as number;

async function calistir(endpoint: string, input: object): Promise<any> {
  const r = await fetch(`https://queue.fal.run/${endpoint}`, { method: "POST", headers: H, body: JSON.stringify(input) });
  if (!r.ok) throw new Error(`${endpoint} ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const { status_url, response_url } = await r.json();
  for (;;) {
    await new Promise((s) => setTimeout(s, 5000));
    const d = await (await fetch(status_url, { headers: H })).json();
    if (d.status === "COMPLETED") return (await fetch(response_url, { headers: H })).json();
    if (d.status === "FAILED" || d.error) throw new Error(`${endpoint}: ${JSON.stringify(d).slice(0, 300)}`);
  }
}

async function indir(url: string, hedef: string) {
  writeFileSync(hedef, Buffer.from(await (await fetch(url)).arrayBuffer()));
  return hedef;
}

const kayit = havuz().find((k) => k.id === id);
if (!kayit) throw new Error(`${id} havuzda yok`);
const b = oku(kayit);
const c = coz(kayit.kategori, { klip: klipModel });
const klip = c.klip.veri;
const KLASOR = path.resolve("ciktilar", "deneme", `${id}-${klipModel}`);
mkdirSync(KLASOR, { recursive: true });

const bas = await bakiye();
const t0 = Date.now();
console.log(`bakiye ${bas}  tür ${kayit.kategori}  kare ${c.kare.ad}  klip ${klipModel}`);

const sb: Storyboard = hazir ? JSON.parse(readFileSync(hazir, "utf-8")) : await storyboardYaz(b, { klip: klipModel });
writeFileSync(path.join(KLASOR, "storyboard.json"), JSON.stringify(sb, null, 1));
console.log(`storyboard: ${sb.baslik}  ${sb.sahneler.length} sahne  ${sb.sahneler.reduce((a, s) => a + Number(s.sure), 0)} sn  tahmini ~$${sb.tahmini_usd}`);
if (sb.uyarilar.length) {
  console.log("uyarılar:", sb.uyarilar);
  if (sb.uyarilar.some((u) => /sözleşmesi bozuk/.test(u))) throw new Error("H3 sözleşmesi bozuk, klibe geçilmedi");
}

const kareUc = model(c.kare.ad)!.veri.endpoint;
const referans = klip.girdi === "referans";
let refler: string[] = [];
let kareler: string[] = [];
if (referans) {
  refler = await Promise.all(
    (sb.karakterler ?? []).map(async (k, i) => {
      const r = await calistir(kareUc, { prompt: k.sheet_prompt, image_size: "portrait_4_3" });
      const url = r.images?.[0]?.url;
      await indir(url, path.join(KLASOR, `karakter-${i + 1}.png`));
      return url;
    }),
  );
  console.log(`${refler.length} karakter sayfası`);
} else {
  kareler = await Promise.all(
    sb.sahneler.map(async (s, i) => {
      const r = await calistir(kareUc, { prompt: s.kare_prompt, image_size: "portrait_16_9" });
      const url = r.images?.[0]?.url;
      await indir(url, path.join(KLASOR, `kare-${i + 1}.png`));
      return url;
    }),
  );
  console.log(`${kareler.length} sahne karesi`);
}

const klipler = await Promise.all(
  sb.sahneler.map(async (s, i) => {
    const h3 = klip.prompt_yapisi === "h3-uc-alan";
    const ortak = h3
      ? { prompt: s.klip_prompt, duration: Number(s.sure), resolution: "768P", prompt_expansion_mode: "disabled" }
      : { prompt: s.klip_prompt, duration: Math.round(Number(s.sure)), resolution: "720p", aspect_ratio: "9:16" };
    const input = referans ? { ...ortak, reference_image_urls: refler, aspect_ratio: "9:16" } : { ...ortak, image_url: kareler[i] };
    const r = await calistir(klip.endpoint, input);
    const url = r.video?.url;
    if (!url) throw new Error(`sahne ${i + 1}: video dönmedi ${JSON.stringify(r).slice(0, 200)}`);
    return indir(url, path.join(KLASOR, `klip-${i + 1}.mp4`));
  }),
);
console.log(`${klipler.length} klip`);

const sonuc = birlestir(KLASOR);

const son = await bakiye();
console.log(`bitti ${((Date.now() - t0) / 60000).toFixed(1)} dk  harcama $${(bas - son).toFixed(2)}  ${sonuc}`);
