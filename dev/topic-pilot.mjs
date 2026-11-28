import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { formatSubjects, pilotGraph, pilotKey, socialTags, subjects } from "./lib/topic-pilot.mjs";
import { https, sources } from "./lib/trend-sources.mjs";
import { publicXTrends } from "./lib/topic-pilot-x.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const data = resolve(here, process.env.TRENDS_DATA_DIR || "veri/trends");
const output = resolve(data, "topic-brain-pilot");
const now = new Date().toISOString();
const day = (offset) => new Date(Date.parse(now.slice(0, 10)) + offset * 86400_000).toISOString().slice(0, 10);
const markets = "TR US GB CA AU DE FR ES BR MX JP KR IN ID PH NG ZA AE PL IT".split(" ");
const languages = ["tr", "en", "es", "pt", "ja", "de", "fr", "id"];
const queries = {
  sports: ["football highlights OR viral sports moments", "futbol OR spor gündemi"],
  celebrity: ["celebrity news OR influencer gossip", "magazin OR fenomen"],
  music: ["viral dance OR music charts", "dans trendi OR yeni şarkı"],
  screen: ["anime OR film OR television series", "dizi OR film OR animasyon"],
  games: ["gaming OR esports OR video games", "video oyunları OR e-spor"],
  technology: ["artificial intelligence OR consumer technology", "yapay zekâ OR teknoloji"],
  food: ["viral recipe OR food trend", "yemek tarifi OR yemek trendi"],
  animals: ["viral animal OR wildlife OR pets", "viral hayvan OR yaban hayatı"],
  style: ["makeup trend OR beauty OR fashion", "makyaj trendi OR moda"],
  humor: ["internet meme OR viral prank", "internet mizahı OR viral şaka"],
  satisfying: ["ASMR OR oddly satisfying", "ASMR OR rahatlatıcı içerik"],
  science: ["science discovery OR physics experiment", "bilim keşfi OR fizik deneyi"],
  products: ["unboxing OR shopping trends", "kutu açılışı OR alışveriş trendleri"],
  travel: ["trending travel destinations OR travel tips", "seyahat rotası OR tatil"],
  fitness: ["fitness trend OR workout OR pilates", "fitness OR antrenman OR pilates"],
  business: ["markets OR economy OR earnings", "ekonomi OR borsa"],
  current: ["latest election OR world news", "güncel haberler OR seçim"],
};
const formatQueries = {
  "ai-absurd-surreal": ["absürt yapay zekâ video", "AI surreal absurd short video"],
  "ai-hayvan-hikaye": ["yapay zekâ hayvan hikayesi", "AI animal story short"],
  "ai-karakter-drama": ["yapay zekâ karakter draması", "AI character drama micro story"],
  "ai-foto-sablon": ["tek fotoğraf video efekti", "photo to video transition template"],
  "anlatim-broll": ["dış ses B-roll anlatım", "voiceover b-roll storytelling"],
  "donusum-gecis": ["önce sonra dönüşüm geçişi", "before after transformation transition"],
  "egitici-animasyon": ["eğitici kısa animasyon", "animated explainer short"],
  "egitici-cekim": ["adım adım nasıl yapılır", "how-to tutorial demonstration"],
  "ekran-oyun-demo": ["oyun ekran kaydı demo", "gameplay screen recording demo"],
  "fizik-simulasyon": ["fizik simülasyonu", "physics simulation short"],
  "guzellik-urun-demo": ["makyaj ürün uygulama", "beauty product demonstration"],
  "kesim-sayac": ["kesme sayacı", "cut counter 1000 cuts simulation"],
  "lipsync-trend": ["trend ses dudak senkronu", "trending sound lip sync"],
  "minyatur-dunya": ["minyatür dünya", "miniature world tiny workers"],
  "skec-pov": ["POV komedi skeç", "POV comedy skit"],
  "surreal-asmr": ["sürreal ASMR kesme", "surreal ASMR slicing"],
  "ugc-urun-demo": ["ürün demo kutu açılışı", "UGC product demo unboxing"],
  "yemek-asmr": ["yemek hazırlama ASMR", "food preparation ASMR"],
};

async function readOptional(file, parse, fallback) {
  try { return parse(await readFile(file, "utf8")); }
  catch (error) { if (error.code === "ENOENT") return fallback; throw error; }
}
const loadLines = (name) => readOptional(resolve(here, "../creative/havuz", name),
  (text) => text.trim().split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line)), []);
const finite = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
const tally = (raw) => {
  if (finite(raw) !== null) return raw;
  const match = typeof raw === "string" && raw.match(/^([\d,.]+)([kmb])?$/i);
  return match ? finite(Number(match[1].replaceAll(",", "")) * ({ k: 1e3, m: 1e6, b: 1e9 }[match[2]?.toLowerCase()] ?? 1)) : null;
};

function googleInputs(items, market, observedAt, capture) {
  return items.map((item) => ({ source: "google-trending-now", sourceId: pilotKey(item.title) + "|" + item.startedAt,
    audience: { kind: "country", code: item.volumeSampleMarket ?? item.sampleMarkets?.[0] ?? market },
    topic: item.title, categoryEvidence: (item.news ?? []).map((article) => article.title).join(" "),
    observedAt, postedAt: item.startedAt, metric: { name: "searchVolumeBucket", value: item.traffic || null },
    reference: item.url, capture }));
}

function archivedSocial(row) {
  if (!["tiktok", "instagram"].includes(row.platform) || !row.id || !https(row.url, row.platform === "tiktok" ? "tiktok.com" : "instagram.com")) return [];
  const categoryId = formatSubjects[row.kategori];
  const sourceQuery = typeof row.sorgu === "string" ? row.sorgu : typeof row.arama === "string" ? row.arama : null;
  return [{ source: row.kaynak === "scrapecreators" ? "scrapecreators-archive" : "legacy-social-archive",
    sourceId: row.platform + ":" + row.id, capture: "archive", audience: row.bolge ? { kind: "reported-country", code: row.bolge } : null,
    creator: row.creator, postedAt: row.tarih || null, metric: { name: "reportedVideoStats", value: {
      views: tally(row.views_n ?? row.views), outlierMultiple: finite(row.outlier), likes: finite(row.likes_n),
      comments: finite(row.comments_n), shares: finite(row.shares_n),
    } }, reference: row.url, categoryId, sourceQuery, keywords: socialTags(row.caption),
    format: row.kategori, formatStyle: typeof row.format?.style === "string" ? row.format.style.slice(0, 140) : null,
    formatKind: "legacy-classification" }];
}

async function get(url, accept) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12_000), headers: {
    Accept: accept, "User-Agent": "ContentPlayPilot/1.0 (https://github.com/cenkergultekin/content-lib)",
  } });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response;
}

async function wikipedia(language, date) {
  const url = "https://wikimedia.org/api/rest_v1/metrics/pageviews/top/" + language + ".wikipedia/all-access/" + date.replaceAll("-", "/");
  const json = await (await get(url, "application/json")).json();
  const rows = json.items?.[0]?.articles;
  if (!Array.isArray(rows)) throw new Error("Wikimedia liste şeması geçersiz");
  return rows.filter(({ article, rank, views }) => typeof article === "string" &&
    rank > 1 && !article.includes(":") && !/^(?:Main_Page|Anasayfa|Hauptseite|Portada|Wikipédia|Accueil|メインページ|Pagina_principal|Halaman_Utama)$/u.test(article) &&
    finite(views) !== null).slice(0, 12).map(({ article, rank, views }) => ({
    source: "wikimedia-pageviews", sourceId: language + ":" + article, topic: article.replaceAll("_", " "),
    audience: { kind: "language-edition", code: language }, observedAt: date + "T00:00:00.000Z", capture: "daily-measurement",
    metric: { name: "dailyPageviews", value: views, rank }, reference: "https://" + language + ".wikipedia.org/wiki/" + encodeURIComponent(article),
  }));
}

async function news(categoryId, market, query) {
  const locale = market === "TR" ? "tr" : "en";
  const url = "https://news.google.com/rss/search?" + new URLSearchParams({ q: query + " when:7d", hl: locale + "-" + market, gl: market, ceid: market + ":" + locale });
  const xml = await (await get(url, "application/rss+xml")).text();
  if (/<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true) throw new Error("Haber RSS şeması geçersiz");
  const channel = new XMLParser({ parseTagValue: false }).parse(xml)?.rss?.channel;
  if (!channel?.title) throw new Error("Haber RSS kanalı eksik");
  return [channel.item].flat().flatMap((row) => {
    const link = https(row?.link, "news.google.com");
    const published = Date.parse(row?.pubDate);
    const publisher = row?.source;
    let title = typeof row?.title === "string" ? row.title.trim() : "";
    if (typeof publisher === "string" && title.endsWith(" - " + publisher)) title = title.slice(0, -(publisher.length + 3));
    if (!link || !title || !Number.isFinite(published) || Date.parse(now) - published > 7 * 86400_000) return [];
    return [{ source: "google-news-query", sourceId: link, topic: title, categoryId, sourceQuery: query,
      audience: { kind: "search-edition", code: market }, observedAt: now, postedAt: new Date(published).toISOString(),
      metric: { name: "returnedArticle", value: 1 }, reference: link, capture: "query-sample", topicRelation: "headline_candidate" }];
  }).slice(0, 10);
}

const jobs = [
  ...markets.map((market) => ["google:" + market, async () => googleInputs((await sources.google(market)).items, market, new Date().toISOString(), "live-chart")]),
  ...languages.flatMap((language) => [-1, -2, -3].map((offset) => ["wikipedia:" + language + ":" + day(offset), () => wikipedia(language, day(offset))])),
  ...Object.entries(queries).flatMap(([categoryId, [global, tr]]) => [["news:US:" + categoryId, () => news(categoryId, "US", global)],
    ["news:TR:" + categoryId, () => news(categoryId, "TR", tr)]]),
  ...[["TR", "https://trends24.in/turkey/"], ["GLOBAL", "https://trends24.in/"]].map(([market, url]) =>
    ["x-tracker:" + market, async () => publicXTrends(await (await get(url, "text/html")).text(), market, url)]),
];
const inputs = [];
const coverage = [];
for (let index = 0; index < jobs.length; index += 8) {
  const batch = jobs.slice(index, index + 8);
  const results = await Promise.allSettled(batch.map(([, job]) => job()));
  results.forEach((result, offset) => {
    const sample = result.status === "fulfilled" ? result.value : [];
    inputs.push(...sample);
    coverage.push({ feed: batch[offset][0], count: sample.length, ...(result.status === "rejected" && { error: result.reason.message }) });
  });
}

const archived = (await Promise.all([loadLines("viral.jsonl"), loadLines("tiktok-sc.jsonl")])).flat().flatMap(archivedSocial);
inputs.push(...archived);
const reviewed = await readOptional(resolve(data, "topic-pilot-x-reviewed.ndjson"),
  (text) => text.split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line)), []);
for (const item of reviewed) {
  if (!https(item.reference) || !https(item.counterReference) || !Number.isFinite(Date.parse(item.observedAt)) ||
    finite(item.metric?.value) === null) throw new Error("İncelenen sayaç kaydı eksik: " + item.sourceId);
  inputs.push(item);
}
for (const market of ["TR", "GLOBAL"]) {
  const state = await readOptional(resolve(data, market + ".json"), JSON.parse, {});
  for (const snapshot of state.history?.google ?? []) inputs.push(...googleInputs(snapshot.items, market, snapshot.collectedAt, "stored-chart"));
  for (const row of state.template?.videos ?? []) {
    inputs.push({ source: row.provider ?? row.source, sourceId: row.platform + ":" + row.id, sourceQuery: row.query,
      topic: row.query, topicRelation: "retrieved_for_topic",
      capture: "stored-social", audience: row.region ? { kind: "reported-country", code: row.region } : null,
      creator: row.creator, postedAt: row.postedAt, observedAt: row.capturedAt, metric: { name: "views", value: row.views ?? null },
      reference: row.url, keywords: socialTags(row.tags?.join(" ")), format: row.format, formatKind: "caption-rule" });
  }
}

const tagCreators = new Map();
for (const input of inputs) {
  if (!input.creator) continue;
  for (const tag of input.keywords ?? []) {
    const key = pilotKey(tag);
    if (!key) continue;
    const creators = tagCreators.get(key) ?? new Set();
    creators.add(input.sourceId.split(":")[0] + ":" + input.creator.toLowerCase());
    tagCreators.set(key, creators);
  }
}
for (const input of inputs) input.keywordTopics = (input.keywords ?? []).filter((tag) => tagCreators.get(pilotKey(tag))?.size >= 3)
  .map((tag) => tag.replace(/^#/, ""));
const records = pilotGraph(inputs);
const byId = new Map(records.map((row) => [row.id, row]));
const kinds = Object.fromEntries(Object.entries(Object.groupBy(records, (row) => row.kind)).map(([kind, group]) => [kind, group.length]));
const observed = (kind, relation) => {
  const matches = records.filter((row) => row.kind === "relation" && row.relation === relation);
  return records.filter((row) => row.kind === kind).map(({ id, label }) => {
    const members = matches.filter((edge) => edge.to === id).map((edge) => byId.get(edge.from));
    return { id, label, observations: members.length, distinctReferences: new Set(members.map((row) => row.sourceId)).size,
      distinctCreators: new Set(members.map((row) => row.creator && row.sourceId.split(":")[0] + ":" + row.creator.toLowerCase()).filter(Boolean)).size };
  }).sort((a, b) => b.distinctReferences - a.distinctReferences);
};
const formats = observed("format", "classified_format");
const formatStyles = observed("format-style", "classified_style");
const sourcesByCount = Object.fromEntries(Object.entries(Object.groupBy(records.filter((r) => r.kind === "observation"), (r) => r.source)).map(([key, rows]) => [key, rows.length]));
const categoryTopics = Object.fromEntries(subjects.map(([id, label]) => [label, new Set(records.filter((r) =>
  r.kind === "relation" && r.from.startsWith("topic:") && r.to === "category:" + id).map((r) => r.from)).size]));
const viewCount = (row) => row.metric?.value?.views ?? (["views", "reportedVideoViews"].includes(row.metric?.name) ? row.metric?.value : null);
const qualifying = (recent) => new Set(records.filter((row) => row.kind === "observation" && (viewCount(row) ?? -1) >= 1e6 &&
  (!recent || (Date.parse(now) - Date.parse(row.postedAt) >= 0 && Date.parse(now) - Date.parse(row.postedAt) <= 7 * 86400_000))).map((row) => row.id));
const millionCounts = (recent) => {
  const ids = qualifying(recent);
  const matching = records.filter((row) => row.kind === "relation" && ids.has(row.from));
  return { references: new Set([...ids].map((id) => byId.get(id).sourceId)).size,
    topics: new Set(matching.filter((row) => ["hashtag_topic_candidate", "reviewed_topic_match"].includes(row.relation)).map((row) => row.to)).size,
    formats: new Set(matching.filter((row) => row.relation === "classified_format").map((row) => row.to)).size };
};
const xTrendIds = new Set(records.filter((row) => row.relation === "observed_x_trend").map((row) => row.to));
const matchedX = records.filter((row) => row.relation === "reviewed_topic_match" && xTrendIds.has(row.to)).map((row) => row.from);
const summary = { generatedAt: now, kinds, sourceObservations: sourcesByCount, topicsByCandidateCategory: categoryTopics, formats, formatStyles, coverage,
  millionViewEvidence: { allSampledDates: millionCounts(false), publishedLast7Days: millionCounts(true) },
  x: { uniqueTrends: xTrendIds.size, reviewedVideoMatches: new Set(matchedX).size } };
if (Object.keys(sourcesByCount).length < 2 || !coverage.some((row) => row.count > 0)) throw new Error("Canlı pilot için yeterli kaynak yanıtı yok");

const categorySeeds = Object.entries(queries).map(([id, [global, tr]]) => ["category", id, tr, global, "pilot-category-query", ""]);
const formatSeeds = formats.map((format) => ["format", format.label, ...(formatQueries[format.label] ?? [format.label, format.label]),
  "observed-format-label", format.distinctReferences]);
const styleSeeds = formatStyles.filter((style) => style.distinctReferences >= 2).map((style) =>
  ["format-style", style.label, "", style.label, "review-candidate", style.distinctReferences]);
const hashtagSeeds = observed("keyword", "contains_keyword").filter((item) => item.distinctCreators >= 2)
  .map((item) => ["keyword", item.label, "", "", "observed-hashtag", item.distinctReferences]);
const csv = (row) => row.map((value) => {
  const text = String(value);
  const safe = /^[=+\-@]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}).join(",");
await mkdir(output, { recursive: true });
const formatEdges = records.filter((row) => row.relation === "classified_format");
const formatExamples = formats.map((format) => {
  const refs = formatEdges.filter((edge) => edge.to === format.id).map((edge) => byId.get(edge.from))
    .sort((a, b) => (viewCount(b) ?? -1) - (viewCount(a) ?? -1));
  const seen = new Set();
  const examples = refs.filter((row) => !seen.has(row.sourceId) && seen.add(row.sourceId)).slice(0, 8)
    .map(({ id, creator, source, reference, metric, postedAt, formatStyle, capture }) =>
      ({ observationId: id, creator, source, reference, metric, postedAt, formatStyle, capture }));
  return { ...format, examples };
});
await Promise.all([
  writeFile(resolve(output, "records.ndjson"), records.map((row) => JSON.stringify(row)).join("\n") + "\n"),
  writeFile(resolve(output, "summary.json"), JSON.stringify(summary, null, 2) + "\n"),
  writeFile(resolve(output, "scrape-seeds.csv"), "\ufeff" + [["kind", "label", "query_tr", "query_global", "basis", "reference_count"],
    ...categorySeeds, ...formatSeeds, ...styleSeeds, ...hashtagSeeds].map(csv).join("\r\n") + "\r\n"),
  writeFile(resolve(output, "format-examples.ndjson"), formatExamples.map((row) => JSON.stringify(row)).join("\n") + "\n"),
  writeFile(resolve(output, "README.md"), await readFile(resolve(here, "topic-pilot.md"), "utf8")),
]);
console.log(JSON.stringify({ output, kinds, sources: sourcesByCount, feeds: coverage.length, failedFeeds: coverage.filter((r) => r.error).length,
  formatsWith3Refs: formats.filter((r) => r.distinctReferences >= 3).length,
  scrapeSeeds: categorySeeds.length + formatSeeds.length + styleSeeds.length + hashtagSeeds.length,
  millionViewEvidence: summary.millionViewEvidence, x: summary.x }));
