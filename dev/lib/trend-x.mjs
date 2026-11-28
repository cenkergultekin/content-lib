export function parseXTrends(payload, market, woeid, observedAt) {
  const location = payload.meta?.location;
  if (Number(location?.woeid) !== woeid || location?.country_code !== market || location?.place_type !== "country") {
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
  const response = await fetcher("https://api.x.com/2/trends/by/woeid/" + woeid + "?max_trends=50", {
    headers: { Authorization: "Bearer " + token },
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error("X Trends HTTP " + response.status);
  const collectedAt = new Date().toISOString();
  return { items: parseXTrends(await response.json(), market, woeid, collectedAt), collectedAt };
}
