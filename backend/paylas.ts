// Publish one local MP4 as an Instagram Reel: npx tsx paylas.ts <video.mp4> "caption"
import { existsSync } from "node:fs";
import { publishFile } from "./lib/ig-direct";

const [file, caption = "made with fal #madewithfal"] = process.argv.slice(2);
if (!file || !existsSync(file)) { console.error('usage: npx tsx paylas.ts <video.mp4> "caption"'); process.exit(1); }
publishFile(file, caption, undefined, (s) => console.log(s))
  .then((r) => console.log(`published @${r.username} ${r.permalink || r.mediaId}`))
  .catch((e) => { console.error("failed:", (e as Error).message); process.exit(1); });
