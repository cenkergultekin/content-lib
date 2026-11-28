const unescape = (text) => text.replace(/&(?:amp|quot|apos|#39|lt|gt);/g, (value) =>
  ({ "&amp;": "&", "&quot;": '"', "&apos;": "'", "&#39;": "'", "&lt;": "<", "&gt;": ">" }[value]));

export function publicXTrends(html, market, reference) {
  const cards = [...html.matchAll(/<h3 class=title data-timestamp=([\d.]+)>[^<]+<\/h3><ol class=trend-card__list>([\s\S]*?)<\/ol>/g)];
  if (!cards.length) throw new Error("Trends24 zaman çizelgesi bulunamadı");
  return cards.slice(0, 6).flatMap(([, timestamp, list]) => {
    const observedAt = new Date(Number(timestamp) * 1000).toISOString();
    return [...list.matchAll(/<a href="https:\/\/twitter\.com\/search\?q=[^"]+" class=trend-link>([^<]+)<\/a><span class=tweet-count data-count=(?:""|(\d+))>/g)]
      .map(([, label, posts], index) => ({ source: "trends24-x", sourceId: unescape(label),
        topic: unescape(label), topicRelation: "observed_x_trend", observedAt, reference,
        audience: { kind: market === "GLOBAL" ? "worldwide" : "country", code: market },
        metric: { name: "reportedXTrend", value: { rank: index + 1, postsApprox: posts === undefined ? null : Number(posts) } },
        capture: "public-trend-tracker" }));
  });
}
