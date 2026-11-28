// Content brain: her tür için bir MD. Türün viral örneklerinden "neden izleniyor, nasıl üretilir" çıkarır.
// Dosyalar backend/beyin/turler/<tur>.md; frontmatter (rota, kurallar) korunur, yalnız gövde yazılır.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { BACKEND_ROOT } from "../config.mjs";
import { havuz } from "./kaynak";
import { oku } from "./brain";
import { yaz, LLM } from "./llm";

const KLASOR = path.join(BACKEND_ROOT, "beyin", "turler");
const dosya = (tur: string) => path.join(KLASOR, `${tur.replace(/[^\w-]/g, "")}.md`);

export function beyinOku(tur: string) {
  return existsSync(dosya(tur)) ? matter(readFileSync(dosya(tur), "utf-8")).content.trim() : null;
}

function ornekler(tur: string) {
  return havuz()
    .map(oku)
    .filter((b) => b.gun1 && b.kayit.kategori === tur)
    .sort((a, b) => b.oncelik - a.oncelik)
    .slice(0, 12);
}

// Örneklerden kurallı özet: LLM hata verirse yedek.
function kuralli(tur: string, l: ReturnType<typeof ornekler>) {
  const say = (dizi: (string | undefined)[]) =>
    Object.entries(dizi.filter(Boolean).reduce<Record<string, number>>((a, s) => ((a[s!] = (a[s!] ?? 0) + 1), a), {}))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([s, n]) => `${s} (${n})`)
      .join(", ");
  return `# ${tur}

## Neden izleniyor
${l.slice(0, 5).map((b) => `- ${b.kayit.views}: ${b.kayit.hook_0_3s?.visual ?? b.kayit.concept}`).join("\n")}

## Format
- Şablon: ${l[0]?.kayit.format?.template ?? "bilinmiyor"}
- Stil: ${say(l.map((b) => b.kayit.format?.style))}
- Tempo: ${say(l.map((b) => b.kayit.execution?.pacing))}
- Döngü: ${l.filter((b) => b.kayit.format?.is_looped === "true").length}/${l.length}

## Ses
- ${say(l.map((b) => b.kayit.audio?.audio_mix))}

## Üretim
- Referans: ${say(l.map((b) => b.yapilabilirlik))}

## Örnekler
${l.map((b) => `- [${b.kayit.views}](${b.kayit.url}) ${b.kayit.concept}`).join("\n")}
`;
}

export async function beyinYaz(tur: string) {
  const l = ornekler(tur);
  if (!l.length) throw new Error(`${tur} için gün 1 örneği yok`);
  const veri = l.map((b) => ({
    izlenme: b.kayit.views,
    outlier: b.kayit.outlier,
    konsept: b.kayit.concept,
    kanca: b.kayit.hook_0_3s,
    format: b.kayit.format,
    tempo: b.kayit.execution,
    ses: b.kayit.audio,
    ref: b.kayit.ref_kaynagi,
  }));
  const llm = await yaz(
    `Kısa video formatı analistisin. Verilen viral örneklerden bu tür için bir üretim beyni yaz (markdown, Türkçe, kısa).
Bölümler: "# <tür>", "## Neden izleniyor" (ortak mekanizma, 3-5 madde), "## Kanca" (ilk 3 saniyede ne olmalı), "## Format" (süre, tempo, döngü, kurgu), "## Görsel dil" (stil, ışık, kamera), "## Ses", "## Üretim kuralları" (AI video modeliyle üretirken uyulacak kurallar; insan ve ürün yok), "## Kaçın".
Yalnız örneklerde görülene dayan, uydurma istatistik yazma.`,
    `Tür: ${tur}\n\n${JSON.stringify(veri, null, 1)}`,
  ).catch(() => null);
  const md = (llm || kuralli(tur, l)) + `\n<!-- ${llm ? LLM.model : "kuralli"} ${new Date().toISOString()} -->\n`;
  mkdirSync(KLASOR, { recursive: true });
  const eski = existsSync(dosya(tur)) ? matter(readFileSync(dosya(tur), "utf-8")).data : { tip: "tur", ad: tur };
  writeFileSync(dosya(tur), matter.stringify("\n" + md, eski));
  return { md, kaynak: llm ? LLM.model : "kuralli" };
}
