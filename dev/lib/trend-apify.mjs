const actors = {
  tiktok: { id: "clockworks~tiktok-scraper", input: "postURLs", metric: "tiktok-play-count" },
  instagram: { id: "apify~instagram-reel-scraper", input: "username", metric: "instagram-play-count" },
};

async function runActor(actor, input, limit, token, fetcher) {
  if (!token) throw new Error("APIFY_TOKEN eksik");
  const endpoint = "https://api.apify.com/v2/acts/" + actor + "/run-sync-get-dataset-items" +
    "?timeout=75&maxItems=" + limit + "&limit=" + limit;
  const response = await fetcher(endpoint, {
    method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(input), signal: AbortSignal.timeout(85_000), redirect: "error",
  });
  if (!response.ok) throw new Error("Apify HTTP " + response.status);
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error("Apify veri kümesi geçersiz");
  return rows;
}

export async function apifyMeasurements(platform, videos, token, fetcher = fetch) {
  const actor = actors[platform];
  if (!actor || !videos.length) return new Map();
  const urls = videos.map((video) => {
    if (platform === "instagram" && /^[\w-]{3,32}$/.test(video.id)) {
      return "https://www.instagram.com/reel/" + video.id + "/";
    }
    if (!URL.canParse(video.url)) return null;
    const url = new URL(video.url);
    if (platform === "tiktok" && /^\d+$/.test(video.id) &&
      ["www.tiktok.com", "tiktok.com"].includes(url.hostname) && url.protocol === "https:" &&
      !url.username && !url.password && !url.port && url.pathname.replace(/\/$/, "").endsWith("/video/" + video.id)) {
      return url.origin + url.pathname;
    }
    return null;
  }).filter(Boolean);
  if (!urls.length) return new Map();
  const rows = await runActor(actor.id, { [actor.input]: urls, ...(platform === "tiktok" && { shouldDownloadVideos: false }) }, urls.length, token, fetcher);
  const expected = new Set(videos.map((video) => video.id));
  const at = new Date().toISOString();
  return new Map(rows.flatMap((row) => {
    const id = platform === "instagram" ? row?.shortCode : row?.id;
    const views = platform === "instagram" ? row?.videoPlayCount : row?.playCount;
    return expected.has(id) && Number.isFinite(views) && views >= 0
      ? [[id, { views, metric: actor.metric, provider: "apify", at }]] : [];
  }));
}

export async function apifyTikTokSearch(market, query, token, fetcher = fetch) {
  const limit = 15;
  const rows = await runActor(actors.tiktok.id, { searchQueries: [query], resultsPerPage: limit,
    proxyCountryCode: market, shouldDownloadVideos: false }, limit, token, fetcher);
  const items = rows.flatMap((row) => {
    const creator = row?.authorMeta?.name;
    if (typeof row?.id !== "string" || !/^\d+$/.test(row.id) || typeof creator !== "string" ||
      !/^[\w.]+$/.test(creator) || row.isSlideshow || row.isAd) return [];
    const caption = typeof row.text === "string" ? row.text.slice(0, 700) : "";
    return [{ id: row.id, creator, platform: "tiktok", scope: "apify-keyword-search", provider: "apify",
      sampleRegion: market, query, caption, url: "https://www.tiktok.com/@" + creator + "/video/" + row.id,
      views: Number.isFinite(row.playCount) && row.playCount >= 0 ? row.playCount : null,
      postedAt: Number.isFinite(Date.parse(row.createTimeISO)) ? row.createTimeISO : null,
      tags: [...new Set((caption.match(/#[\p{L}\p{M}\p{N}_]+/gu) ?? []).map((tag) => tag.toLowerCase()))] }];
  });
  return { items };
}
