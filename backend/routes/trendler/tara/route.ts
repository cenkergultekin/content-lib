import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { BACKEND_ROOT } from "../../../config.mjs";

const run = promisify(execFile);

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const originHost = URL.canParse(origin ?? "") ? new URL(origin!).host : null;
  if (!originHost || originHost !== request.headers.get("host") ||
    (request.headers.has("sec-fetch-site") && request.headers.get("sec-fetch-site") !== "same-origin")) {
    return new Response(null, { status: 403 });
  }
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) {
    return new Response(null, { status: 415 });
  }
  const form = await request.formData();
  const market = form.get("market");
  const view = form.get("view") === "template" ? "template" : "topic";
  if (market !== "TR" && market !== "GLOBAL") return new Response(null, { status: 400 });

  const query = new URLSearchParams({ market, view });
  try {
    const { stdout } = await run(process.execPath, [
      path.resolve(BACKEND_ROOT, "trends.mjs"), "--market", market, "--topic-only", "--scheduled",
    ], { timeout: 25_000, windowsHide: true, maxBuffer: 24_000 });
    query.set("scan", stdout.includes("bekleniyor") || stdout.includes("kilidi etkin") ? "cooldown" : "ok");
  } catch {
    query.set("scan", "error");
  }
  return new Response(null, { status: 303, headers: { Location: "/admin/trendler?" + query } });
}
