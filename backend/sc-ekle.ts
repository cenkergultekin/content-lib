// npx tsx sc-ekle.ts [dosya=havuz/tiktok-sc.jsonl]  ->  ham TikTok dökümündeki (ScrapeCreators ya da tarayıcı taraması) havuzda olmayan
// 300 bin üstü kayıtları sınıflandırıcıdan geçirip havuza ekler. Yalnız LLM, medya yok.
import "./lib/env";
import { readFileSync } from "node:fs";
import { havuz, havuzaEkle } from "./lib/kaynak";
import { siniflandir } from "./lib/brain";

const dosya = process.argv[2] ?? "havuz/tiktok-sc.jsonl";
const bilinen = new Set(havuz().map((k) => k.id));
const ham = readFileSync(dosya, "utf-8")
  .split(/\r?\n/)
  .filter((x) => x.trim())
  .map((x) => JSON.parse(x) as { id: string; views_n?: number; views?: string })
  .filter((x) => !bilinen.has(x.id) && (x.views_n ?? 300000) >= 300000);
console.log(`${ham.length} aday`);
let toplam = 0;
for (let i = 0; i < ham.length; i += 20) {
  const kayitlar = await siniflandir(JSON.stringify(ham.slice(i, i + 20), null, 1));
  const n = havuzaEkle(kayitlar);
  toplam += n;
  console.log(`parti ${i / 20 + 1}: ${n} yeni`);
}
const say: Record<string, number> = {};
for (const k of havuz()) say[k.kategori] = (say[k.kategori] ?? 0) + 1;
console.log(`bitti: ${toplam} yeni`, JSON.stringify(say));
