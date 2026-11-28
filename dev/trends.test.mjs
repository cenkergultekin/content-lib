import { collectSamples, isTrendMarket, trendSamples } from "./lib/trend-markets.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseGoogle, sources } from "./lib/trend-sources.mjs";
import { citationsFrom } from "./lib/trend-web.mjs";
import { parseXTrends, xQueryCounts } from "./lib/trend-x.mjs";
import { trendRecords } from "./trend-export.mjs";
import { localDay, normalize, record, templateSummary, topicSummary } from "./lib/trend-model.mjs";
import { apifyMeasurements, apifyTikTokSearch } from "./lib/trend-apify.mjs";
import { recordWatch, watchCandidates, watchMetrics } from "./lib/trend-watch.mjs";
import { vidiqClips } from "./lib/trend-vidiq.mjs";
import { pilotGraph, socialTags } from "./lib/topic-pilot.mjs";
import { publicXTrends } from "./lib/topic-pilot-x.mjs";

const zone = "Europe/Istanbul";
const state = () => ({ history: {}, health: {} });

test("X pilot preserves ordered ranks and absent post counts without producing view counts", () => {
  const html = '<h3 class=title data-timestamp=1795860783.936>UTC</h3><ol class=trend-card__list>' +
    '<a href="https://twitter.com/search?q=one" class=trend-link>One &amp; two</a><span class=tweet-count data-count=""></span>' +
    '<a href="https://twitter.com/search?q=next" class=trend-link>Next</a><span class=tweet-count data-count=42>42</span></ol>';
  const rows = publicXTrends(html, "TR", "https://trends24.in/turkey/");
  assert.deepEqual(rows.map(({ topic, metric }) => [topic, metric.name, metric.value]), [
    ["One & two", "reportedXTrend", { rank: 1, postsApprox: null }], ["Next", "reportedXTrend", { rank: 2, postsApprox: 42 }],
  ]);
});

test("topic pilot keeps queries, topic evidence and formats independently linked", () => {
  const keywords = socialTags("Watch #fyp #ASMR #asmr");
  assert.deepEqual(keywords, ["#asmr"]);
  const input = { source: "test", sourceId: "tiktok:1", audience: { kind: "country", code: "TR" },
    observedAt: "2026-11-28T00:00:00Z", keywords, keywordTopics: ["asmr"], capture: "archive",
    topic: "Köpük kesme", topicRelation: "retrieved_for_topic", sourceQuery: "ASMR", format: "Önce / sonra" };
  const rows = pilotGraph([input, input, { ...input, observedAt: "2026-11-29T00:00:00Z" }]);
  const ids = new Set(rows.map((row) => row.id));
  assert.equal(ids.size, rows.length);
  assert.equal(rows.filter((row) => row.kind === "observation").length, 2);
  assert.equal(rows.filter((row) => row.kind === "topic").length, 2);
  assert.equal(rows.filter((row) => row.kind === "keyword").length, 2);
  assert.equal(rows.filter((row) => row.relation === "observed_topic").length, 0);
  assert.ok(rows.filter((row) => row.kind === "relation").every((row) => ids.has(row.from) && ids.has(row.to) &&
    (row.observationId === null || ids.has(row.observationId))));
});

test("current videos retain provider outlier evidence alongside same-provider measured velocity", () => {
  const now = "2026-11-28T12:00:00.000Z";
  const old = "2026-11-28T10:00:00.000Z";
  const markdown = '## Reels\n**@maker** — "A cut"\n 8.1M views (55.9x their median of 145K) · posted 2026-11-26\n' +
    ' https://www.instagram.com/reel/DgNBqeOhcda\n' +
    '**@maker** — "Earlier one"\n 9K views (4x their median of 2K) · posted 2026-10-26\n https://www.instagram.com/reel/OlderOne\n';
  const [clip, expired] = vidiqClips(markdown, "cut", old);
  assert.equal(expired, undefined);
  assert.equal(clip.outlier.creatorMedian, 145000);
  assert.equal(clip.views, 8100000);
  const data = state();
  data.watch = {};
  record(data, "vidiq-outliers", { items: [clip] }, old, "UTC");
  record(data, "instagram", { items: [{ ...clip, provider: undefined, outlier: null }] }, now, "UTC");
  recordWatch(data.watch, clip, old, { at: old, provider: "apify", metric: "plays", views: 1000 });
  recordWatch(data.watch, clip, now, { at: now, provider: "apify", metric: "plays", views: 1250 });
  data.template = templateSummary(data, "GLOBAL", now);
  assert.deepEqual(data.template.videos[0].viralEvidence, ["creator-outlier", "observed-velocity"]);
  assert.equal(trendRecords({ ...data, market: "GLOBAL" }).find((item) => item.kind === "video").outlier.multiple, 55.9);
  assert.deepEqual(templateSummary(data, "GLOBAL", "2026-12-01T12:00:00.000Z").videos[0].viralEvidence, []);
});

test("watch balances platforms and computes velocity only within one provider", () => {
  const first = "2026-11-28T10:00:00.000Z";
  const next = "2026-11-28T12:00:00.000Z";
  const video = { platform: "tiktok", id: "21", capturedAt: first };
  const reel = { platform: "instagram", id: "AZ123", capturedAt: first };
  const watch = {};
  assert.deepEqual(watchCandidates([video, { ...video, id: "22" }, reel], watch, next, 2, 3600000), [video, reel]);
  recordWatch(watch, video, first, { at: first, views: 100, metric: "plays", provider: "scrapecreators" });
  recordWatch(watch, video, next, { at: next, views: 800, metric: "plays", provider: "apify" });
  assert.equal(watchMetrics(watch["tiktok:21"]).viewsPerHour, null);
  const later = "2026-11-28T13:00:00.000Z";
  recordWatch(watch, video, later, { at: later, views: 1200, metric: "plays", provider: "apify" });
  assert.equal(watchMetrics(watch["tiktok:21"]).viewsPerHour, 400);
});

test("Apify uses capped metadata calls and ignores unrelated exact-URL rows", async () => {
  const measure = await apifyMeasurements("instagram", [{ id: "AB_123" }], "test", async (url, options) => {
    assert.match(url, /instagram-reel-scraper\/run-sync-get-dataset-items/);
    assert.deepEqual(JSON.parse(options.body), { username: ["https://www.instagram.com/reel/AB_123/"] });
    assert.equal(options.headers.Authorization, "Bearer test");
    return Response.json([{ shortCode: "AB_123", videoPlayCount: 0 }, { shortCode: "unknown", videoPlayCount: 500 }]);
  });
  assert.equal(measure.size, 1);
  assert.equal(measure.get("AB_123").views, 0);
  const search = await apifyTikTokSearch("TR", "komedi", "test", async (url, options) => {
    assert.match(url, /maxItems=15/);
    assert.deepEqual(JSON.parse(options.body), { searchQueries: ["komedi"], resultsPerPage: 15,
      proxyCountryCode: "TR", shouldDownloadVideos: false });
    return Response.json([{ id: "123", authorMeta: { name: "film" }, text: "#komedi", playCount: 120 }]);
  });
  assert.deepEqual(search.items.map(({ sampleRegion, provider, tags }) => [sampleRegion, provider, tags]), [["TR", "apify", ["#komedi"]]]);
});

test("Google RSS decodes titles and keeps article links", () => {
  const xml = '<rss xmlns:ht="https://trends.google.com/trending/rss"><channel><title>Daily Search Trends</title><item>' +
    '<title>Şehir&apos;de &amp; spor</title><pubDate>Fri, 27 Nov 2026 22:00:00 GMT</pubDate>' +
    '<ht:approx_traffic>500+</ht:approx_traffic><ht:news_item><ht:news_item_title>Maç</ht:news_item_title>' +
    '<ht:news_item_url>https://example.com/spor?x=1&amp;y=2</ht:news_item_url></ht:news_item></item></channel></rss>';
  const [item] = parseGoogle(xml, "TR");
  assert.equal(item.title, "Şehir'de & spor");
  assert.equal(item.news[0].url, "https://example.com/spor?x=1&y=2");
  assert.equal(localDay(item.startedAt, zone), "2026-11-28");
});

test("one day and repeated polls never establish a weekly trend", () => {
  const data = state();
  const aliases = { [normalize("Dizi Tekrarı")]: normalize("Dizi Galası") };
  const add = (day, itemDay = day, title = "Dizi Galası", hour = "10") => record(data, "google", { items: [
    { title, startedAt: itemDay + "T08:00:00.000Z", news: [] },
  ] }, day + "T" + hour + ":00:00.000Z", zone);
  add("2026-11-07");
  add("2026-11-07", "2026-11-07", "DİZİ GALASI", "12");
  add("2026-11-08", "2026-11-07");
  assert.equal(data.history.google.length, 2);
  const get = () => topicSummary(data.history.google, "TR", zone, "2026-11-28", aliases).items[0];
  assert.equal(get().observedDays, 1);
  assert.equal(get().recurring, null);
  add("2026-11-14", "2026-11-14", "Dizi Tekrarı");
  add("2026-11-21");
  record(data, "google", { items: [] }, "2026-11-28T10:00:00Z", zone);
  assert.deepEqual(get().recurring, { weekday: 6, hits: 3, weeks: 4, frequency: 0.75 });
  assert(get().aliases.includes("Dizi Tekrarı"));
});

test("Apple chart movement uses distinct provider updates", () => {
  const data = state();
  const update = (day, updatedAt, rank) => record(data, "apple", {
    updatedAt, items: [{ id: "1", rank }, { id: "1", rank }],
  }, day + "T10:00:00Z", zone);
  update("2026-11-21", "2026-11-21T08:00:00Z", 5);
  update("2026-11-22", "2026-11-21T08:00:00Z", 5);
  update("2026-11-22", "2026-11-22T11:00:00Z", 5);
  assert.equal(templateSummary(data, "TR").chart[0].rankGain, null);
  update("2026-11-23", "2026-11-23T08:00:00Z", 2);
  assert.equal(data.history.apple.length, 2);
  assert.equal(templateSummary(data, "TR").chart[0].rankGain, 3);
});

test("TikTok feed distinguishes default image metadata from photo posts", async (t) => {
  const key = process.env.SC_KEY;
  process.env.SC_KEY = "test";
  t.after(() => { if (key === undefined) delete process.env.SC_KEY; else process.env.SC_KEY = key; });
  const video = { aweme_id: "123", url: "https://www.tiktok.com/@creator/video/123", author: { unique_id: "creator" },
    desc: "Behind the scenes #test", region: "US", create_time: 1794200000,
    video: { duration: 6000, play_addr: { url_list: ["https://v16.tiktokcdn.com/video.mp4"] } } };
  t.mock.method(globalThis, "fetch", async () => Response.json({ aweme_list: [
    { ...video, image_post_info: { title: "", image_post_cover: {} } },
    { ...video, aweme_id: "124", image_post_info: { images: [{}] } },
  ] }));
  const { items } = await sources["tiktok-feed"]("TR");
  assert.equal(items.length, 1);
  assert.equal(items[0].region, "US");
  assert.equal(items[0].mediaReference, true);
  assert.equal(items[0].postedAt, new Date(video.create_time * 1000).toISOString());
  const data = state();
  record(data, "tiktok-feed", { items: [...items, { ...items[0], id: "2", creator: "other" }] }, "2026-11-28T08:00:00Z", zone);
  const { formats } = templateSummary(data, "TR");
  assert.equal(formats.find((format) => format.label === "Kamera arkası")?.creators, 2);
  assert.equal(formats.find((format) => format.label === "#test")?.creators, 2);
});

test("dated episode variants share a weekly topic without losing original titles", () => {
  const fridays = ["2026-11-06", "2026-11-13", "2026-11-20"];
  const snapshots = fridays.map((day, i) => ({
    day,
    items: [{ title: "Kızılcık Şerbeti " + (145 + i) + ". Bölüm", startedAt: day + "T17:00:00Z", news: [] }],
  }));
  const { items } = topicSummary(snapshots, "TR", zone, "2026-11-21", {});
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "Kızılcık Şerbeti 147. Bölüm");
  assert.deepEqual(items[0].recurring, { weekday: 5, hits: 3, weeks: 3, frequency: 1 });
  assert.equal(items[0].aliases.length, 2);
});

test("web evidence keeps structured citations from allowed HTTPS domains", () => {
  const citation = (url) => ({ type: "url_citation", url_citation: { url, title: "Konu" } });
  const message = { content: "https://www.showtv.com.tr/unsupported", annotations: [
    citation("https://www.showtv.com.tr/bolum?utm_source=search#preview"),
    citation("https://www.showtv.com.tr/bolum"),
    citation("https://showtv.com.tr.example.com/deceptive"),
    citation("http://showtv.com.tr/unsupported"),
  ] };
  assert.deepEqual(citationsFrom({ choices: [{ message }] }, ["showtv.com.tr"]), [
    { title: "Konu", url: "https://www.showtv.com.tr/bolum" },
  ]);
});

const observedAt = "2026-11-28T10:05:00.000Z";
const xLocation = { woeid: 23424969, country_code: "TR", place_type: "country" };

test("X trends keep provider order and distinguish omitted counts from zero", () => {
  const records = parseXTrends({
    meta: { location: xLocation },
    data: [
      { trend_name: "  #Yeni Dizi  ", tweet_count: 2000 },
      { trend_name: "İkinci konu" },
      { trend_name: "Üçüncü konu", tweet_count: 0 },
    ],
  }, "TR", xLocation.woeid, observedAt);

  assert.deepEqual(records.map(({ title, rank, count, startedAt }) => ({ title, rank, count, startedAt })), [
    { title: "#Yeni Dizi", rank: 1, count: 2000, startedAt: observedAt },
    { title: "İkinci konu", rank: 2, count: null, startedAt: observedAt },
    { title: "Üçüncü konu", rank: 3, count: 0, startedAt: observedAt },
  ]);
  const url = new URL(records[0].url);
  assert.equal(url.origin + url.pathname, "https://x.com/search");
  assert.equal(url.searchParams.get("q"), "#Yeni Dizi");
  assert.equal(url.searchParams.get("src"), "trend_click");
});

test("X trends reject a different WOEID or an unverified country scope", () => {
  const parse = (location) => parseXTrends({ meta: { location }, data: [] }, "TR", xLocation.woeid, observedAt);
  assert.throws(() => parse({ ...xLocation, woeid: 23424977 }), /konumu pazarla eşleşmedi/i);
  assert.throws(() => parse({ ...xLocation, country_code: "US" }), /konumu pazarla eşleşmedi/i);
  assert.throws(() => parse({ ...xLocation, place_type: "town" }), /konumu pazarla eşleşmedi/i);
  assert.throws(() => parse(undefined), /konumu pazarla eşleşmedi/i);
});

const trendFixture = (observedOn = "2026-11-28") => ({
  market: "TR",
  timeZone: zone,
  topic: { items: [{
    id: "ortak", title: "Ortak", startedAt: observedAt, latestDay: "2026-11-28",
    url: "https://trends.google.com/trending?geo=TR", traffic: "500+", observedWeeks: 1,
    recurring: null, category: "Genel", aliases: [],
    news: [{ title: "Haber", url: "https://example.com/haber" }],
  }] },
  web: { evidence: { ortak: {
    observedOn, citations: [{ title: "Konu", url: "https://example.com/arama" }],
  } } },
  xLatest: { collectedAt: observedAt, items: [{
    title: "Ortak", url: "https://x.com/search?q=Ortak", rank: 2, count: null,
  }] },
  template: {
    videoSource: "tiktok-feed", videoCollectedAt: observedAt,
    videos: [{
      id: "ortak", caption: "EXCLUDED_RAW_CAPTION", region: "US", views: 400, postedAt: observedAt,
      url: "https://www.tiktok.com/@creator/video/123", mediaUrl: "https://cdn.example.com/excluded.mp4",
      format: "Kamera arkası", tags: ["#test"],
    }],
    formats: [{ label: "Ortak", creators: 2, videos: [{ url: "https://www.tiktok.com/@creator/video/123" }] }],
    sounds: [{ id: "ortak", title: "Örnek ses", url: "https://www.tiktok.com/music/123", videos: [] }],
  },
});

test("trend export uses stable IDs scoped to kind, market, and provider", () => {
  const first = trendFixture();
  const records = trendRecords(first);
  const ids = records.map((entry) => entry.id);
  assert.equal(new Set(ids).size, 5);
  assert.deepEqual(
    trendRecords({ ...first, xLatest: { ...first.xLatest, collectedAt: "2026-11-28T11:00:00Z" } }).map((entry) => entry.id),
    ids,
  );
  const otherMarket = trendRecords({ ...first, market: "US", timeZone: "America/New_York" });
  assert(otherMarket.every((entry) => !ids.includes(entry.id)));
  assert(records.every((entry) => entry.version === 1 && entry.market === "TR"));
});

test("trend export separates source metrics and keeps same-day web evidence only", () => {
  const records = trendRecords(trendFixture());
  const google = records.find((entry) => entry.provider === "google-trending-now");
  const x = records.find((entry) => entry.provider === "x-trends");
  assert.equal(google.metrics.searchVolumeApprox, "500+");
  assert.equal(Object.hasOwn(google.metrics, "posts24h"), false);
  assert.equal(x.metrics.posts24h, null);
  assert.equal(x.metrics.rank, 2);
  assert.equal(Object.hasOwn(x.metrics, "searchVolumeApprox"), false);
  assert.deepEqual(google.references.map(({ url }) => url), [
    "https://trends.google.com/trending?geo=TR", "https://example.com/haber", "https://example.com/arama",
  ]);
  assert.deepEqual(trendRecords(trendFixture("2026-11-27")).find((entry) =>
    entry.provider === "google-trending-now").references.map(({ url }) => url), [
    "https://trends.google.com/trending?geo=TR", "https://example.com/haber",
  ]);
});

test("trend export keeps media as references without raw captions or files", () => {
  const records = trendRecords(trendFixture());
  const video = records.find((entry) => entry.kind === "video");
  const sound = records.find((entry) => entry.kind === "sound");
  assert.equal(video.rights, "reference-only");
  assert.equal(sound.rights, "reference-only");
  assert.deepEqual(video.references, [{ url: "https://www.tiktok.com/@creator/video/123", source: "tiktok-post" }]);
  const serialized = JSON.stringify(records);
  assert(!serialized.includes("EXCLUDED_RAW_CAPTION"));
  assert(!serialized.includes("excluded.mp4"));
});

test("successive TikTok polls retain different creators and calculate observed view velocity", () => {
  const data = state();
  const clip = (id, creator, views) => ({ id, creator, views, caption: "POV", tags: ["#nesne"], region: "TR" });
  record(data, "tiktok-feed", { items: [clip("1", "bir", 100)] }, "2026-11-28T08:00:00Z", zone);
  record(data, "tiktok-feed", { items: [clip("1", "bir", 116), clip("2", "iki", 150)] }, "2026-11-28T08:30:00Z", zone);
  record(data, "tiktok-feed", { items: [clip("1", "bir", 132)] }, "2026-11-28T09:00:00Z", zone);
  const { formats, videos } = templateSummary(data, "TR");
  assert.equal(formats.find((row) => row.label === "POV").creators, 2);
  assert.equal(videos.find((row) => row.id === "1").viewsPerHour, 32);
  assert.equal(videos.find((row) => row.id === "2").viewsPerHour, null);
});

test("global sampling retains successful countries and deduplicates video IDs without altering the origin", async () => {
  assert.equal(isTrendMarket("GLOBAL"), true);
  assert.deepEqual(trendSamples(" TR, US,TR,JP "), ["TR", "US", "JP"]);
  const global = await collectSamples(async (market) => {
    if (market === "JP") throw new Error("not available");
    return { items: [{ id: "v", region: "GB", views: market === "US" ? 200 : 100 }] };
  }, ["TR", "US", "JP"]);
  assert.deepEqual(global.items, [{ id: "v", region: "GB", views: 200, sampleMarkets: ["TR", "US"] }]);
  assert.deepEqual(global.failedMarkets, ["JP"]);
});

test("Instagram and TikTok IDs, sounds and formats stay separate in the Global feed", () => {
  const data = state();
  const clip = (platform, id, handle) => ({
    id, caption: "POV #aday", views: 10, creator: handle, tags: ["#aday"],
    url: "https://example.com/" + platform + "/" + id, platform,
    sound: { id: "1", title: "sound", url: "https://example.com/" + platform + "/sound" },
  });
  record(data, "tiktok-feed", { items: [clip("tiktok","same","a"),clip("tiktok","other","b")] }, "2026-11-28T08:00:00Z", "UTC");
  record(data, "instagram", { items: [clip("instagram","same","c"),clip("instagram","other","d")] }, "2026-11-28T08:00:00Z", "UTC");
  const template = templateSummary(data, "GLOBAL");
  assert.equal(template.videos.length, 4);
  assert.equal(template.sounds.length, 2);
  assert.deepEqual(template.formats.filter(x => x.label === "POV").map(x => x.platform).sort(), ["instagram", "tiktok"]);
  const exportRows = trendRecords({ market: "GLOBAL", timeZone: "UTC", template });
  const videoIds = exportRows.filter(row => row.kind === "video").map(row => row.canonicalId);
  assert.equal(new Set(videoIds).size, 4);
  assert.ok(exportRows.some(row => row.references.some(ref => ref.source === "instagram-post")));
});

test("global X trends validate Worldwide and query counts remain public-global", async () => {
  assert.equal(parseXTrends({ meta: { location: { woeid: 1, place_type: "supername" } },
    data: [{ trend_name: "Example" }] }, "GLOBAL", 1, "2026-11-28T12:00:00Z")[0].count, null);
  const result = await xQueryCounts("TR", "test", "Example topic", async (url) => {
    const parsed = new URL(url);
    assert.equal(parsed.pathname, "/2/tweets/counts/recent");
    assert.equal(parsed.searchParams.get("query"), '"Example topic"');
    assert.equal(parsed.searchParams.get("granularity"), "hour");
    const start = Date.parse(parsed.searchParams.get("start_time"));
    const end = Date.parse(parsed.searchParams.get("end_time"));
    assert.equal(end - start, 24 * 60 * 60 * 1000);
    return Response.json({ data: [{ start: new Date(start).toISOString(), end: new Date(start + 60 * 60 * 1000).toISOString(), tweet_count: 12 }] });
  });
  assert.equal(result.scope, "global-public");
  assert.equal(result.items[0].count, 12);
});
