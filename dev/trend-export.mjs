import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { isTrendMarket } from "./lib/trend-markets.mjs";
import { normalize, templateSummary, topicKey } from "./lib/trend-model.mjs";

const here = dirname(fileURLToPath(import.meta.url));

export function trendRecords(state) {
  const { market, timeZone } = state;
  const make = (kind, provider, id, title, observedAt, metrics, references, extra = {}) => ({
    version: 1, kind, id: [kind, market, provider, id].join(":"), provider, market, timeZone,
    title, observedAt: observedAt ?? null, metrics, references, ...extra,
  });
  const refs = (rows, source) => rows.filter((item) => item?.url).map((item) => ({
    url: item.url, source, ...(item.title && { title: item.title }),
  }));
  const result = [];
  for (const item of state.topic?.items ?? []) {
    const web = state.web?.evidence[item.id];
    result.push(make("topic", "google-trending-now", item.id, item.title, item.capturedAt ?? item.startedAt,
      { searchVolumeApprox: item.traffic || null, sampledWeeks: item.observedWeeks, weekPattern: item.recurring },
      [...refs([item], "google-trending-now"), ...refs(item.news, "google-rss-article"),
        ...refs(web && web.observedOn === item.latestDay ? web.citations : [], "fal-web-search")],
      { category: item.category, aliases: item.aliases, startedAt: item.startedAt,
        sampleMarkets: item.sampleMarkets ?? [], volumeSampleMarket: item.volumeSampleMarket ?? null }));
  }
  const xTopics = new Map((state.xTopic?.items ?? []).map((item) => [item.id, item]));
  const exportedXTopics = new Set();
  for (const item of state.xLatest?.items ?? []) {
    const id = item.topicId ?? topicKey(item.title, market, {});
    if (exportedXTopics.has(id)) continue;
    exportedXTopics.add(id);
    const tracked = xTopics.get(id);
    const web = state.web?.evidence[id];
    result.push(make("topic", "x-trends", id, item.title, state.xLatest.collectedAt,
      { rank: item.rank, rankGain: item.rankGain ?? null, posts24h: item.count, weekPattern: tracked?.recurring ?? null },
      [...refs([item], "x-search"), ...refs(web?.observedOn === tracked?.latestDay ? web?.citations ?? [] : [], "fal-web-search")],
      { aliases: tracked?.aliases ?? [] }));
  }
  const query = state.search;
  if (query?.x) {
    result.push(make("topic", "x-recent-counts", normalize(query.query), query.query, query.x.collectedAt,
      { hourlyPostCounts: query.x.items }, [], { scope: query.x.scope }));
  }
  const template = state.template ?? {};
  const videoProvider = template.videoSource ?? "tiktok";
  for (const video of template.videos ?? []) {
    const platform = video.platform ?? "tiktok";
    const provider = video.source ?? videoProvider;
    result.push(make("video", provider, video.id, null, video.capturedAt ?? template.videoCollectedAt,
      { views: video.views ?? null, viewsPerHour: video.viewsPerHour ?? null },
      refs([video], platform + "-post"), { platform, canonicalId: platform + ":" + video.id, scope: video.scope ?? null, query: video.query ?? null,
        sampleMarkets: video.sampleMarkets ?? [], postedAt: video.postedAt, originMarket: video.region || null,
        format: video.format, tags: video.tags, formatEvidence: video.format ? "caption" : null,
        ...(video.provider && { dataProvider: video.provider }), ...(video.watch && { watch: video.watch }),
        ...(video.outlier && { outlier: video.outlier }), ...(video.viralEvidence?.length && { viralEvidence: video.viralEvidence }),
        rights: "reference-only" }));
  }
  for (const format of template.formats ?? []) {
    const platform = format.platform ?? "tiktok";
    result.push(make("template", platform === "instagram" ? "instagram" : videoProvider, normalize(format.label), format.label,
      template.videoCollectedAt, { creators: format.creators }, refs(format.videos, platform + "-post"),
      { platform, signalType: format.label.startsWith("#") ? "hashtag" : "caption-format", reviewStatus: "candidate" }));
  }
  const songSources = [
    ["apple-music", template.chart ?? [], template.chartUpdatedAt],
    ["tiktok-chart", template.songs ?? [], state.health?.["tiktok-songs"]?.lastSuccessAt],
    [videoProvider, template.sounds ?? [], template.videoCollectedAt],
  ];
  for (const [provider, songs, observedAt] of songSources) {
    for (const song of songs) {
      const soundProvider = song.source ?? provider;
      result.push(make("sound", soundProvider, song.id, song.title, observedAt,
        { rank: song.rank ?? null, rankGain: song.rankGain ?? null, observedVideos: song.videos?.length ?? null },
        [...refs([song], soundProvider), ...refs(song.videos ?? [], (song.platform ?? "tiktok") + "-post")],
        { platform: song.platform ?? null, rights: "reference-only" }));
    }
  }
  return result;
}

async function main() {
  try { process.loadEnvFile(resolve(here, ".env")); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  const { values } = parseArgs({ options: { market: { type: "string" }, viral: { type: "boolean" } } });
  const market = (values.market ?? process.env.TRENDS_MARKET ?? "TR").toUpperCase();
  if (!isTrendMarket(market)) throw new Error("Pazar GLOBAL veya iki harfli ülke kodu olmalı.");
  const file = resolve(here, process.env.TRENDS_DATA_DIR || "veri/trends", market + ".json");
  const state = JSON.parse(await readFile(file, "utf8"));
  if (values.viral) state.template = templateSummary(state, market);
  for (const record of trendRecords(state)) {
    if (!values.viral || (record.kind === "video" && record.viralEvidence?.length)) console.log(JSON.stringify(record));
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) await main();
