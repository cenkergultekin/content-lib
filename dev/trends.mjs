import { mkdir, open, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { sources } from "./lib/trend-sources.mjs";
import { xTrendSnapshot } from "./lib/trend-x.mjs";
import { topicWebEvidence } from "./lib/trend-web.mjs";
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
} });

const market = (values.market ?? process.env.TRENDS_MARKET ?? "TR").toUpperCase();
if (!/^[A-Z]{2}$/.test(market)) throw new Error("Pazar ISO 3166-1 iki harfli ülke kodu olmalı.");
const timeZone = values.timezone ?? process.env.TRENDS_TIMEZONE ?? (market === "TR" ? "Europe/Istanbul" : null);
if (!timeZone) throw new Error("TR dışındaki pazarlar için --timezone veya TRENDS_TIMEZONE gerekli.");
const now = new Date().toISOString();
const today = localDay(now, timeZone);
const templatesEnabled = values.templates || process.env.TRENDS_TEMPLATES === "1";
const webEnabled = market === "TR" && (values.web || values["web-topic"] || process.env.TRENDS_WEB === "1");
if (webEnabled && !process.env.FAL_KEY) {
  try {
    process.loadEnvFile(resolve(here, "../creative/.env"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

function interval(key, fallback) {
  const value = Number(process.env[key] ?? fallback);
  if (!Number.isSafeInteger(value) || value < 1) throw new Error(key + " en az 1 tam dakika olmalı.");
  return value * 60_000;
}

const topicInterval = interval("TRENDS_TOPIC_MINUTES", 60);
const xEnabled = process.env.TRENDS_X === "1";
const xWoeid = Number(process.env.TRENDS_X_WOEID);
const xInterval = interval("TRENDS_X_MINUTES", 60);
const templateInterval = interval("TRENDS_TEMPLATE_MINUTES", 1440);
const folder = resolve(here, process.env.TRENDS_DATA_DIR || "veri/trends");
const file = resolve(folder, market + ".json");
const lockPath = file + ".lock";

async function readJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT" && fallback !== undefined) return fallback;
    throw error;
  }
}

async function run() {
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
    const due = (key, ms) => !values.scheduled || Date.parse(now) - (Date.parse(state.attempts[key]) || 0) >= ms;
    const doTopic = due("topic", topicInterval);
    const doTemplates = templatesEnabled && due("templates", templateInterval);
    const doX = xEnabled && due("x", xInterval);
    const doWeb = webEnabled && state.web?.attemptDay !== today;
    if (!doTopic && !doTemplates && !doWeb && !doX) {
      console.log(market + " / sonraki tarama zamanı bekleniyor");
      return;
    }

    async function collect(source, provider = sources[source]) {
      try {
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
        if (count || source === "google") record(state, source, payload, collectedAt, timeZone);
        state.health[source] = { status: count ? "ok" : "empty", count, checkedAt: collectedAt, lastSuccessAt: collectedAt };
        console.log(source + " / " + count);
        return count > 0;
      } catch (error) {
        const message = error.name === "TimeoutError" ? "Zaman aşımı" : error.message;
        state.health[source] = { status: "error", message, checkedAt: new Date().toISOString(),
          lastSuccessAt: state.health[source]?.lastSuccessAt ?? null };
        console.log(source + " / " + message);
        return false;
      }
    }

    const [topicOk, templateOk, xOk] = await Promise.all([
      doTopic ? collect("google") : null,
      doTemplates ? (async () => {
        const [songs, videos] = await Promise.all([
          collect("tiktok-songs"),
          collect("tiktok-videos"),
        ]);
        const [apple, feed] = await Promise.all([
          songs ? false : collect("apple"),
          !videos || !songs ? collect("tiktok-feed") : false,
        ]);
        return (songs || apple) && (videos || feed);
      })() : null,
      doX ? collect("x", () => {
        const token = process.env.X_BEARER_TOKEN;
        if (!token || !Number.isSafeInteger(xWoeid) || xWoeid <= 1) {
          throw new Error("X taraması için X_BEARER_TOKEN ve pazarın TRENDS_X_WOEID değeri gerekli.");
        }
        return xTrendSnapshot(market, token, xWoeid);
      }) : null,
    ]);
    if (doTopic) state.attempts.topic = now;
    if (doX) state.attempts.x = now;
    if (doTemplates) state.attempts.templates = now;
    const processedAt = new Date().toISOString();
    state.topic = topicSummary(state.history.google ?? [], market, timeZone, localDay(processedAt, timeZone), aliases);
    state.template = templateSummary(state, market);
    state.xTopic = topicSummary(state.history.x ?? [], market, timeZone, localDay(processedAt, timeZone), aliases);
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
    if ((doTopic && !topicOk) || (doTemplates && !templateOk) || (doX && !xOk)) process.exitCode = 1;
  } finally {
    await lock.close();
    await rm(lockPath);
  }
}

await run();
