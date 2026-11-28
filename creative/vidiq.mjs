// node --env-file=.env vidiq.mjs "konu" [tiktok|instagram|ikisi] [adet]
// vidIQ'nun REST API'si yok; tek kapı MCP sunucusu (https://mcp.vidiq.com/mcp).
// VIDIQ_KEY: app.vidiq.com > Account Settings > MCP altında açılan salt okunur anahtar.
// Her outlier araması 5 kredi; ham yanıt ciktilar/vidiq/ altına yazılır, tekrar çağırmadan okunur.
import { writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";

const URL_MCP = "https://mcp.vidiq.com/mcp";
const KEY = process.env.VIDIQ_KEY;
let oturum = null;
let sira = 0;

async function rpc(method, params, bildirim = false) {
  if (!KEY) throw new Error("VIDIQ_KEY yok, .env dosyasına bak");
  const govde = { jsonrpc: "2.0", method, ...(params && { params }), ...(!bildirim && { id: ++sira }) };
  const r = await fetch(URL_MCP, {
    method: "POST",
    signal: AbortSignal.timeout(45_000),
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      Authorization: `Bearer ${KEY}`,
      ...(oturum && { "Mcp-Session-Id": oturum }),
      ...(oturum && { "MCP-Protocol-Version": "2025-06-18" }),
    },
    body: JSON.stringify(govde),
  });
  oturum = r.headers.get("mcp-session-id") ?? oturum;
  if (!r.ok) throw new Error(`vidIQ ${r.status}: ${(await r.text()).slice(0, 300)}`);
  if (bildirim) return;
  const metin = await r.text();
  // Yanıt düz JSON ya da SSE olabilir; SSE'de id'si eşleşen data satırı alınır.
  const adaylar = r.headers.get("content-type")?.includes("event-stream")
    ? metin.split("\n").filter((s) => s.startsWith("data:")).map((s) => JSON.parse(s.slice(5)))
    : [JSON.parse(metin)];
  const cevap = adaylar.find((m) => m.id === govde.id);
  if (!cevap) throw new Error("vidIQ yanıtında sonuç yok");
  if (cevap.error) throw new Error(`vidIQ: ${cevap.error.message}`);
  return cevap.result;
}

async function baglan() {
  if (oturum) return;
  await rpc("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "content-lib", version: "0.1" },
  });
  await rpc("notifications/initialized", null, true);
}

export async function arac(ad, args) {
  await baglan();
  const sonuc = await rpc("tools/call", { name: ad, arguments: args });
  if (sonuc.isError) throw new Error(`vidIQ ${ad}: ${sonuc.content?.[0]?.text}`);
  return sonuc;
}

// Hesabın kendi medyanını aşan Reels/TikTok videoları; her video için konsept, hook, format, barrier döner.
export async function outlier(query, { platformlar = ["tiktok"], adet = 10, tur = "concept", ...ek } = {}) {
  return arac("vidiq_instagram_tiktok_outlier_search", {
    query,
    embeddingType: tur,
    platforms: platformlar,
    resultsPerPlatform: adet,
    audienceQuery: "Culture/Region: Global; Global: true; Demographics: general short-form viewers 16-35;",
    ...ek,
  });
}

export const bakiye = () => arac("vidiq_balance", {});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [query, p = "tiktok", adet = "10"] = process.argv.slice(2);
  if (query === "bakiye") {
    console.log((await bakiye()).content?.[0]?.text);
  } else {
    if (!query) throw new Error('kullanım: node --env-file=.env vidiq.mjs "konu" [tiktok|instagram|ikisi] [adet]');
    const platformlar = p === "ikisi" ? ["tiktok", "instagram"] : [p];
    const sonuc = await outlier(query, { platformlar, adet: Number(adet) });
    mkdirSync(new URL("./ciktilar/vidiq/", import.meta.url), { recursive: true });
    const ad = `ciktilar/vidiq/${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    writeFileSync(new URL(`./${ad}`, import.meta.url), JSON.stringify({ query, platformlar, sonuc }, null, 2));
    console.log(`${ad}  ${sonuc.content?.length ?? 0} parça  yapısal: ${Boolean(sonuc.structuredContent)}`);
  }
}
