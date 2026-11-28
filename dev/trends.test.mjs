import assert from "node:assert/strict";
import { test } from "node:test";
import { parseGoogle, sources } from "./lib/trend-sources.mjs";
import { localDay, normalize, record, templateSummary, topicSummary } from "./lib/trend-model.mjs";

const zone = "Europe/Istanbul";
const state = () => ({ history: {}, health: {} });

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
