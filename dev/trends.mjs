import { mkdir, open, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { sources, videoMeasurement } from "./lib/trend-sources.mjs";
import { apifyMeasurements, apifyTikTokSearch } from "./lib/trend-apify.mjs";
import { recordWatch, watchCandidates } from "./lib/trend-watch.mjs";
import { xQueryCounts, xTrendSnapshot } from "./lib/trend-x.mjs";
import { collectSamples, isTrendMarket, trendSamples } from "./lib/trend-markets.mjs";
import { topicWebEvidence } from "./lib/trend-web.mjs";
import { vidiqClips } from "./lib/trend-vidiq.mjs";
import { localDay, normalize, record, templateSummary, topicKey, topicSummary } from "./lib/trend-model.mjs";

const here = dirname(fileURLToPath(import.meta.url));
try {
  process.loadEnvFile(resolve(here, ".env"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const { values } = parseArgs({ options: {
  market: { type: "string" },
  timezone: { type: "string" },
  templates: { type: "boolean" },
  scheduled: { type: "boolean" },
  web: { type: "boolean" },
  "web-topic": { type: "string" },
  all: { type: "boolean" },
  query: { type: "string" },
  "topic-only": { type: "boolean" },
  rebuild: { type: "boolean" },
  watch: { type: "boolean" },
  expand: { type: "boolean" },
  live: { type: "boolean" },
} });

const market = (values.market ?? process.env.TRENDS_MARKET ?? "TR").toUpperCase();
if (!isTrendMarket(market)) throw new Error("Pazar GLOBAL veya iki harfli ülke kodu olmalı.");
const query = values.query?.trim();
if (values.query !== undefined && (!query || query.length > 100 || /[\p{Cc}]/u.test(query))) {
  throw new Error("Arama konusu 1–100 karakter olmalı.");
}
if (query && (values.scheduled || values["topic-only"] || values.live)) throw new Error("Konu araması elle bir kez çalıştırılır.");
if (values.all && (values.market || values.timezone)) throw new Error("--all TR ve GLOBAL varsayılan saat dilimlerini kullanır.");
const rebuild = Boolean(values.rebuild);
if (rebuild && (query || values.scheduled || values.templates || values.web || values["web-topic"] || values["topic-only"] || values.watch || values.expand || values.live)) {
  throw new Error("--rebuild yalnızca kayıtlı veriyi yeniden işler.");
}
const publicTopicOnly = Boolean(values["topic-only"]);
const live = Boolean(values.live && !publicTopicOnly);
const webEnabled = !rebuild && !publicTopicOnly && !live && (values.web || values["web-topic"] || process.env.TRENDS_WEB === "1");
if ((webEnabled && !process.env.FAL_KEY) || (live && !process.env.VIDIQ_KEY)) {
  try {
    process.loadEnvFile(resolve(here, "../creative/.env"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
const hasSC = Boolean(process.env.SC_KEY);
const hasApify = Boolean(process.env.APIFY_TOKEN);
const templatesEnabled = !publicTopicOnly && (values.templates || process.env.TRENDS_TEMPLATES === "1" || (live && hasSC));

function interval(key, fallback) {
  const value = Number(rebuild ? fallback : process.env[key] ?? fallback);
  if (!Number.isSafeInteger(value) || value < 1) throw new Error(key + " en az 1 tam dakika olmalı.");
  return value * 60_000;
}

const topicInterval = interval("TRENDS_TOPIC_MINUTES", 60);
const xEnabled = !publicTopicOnly && (process.env.TRENDS_X === "1" || (live && Boolean(process.env.X_BEARER_TOKEN)));
const xWoeid = Number(process.env.TRENDS_X_WOEID ?? 23424969);
const xInterval = interval("TRENDS_X_MINUTES", 60);
const templateInterval = interval("TRENDS_TEMPLATE_MINUTES", 1440);
const watchInterval = interval("TRENDS_WATCH_MINUTES", 120);
const expandInterval = interval("TRENDS_EXPAND_MINUTES", 360);
const watchProvider = process.env.TRENDS_WATCH_PROVIDER ?? (live && hasApify ? "apify" : "scrapecreators");
const tiktokDiscoveryProvider = process.env.TRENDS_TIKTOK_DISCOVERY_PROVIDER ?? (live && hasApify ? "apify" : "scrapecreators");
const watchLimit = Number(process.env.TRENDS_WATCH_LIMIT ?? 6);
const folder = resolve(here, process.env.TRENDS_DATA_DIR || "veri/trends");
const sampleMarkets = !rebuild && (values.all || market === "GLOBAL") ? trendSamples(process.env.TRENDS_GLOBAL_SAMPLES) : [];
const runRequests = new Map();
let scUnavailable = "";
const once = (source, market, provider) => {
  const key = source + ":" + market;
  if (!runRequests.has(key)) runRequests.set(key, provider(market));
  return runRequests.get(key);
};
const googleFor = (market) => once("google", market, sources.google);
const tiktokFor = (market) => once("tiktok-feed", market, sources["tiktok-feed"]);

async function readJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT" && fallback !== undefined) return fallback;
    throw error;
  }
}

async function run(market) {
  const timeZone = values.timezone ?? (values.all || publicTopicOnly ? undefined : process.env.TRENDS_TIMEZONE) ??
    ({ TR: "Europe/Istanbul", GLOBAL: "UTC" })[market];
  if (!timeZone) throw new Error("Bu pazar için --timezone veya TRENDS_TIMEZONE gerekli.");
  const now = new Date().toISOString();
  const today = localDay(now, timeZone);
  const file = resolve(folder, market + ".json");
  const lockPath = file + ".lock";
  await mkdir(folder, { recursive: true });
  const lock = await open(lockPath, "wx").catch((error) => {
    if (error.code === "EEXIST") return null;
    throw error;
  });
  if (!lock) {
    console.log(market + " / toplayıcı kilidi etkin");
    return;
  }

  try {
    await lock.writeFile(JSON.stringify({ pid: process.pid, startedAt: now }));
    const state = await readJson(file, { market, timeZone, health: {}, history: {}, attempts: {} });
    if (rebuild && !Object.values(state.history).some((snapshots) => snapshots.length)) {
      throw new Error(market + " için yeniden işlenecek kayıtlı gözlem yok.");
    }
    if (state.timeZone !== timeZone) throw new Error("Bu pazarın geçmişi " + state.timeZone + " kullanıyor. Farklı saat dilimi için ayrı veri dizini kullan.");
    const aliasFile = process.env.TRENDS_ALIASES_FILE;
    const aliasRows = aliasFile ? await readJson(resolve(here, aliasFile)) : {};
    if (!aliasRows || typeof aliasRows !== "object" || Array.isArray(aliasRows) ||
      Object.entries(aliasRows).some(([key, value]) => !normalize(key) || typeof value !== "string" || !normalize(value))) {
      throw new Error("Alias dosyası, varyanttan kanonik başlığa giden bir JSON nesnesi olmalı.");
    }
    const aliases = Object.assign(Object.create(null), Object.fromEntries(
      Object.entries(aliasRows).map(([alias, title]) => [normalize(alias), normalize(title)]),
    ));
    const due = (key, ms) => !(values.scheduled || live) || Date.parse(now) - (Date.parse(state.attempts[key]) || 0) >= ms;
    const doTopic = !rebuild && !query && due("topic", publicTopicOnly ? 5 * 60_000 : topicInterval);
    const doTemplates = !rebuild && !query && templatesEnabled && due("templates", templateInterval);
    const doX = !rebuild && !query && xEnabled && due("x", xInterval);
    const doWeb = !query && market === "TR" && webEnabled && state.web?.attemptDay !== today;
    const doWatch = !rebuild && !publicTopicOnly && !query && (values.watch || process.env.TRENDS_WATCH === "1" || (live && (hasSC || hasApify))) && due("watch", watchInterval);
    const doExpand = !rebuild && !publicTopicOnly && !query && (values.expand || process.env.TRENDS_EXPAND === "1" || (live && (hasSC || hasApify))) && due("expand", expandInterval);
    const doVidIQ = live && Boolean(process.env.VIDIQ_KEY) && (!values.all || market === "GLOBAL") && due("vidiq", 86400_000);
    if (!rebuild && !query && !doTopic && !doTemplates && !doWeb && !doX && !doWatch && !doExpand && !doVidIQ) {
      console.log(market + " / sonraki tarama zamanı bekleniyor");
      return;
    }

    async function collect(source, provider = sources[source], searchQuery) {
      const fromSC = source.startsWith("tiktok-") && (source !== "tiktok-discovery" || tiktokDiscoveryProvider === "scrapecreators") ||
        source === "instagram" || source.startsWith("instagram-");
      try {
        if (live && fromSC && scUnavailable) throw new Error(scUnavailable);
        const payload = await provider(market);
        const collectedAt = payload.collectedAt ?? new Date().toISOString();
        const count = new Set(payload.items.map((item) => item.id ?? (item.title + "|" + item.startedAt))).size;
        if (source === "x" && count) {
          const previous = new Map((state.xLatest?.items ?? []).map((item) => [normalize(item.title), item.rank]));
          const items = payload.items.map((item) => {
            const rank = previous.get(normalize(item.title));
            return { ...item, topicId: topicKey(item.title, market, aliases), rankGain: rank ? rank - item.rank : null };
          });
          state.xLatest = { items, collectedAt };
        }
        if (count || source === "google") {
          record(state, source, searchQuery ? { ...payload, items: payload.items.map((item) => ({ ...item, query: searchQuery })) }
            : payload, collectedAt, timeZone);
        }
        state.health[source] = { status: count ? "ok" : "empty", count, checkedAt: collectedAt, lastSuccessAt: collectedAt,
          ...(payload.failedMarkets?.length && { failedMarkets: payload.failedMarkets }) };
        console.log(source + " / " + count);
        return count > 0;
      } catch (error) {
        const message = error.name === "TimeoutError" ? "Zaman aşımı" : error.message;
        if (live && fromSC && /\b(?:401|402|403)\b/.test(message)) scUnavailable = message;
        state.health[source] = { status: "error", message, checkedAt: new Date().toISOString(),
          lastSuccessAt: state.health[source]?.lastSuccessAt ?? null };
        console.log(source + " / " + message);
        return false;
      }
    }

    const [topicOk, templateOk, xOk] = await Promise.all([
      doTopic ? collect("google", market === "GLOBAL" ? () => collectSamples(googleFor, sampleMarkets) : googleFor) : null,
      doTemplates ? (async () => {
        const instagram = collect("instagram", () => once("instagram", "GLOBAL", sources.instagram));
        if (market === "GLOBAL") {
          const [feed, reels] = await Promise.all([
            collect("tiktok-feed", () => collectSamples(tiktokFor, sampleMarkets)), instagram,
          ]);
          return feed || reels;
        }
        const [songs, videos] = await Promise.all([collect("tiktok-songs"), collect("tiktok-videos")]);
        const [apple, feed, reels] = await Promise.all([
          songs ? false : collect("apple"),
          !videos || !songs ? collect("tiktok-feed", tiktokFor) : false,
          instagram,
        ]);
        return Boolean(videos || feed || reels || songs || apple);
      })() : null,
      doX ? collect("x", () => {
        const token = process.env.X_BEARER_TOKEN;
        if (!token || (market !== "GLOBAL" && (!Number.isSafeInteger(xWoeid) || xWoeid <= 1))) {
          throw new Error("X taraması için X_BEARER_TOKEN ve pazarın TRENDS_X_WOEID değeri gerekli.");
        }
        return xTrendSnapshot(market, token, xWoeid);
      }) : null,
    ]);
    if (query) {
      const x = xEnabled ? xQueryCounts(market, process.env.X_BEARER_TOKEN, query).catch((error) => {
        const checkedAt = new Date().toISOString();
        state.health["x-search"] = { status: "error", message: error.message, checkedAt, lastSuccessAt: state.health["x-search"]?.lastSuccessAt ?? null };
        return null;
      }) : null;
      const [tiktok, instagram, counts] = await Promise.all([
        collect("tiktok-search", market === "GLOBAL" ? () => collectSamples(sources["tiktok-search"], sampleMarkets, query)
          : (current) => sources["tiktok-search"](current, query), query),
        collect("instagram-search", (current) => sources["instagram-search"](current, query), query),
        x,
      ]);
      state.search = { query, collectedAt: new Date().toISOString(), ...(counts && { x: counts }) };
      if (counts) {
        state.health["x-search"] = { status: counts.items.length ? "ok" : "empty", count: counts.items.length,
          checkedAt: counts.collectedAt, lastSuccessAt: counts.collectedAt };
      }
      if (!tiktok && !instagram && !counts?.items.length) process.exitCode = 1;
    }
    if (doTopic) state.attempts.topic = now;
    if (doX) state.attempts.x = now;
    if (doTemplates) state.attempts.templates = now;
    const processedAt = new Date().toISOString();
    state.topic = topicSummary(state.history.google ?? [], market, timeZone, localDay(processedAt, timeZone), aliases);
    state.xTopic = topicSummary(state.history.x ?? [], market, timeZone, localDay(processedAt, timeZone), aliases);
    const recentTopics = [...state.topic.items, ...state.xTopic.items].filter((item) => item.latestDay === today && item.title.length <= 100);
    if (doVidIQ && recentTopics.length) {
      const seed = recentTopics.find((item) => item.id !== state.vidiqTopic) ?? recentTopics[0];
      await collect("vidiq-outliers", async () => {
        const { outlier } = await import("../creative/vidiq.mjs");
        const audienceQuery = market === "GLOBAL" ? "Global short-form audiences" : "Turkish-speaking short-form audiences in Türkiye";
        const result = await outlier(seed.title, { platformlar: ["tiktok", "instagram"], adet: 10, audienceQuery });
        return { items: vidiqClips(result.content?.map((item) => item.text ?? "").join("\n") ?? "", seed.title) };
      });
      state.vidiqTopic = seed.id;
      state.attempts.vidiq = now;
    }
    if (doExpand) {
      if (!["apify", "scrapecreators"].includes(tiktokDiscoveryProvider)) throw new Error("TRENDS_TIKTOK_DISCOVERY_PROVIDER apify veya scrapecreators olmalı.");
      if (tiktokDiscoveryProvider === "apify" && !process.env.APIFY_TOKEN) throw new Error("APIFY_TOKEN eksik");
      const history = Object.assign(Object.create(null), state.expandedTopics);
      const distinct = new Map(recentTopics.map((item) => [normalize(item.title), item]));
      const seeds = [...distinct.values()].sort((a, b) => (history[normalize(a.title)] ?? "").localeCompare(history[normalize(b.title)] ?? ""));
      const selected = seeds.filter((item, index) => seeds.findIndex((peer) =>
        peer.category === item.category && peer.sampleMarkets?.[0] === item.sampleMarkets?.[0]) === index);
      for (const item of seeds) if (!selected.includes(item)) selected.push(item);
      const expanded = selected.slice(0, 3);
      const discover = (platform) => async () => {
        const results = await Promise.allSettled(expanded.map(async (item) => {
          const region = market === "GLOBAL" ? item.volumeSampleMarket ?? item.sampleMarkets?.[0] ?? "US" : market;
          const payload = platform === "tiktok" && tiktokDiscoveryProvider === "apify"
            ? await apifyTikTokSearch(region, item.title, process.env.APIFY_TOKEN)
            : await sources[platform + "-search"](region, item.title);
          return payload.items.map((clip) => ({ ...clip, query: item.title }));
        }));
        if (results.length && results.every((result) => result.status === "rejected")) throw results[0].reason;
        return { items: results.flatMap((result) => result.status === "fulfilled" ? result.value : []) };
      };
      if (expanded.length) {
        const results = await Promise.all([collect("tiktok-discovery", discover("tiktok")),
          !live || hasSC ? collect("instagram-discovery", discover("instagram")) : null]);
        if (!results.some(Boolean)) process.exitCode = 1;
        for (const item of expanded) history[normalize(item.title)] = now;
        state.expandedTopics = Object.fromEntries(Object.entries(history).filter(([, at]) => Date.parse(now) - Date.parse(at) <= 7 * 86400_000));
      }
      state.attempts.expand = now;
    }
    if (doWatch) {
      if (!Number.isSafeInteger(watchLimit) || watchLimit < 1 || watchLimit > 20) throw new Error("TRENDS_WATCH_LIMIT 1–20 olmalı.");
      if (!["apify", "scrapecreators"].includes(watchProvider)) throw new Error("TRENDS_WATCH_PROVIDER apify veya scrapecreators olmalı.");
      if (watchProvider === "apify" && !process.env.APIFY_TOKEN) throw new Error("APIFY_TOKEN eksik");
      if (watchProvider === "scrapecreators" && !process.env.SC_KEY) throw new Error("SC_KEY eksik");
      state.watch ??= {};
      for (const [id, entry] of Object.entries(state.watch)) {
        if (Date.parse(now) - Date.parse(entry.attemptedAt) > 7 * 86400_000) delete state.watch[id];
      }
      const candidates = watchCandidates(templateSummary(state, market).videos, state.watch, now, watchLimit, watchInterval);
      const measured = async (video) => {
        if (watchProvider === "scrapecreators") {
          if (live && scUnavailable) throw new Error(scUnavailable);
          return once("sc-watch", video.platform + ":" + video.id, () => videoMeasurement(video));
        }
        const batch = await once("apify-watch", market + ":" + video.platform, () => apifyMeasurements(video.platform,
          candidates.filter((item) => item.platform === video.platform), process.env.APIFY_TOKEN));
        return batch.get(video.id);
      };
      let count = 0;
      const failures = new Set();
      await Promise.all(candidates.map(async (video) => {
        const sample = await measured(video).catch((error) => {
          failures.add(video.platform + ": " + error.message);
          return null;
        });
        recordWatch(state.watch, video, now, sample);
        if (sample) count++;
      }));
      state.health["video-watch"] = { status: count ? "ok" : candidates.length ? "error" : "empty", count,
        provider: watchProvider, checkedAt: now, lastSuccessAt: count ? now : state.health["video-watch"]?.lastSuccessAt ?? null,
        ...(failures.size && { message: [...failures].join(" / ") }) };
      state.attempts.watch = now;
      console.log(market + " / " + watchProvider + " takip / " + count + "/" + candidates.length);
      if (failures.size) console.log([...failures].join(" / "));
      if (candidates.length && !count) process.exitCode = 1;
    }
    state.template = templateSummary(state, market);
    if (doWeb) {
      state.web ??= { evidence: {} };
      const recent = [...state.topic.items, ...state.xTopic.items].filter((item) => item.latestDay === today &&
        state.web.evidence[item.id]?.observedOn !== item.latestDay);
      const selected = values["web-topic"] ? topicKey(values["web-topic"], market, aliases) : null;
      const topic = selected
        ? recent.find((item) => item.id === selected)
        : recent.find((item) => item.category !== "Genel") ?? recent[0];
      if (selected && !topic) console.log("fal-web / konu bugünün gözlemlerinde bulunamadı");
      if (topic) {
        // Kota piyasa ve yerel gün başına bir deneme. Provider hatası ham taramayı etkilemez.
        state.web.attemptDay = today;
        const checkedAt = new Date().toISOString();
        try {
          const { citations, cost } = await topicWebEvidence(topic, market);
          state.web.evidence[topic.id] = { citations, cost, observedOn: topic.latestDay };
          state.health["fal-web"] = { status: citations.length ? "ok" : "empty", count: citations.length, checkedAt, lastSuccessAt: checkedAt };
          console.log("fal-web / " + citations.length + (cost !== null ? " / $" + cost.toFixed(4) : ""));
        } catch (error) {
          const message = error.name === "TimeoutError" ? "Zaman aşımı" : error.message;
          state.health["fal-web"] = { status: "error", message, checkedAt,
            lastSuccessAt: state.health["fal-web"]?.lastSuccessAt ?? null };
          console.log("fal-web / " + message);
        }
      }
    }
    const temp = file + "." + randomUUID() + ".tmp";
    try {
      await writeFile(temp, JSON.stringify(state), { encoding: "utf8", flag: "wx" });
      await rename(temp, file);
    } finally {
      await rm(temp, { force: true });
    }
    if (rebuild) console.log(market + " / kayıtlı gözlemler yeniden işlendi");
    if ((doTopic && !topicOk) || (doTemplates && !templateOk) || (doX && !xOk)) process.exitCode = 1;
  } finally {
    await lock.close();
    await rm(lockPath);
  }
}

const results = await Promise.allSettled((values.all ? ["TR", "GLOBAL"] : [market]).map(run));
if (live) console.log("Canlı kaynak erişimi / ScrapeCreators: " + hasSC + " / Apify: " + hasApify +
  " / vidIQ: " + Boolean(process.env.VIDIQ_KEY) + " / X: " + Boolean(process.env.X_BEARER_TOKEN));
for (const result of results) {
  if (result.status === "rejected") {
    console.error(result.reason instanceof Error ? result.reason.message : String(result.reason));
    process.exitCode = 1;
  }
}
