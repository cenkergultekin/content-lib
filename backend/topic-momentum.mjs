// Content Brain step 2: score topic momentum. Free: no network calls.
//   node topic-momentum.mjs [--in <dir>]   (default veri/trends/topic-brain-pilot)
// Needs records.ndjson (topic pilot) and clean-topics.ndjson (topic-cleanup.mjs) in the same folder.
// Writes scored-topics.ndjson and momentum-summary.json.
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { TRENDS_DIR } from "./config.mjs";
import { parseRecords } from "./lib/topic-cleanup.mjs";
import { momentumSummary, scoreTopics } from "./lib/topic-momentum.mjs";

const args = process.argv.slice(2);
const i = args.indexOf("--in");
const dir = resolve(i >= 0 ? args[i + 1] : resolve(TRENDS_DIR, "topic-brain-pilot"));

const records = parseRecords(await readFile(resolve(dir, "records.ndjson"), "utf8"));
const clean = parseRecords(await readFile(resolve(dir, "clean-topics.ndjson"), "utf8"));
const rows = scoreTopics(records, clean);
const summary = momentumSummary(rows);
await writeFile(resolve(dir, "scored-topics.ndjson"), rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
await writeFile(resolve(dir, "momentum-summary.json"), JSON.stringify(summary, null, 2) + "\n");
console.log(JSON.stringify(summary, null, 2));
