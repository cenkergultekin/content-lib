import { spawn } from "node:child_process";
import { statSync } from "node:fs";
import { BACKEND_ROOT, TRENDS_DIR } from "../config.mjs";
import { resolve } from "node:path";

let running = false;
let attemptedAt = 0;
// Refresh only on demand and at most once per hour, including failures.
export function refreshContenthubTrends() {
  if (running || Date.now() - attemptedAt < 60 * 60 * 1000) return;
  try { if (Date.now() - statSync(resolve(TRENDS_DIR, "contenthub-live.json")).mtimeMs < 60 * 60 * 1000) return; } catch { /* no live snapshot yet */ }
  running = true; attemptedAt = Date.now();
  const child = spawn(process.execPath, [resolve(BACKEND_ROOT, "refresh-contenthub-trends.mjs")], { cwd: BACKEND_ROOT, stdio: "ignore", windowsHide: true });
  child.once("error", () => { running = false; });
  child.once("exit", () => { running = false; });
}
