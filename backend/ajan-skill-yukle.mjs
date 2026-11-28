import "./config.mjs";
// node ajan-skill-yukle.mjs  → skill/cenker-modeller/SKILL.md'yi fal Agent'a yükler ya da günceller
import { createFalClient } from "@fal-ai/client";
import { readFileSync } from "node:fs";
const agent = createFalClient().agent;
const raw = readFileSync(new URL("./skill/cenker-modeller/SKILL.md", import.meta.url), "utf8");
const [, fm, body] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
const name = fm.match(/^name: (.+)$/m)[1].trim();
const description = fm.match(/^description: (.+)$/m)[1].trim();
const mevcut = (await agent.skills.list({ search: name })).find((s) => s.name === name && s.origin !== "fal");
if (mevcut) {
  await agent.skills.save(mevcut.id, { name, description, body: body.trim() });
  console.log("güncellendi", mevcut.id);
} else {
  const { skill } = await agent.skills.create({ name, description, body: body.trim() });
  console.log("yüklendi", skill.id);
}
const s = (await agent.skills.list({ search: name })).find((x) => x.name === name);
console.log(s.origin, s.name, s.disabled ? "kapali" : "acik", s.shadowed ? "golgede" : "");
