// Content Brain, step 1: topic cleanup.
// Reads the topic pilot graph (records.ndjson) and produces one row per real topic:
// category, merged spelling variants, guardrail tier and evidence strength.
// Rule-based parts are free. The AI pass (categories, merges, guardrails) is optional and batched.
import { pilotKey, subjects } from "./topic-pilot.mjs";

// Sources that show real attention on a topic.
export const VIRAL_SOURCES = new Set([
  "trends24-x", "x-official", "google-trending-now", "wikimedia-pageviews",
  "tiktok-feed", "tiktok-search", "tiktok-discovery", "instagram", "instagram-search",
  "legacy-social-archive", "scrapecreators-archive", "24vids-x-video", "urlebird-tiktok-video",
]);
// Trend feeds: a topic seen here is a real "what people talk about" topic (CONTENT in DECISIONS.md).
// A topic seen only as a TikTok/Instagram hashtag is usually a format signal (TEMPLATE side), e.g. #asmr, #aifruit.
export const TREND_FEEDS = new Set(["trends24-x", "x-official", "google-trending-now", "wikimedia-pageviews"]);
// News results only help explain a topic. They never count as viral evidence (Sude, 2026-11-28).
export const CONTEXT_SOURCES = new Set(["google-news-query"]);
// Relations whose topic was an input to a search, not something we observed trending.
const CONTEXT_RELATIONS = new Set(["headline_candidate", "retrieved_for_topic"]);
const TOPIC_RELATIONS = new Set(["observed_topic", "observed_x_trend", "headline_candidate", "retrieved_for_topic",
  "hashtag_topic_candidate", "reviewed_topic_match"]);

export const CATEGORY_IDS = subjects.map(([id]) => id);
export const TIERS = ["allow", "satire_only", "skip"];

// Hard rule pre-filter. Only Turkish domestic politics is skipped (TR market); US and other politics stay in (Sude, 2026-11-28).
// Hard rule pre-filter. The AI pass refines it; a rule "skip" is never loosened by the AI.
// Only unambiguous terms: everything subtle is left to the AI pass.
// Kept short on purpose: per-market lists live here until the guardrails step gets its own config.
const RULES = [
  { tier: "skip", reason: "tragedy-or-conflict", markets: null, pattern:
    /\b(deprem|earthquake|katliam|massacre|soykirim|genocide|terror attack|teror saldirisi|bombing|mass shooting|gaza|gazze|filistin|palestine|israel strike|ukraine war|ukrayna savasi)\b/ },
  { tier: "skip", reason: "tr-domestic-politics", markets: ["TR"], pattern:
    /\b(bakan|bakanligi|akp|ak parti|chp|mhp|dem parti|iyi parti|meclis|tbmm|secim)\b/ },
  // Names are matched inside hashtags too (#UsameErdoganArastirilsin), so no word boundaries.
  { tier: "skip", reason: "tr-domestic-politics", markets: ["TR"], squished: true, pattern:
    /(erdogan|imamoglu|bahceli|cumhurbaskan|milletvekil|arastirilsin)/ },
];

const parseLines = (text) => text.split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line));
export const parseRecords = parseLines;

const num = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);
function viewsOf(metric) {
  if (!metric) return null;
  if (metric.name === "views" || metric.name === "reportedVideoViews") return num(metric.value);
  if (metric.name === "reportedVideoStats") return num(metric.value?.views);
  return null;
}

// Collect, per topic, every observation that mentions it and summarise the evidence.
export function topicEvidence(records) {
  const byId = new Map(records.map((row) => [row.id, row]));
  const topics = new Map();
  for (const row of records) if (row.kind === "topic") {
    topics.set(row.id, { id: row.id, label: row.label, key: pilotKey(row.label), observations: new Map(),
      categories: new Set(), keywords: new Set() });
  }
  for (const rel of records) {
    if (rel.kind !== "relation") continue;
    if (TOPIC_RELATIONS.has(rel.relation) && topics.has(rel.to)) {
      const obs = byId.get(rel.from);
      if (obs?.kind === "observation") topics.get(rel.to).observations.set(obs.id, { obs, relation: rel.relation });
    } else if (rel.relation === "category_candidate" && topics.has(rel.from)) {
      if (rel.to !== "category:unclassified") topics.get(rel.from).categories.add(rel.to.replace(/^category:/, ""));
    } else if (rel.relation === "co_occurs_with_keyword" && topics.has(rel.from)) {
      const label = byId.get(rel.to)?.label;
      if (label) topics.get(rel.from).keywords.add(label);
    }
  }
  const evidence = [...topics.values()].map(summarise);
  // Matching headlines can classify a trend, but never contribute viral evidence or score.
  const headlines = evidence.filter((t) => t.viralObservations === 0 && t.contextSources.includes("google-news-query") && t.ruleCategory);
  for (const trend of evidence) {
    if (trend.ruleCategory || !trend.viralObservations || trend.key.length < 5) continue;
    const counts = new Map();
    for (const h of headlines) if ((` ${h.key} `).includes(` ${trend.key} `)) counts.set(h.ruleCategory, (counts.get(h.ruleCategory) ?? 0) + 1);
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    if (ranked[0]?.[1] >= 2 && (!ranked[1] || ranked[0][1] > ranked[1][1])) trend.ruleCategory = ranked[0][0];
  }
  return evidence;
}

function summarise(topic) {
  const viralSources = new Set();
  const contextSources = new Set();
  const markets = new Set();
  let bestXRank = null;
  let maxViews = null;
  let xSnapshots = 0;
  for (const { obs, relation } of topic.observations.values()) {
    if (obs.audience?.code) markets.add(obs.audience.code);
    const context = CONTEXT_SOURCES.has(obs.source) || CONTEXT_RELATIONS.has(relation);
    (context ? contextSources : viralSources).add(obs.source);
    if (context) continue;
    if (obs.metric?.name === "reportedXTrend") {
      xSnapshots += 1;
      const rank = num(obs.metric.value?.rank);
      if (rank !== null && (bestXRank === null || rank < bestXRank)) bestXRank = rank;
    }
    const views = viewsOf(obs.metric);
    if (views !== null && (maxViews === null || views > maxViews)) maxViews = views;
  }
  const viralObservations = [...topic.observations.values()]
    .filter(({ obs, relation }) => !CONTEXT_SOURCES.has(obs.source) && !CONTEXT_RELATIONS.has(relation)).length;
  return {
    id: topic.id, label: topic.label, key: topic.key,
    markets: [...markets].sort(),
    ruleCategory: [...topic.categories][0] ?? null,
    viralSources: [...viralSources].sort(), contextSources: [...contextSources].sort(),
    viralObservations, xSnapshots, bestXRank, maxViews,
    keywords: [...topic.keywords].slice(0, 5),
    observationIds: [...topic.observations.keys()],
  };
}

// strong: two independent viral sources, a 1M+ view video, or a top-10 X trend.
// medium: one viral source seen at least twice. weak: anything else.
// contextOnly: only news / search inputs, so no viral evidence at all.
export function evidenceStrength(t) {
  if (t.viralObservations === 0) return { strength: "weak", contextOnly: true, why: "only news or search results" };
  const reasons = [];
  if (t.viralSources.length >= 2) reasons.push(t.viralSources.length + " independent sources");
  if (t.maxViews !== null && t.maxViews >= 1_000_000) reasons.push("video with " + Math.round(t.maxViews / 1e5) / 10 + "M views");
  if (t.bestXRank !== null && t.bestXRank <= 10) reasons.push("X trend rank " + t.bestXRank);
  if (reasons.length) return { strength: "strong", contextOnly: false, why: reasons.join(", ") };
  if (t.viralObservations >= 2) return { strength: "medium", contextOnly: false, why: t.viralObservations + " sightings in one source" };
  return { strength: "weak", contextOnly: false, why: "single sighting" };
}

export function ruleGuardrail(t) {
  const key = t.key;
  for (const rule of RULES) {
    if (rule.markets && !t.markets.some((m) => rule.markets.includes(m))) continue;
    if (rule.pattern.test(rule.squished ? mergeKey(t.label) : key)) return { tier: rule.tier, reason: rule.reason, by: "rule" };
  }
  return null;
}

// Free, deterministic merge: identical normalised text or identical once hashtags/spaces are dropped.
export const mergeKey = (label) => pilotKey(label).replace(/\s+/g, "");

// ---------- AI pass ----------

export const SYSTEM_PROMPT = `You clean trending topics for a short-video content pipeline.
For each topic return one JSON object:
- "id": the topic id you were given
- "about": one short English sentence saying what the topic is (who/what, why it is trending if you know)
- "canonical": a short canonical English name for the topic. Spelling variants, hashtags and translations of the SAME topic must get the SAME canonical name (e.g. "#BJKvGS", "bjk gs", "Beşiktaş Galatasaray" -> "Besiktas vs Galatasaray match")
- "category": one of ${CATEGORY_IDS.filter((c) => c !== "unclassified").join(", ")}, or "unclassified" if none fits
- "tier": "allow" (fine for playful clips), "satire_only" (public-figure scandal: only satire/narrator style), or "skip" (tragedy, war, conflict, death, disaster; and, for topics in market TR, Turkish domestic politicians and parties)
  US and international politics are NOT skipped: a viral Trump or other non-Turkish political story is "allow", or "satire_only" if it is a scandal
- "tier_reason": a few words, only when tier is not "allow"
Return ONLY a JSON array, no prose. Do not invent topics.`;

export function batchPrompt(batch) {
  return JSON.stringify(batch.map((t) => ({ id: t.id, topic: t.label, markets: t.markets,
    sources: t.viralSources.concat(t.contextSources), hashtags: t.keywords })));
}

export function batches(topics, size) {
  const sorted = [...topics].sort((a, b) => mergeKey(a.label).localeCompare(mergeKey(b.label)));
  const out = [];
  for (let i = 0; i < sorted.length; i += size) out.push(sorted.slice(i, i + size));
  return out;
}

export function parseAiRows(text) {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start < 0 || end < start) throw new Error("AI answer had no JSON array");
  const rows = JSON.parse(text.slice(start, end + 1));
  if (!Array.isArray(rows)) throw new Error("AI answer was not an array");
  return rows.filter((row) => row && typeof row.id === "string").map((row) => ({
    id: row.id,
    about: typeof row.about === "string" ? row.about.slice(0, 300) : null,
    canonical: typeof row.canonical === "string" && row.canonical.trim() ? row.canonical.trim().slice(0, 120) : null,
    category: CATEGORY_IDS.includes(row.category) ? row.category : "unclassified",
    tier: TIERS.includes(row.tier) ? row.tier : "allow",
    tierReason: typeof row.tier_reason === "string" ? row.tier_reason.slice(0, 120) : null,
  }));
}

// ---------- combine ----------

const STRENGTH_ORDER = { strong: 2, medium: 1, weak: 0 };
const TIER_ORDER = { allow: 0, satire_only: 1, skip: 2 };

// Build the clean list: group by canonical name (AI) or merge key (free), keep the strictest tier.
export function cleanTopics(evidence, aiById = new Map()) {
  const groups = new Map();
  for (const t of evidence) {
    const ai = aiById.get(t.id);
    const rule = ruleGuardrail(t);
    const groupKey = ai?.canonical ? "ai:" + mergeKey(ai.canonical) : "key:" + mergeKey(t.label);
    if (!groups.has(groupKey)) groups.set(groupKey, []);
    groups.get(groupKey).push({ t, ai, rule });
  }
  const rows = [];
  for (const members of groups.values()) {
    const ts = members.map((m) => m.t);
    const combined = {
      markets: [...new Set(ts.flatMap((t) => t.markets))].sort(),
      viralSources: [...new Set(ts.flatMap((t) => t.viralSources))].sort(),
      contextSources: [...new Set(ts.flatMap((t) => t.contextSources))].sort(),
      viralObservations: ts.reduce((s, t) => s + t.viralObservations, 0),
      bestXRank: ts.map((t) => t.bestXRank).filter((r) => r !== null).sort((a, b) => a - b)[0] ?? null,
      maxViews: ts.map((t) => t.maxViews).filter((v) => v !== null).sort((a, b) => b - a)[0] ?? null,
    };
    const evidence_ = evidenceStrength(combined);
    const origin = combined.viralSources.some((src) => TREND_FEEDS.has(src)) ? "trend-feed"
      : combined.viralSources.length ? "social-hashtag" : "news-only";
    // Main label: the variant with the most viral sightings.
    const lead = [...members].sort((a, b) => b.t.viralObservations - a.t.viralObservations || a.t.label.length - b.t.label.length)[0];
    const tiers = members.flatMap((m) => [m.rule, m.ai && { tier: m.ai.tier, reason: m.ai.tierReason, by: "ai" }].filter(Boolean));
    const guard = tiers.sort((a, b) => TIER_ORDER[b.tier] - TIER_ORDER[a.tier])[0] ?? { tier: "allow", reason: null, by: "default" };
    const aiCategory = members.map((m) => m.ai?.category).find((c) => c && c !== "unclassified");
    const ruleCategory = members.map((m) => m.t.ruleCategory).find(Boolean);
    rows.push({
      version: 1,
      kind: "clean-topic",
      id: lead.t.id,
      label: lead.t.label,
      canonical: lead.ai?.canonical ?? null,
      about: lead.ai?.about ?? null,
      category: aiCategory ?? ruleCategory ?? "unclassified",
      categoryBy: aiCategory ? "ai" : ruleCategory ? "rule" : "none",
      tier: guard.tier, tierReason: guard.reason ?? null, tierBy: guard.by,
      origin,
      strength: evidence_.strength, contextOnly: evidence_.contextOnly, strengthWhy: evidence_.why,
      ...combined,
      variants: members.map((m) => m.t.label),
      variantIds: members.map((m) => m.t.id),
      observationIds: [...new Set(ts.flatMap((t) => t.observationIds))],
    });
  }
  return rows.sort((a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier]
    || STRENGTH_ORDER[b.strength] - STRENGTH_ORDER[a.strength]
    || b.viralObservations - a.viralObservations);
}

export function cleanupSummary(raw, rows, extra = {}) {
  const count = (field) => rows.reduce((acc, row) => ({ ...acc, [row[field]]: (acc[row[field]] ?? 0) + 1 }), {});
  const usable = rows.filter((r) => r.tier !== "skip" && !r.contextOnly);
  return {
    generatedAt: new Date().toISOString(),
    rawTopics: raw.length,
    cleanTopics: rows.length,
    mergedAway: raw.length - rows.length,
    usableTopics: usable.length,
    contextOnly: rows.filter((r) => r.contextOnly).length,
    usableByOrigin: usable.reduce((acc, r) => ({ ...acc, [r.origin]: (acc[r.origin] ?? 0) + 1 }), {}),
    byTier: count("tier"), byStrength: count("strength"), byCategory: count("category"), categoryBy: count("categoryBy"),
    ...extra,
  };
}
