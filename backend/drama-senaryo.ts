// npx tsx drama-senaryo.ts [kayit-id] [ton]  ->  karakter dramı senaryosunu sabit üç karakterle yazar (yalnız LLM, medya yok).
import "./lib/env";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { havuz } from "./lib/kaynak";
import { oku } from "./lib/brain";
import { coz } from "./lib/beyinler";
import { senaryoYaz } from "./lib/pipeline";

const [id = "7706053631392484616", ton = ""] = process.argv.slice(2);
const kayit = havuz().find((k) => k.id === id);
if (!kayit) throw new Error(`${id} havuzda yok`);

const ek = `- Karakterler sabit ve yalnız bunlar: Cips Kız (sarı-kırmızı buruşuk cips paketi kafalı, üzgün iri kahverengi gözlü, bej etekli kız), Brokoli (brokoli kafalı, yeşil tenli, güler yüzlü genç), Altın Tencere (parlak altın tencere kafalı, kendini beğenmiş, altın zincirli zengin). Üçü de her sahnede siyah "fal" tişörtü ve "gpu poor." nakışlı siyah şapka giyer; zenginlik kıyafetle değil mekân ve eşyayla anlatılır.
- Figüran gerekiyorsa başka yiyecek ya da mutfak eşyası kafalı karakterler. İnsan yok.
- Hedef süre 30 sn. Klip modeli H3, tek çağrıda en çok 15 sn ve birkaç çekim; senaryo iki 15 sn'lik yarıya bölünebilir olmalı, ilk yarının sonu bir dönüşle biter.
- Kalıptaki iki dönüşlü melodram: iyilik, ihanet ve aşağılanma, sürpriz kurtarıcı. Hızlı kesmeler.
- Konuşma ağızdan değil, çok kısa İngilizce altyazıyla. Kelime bütçesine uy.${ton ? `
- Ton: ${ton}` : ""}`;

const sn = await senaryoYaz(oku(kayit), coz(kayit.kategori, { klip: "h3-max-reference" }), ek);
const klasor = path.resolve("ciktilar", "deneme", `${id}-drama-senaryo`);
mkdirSync(klasor, { recursive: true });
writeFileSync(path.join(klasor, "senaryo.json"), JSON.stringify(sn, null, 1));
console.log(`# ${sn.baslik}  (${sn.sure} sn, ${sn.ilerleme})`);
console.log(`öncül: ${sn.oncul}\nistek: ${sn.istek}\nihtiyaç: ${sn.ihtiyac}\ndönüş: ${sn.donus}`);
for (const v of sn.vuruslar) console.log(`- ${v.ad} ${v.bas}-${v.son}: ${v.ne_olur}${v.ekran_yazisi ? `  [${v.ekran_yazisi}]` : ""}${v.kesme ? `  → ${v.kesme}` : ""}`);
if (sn.uyarilar.length) console.log("uyarılar:", sn.uyarilar);
