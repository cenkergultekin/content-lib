import "../config.mjs";
// Günlük TikTok trending feed -> havuz/tiktok-sc.jsonl (Sude, 2026-11-28).
// Arşiv şimdiye kadar yalnız "ai ..." aramalarıyla doldu, bu yüzden manzara + yazı, yazı döngüsü, slayt gibi
// formatlar hiç girmedi. Feed aramasız gelir: ne popülerse girer, nasıl görünürse görünsün. İnsan filtresi YOK
// ("insan yok" yalnızca üretim kuralıdır, keşif kuralı değil).
//   node havuz/feed_topla.mjs [bolgeler=US,TR] [esik=100000] [sayfa=1] [--hafizasiz]
// Topladıktan sonra yeni videoları anlam hafızasına ekler (beyin/hafiza, ~$0.0001/video fal). --hafizasiz atlar.
// Maliyet: bölge başına sayfa başına 1 ScrapeCreators kredisi (varsayılan: günde 2 kredi).
import { appendFileSync, existsSync, readFileSync } from "node:fs";

const ENDPOINT = "https://api.scrapecreators.com/v1/tiktok/get-trending-feed";
const [bolgeArg = "US,TR", esikArg = "100000", sayfaArg = "1"] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const bolgeler = bolgeArg.split(",").map((b) => b.trim().toUpperCase()).filter((b) => /^[A-Z]{2}$/.test(b));
const esik = Number(esikArg);
const maxSayfa = Math.max(1, Math.min(5, Number(sayfaArg)));
const CIKTI = new URL("./tiktok-sc.jsonl", import.meta.url);
const gun = new Date().toISOString().slice(0, 10);

const kisa = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1) + "K" : String(n));
const gorulen = new Set(existsSync(CIKTI) ? readFileSync(CIKTI, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l).id) : []);

async function feed(region, cursor) {
  const key = process.env.SC_KEY;
  if (!key) throw new Error("SC_KEY eksik (kök .env)");
  const url = new URL(ENDPOINT);
  url.search = new URLSearchParams({ region, ...(cursor ? { cursor } : {}) }).toString();
  const response = await fetch(url, { headers: { "x-api-key": key }, redirect: "error", signal: AbortSignal.timeout(30_000) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) throw new Error(region + ": HTTP " + response.status + " " + String(body.error ?? body.message ?? "").slice(0, 120));
  return body;
}

// Feed yanıtı aweme_list veya items döner; ikisini de kabul et.
const ogeler = (body) => body.aweme_list ?? body.items ?? body.data ?? [];

let kredi = 0, eklenen = 0, kalan = null;
for (const bolge of bolgeler) {
  let cursor;
  for (let sayfa = 0; sayfa < maxSayfa; sayfa++) {
    let body;
    try { body = await feed(bolge, cursor); }
    catch (error) { console.error(bolge + " atlandı: " + error.message); break; } // feed bazen 500 döner (ücretsiz); diğer bölge yine çalışsın
    kredi += body.credits_charged ?? 1;
    kalan = body.credits_remaining ?? kalan;
    let bu = 0;
    for (const x of ogeler(body)) {
      const id = String(x.aweme_id ?? x.id ?? "");
      const s = x.statistics ?? x.stats ?? {};
      const izlenme = s.play_count ?? s.playCount ?? 0;
      const kullanici = x.author?.unique_id ?? x.author?.uniqueId;
      if (!id || gorulen.has(id) || izlenme < esik || x.is_ad) continue;
      gorulen.add(id); bu++; eklenen++;
      const takipci = x.author?.follower_count ?? null;
      const zaman = Number(x.create_time ?? x.createTime);
      appendFileSync(CIKTI, JSON.stringify({
        url: x.url ?? (kullanici ? `https://www.tiktok.com/@${kullanici}/video/${id}` : null), platform: "tiktok", id, creator: kullanici, caption: x.desc,
        views: kisa(izlenme), views_n: izlenme, likes_n: s.digg_count ?? null, comments_n: s.comment_count ?? null, shares_n: s.share_count ?? null,
        followers: takipci != null ? kisa(takipci) : null, izlenme_takipci: takipci ? +(izlenme / takipci).toFixed(1) : null,
        sure_sn: x.video?.duration ? Math.round(x.video.duration > 1000 ? x.video.duration / 1000 : x.video.duration) : null,
        tarih: Number.isFinite(zaman) && zaman > 0 ? new Date(zaman * 1000).toISOString().slice(0, 10) : null,
        muzik: x.music?.title ?? null, muzik_id: x.music?.id_str ?? x.music?.id ?? null, kapak: x.video?.cover?.url_list?.[0] ?? null,
        dil: x.desc_language ?? null, bolge: x.region ?? bolge,
        kaynak: "scrapecreators-feed", sorgu: "trending-feed:" + bolge, toplama_gunu: gun,
      }) + "\n");
    }
    console.log(`${bolge} s${sayfa + 1}: ${ogeler(body).length} öğe, ${bu} yeni | kredi ${kredi} | kalan ${kalan}`);
    cursor = body.cursor ?? body.max_cursor;
    if (!cursor || !ogeler(body).length) break;
  }
}
console.log(`bitti: ${eklenen} yeni video, ${kredi} kredi, kalan ${kalan}`);

if (eklenen && !process.argv.includes("--hafizasiz")) {
  try {
    const { ekle } = await import("../beyin/hafiza/hafiza.mjs");
    const r = await ekle({ limitUsd: 0.02 });
    console.log(`hafıza: ${r.yeniKart} yeni kart | ${r.format} format, ${r.konu} konu grubu | $${r.usd.toFixed(5)}`);
  } catch (e) { console.log("hafıza: eklenemedi (" + e.message + "), toplanan videolar yine kaydedildi"); }
}
