// ScrapeCreators ile TikTok viral toplama. Çıktı tiktok-sc.jsonl (viral.jsonl'den ayrı, birleştirme ayrı iş).
// node --env-file=../../dev/.env sc_topla.mjs [hedef=300] [esik=100000] [kredi_tavan=60] [sayfa=1]
// Ölçüm (2026-11-28): ilk sayfa ~7 viral/kredi, sonraki sayfalar ~1; boş sayfa da 1 kredi.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { sc } from "../../dev/sc.mjs";

const [hedef = 300, esik = 100000, tavan = 60, maxSayfa = 1] = process.argv.slice(2).map(Number);
const CIKTI = new URL("./tiktok-sc.jsonl", import.meta.url);
const SORGULAR = ["ai", "ai video", "chatgpt", "ai art", "ai animation", "ai filter", "ai story", "ai tools", "ai generated", "sora", "ai funny", "ai music",
  "ai cat", "ai baby", "ai trend", "ai avatar", "ai edit", "ai horror", "ai animals", "ai cartoon", "ai movie", "ai fruit", "ai dance", "ai prank",
  "ai voice", "ai pet", "ai fashion", "ai food", "ai history", "ai comedy", "ai meme", "ai transformation", "gemini", "ai photo", "ai couple", "ai anime"];

const kisa = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1) + "K" : String(n));
const gorulen = new Set(existsSync(CIKTI) ? readFileSync(CIKTI, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l).id) : []);
let kredi = 0, eklenen = 0, kalan = null;

dis: for (const q of SORGULAR) {
  let cursor;
  for (let sayfa = 0; sayfa < maxSayfa; sayfa++) {
    if (gorulen.size >= hedef || kredi >= tavan) break dis;
    const { body } = await sc("/v1/tiktok/search/top", { query: q, publish_time: "this-week", cursor });
    kredi += body.credits_charged ?? 1;
    kalan = body.credits_remaining;
    let bu = 0;
    for (const x of body.items ?? []) {
      const s = x.statistics ?? {};
      if (gorulen.has(x.id) || (s.play_count ?? 0) < esik || x.is_ad) continue;
      gorulen.add(x.id); bu++; eklenen++;
      const takipci = x.author?.follower_count ?? null;
      appendFileSync(CIKTI, JSON.stringify({
        url: x.url, platform: "tiktok", id: x.id, creator: x.author?.unique_id, caption: x.desc,
        views: kisa(s.play_count), views_n: s.play_count, likes_n: s.digg_count, comments_n: s.comment_count, shares_n: s.share_count,
        followers: takipci != null ? kisa(takipci) : null, izlenme_takipci: takipci ? +(s.play_count / takipci).toFixed(1) : null,
        sure_sn: x.video?.duration ? Math.round(x.video.duration / 1000) : null, tarih: String(x.create_time).slice(0, 10),
        muzik: x.music?.title ?? null, dil: x.desc_language ?? null, bolge: x.region ?? null,
        kaynak: "scrapecreators", sorgu: q,
      }) + "\n");
    }
    console.log(`${q} s${sayfa + 1}: ${body.items?.length ?? 0} öğe, ${bu} viral | toplam ${gorulen.size}/${hedef} | kredi ${kredi} | kalan ${kalan}`);
    cursor = body.cursor;
    if (!cursor || !body.items?.length) break;
  }
}
console.log(`bitti: ${eklenen} yeni viral, ${kredi} kredi, kalan ${kalan}`);
