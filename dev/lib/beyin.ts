// Content brain: her tür için bir MD. Türün viral örneklerinden "neden izleniyor, nasıl üretilir" çıkarır.
// Dosyalar creative/beyin/<tur>.md; prompt katmanı bunları okur.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { CREATIVE, havuz } from "./kaynak";
import { oku } from "./brain";
import { yaz, MODEL } from "./llm";

const KLASOR = path.join(CREATIVE, "beyin");
const dosya = (tur: string) => path.join(KLASOR, `${tur.replace(/[^\w-]/g, "")}.md`);

export function beyinOku(tur: string) {
  return existsSync(dosya(tur)) ? readFileSync(dosya(tur), "utf-8") : null;
}

function ornekler(tur: string) {
  return havuz()
    .map(oku)
    .filter((b) => b.gun1 && b.kayit.kategori === tur)
    .sort((a, b) => b.oncelik - a.oncelik)
    .slice(0, 12);
}

// Anahtar yokken: örneklerden kurallı özet. Anahtar varken Sonnet sentezler.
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
    MODEL.derin,
  );
  const md = (llm ?? kuralli(tur, l)) + `\n<!-- ${llm ? MODEL.derin : "kuralli"} ${new Date().toISOString()} -->\n`;
  mkdirSync(KLASOR, { recursive: true });
  writeFileSync(dosya(tur), md);
  return { md, kaynak: llm ? MODEL.derin : "kuralli" };
}
