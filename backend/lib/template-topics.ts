// Template topics on the Trends page: total views and viral rate (median outlier: views / the creator's usual views)
// from the observed viral pool (havuz/viral.jsonl). GTA, dance and UGC are not produced yet.
import { readFileSync } from "node:fs";
import path from "node:path";
import { BACKEND_ROOT } from "../config.mjs";

const TOPICS: { id: string; name: string; about: string; kinds: string[]; soon?: boolean }[] = [
  { id: "animal-story", name: "Animal story", about: "Cute animals turned into small stories with a twist.", kinds: ["ai-hayvan-hikaye", "hayvan-pembe-dizi", "hayvan-aksiyon", "vahsi-yasam", "hayvan-spor", "hayvan-girisim"] },
  { id: "drama", name: "Drama", about: "A simple, gripping story told like a soap opera.", kinds: ["ai-karakter-drama", "yemek-intikam", "obje-tuhaf-dert", "patron-darbesi", "imparatorluk-montaji"] },
  { id: "cockroach", name: "Cockroach", about: "Absurd comedy starring a cockroach and its family.", kinds: ["hamam-baskin", "hamam-dugun"] },
  { id: "cutting", name: "Cutting", about: "Relaxing videos of things sliced again and again.", kinds: ["kesim-sayac"] },
  { id: "press", name: "Press", about: "Relaxing hydraulic press videos that squash everything flat.", kinds: ["surreal-asmr"] },
  { id: "gta", name: "GTA", about: "The new GTA game from Rockstar Games.", kinds: [], soon: true },
  { id: "dance", name: "Dance", about: "Dance videos that go viral.", kinds: [], soon: true },
  { id: "ugc", name: "UGC", about: "Creator-style videos that feel shot on a phone.", kinds: [], soon: true },
];

const num = (v: unknown) => {
  if (typeof v === "number") return v;
  const m = String(v ?? "").match(/([\d.]+)\s*([KMB]?)/i);
  return m ? Number(m[1]) * ({ "": 1, K: 1e3, M: 1e6, B: 1e9 } as Record<string, number>)[m[2].toUpperCase()] : 0;
};
const median = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

export function templateTopics() {
  let rows: { kategori?: string; views?: unknown; outlier?: unknown }[] = [];
  try { rows = readFileSync(path.join(BACKEND_ROOT, "havuz", "viral.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }); } catch { /* no pool */ }
  return TOPICS.map(({ kinds, ...t }) => {
    const mine = rows.filter((r) => kinds.includes(String(r.kategori)));
    const views = mine.reduce((s, r) => s + num(r.views), 0);
    const rate = median(mine.map((r) => Number(r.outlier) || 0).filter((x) => x > 0));
    return { ...t, soon: Boolean(t.soon), videos: mine.length, views: t.soon ? null : views, viralRate: t.soon ? null : rate };
  });
}
