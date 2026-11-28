// node --env-file=.env ajan.mjs "istek"  → fal Agent, cenker-modeller skill'i açık
import { createFalClient } from "@fal-ai/client";
const agent = createFalClient().agent;
const input = process.argv[2];
if (!input) throw new Error('kullanım: node --env-file=.env ajan.mjs "istek"');
const t = Date.now();
const r = await agent.run({ input, fal: { skills: ["cenker-modeller"] } });
console.log(JSON.stringify({ sn: ((Date.now() - t) / 1000).toFixed(1), status: r.status, phase: r.fal?.phase, conversation: r.fal?.conversation_id, metin: r.output_text, artifacts: r.artifacts, bekleyen: r.pending_inputs, hata: r.error }, null, 2));
