// Prompt agent CLI: one topic + one template (+ optional brand) -> generation prompts. No media generation.
//
//   npx tsx prompt-agent.ts --topic "Jensen Huang steps down" --template ai-karakter-drama [--brand fal] [--brand-style mascot]
//   npx tsx prompt-agent.ts --topic "Cheating partner" --template ai-karakter-drama --dry-run     (free: shows the request + cost estimate)
//   npx tsx prompt-agent.ts --list                                                                  (templates and brands)
//
// --topic       free text, or an id / label from scored-topics.ndjson, or a key / name from classic-topic-library.json
// --topic-file  where to look the topic up (default: veri/trends/content-brain/scored-topics.ndjson, veri/trends/tiktok-test/classic-topic-library.json)
// --template    template id from prompt-agent/templates.json, or a 4-part template .json file
// --brand       brand name in prompt-agent/brands/ or a .json file; --brand-style prop|punchline|meta|mascot to force one
// --image-model / --video-model  override the template's model route (model file names in beyin/modeller)
// Output: ciktilar/prompt-agent/<time>-<template>-<topic>.{json,md}
import "./lib/env";
import { mkdirSync, writeFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { BACKEND_ROOT } from "./config.mjs";
import { loadTopic, loadTemplate, loadTemplates, loadBrand, writePrompts, toMarkdown, AGENT_MODEL, type BrandStyle } from "./lib/prompt-agent";

const { values: a } = parseArgs({
  options: {
    topic: { type: "string" },
    "topic-file": { type: "string" },
    template: { type: "string" },
    brand: { type: "string" },
    "brand-style": { type: "string" },
    "image-model": { type: "string" },
    "video-model": { type: "string" },
    parts: { type: "string" },
    "dry-run": { type: "boolean" },
    list: { type: "boolean" },
    out: { type: "string" },
  },
});

if (a.list) {
  for (const t of loadTemplates()) console.log(`${t.id.padEnd(20)} ${t.accepts.padEnd(7)} ${t.shots} shots ~${t.length_s}s  ${t.name}`);
  const brands = readdirSync(path.join(BACKEND_ROOT, "prompt-agent", "brands")).map((f) => f.replace(/\.json$/, ""));
  console.log("\nbrands:", brands.join(", "));
  process.exit(0);
}
if (!a.topic || !a.template) {
  console.error('usage: npx tsx prompt-agent.ts --topic "..." --template <id> [--brand fal] [--parts 2] [--dry-run]');
  process.exit(1);
}

const topic = loadTopic(a.topic, a["topic-file"]);
const template = loadTemplate(a.template);
const brand = a.brand ? loadBrand(a.brand) : null;
const res = await writePrompts(topic, template, brand, {
  brandStyle: (a["brand-style"] as BrandStyle) ?? null,
  route: { kare: a["image-model"], klip: a["video-model"] },
  dryRun: a["dry-run"],
  parts: a.parts === undefined ? undefined : Number(a.parts),
});

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
const dir = path.resolve(a.out ?? path.join(BACKEND_ROOT, "ciktilar", "prompt-agent"));
mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const base = path.join(dir, `${stamp}-${template.id}-${slug(topic.label) || "topic"}`);

if (a["dry-run"] && res.request) {
  writeFileSync(`${base}.request.md`, `# SYSTEM\n\n${res.request.system}\n\n# USER\n\n${res.request.user}\n`);
  console.log(`dry run, no call made. topic: ${topic.label} (${topic.source}, tier ${topic.tier})`);
  console.log(`model ${AGENT_MODEL}; ~${res.estimate?.tokens} tokens, ~$${res.estimate?.usd} per call`);
  console.log(`${base}.request.md`);
} else if (res.package) {
  const p = res.package;
  writeFileSync(`${base}.json`, JSON.stringify(p, null, 1));
  writeFileSync(`${base}.md`, toMarkdown(p));
  console.log(toMarkdown(p));
  console.log(`${base}.json\n${base}.md`);
}
