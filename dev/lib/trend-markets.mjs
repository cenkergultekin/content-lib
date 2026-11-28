export const isTrendMarket = (market) => /^(?:GLOBAL|[A-Z]{2})$/.test(market);

export function trendSamples(raw = "TR,US,GB,BR,JP") {
  const markets = [...new Set(raw.toUpperCase().split(",").map((value) => value.trim()).filter(Boolean))];
  if (markets.length < 2 || markets.length > 6 || markets.some((value) => !/^[A-Z]{2}$/.test(value))) {
    throw new Error("TRENDS_GLOBAL_SAMPLES iki ile altı farklı ülke kodu içermeli.");
  }
  return markets;
}

export async function collectSamples(provider, markets, query) {
  const results = await Promise.allSettled(markets.map((market) => provider(market, query)));
  const failedMarkets = markets.filter((_, index) => results[index].status === "rejected");
  if (failedMarkets.length === markets.length) throw new Error("Kaynağın örnek akışları yanıt vermedi: " + failedMarkets.join(", "));
  const items = new Map();
  results.forEach((result, index) => {
    if (result.status !== "fulfilled") return;
    const market = markets[index];
    for (const item of result.value.items) {
      const key = item.id ?? item.title + "|" + item.startedAt + "|" + market;
      const previous = items.get(key);
      const sampleMarkets = [...new Set([...(previous?.sampleMarkets ?? []), market])];
      if (!previous || (item.views ?? -1) > (previous.views ?? -1)) {
        items.set(key, { ...item, sampleMarkets, ...(item.traffic && { volumeSampleMarket: market }) });
      } else {
        previous.sampleMarkets = sampleMarkets;
      }
    }
  });
  return { items: [...items.values()], failedMarkets };
}
