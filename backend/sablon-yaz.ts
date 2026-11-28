// npx tsx sablon-yaz.ts  ->  lib/sablonlar.ts'teki 20 template'i beyin/turler/<id>.md dosyalarına yazar.
// Frontmatter'daki rota, hareket, altyazı alanları şablondan gelir; var olan gövde (Senaryo kalıbı vb.) korunur, "## Şablon" bölümü yeniden yazılır.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { BEYIN } from "./lib/beyinler";
import { SABLONLAR, type Sablon } from "./lib/sablonlar";
import { KENARDA } from "./lib/brain";

const KURALLAR = ["sahne", "sureklilik", "gercekcilik", "kompozit", "maliyet", "senaryo"];

function zamanlar(s: Sablon) {
  const n = s.cekimler.length;
  return s.cekimler.map((c, i) => {
    const a = Math.round(((s.sure * i) / n) * 10) / 10;
    const b = Math.round(((s.sure * (i + 1)) / n) * 10) / 10;
    return { a, b, c };
  });
}

function bolum(s: Sablon) {
  const omni = s.klip === "omni-flash-1-2-reference";
  const z = zamanlar(s);
  return `## Şablon

${s.kalip}

- Grup: ${s.grup}. Hareket: ${s.hareket}. Süre: ${s.sure} sn, ${z.length} çekim. Altyazı: ${s.altyazi ? "var" : "yok"}. Karakter tipi: ${s.karakter_tipi}. Anlatım: ${s.anlatim}. Viral örnek uzunluğu: ${s.viral_sure}.${s.insan ? " İnsan karakter var (3D çizgi film)." : " İnsan yok."}
- Klip: \`${s.klip}\`, yedek \`${s.yedek}\`. Karakter görseli seedream 5.5 (0,05 $): ${s.karakter}. ${omni ? "Storyboard karesi yok." : "FLUX her çekimi o çekimin storyboard karesinden başlatır."}
- Viral örnekler: ${s.ornekler.join(", ")}.

### Senaryo

${z.map((x, i) => `- Çekim ${i + 1}, ${x.a}-${x.b} sn: ${x.c}`).join("\n")}

### Prompt iskeleti

LLM senaryodaki süslü parantezleri (\`{kahraman}\` vb.) doldurur, her çekimi tek eylem ve bitiş pozuyla İngilizce yazar.

\`\`\`text
Vertical 9:16 ${s.insan ? "3D animated" : "hyperrealistic or Pixar-quality 3D"} video, ${s.sure} seconds, exactly ${z.length} shots in this order with hard cuts. Characters look exactly like the reference images (Image 1, Image 2, ...) in every shot. ${s.insan ? "Cartoon humans only, no photoreal faces." : "No humans."} No speech, no lip movement.
${z.map((x, i) => `Shot ${i + 1}, ${x.a} to ${x.b} seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].`).join("\n")}
Sound: [diegetic sounds in order], [music].
\`\`\`
${omni ? "\nOmni filtresi: çocuk ya da kız görünümlü karakter tehlikedeyse ad cinsiyetsiz, tehlike çizgi film diliyle; ambalajda \"plain unbranded\".\n" : ""}
### Altyazı

${s.altyazi ? `Kompozitte ffmpeg drawtext, çekim başına bir satır, çok kısa İngilizce; kelime bütçesi floor(sn × 2,8 × 0,9).` : `Yazı yok; anlam görüntüden. Varyant olarak yavaş çekim siyah-beyaz son kullanılabilir.`}

### Varyantlar

${s.varyantlar.map((v) => `- **${v.ad}:** ${v.ne}`).join("\n")}
`;
}

for (const s of SABLONLAR) {
  const dosya = path.join(BEYIN, "turler", `${s.id}.md`);
  const m = existsSync(dosya) ? matter(readFileSync(dosya, "utf-8")) : { data: {}, content: `\n# ${s.etiket}\n` };
  const govde = m.content.replace(/\n## Şablon[\s\S]*?(?=\n## (?!#)|$)/, "").trimEnd();
  const veri = {
    ...m.data,
    tip: "tur",
    ad: s.id,
    etiket: s.etiket,
    grup: s.grup,
    rota: { kare: "seedream-5-5", klip: s.klip, yedek_klip: s.yedek, ses: "yerlesik" },
    hareket: s.hareket,
    altyazi: s.altyazi,
    sure: s.sure,
    insan: s.insan,
    karakter_tipi: s.karakter_tipi,
    anlatim: s.anlatim,
    viral_sure: s.viral_sure,
    kurallar: KURALLAR,
    durum: (m.data as { durum?: string }).durum === "denendi" ? "denendi" : "sablon",
  };
  writeFileSync(dosya, matter.stringify(`${govde}\n\n${bolum(s)}`, veri));
  console.log(s.id);
}

// Template dışı kalanlar kenarda.
for (const ad of [...KENARDA, "yemek-asmr", "anlatim-broll"]) {
  const dosya = path.join(BEYIN, "turler", `${ad}.md`);
  if (!existsSync(dosya)) continue;
  const m = matter(readFileSync(dosya, "utf-8"));
  writeFileSync(dosya, matter.stringify(m.content, { ...m.data, durum: "kenarda" }));
}
