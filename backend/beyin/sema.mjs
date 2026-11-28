import "../config.mjs";
// node beyin/sema.mjs  ->  modeller/*.md içindeki <!-- ayar --> bloklarını fal OpenAPI şemasından yeniler.
// Üretim yapmaz; şema herkese açık ve ücretsiz.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const KLASOR = new URL("./modeller/", import.meta.url);

function tip(q) {
  const tek = (x) => (x.enum ? x.enum.map((e) => `\`${e}\``).join(", ") : x.type ?? (x.$ref ? x.$ref.split("/").pop() : ""));
  if (q.anyOf) return q.anyOf.map(tek).filter((t) => t && t !== "null").join(" | ");
  return tek(q);
}

for (const ad of readdirSync(KLASOR).filter((f) => f.endsWith(".md"))) {
  const yol = new URL(ad, KLASOR);
  const md = readFileSync(yol, "utf-8");
  const endpoint = md.match(/^endpoint:\s*(.+)$/m)?.[1]?.trim();
  if (!endpoint) continue;
  const r = await fetch(`https://fal.ai/api/openapi/queue/openapi.json?endpoint_id=${encodeURIComponent(endpoint)}`);
  if (!r.ok) {
    console.log(ad, "şema yok", r.status);
    continue;
  }
  const semalar = (await r.json()).components?.schemas ?? {};
  const girdi = Object.entries(semalar).find(([k]) => k.endsWith("Input"))?.[1];
  if (!girdi) {
    console.log(ad, "Input şeması yok");
    continue;
  }
  const zorunlu = new Set(girdi.required ?? []);
  const satirlar = Object.entries(girdi.properties ?? {}).map(
    ([p, q]) => `| \`${p}\`${zorunlu.has(p) ? " *" : ""} | ${tip(q).replace(/\|/g, "/")} | ${q.default !== undefined ? `\`${JSON.stringify(q.default)}\`` : ""} |`,
  );
  const blok = `<!-- ayar -->\n\`${endpoint}\` şeması, ${new Date().toISOString().slice(0, 10)}. * zorunlu.\n\n| Alan | Değer | Varsayılan |\n| --- | --- | --- |\n${satirlar.join("\n")}\n<!-- /ayar -->`;
  writeFileSync(yol, md.replace(/<!-- ayar -->[\s\S]*?<!-- \/ayar -->/, blok));
  console.log(ad, satirlar.length, "alan");
}
