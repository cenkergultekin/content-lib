// Builds the shareable media folder at the repo root (medya/, kept out of git): the board's videos with their data
// (kutuphane/kutuphane.json) and the login wall videos (showcase/). Put the folder next to backend/ and frontend/ and
// the board and login wall play from it.
//   npx tsx medya-paketle.ts
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BACKEND_ROOT } from "./config.mjs";
import { LIBRARY_ITEMS, MEDYA_DIR, itemFile, itemUsd } from "./lib/library";

const lib = path.join(MEDYA_DIR, "kutuphane"), show = path.join(MEDYA_DIR, "showcase");
mkdirSync(lib, { recursive: true }); mkdirSync(show, { recursive: true });

// Prompt-bar videos worth keeping (made on this machine), shown like the rest of the library.
const db = JSON.parse(readFileSync(path.join(BACKEND_ROOT, "veri", "studio", "db.json"), "utf8"));
const extra = ["vid_bccc9bf37f77", "vid_8e424b13dc60", "vid_7e92b20531c3", "vid_2d117868d3cc"].flatMap((id) => {
  const v = db.videos.find((x: { id: string }) => x.id === id);
  return v?.file && existsSync(v.file) ? [{ src: v.file, title: v.title, template: v.prompt?.template?.startsWith("hamam") ? "Cockroach" : "Animal story",
    silent: Boolean(v.silent), usd: +((v.estUsd ?? 0) + 0.05).toFixed(2), sourceVideoId: id }] : [];
});

// Seedance 2.0 mascot videos (seedance-maskot.ts); usd from tokens: w*h*24fps*s/1024 at $0.014 per 1000.
const seedance = [{ dir: "2026-11-29-05-55-dance-480p", title: "Flash dances", template: "Dance", usd: 1.41 },
  { dir: "2026-11-29-06-03-gta-720p", title: "fal VI", template: "GTA", usd: 3.02 }].map((s) => ({
  src: path.join(BACKEND_ROOT, "ciktilar", "seedance", s.dir, "video.mp4"), title: s.title, template: s.template, silent: false, usd: s.usd, sourceVideoId: undefined as string | undefined }));

const rows = [
  ...LIBRARY_ITEMS.map(([dir, title, template, silent]) => ({ src: itemFile(dir), title, template, silent: Boolean(silent), usd: itemUsd(dir), sourceVideoId: undefined as string | undefined })),
  ...extra,
  ...seedance,
].filter((r) => existsSync(r.src));
const out = rows.map((r, i) => {
  const name = `${String(i + 1).padStart(2, "0")}-${r.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.mp4`;
  copyFileSync(r.src, path.join(lib, name));
  return { file: name, title: r.title, template: r.template, silent: r.silent, usd: r.usd, ...(r.sourceVideoId ? { sourceVideoId: r.sourceVideoId } : {}) };
});
writeFileSync(path.join(lib, "kutuphane.json"), JSON.stringify(out, null, 2));

const showSrc = path.join(BACKEND_ROOT, "..", "frontend", "public", "showcase");
if (existsSync(showSrc)) for (const f of readdirSync(showSrc)) copyFileSync(path.join(showSrc, f), path.join(show, f));
console.log(`medya: ${out.length} board videos, ${existsSync(show) ? readdirSync(show).length : 0} login wall files -> ${MEDYA_DIR}`);
