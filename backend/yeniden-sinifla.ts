// npx tsx yeniden-sinifla.ts  ->  havuzdaki tüm kayıtları 20 template'e (lib/sablonlar.ts) göre yeniden sınıflar; gun1 ve oncelik yeniden hesaplanır.
// Yalnız LLM (metin), medya yok. Yedek: havuz/viral.yedek-20261128.jsonl.
import "./lib/env";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { BACKEND_ROOT } from "./config.mjs";
import { havuz } from "./lib/kaynak";
import { oku, TURLER } from "./lib/brain";
import { SABLONLAR } from "./lib/sablonlar";
import { yaz, jsonAl } from "./lib/llm";

const l = havuz();
const SISTEM = `Kısa viral video kayıtlarını türlere ayır. Türler (id: ne):
${SABLONLAR.map((t) => `${t.id}: ${t.etiket}. ${t.kalip}`).join("\n")}
kesim-sayac: 3D bıçakla kesme ve sayaç
fizik-simulasyon: top, düşen nesne, oyun benzeri simülasyon
surreal-asmr: hidrolik pres, ezme, tatmin edici ASMR
diger: hiçbiri (gerçek insan vlog, ürün tanıtımı, dudak senkronu, UGC)
Yalnız JSON nesnesi döndür: {"<id>": "<tür id>"}.`;

const yeni: Record<string, string> = {};
for (let i = 0; i < l.length; i += 40) {
  const parti = l.slice(i, i + 40).map((k) => ({ id: k.id, concept: k.concept, kanca: k.hook_0_3s?.visual, sablon: k.format?.template, caption: k.caption?.slice(0, 120) }));
  Object.assign(yeni, jsonAl<Record<string, string>>(await yaz(SISTEM, JSON.stringify(parti), 4000), "{", "}"));
  console.log(`parti ${i / 40 + 1}`);
}
const gecerli = new Set([...TURLER, "diger"]);
const sonuc = l.map((k) => {
  const kategori = gecerli.has(yeni[k.id]) ? yeni[k.id] : k.kategori;
  const b = oku({ ...k, kategori, gun1: undefined, oncelik: undefined });
  return { ...k, kategori, gun1: b.gun1, oncelik: b.oncelik };
});
writeFileSync(path.join(BACKEND_ROOT, "havuz", "viral.jsonl"), sonuc.map((k) => JSON.stringify(k)).join("\n") + "\n");
const say: Record<string, [number, number]> = {};
for (const k of sonuc) {
  const s = (say[k.kategori] ??= [0, 0]);
  s[0]++;
  if (k.gun1) s[1]++;
}
for (const [t, [n, g]] of Object.entries(say).sort((a, b) => b[1][0] - a[1][0])) console.log(`${t}: ${n} kayıt, ${g} üretilebilir`);
