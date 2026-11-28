const X_API = "https://api.x.com/2";
const HOUR_MS = 60 * 60 * 1000;
const COUNTS_SCOPE = "global-public";

async function xResponse(url, token, fetcher, operation) {
  if (!token) throw new Error("X_BEARER_TOKEN gerekli.");
  const response = await fetcher(url, {
    headers: { Authorization: "Bearer " + token },
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(operation + " HTTP " + response.status);
  return response.json();
}

export function parseXTrends(payload, market, woeid, observedAt) {
  const location = payload?.meta?.location;
  const matchesMarket = market === "GLOBAL"
    ? woeid === 1 && location?.place_type === "supername" && !location.country_code
    : location?.country_code === market && location?.place_type === "country";
  if (Number(location?.woeid) !== woeid || !matchesMarket) {
    throw new Error("X trend konumu pazarla eşleşmedi.");
  }
  if (!Array.isArray(payload.data)) throw new Error("X trend yanıtı geçersiz.");
  return payload.data.flatMap((item, index) => {
    const title = typeof item.trend_name === "string" ? item.trend_name.trim() : "";
    if (!title) return [];
    const count = Number.isSafeInteger(item.tweet_count) && item.tweet_count >= 0 ? item.tweet_count : null;
    return [{ title, startedAt: observedAt, rank: index + 1, count, news: [],
      url: "https://x.com/search?" + new URLSearchParams({q:title, src:"trend_click"}) }];
  });
}

export async function xTrendSnapshot(market, token, woeid, fetcher = fetch) {
  const id = market === "GLOBAL" ? 1 : woeid;
  const payload = await xResponse(X_API + "/trends/by/woeid/" + id + "?max_trends=50", token, fetcher, "X Trends");
  const collectedAt = new Date().toISOString();
  return { items: parseXTrends(payload, market, id, collectedAt), collectedAt };
}

export async function xQueryCounts(market, token, query, fetcher = fetch) {
  if (market !== "GLOBAL" && !/^[A-Z]{2}$/.test(market)) throw new Error("X sorgu pazarı geçersiz.");
  const term = typeof query === "string" ? query.trim().replace(/\s+/gu, " ") : "";
  if (!term || term.length > 400 || /["\\\p{Cc}]/u.test(term) || !/[\p{L}\p{N}]/u.test(term)) {
    throw new Error("X sayım sorgusu, en fazla 400 karakterlik düz bir ifade veya hashtag olmalı.");
  }
  const selector = /^#[\p{L}\p{M}\p{N}_]+$/u.test(term) ? term : '"' + term + '"';
  const end = Math.floor(Date.now() / HOUR_MS) * HOUR_MS;
  const start = end - 24 * HOUR_MS;
  const params = new URLSearchParams({
    query: selector,
    start_time: new Date(start).toISOString(),
    end_time: new Date(end).toISOString(),
    granularity: "hour",
  });
  const payload = await xResponse(X_API + "/tweets/counts/recent?" + params, token, fetcher, "X Recent Counts");
  if (!Array.isArray(payload?.data) || payload.errors?.length || payload.meta?.next_token) {
    throw new Error("X sayım yanıtı eksik veya geçersiz.");
  }
  const items = payload.data.map((bucket) => {
    const bucketStart = Date.parse(bucket?.start);
    const bucketEnd = Date.parse(bucket?.end);
    const count = bucket?.post_count ?? bucket?.tweet_count;
    if (!Number.isSafeInteger(count) || count < 0 || !Number.isFinite(bucketStart) ||
      bucketStart < start || bucketEnd > end || bucketStart % HOUR_MS !== 0 || bucketEnd - bucketStart !== HOUR_MS) {
      throw new Error("X saatlik sayım aralığı geçersiz.");
    }
    return { start: new Date(bucketStart).toISOString(), end: new Date(bucketEnd).toISOString(), count };
  }).sort((a, b) => a.start.localeCompare(b.start));
  if (new Set(items.map((item) => item.start)).size !== items.length) {
    throw new Error("X saatlik sayım aralığı yinelenmiş.");
  }
  return { query: term, collectedAt: new Date().toISOString(), items, scope: COUNTS_SCOPE };
}
