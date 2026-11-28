import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseEnv } from "node:util";

function backendOrigin() {
  if (process.env.BACKEND_ORIGIN) return process.env.BACKEND_ORIGIN;
  try {
    return parseEnv(readFileSync(resolve(process.cwd(), "../.env"), "utf8")).BACKEND_ORIGIN ?? "http://127.0.0.1:3241";
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return "http://127.0.0.1:3241";
  }
}

export function backendUrl(path: string) {
  const url = new URL(backendOrigin());
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) throw new Error("BACKEND_ORIGIN geçersiz.");
  const relative = new URL(path, "http://internal.invalid");
  url.pathname = relative.pathname;
  url.search = relative.search;
  return url;
}

export async function backendJson<T>(path: string): Promise<T | null> {
  const response = await fetch(backendUrl(path), { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Backend HTTP " + response.status);
  return response.json() as Promise<T>;
}
