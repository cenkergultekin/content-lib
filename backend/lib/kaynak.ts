// Çek ve tut: viral kayıtlar vidIQ'dan gelir, havuzda (backend/havuz/viral.jsonl) tutulur.
import { BACKEND_ROOT } from "../config.mjs";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { anahtar } from "./env";
import { spawnSync } from "node:child_process";

export type RefKaynagi = "yok" | "uretilen" | "kullanici" | "cekim";

export type Kayit = {
  id: string;
  url: string;
  platform: "tiktok" | "instagram" | "youtube";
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

const HAVUZ = path.join(BACKEND_ROOT, "havuz", "viral.jsonl");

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
  for (const p of ["instagram", "tiktok", "youtube"]) {
    const dosya = path.join(BACKEND_ROOT, "ciktilar", "havuz-video", `${p}-${ad}.mp4`);
    if (existsSync(dosya)) return dosya;
  }
  return null;
}

// Çek: ana kaynak vidIQ, anahtarı yoksa yedek ScrapeCreators. İkisi de sınıflandırıcıya metin verir.
export async function cek(sorgu: string, adet = 15) {
  return anahtar("VIDIQ_KEY") ? { kaynak: "vidiq", ham: await vidiqAra(sorgu, adet) } : { kaynak: "scrapecreators", ham: await scAra(sorgu, adet) };
}

// ScrapeCreators TikTok araması: bu ayın en çok beğenilenleri, 300 bin izlenme üstü, gerekli alanlara süzülmüş.
export async function scAra(sorgu: string, adet = 15): Promise<string> {
  const key = anahtar("SC_KEY");
  if (!key) throw new Error("VIDIQ_KEY ve SC_KEY yok");
  const u = `https://api.scrapecreators.com/v1/tiktok/search/keyword?query=${encodeURIComponent(sorgu)}&sort_by=most-liked&date_posted=this-month`;
  const r = await fetch(u, { headers: { "x-api-key": key } });
  if (!r.ok) throw new Error(`ScrapeCreators ${r.status}`);
  const j = await r.json();
  type Aweme = {
    aweme_id: string;
    desc?: string;
    create_time?: number;
    author?: { unique_id?: string; follower_count?: number };
    statistics?: { play_count?: number; digg_count?: number; share_count?: number };
    video?: { duration?: number };
  };
  const bilinen = new Set(havuz().map((k) => k.id));
  const l = ((j.search_item_list ?? []) as { aweme_info?: Aweme }[])
    .map((x) => x.aweme_info)
    .filter((a): a is Aweme => Boolean(a?.aweme_id) && (a!.statistics?.play_count ?? 0) >= 300000 && !bilinen.has(a!.aweme_id))
    .slice(0, adet)
    .map((a) => ({
      id: a.aweme_id,
      url: `https://www.tiktok.com/@${a.author?.unique_id}/video/${a.aweme_id}`,
      platform: "tiktok",
      creator: a.author?.unique_id,
      followers: a.author?.follower_count,
      outlier: a.author?.follower_count ? +((a.statistics?.play_count ?? 0) / a.author.follower_count).toFixed(1) : null,
      views: a.statistics?.play_count,
      likes: a.statistics?.digg_count,
      shares: a.statistics?.share_count,
      tarih: a.create_time ? new Date(a.create_time * 1000).toISOString().slice(0, 10) : undefined,
      sure_sn: a.video?.duration ? Math.round(a.video.duration / 1000) : undefined,
      caption: a.desc,
    }));
  return JSON.stringify(l, null, 1);
}

// Ücretsiz yedek (vidIQ ve ScrapeCreators kredisi bitince): YouTube araması yt-dlp ile, bu ay yüklenenler, kısa ve 300 bin izlenme üstü.
// Aynı AI içerikleri Shorts'ta da yayınlanıyor; takipçi sayısı gelmediği için outlier yok.
export function ytAra(sorgu: string, adet = 8): string {
  const u = `https://www.youtube.com/results?search_query=${encodeURIComponent(sorgu)}&sp=EgIIBA%253D%253D`;
  const r = spawnSync("yt-dlp", ["--flat-playlist", "-j", "--playlist-end", "40", u], { encoding: "utf-8", env: { ...process.env, PYTHONIOENCODING: "utf-8" }, timeout: 120000 });
  const bilinen = new Set(havuz().map((k) => k.id));
  const l = (r.stdout ?? "")
    .split(/\r?\n/)
    .filter((x) => x.trim().startsWith("{"))
    .map((x) => JSON.parse(x) as { id?: string; view_count?: number; duration?: number; title?: string; channel?: string; url?: string })
    .filter((v) => v.id && (v.view_count ?? 0) >= 300000 && (v.duration ?? 999) <= 180 && !bilinen.has(v.id))
    .sort((a, b) => (b.view_count ?? 0) - (a.view_count ?? 0))
    .slice(0, adet)
    .map((v) => ({ id: v.id, url: `https://www.youtube.com/shorts/${v.id}`, platform: "youtube", creator: v.channel, views: v.view_count, sure_sn: v.duration, caption: v.title }));
  return JSON.stringify(l, null, 1);
}

// vidIQ'nun REST'i yok, MCP sunucusuna JSON-RPC ile gidilir. Yanıt markdown metindir.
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
