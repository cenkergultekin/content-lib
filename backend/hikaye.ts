// npx tsx hikaye.ts <kayit-id> [klip-model=flux-3-max-i2v] [karakter,karakter]
// Sabit karakterlerle (ciktilar/karakter/seedream-<ad>.png) senaryo + storyboard yazar, sahne karelerini seedream edit ile
// karakter görsellerinden üretir. Video üretmez; klip maliyetini liste fiyatıyla tahmin eder.
import "./lib/env";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { havuz } from "./lib/kaynak";
import { oku } from "./lib/brain";
import { storyboardYaz } from "./lib/pipeline";
import { anahtar } from "./lib/env";

const [id, klip = "flux-3-max-i2v", secim = "turuncu-kedi,beyaz-kedi"] = process.argv.slice(2);
const kayit = havuz().find((k) => k.id === id);
if (!kayit) throw new Error(`${id} havuzda yok`);

const TARIF: Record<string, string> = {
  "turuncu-kedi": "a small fluffy orange tabby kitten with big amber eyes, standing upright",
  "beyaz-kedi": "a small fluffy white kitten with big blue eyes and a pink nose, standing upright",
  brokoli: "a slim character whose head is a green broccoli floret with a friendly cartoon face, green skin, black jeans, white sneakers",
  "altin-tencere": "a slim character whose head is a shiny golden cooking pot with a confident cartoon face, golden metallic skin, black trousers",
};
const KIYAFET = `black t-shirt with a small white "fal" logo on the chest and a black cap embroidered "gpu poor."`;
const adlar = secim.split(",");

const ek = `- Karakterler sabit ve yalnız bunlar (başka ana karakter yok): ${adlar.map((a, i) => `Image ${i + 1} = ${TARIF[a]}, wearing ${KIYAFET}`).join("; ")}. Kıyafetleri her sahnede aynı.
- İnsan yok. Figüran gerekiyorsa giydirilmiş başka hayvanlar.
- Hedef süre 30 sn, 5 sahne. Klip modeli sahne başı 5-20 sn tamsayı üretir; sahne en az 5 sn.
- Kalıptaki tek mini hikaye (kanca, baskı, dönüş, ödül, ironik ya da sıcak kapanış); derleme değil.
- Altyazı çok kısa İngilizce, kelime bütçesine sığar. Replik ağızdan değil altyazıyla.`;

const b = oku(kayit);
const sb = await storyboardYaz(b, { klip }, undefined, ek);
const klasor = path.resolve("ciktilar", "deneme", `${id}-${klip}-karakter`);
mkdirSync(klasor, { recursive: true });
writeFileSync(path.join(klasor, "storyboard.json"), JSON.stringify(sb, null, 1));

const s = sb.senaryo!;
console.log(`# ${s.baslik}  (${s.sure} sn)\nöncül: ${s.oncul}\ndönüş: ${s.donus}`);
for (const v of s.vuruslar) console.log(`- ${v.ad} ${v.bas}-${v.son}: ${v.ne_olur}${v.ekran_yazisi ? `  [${v.ekran_yazisi}]` : ""}`);
if (sb.uyarilar.length) console.log("uyarılar:", sb.uyarilar);

// Karakter görselleri küçük jpeg data URI olarak referans verilir.
const refler = adlar.map((a) => {
  const jpg = execFileSync("ffmpeg", ["-v", "error", "-i", path.resolve("ciktilar", "karakter", `seedream-${a}.png`), "-vf", "scale=-2:1024", "-f", "image2", "-c:v", "mjpeg", "-q:v", "3", "pipe:1"]);
  return `data:image/jpeg;base64,${jpg.toString("base64")}`;
});
const h = { Authorization: `Key ${anahtar("FAL_KEY")}`, "Content-Type": "application/json" };
const bakiye = async () => (await fetch("https://api.fal.ai/v1/account/billing?expand=credits", { headers: h }).then((r) => r.json())).credits?.current_balance as number;
async function calis(ep: string, input: object) {
  const q = await fetch(`https://queue.fal.run/${ep}`, { method: "POST", headers: h, body: JSON.stringify(input) }).then((r) => r.json());
  for (;;) {
    await new Promise((r) => setTimeout(r, 1500));
    const st = await fetch(q.status_url, { headers: h }).then((r) => r.json());
    if (st.status === "COMPLETED") break;
    if (st.status === "FAILED" || st.error) throw new Error(JSON.stringify(st));
  }
  return fetch(q.response_url, { headers: h }).then((r) => r.json());
}

const once = await bakiye();
const onEk = `Keep the characters exactly as in the reference images (${adlar.map((a, i) => `Image ${i + 1}: ${TARIF[a]}`).join("; ")}), same ${KIYAFET}, same Pixar-quality 3D look. No humans. Vertical 9:16. `;
await Promise.all(
  sb.sahneler.map(async (sahne, i) => {
    const r = await calis("bytedance/seedream/v5.5/edit", { prompt: onEk + sahne.kare_prompt, image_urls: refler, image_size: "portrait_16_9" });
    const url = r.images?.[0]?.url;
    if (!url) throw new Error(`kare ${i + 1} ${JSON.stringify(r)}`);
    writeFileSync(path.join(klasor, `kare-${i + 1}.png`), Buffer.from(await (await fetch(url)).arrayBuffer()) as unknown as Uint8Array);
  }),
);
await new Promise((r) => setTimeout(r, 4000));
const sonra = await bakiye();

const saniye = sb.sahneler.reduce((a, x) => a + Math.max(5, Math.round(Number(x.sure))), 0);
console.log(`\n${sb.sahneler.length} sahne: ${sb.sahneler.map((x) => Math.max(5, Math.round(Number(x.sure)))).join("+")} = ${saniye} sn`);
console.log(`kareler harcama $${(once - sonra).toFixed(2)}  klip tahmini (liste) $${(saniye * 0.05525).toFixed(2)}`);
console.log(klasor);
