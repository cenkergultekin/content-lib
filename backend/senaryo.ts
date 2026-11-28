// npx tsx senaryo.ts <kayit-id> [klip-model-md]  ->  senaryo + storyboard, medya üretmez (yalnız LLM).
// Çıktı ciktilar/deneme/<id>-<model>-onizleme/storyboard.json; deneme-h3.ts gibi üretim betikleri bunu girdi alabilir.
import "./lib/env";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { havuz } from "./lib/kaynak";
import { oku } from "./lib/brain";
import { storyboardYaz } from "./lib/pipeline";

const [id, klip] = process.argv.slice(2);
const kayit = havuz().find((k) => k.id === id);
if (!kayit) throw new Error(`${id} havuzda yok`);
const sb = await storyboardYaz(oku(kayit), klip ? { klip } : {});
const klasor = path.resolve("ciktilar", "deneme", `${id}-${sb.rota.klip}-onizleme`);
mkdirSync(klasor, { recursive: true });
writeFileSync(path.join(klasor, "storyboard.json"), JSON.stringify(sb, null, 1));

const s = sb.senaryo!;
console.log(`# ${s.baslik}  (${s.sure} sn, ${s.ilerleme})`);
console.log(`öncül: ${s.oncul}\nistek: ${s.istek}\nihtiyaç: ${s.ihtiyac}\ndönüş: ${s.donus}`);
for (const v of s.vuruslar) console.log(`- ${v.ad} ${v.bas}-${v.son}: ${v.ne_olur}${v.ekran_yazisi ? `  [${v.ekran_yazisi}]` : ""}${v.seslendirme ? `  VO: ${v.seslendirme}` : ""}${v.kesme ? `  → ${v.kesme}` : ""}`);
console.log(`\nstoryboard: ${sb.sahneler.length} sahne, ${sb.sahneler.reduce((a, x) => a + Number(x.sure), 0)} sn, tahmini klip ~$${sb.tahmini_usd}, rota ${sb.rota.kare} -> ${sb.rota.klip}`);
if (sb.uyarilar.length) console.log("uyarılar:", sb.uyarilar);
console.log(klasor);
