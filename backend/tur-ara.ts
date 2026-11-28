// npx tsx tur-ara.ts [adet=6]  ->  vidIQ kredisi bitince yedek kaynak: ScrapeCreators TikTok anahtar kelime araması, o da kredisizse
// ücretsiz YouTube araması (yt-dlp, bu ay, kısa video); template başına sorgular.
// vidIQ outlier taramasına benzer süzgeç: bu ay, 300 bin izlenme üstü, outlier = izlenme / takipçi. Sonuçlar sınıflandırıcıdan
// (20 template + kenarda kalanlar) geçip havuza eklenir. Ayrıca elle verilen vidIQ sonuçları (havuz/vidiq-ek.md) aynı yoldan girer.
import "./lib/env";
import { existsSync, readFileSync } from "node:fs";
import { scAra, ytAra, havuzaEkle } from "./lib/kaynak";
import { siniflandir } from "./lib/brain";

const adet = Number(process.argv[2] ?? 6);
const SORGULAR: Record<string, string[]> = {
  "hayvan-girisim": ["ai pigeon story business", "ai animals rich story"],
  "hayvan-pembe-dizi": ["ai cat story part 1", "ai cat drama husband"],
  "hayvan-aksiyon": ["ai cat heist", "ai animals action movie"],
  "hayvan-spor": ["ai animals football", "ai animal olympics"],
  "vahsi-yasam": ["ai wildlife hunt", "ai animal rescue documentary"],
  "yemek-intikam": ["ai fruit story revenge", "ai vegetable drama"],
  "obje-tuhaf-dert": ["ai story funny cup spoon"],
  "imparatorluk-montaji": ["tung tung sahur story", "brainrot story ai"],
  "hamam-dugun": ["cockroach wedding ai", "cockroach ai story"],
  "hibrit-yaratik": ["ai hybrid animal", "ai creature mix"],
  "oyun-strateji": ["rise of kingdoms ad", "strategy game ad cinematic"],
  "oyun-yanlis-secim": ["game fail ad", "only 1% can pass game"],
  "insan-skec": ["crazy grandma animation", "3d animation funny family"],
  "minyatur-dunya": ["ai miniature world"],
};

const parcalar: string[] = [];
for (const [tur, l] of Object.entries(SORGULAR)) {
  for (const q of l) {
    try {
      const ham = await scAra(q, adet).catch(() => ytAra(q, adet));
      const n = (JSON.parse(ham) as unknown[]).length;
      console.log(`${tur} | ${q}: ${n}`);
      if (n) parcalar.push(`# Sorgu: ${q} (hedef tür ipucu: ${tur})\n${ham}`);
    } catch (e) {
      console.log(`${tur} | ${q}: HATA ${(e as Error).message}`);
    }
  }
}
const ek = process.argv.includes("--ek") ? new URL("./havuz/vidiq-ek.md", import.meta.url) : null;
if (ek && existsSync(ek)) parcalar.push(readFileSync(ek, "utf-8"));

let toplam = 0;
for (let i = 0; i < parcalar.length; i += 4) {
  const kayitlar = await siniflandir(parcalar.slice(i, i + 4).join("\n\n"));
  const n = havuzaEkle(kayitlar);
  toplam += n;
  console.log(`parti ${i / 4 + 1}: ${kayitlar.length} kayıt, ${n} yeni`);
}
console.log(`bitti: ${toplam} yeni kayıt`);
