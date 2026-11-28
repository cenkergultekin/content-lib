// Content Brain step 1: clean the topic pilot.
//   node topic-cleanup.mjs                 free: rules only, no AI call
//   node topic-cleanup.mjs --estimate      free: prints the AI pass size and rough cost
//   (news-only topics are never sent to the AI: they are context, not viral evidence)
//   node topic-cleanup.mjs --ai            AI pass through fal OpenRouter (spends fal credits)
//   Cached AI answers (ai-cleanup-cache.json) are always reused, with or without --ai.
// Options: --in <dir> (default veri/trends/topic-brain-pilot), --batch 25, --limit N (first N batches)
// Model: TOPIC_CLEANUP_MODEL, default anthropic/claude-haiku-5.5 (Sude, 2026-11-28: cheaper model).
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { TRENDS_DIR } from "./config.mjs";
import { SYSTEM_PROMPT, batchPrompt, batches, cleanTopics, cleanupSummary, parseAiRows, parseRecords,
  topicEvidence } from "./lib/topic-cleanup.mjs";

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };

const dir = resolve(option("--in", resolve(TRENDS_DIR, "topic-brain-pilot")));
const batchSize = Math.max(5, Math.min(100, Number(option("--batch", 25))));
const limit = option("--limit") ? Number(option("--limit")) : Infinity;
const model = process.env.TOPIC_CLEANUP_MODEL || "anthropic/claude-haiku-5.5";
const ENDPOINT = "https://fal.run/openrouter/router/openai/v1/chat/completions";
// Estimate from the first real run (2026-11-28, Haiku via fal): 744 topics, 30 calls, $0.085 total.
// Sonnet is roughly 5x that. Used only for the --estimate printout.
const USD_PER_TOPIC = model.includes("sonnet") ? 0.0006 : 0.000115;

const records = parseRecords(await readFile(resolve(dir, "records.ndjson"), "utf8"));
const evidence = topicEvidence(records);
// News-only topics never go to the AI pass: they are context, not candidates.
const candidates = evidence.filter((t) => t.viralObservations > 0);
// AI answers are cached per topic id, so a rerun only pays for topics it has not seen.
const cacheFile = resolve(dir, "ai-cleanup-cache.json");
const cache = existsSync(cacheFile) ? JSON.parse(await readFile(cacheFile, "utf8")) : {};
const plan = batches(candidates.filter((t) => !cache[t.id]), batchSize).slice(0, limit);

async function ask(batch) {
  const key = process.env.FAL_KEY;
  if (!key) throw new Error("FAL_KEY missing (root .env)");
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: "Key " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ model, max_tokens: 16000, temperature: 0,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, { role: "user", content: batchPrompt(batch) }] }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) throw new Error("AI HTTP " + response.status + ": " + (await response.text()).slice(0, 300));
  const body = await response.json();
  const choice = body.choices?.[0];
  const text = choice?.message?.content ?? "";
  try { return { rows: parseAiRows(text), usage: body.usage ?? null }; }
  catch (error) { throw new Error(error.message + " (finish: " + choice?.finish_reason + ", start: " + JSON.stringify(text.slice(0, 160)) + ")"); }
}

if (flag("--estimate")) {
  const inputChars = plan.reduce((s, b) => s + SYSTEM_PROMPT.length + batchPrompt(b).length, 0);
  const inTok = Math.round(inputChars / 2.5);
  const outTok = plan.reduce((s, b) => s + b.length, 0) * 210;
  const topicsToSend = plan.reduce((sum, b) => sum + b.length, 0);
  console.log(JSON.stringify({ model, topics: evidence.length, aiCandidates: candidates.length, alreadyCached: Object.keys(cache).length,
    newsOnlySkipped: evidence.length - candidates.length, calls: plan.length, topicsToSend, inputTokens: inTok, outputTokens: outTok,
    estimatedUsd: Math.round(topicsToSend * USD_PER_TOPIC * 100) / 100 }, null, 2));
  process.exit(0);
}

const aiById = new Map(Object.entries(cache));
const usage = { calls: 0, failed: 0, promptTokens: 0, completionTokens: 0, cost: 0 };
if (flag("--ai")) {
  // Four batches at a time: about 4x faster, same cost.
  const queue = [...plan.entries()];
  const worker = async () => { for (let next = queue.shift(); next; next = queue.shift()) await run(...next); };
  async function run(i, batch) {
    try {
      const { rows, usage: u } = await ask(batch);
      const known = new Set(batch.map((t) => t.id));
      for (const row of rows) if (known.has(row.id)) aiById.set(row.id, row);
      usage.calls += 1;
      usage.promptTokens += u?.prompt_tokens ?? 0;
      usage.completionTokens += u?.completion_tokens ?? 0;
      usage.cost += u?.cost ?? 0;
      console.error("batch " + (i + 1) + "/" + plan.length + ": " + rows.length + " rows");
    } catch (error) {
      usage.failed += 1;
      console.error("batch " + (i + 1) + " failed: " + error.message);
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  await writeFile(cacheFile, JSON.stringify(Object.fromEntries(aiById), null, 1) + "\n");
}

const rows = cleanTopics(evidence, aiById);
const summary = cleanupSummary(evidence, rows, { ai: flag("--ai") ? { model, ...usage, answered: aiById.size, cached: Object.keys(cache).length } : null });
await writeFile(resolve(dir, "clean-topics.ndjson"), rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
await writeFile(resolve(dir, "clean-summary.json"), JSON.stringify(summary, null, 2) + "\n");
console.log(JSON.stringify(summary, null, 2));
