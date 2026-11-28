// Çek ve tut: viral kayıtlar vidIQ'dan gelir, havuzda (creative/havuz/viral.jsonl) tutulur.
import "./env";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { anahtar } from "./env";

export type RefKaynagi = "yok" | "uretilen" | "kullanici" | "cekim";

export type Kayit = {
  id: string;
  url: string;
  platform: "tiktok" | "instagram";
  creator: string;
  caption?: string;
  views: string;
  outlier?: number | null;
  tarih?: string;
  concept: string;
  niche?: string;
  hook_0_3s: { visual?: string; text?: string; audio?: string };
  format: { style?: string; template?: string; is_looped?: string };
  effort: { time?: string; barrier?: string };
  execution?: { pacing?: string; text_overlays?: string; visual_changes?: string };
  audio?: { audio_mix?: string; music_track?: string; sfx_present?: string };
  kategori: string;
  ref_kaynagi: RefKaynagi;
  ref_gerekce?: string;
  video_dosyasi?: string | null;
  insan?: boolean;
  gun1?: boolean;
  oncelik?: number;
};

export const CREATIVE = path.resolve(process.cwd(), "..", "creative");
const HAVUZ = path.join(CREATIVE, "havuz", "viral.jsonl");

export function havuz(): Kayit[] {
  if (!existsSync(HAVUZ)) return [];
  return readFileSync(HAVUZ, "utf-8")
    .split("\n")
    .filter((s) => s.trim())
    .map((s) => JSON.parse(s) as Kayit);
}

// Tut: id'ye göre tekilleştirip ekler, kaç yeni kayıt girdiğini döner.
export function havuzaEkle(yeni: Kayit[]) {
  const mevcut = havuz();
  const idler = new Set(mevcut.map((k) => k.id));
  const eklenen = yeni.filter((k) => k.id && !idler.has(k.id));
  mkdirSync(path.dirname(HAVUZ), { recursive: true });
  writeFileSync(HAVUZ, [...mevcut, ...eklenen].map((k) => JSON.stringify(k)).join("\n") + "\n");
  return eklenen.length;
}

export function videoYolu(id: string) {
  const ad = path.basename(id).replace(/[^\w-]/g, "");
  for (const p of ["instagram", "tiktok"]) {
    const dosya = path.join(CREATIVE, "ciktilar", "havuz-video", `${p}-${ad}.mp4`);
    if (existsSync(dosya)) return dosya;
  }
  return null;
}

// Çek: vidIQ'nun REST'i yok, MCP sunucusuna JSON-RPC ile gidilir. Yanıt markdown metindir.
export async function vidiqAra(sorgu: string, adet = 15): Promise<string> {
  const key = anahtar("VIDIQ_KEY");
  if (!key) throw new Error("VIDIQ_KEY yok");
  let oturum: string | null = null;
  let sira = 0;
  const rpc = async (method: string, params?: object, bildirim = false) => {
    const govde = { jsonrpc: "2.0", method, ...(params && { params }), ...(!bildirim && { id: ++sira }) };
    const r = await fetch("https://mcp.vidiq.com/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: `Bearer ${key}`,
        ...(oturum ? { "Mcp-Session-Id": oturum, "MCP-Protocol-Version": "2025-06-18" } : {}),
      },
      body: JSON.stringify(govde),
    });
    oturum = r.headers.get("mcp-session-id") ?? oturum;
    if (!r.ok) throw new Error(`vidIQ ${r.status}`);
    if (bildirim) return null;
    const metin = await r.text();
    const parcalar = r.headers.get("content-type")?.includes("event-stream")
      ? metin.split("\n").filter((s) => s.startsWith("data:")).map((s) => JSON.parse(s.slice(5)))
      : [JSON.parse(metin)];
    const c = parcalar.find((m) => m.id === govde.id);
    if (c?.error) throw new Error(`vidIQ: ${c.error.message}`);
    return c?.result;
  };
  await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "content-brain", version: "0.1" } });
  await rpc("notifications/initialized", undefined, true);
  const sonuc = await rpc("tools/call", {
    name: "vidiq_instagram_tiktok_outlier_search",
    arguments: {
      query: sorgu,
      resultsPerPlatform: adet,
      viewsMin: 500000,
      excludeContentIds: havuz().map((k) => k.id).slice(-100),
      audienceQuery: "Culture/Region: Global; Global: true; Demographics: general short-form viewers 16-35;",
    },
  });
  return (sonuc?.content ?? []).map((p: { text?: string }) => p.text ?? "").join("\n");
}
