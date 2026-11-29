import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanTopics, evidenceStrength, parseAiRows, ruleGuardrail, topicEvidence } from "./lib/topic-cleanup.mjs";

const obs = (id, source, code, metric) => ({ kind: "observation", id, source, audience: code ? { kind: "country", code } : null, metric });
const topic = (id, label) => ({ kind: "topic", id, label });
const rel = (from, relation, to) => ({ kind: "relation", id: from + relation + to, from, relation, to, observationId: null });

const records = [
  topic("t:1", "#BJKvGS"), topic("t:2", "bjk gs"), topic("t:3", "Some headline"), topic("t:4", "#UsameErdoganArastirilsin"),
  obs("o:x", "trends24-x", "TR", { name: "reportedXTrend", value: { rank: 3, postsApprox: null } }),
  obs("o:g", "google-trending-now", "TR", { name: "searchVolumeBucket", value: "200+" }),
  obs("o:n", "google-news-query", "US", { name: "returnedArticle", value: 1 }),
  obs("o:x2", "trends24-x", "TR", { name: "reportedXTrend", value: { rank: 1, postsApprox: null } }),
  rel("o:x", "observed_x_trend", "t:1"), rel("o:g", "observed_topic", "t:2"),
  rel("o:n", "headline_candidate", "t:3"), rel("o:x2", "observed_x_trend", "t:4"),
];

test("news-only topics are context, never viral evidence", () => {
  const ev = topicEvidence(records);
  const news = ev.find((t) => t.id === "t:3");
  assert.equal(news.viralObservations, 0);
  assert.deepEqual(evidenceStrength(news), { strength: "weak", contextOnly: true, why: "only news or search results" });
});

test("X trends count as viral evidence and TR politics hashtags are skipped by rule", () => {
  const ev = topicEvidence(records);
  const x = ev.find((t) => t.id === "t:4");
  assert.equal(x.viralObservations, 1);
  assert.equal(ruleGuardrail(x)?.reason, "tr-domestic-politics");
});

test("AI canonical names merge variants and keep the strictest tier", () => {
  const ev = topicEvidence(records);
  const ai = new Map(parseAiRows(JSON.stringify([
    { id: "t:1", canonical: "Besiktas vs Galatasaray match", category: "sports", tier: "allow" },
    { id: "t:2", canonical: "Besiktas vs Galatasaray match", category: "sports", tier: "satire_only", tier_reason: "x" },
    { id: "t:4", canonical: "Usame Erdogan", category: "current", tier: "allow" },
  ])).map((r) => [r.id, r]));
  const rows = cleanTopics(ev, ai);
  const match = rows.find((r) => r.variants.length === 2);
  assert.equal(match.category, "sports");
  assert.equal(match.tier, "satire_only");
  assert.equal(match.strength, "strong");
  assert.equal(rows.find((r) => r.id === "t:4").tier, "skip", "AI cannot loosen a rule skip");
});

test("AI rows with unknown values fall back safely", () => {
  const [row] = parseAiRows('Sure: [{"id":"t:1","category":"made-up","tier":"maybe"}]');
  assert.equal(row.category, "unclassified");
  assert.equal(row.tier, "allow");
});

test("topics are tagged by origin so hashtags can be treated as template signals", () => {
  const rows = cleanTopics(topicEvidence(records));
  assert.equal(rows.find((r) => r.id === "t:3").origin, "news-only");
  assert.equal(rows.find((r) => r.id === "t:4").origin, "trend-feed");
});

test("US politics is not skipped by rule; only Turkish domestic politics in TR is", () => {
  const base = { viralSources: ["trends24-x"], contextSources: [], viralObservations: 1 };
  const us = { ...base, label: "Trump tariffs", key: "trump tariffs", markets: ["US"] };
  const tr = { ...base, label: "#ErdoganIstifa", key: "erdoganistifa", markets: ["TR"] };
  assert.equal(ruleGuardrail(us), null);
  assert.equal(ruleGuardrail(tr)?.reason, "tr-domestic-politics");
});


test("matching news classifies trends without adding viral evidence", () => {
  const data = [topic("t:game", "Epic Games"), topic("t:n1", "Epic Games launches new title"), topic("t:n2", "Epic Games shares new game"),
    obs("trend", "google-trending-now", "TR", null), obs("news1", "google-news-query", "TR", null), obs("news2", "google-news-query", "TR", null),
    rel("trend", "observed_topic", "t:game"), rel("news1", "headline_candidate", "t:n1"), rel("news2", "headline_candidate", "t:n2"),
    rel("t:n1", "category_candidate", "category:games"), rel("t:n2", "category_candidate", "category:games")];
  const result = topicEvidence(data).find((t) => t.id === "t:game");
  assert.equal(result.ruleCategory, "games"); assert.equal(result.viralObservations, 1); assert.deepEqual(result.viralSources, ["google-trending-now"]);
});
test("a single matching headline cannot classify a trend", () => {
  const data = [topic("t:game", "Epic Games"), topic("t:n1", "Epic Games launches title"), obs("trend", "google-trending-now", "TR", null), obs("news1", "google-news-query", "TR", null),
    rel("trend", "observed_topic", "t:game"), rel("news1", "headline_candidate", "t:n1"), rel("t:n1", "category_candidate", "category:games")];
  assert.equal(topicEvidence(data).find((t) => t.id === "t:game").ruleCategory, null);
});
