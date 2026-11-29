import { spawnSync } from "node:child_process";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { BACKEND_ROOT, TRENDS_DIR } from "./config.mjs";

// Work in a separate directory so an interrupted or failed refresh cannot damage the last result.
const work = join(TRENDS_DIR, "contenthub-refresh");
const dir = join(work, "topic-brain-pilot");
await mkdir(work, { recursive: true });
for (const [script, ...args] of [["topic-pilot.mjs"], ["topic-cleanup.mjs", "--in", dir], ["topic-momentum.mjs", "--in", dir]]) {
  const result = spawnSync(process.execPath, [join(BACKEND_ROOT, script), ...args], { cwd: BACKEND_ROOT,
    env: { ...process.env, TRENDS_DATA_DIR: work }, encoding: "utf8", timeout: 180000, maxBuffer: 8 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error(`${script} failed: ${result.error?.message ?? result.stderr.slice(0, 500)}`);
}
const summary = JSON.parse(await readFile(join(dir, "summary.json"), "utf8"));
const momentum = JSON.parse(await readFile(join(dir, "momentum-summary.json"), "utf8"));
const rows = (await readFile(join(dir, "scored-topics.ndjson"), "utf8")).split(/\r?\n/).filter(Boolean).map(JSON.parse);
if (!summary.sourceObservations?.["google-trending-now"] || !rows.length) throw new Error("No live Google trend observations; keeping the previous snapshot");
const payload = { generatedAt: summary.generatedAt, rows, byStage: momentum.byStage, coverage: summary.coverage };
const destination = join(TRENDS_DIR, "contenthub-live.json"), temporary = `${destination}.${process.pid}.tmp`;
await writeFile(temporary, JSON.stringify(payload));
await rename(temporary, destination);
console.log(JSON.stringify({ generatedAt: payload.generatedAt, topics: rows.length, failedFeeds: summary.coverage.filter((x) => x.error).length }));
