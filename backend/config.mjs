import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const BACKEND_ROOT = fileURLToPath(new URL("./", import.meta.url));
try {
  process.loadEnvFile(fileURLToPath(new URL("../.env", import.meta.url)));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
export const TRENDS_DIR = resolve(BACKEND_ROOT, process.env.TRENDS_DATA_DIR || "veri/trends");
