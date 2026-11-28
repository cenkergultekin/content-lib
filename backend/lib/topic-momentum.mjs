// Content Brain step 2: momentum scoring (DECISIONS.md #3).
// Uses only the time data already in the pilot: hourly X trend snapshots, Google Trending Now start
// times and Wikipedia daily views. Each clean topic gets a stage, a 0-100 score and plain-language reasons.

export const STAGES = ["emerging", "rising", "peaking", "steady", "declining", "unknown"];
const STAGE_VALUE = { emerging: 1, rising: 0.8, peaking: 0.55, steady: 0.4, declining: 0.1, unknown: 0.4 };
const SOURCE_WEIGHT = { x: 1, google: 0.8, wiki: 0.6 };
const STRENGTH_VALUE = { strong: 1, medium: 0.6, weak: 0.3 };
const OFF_LIST = 51; // treated rank when a topic is missing from a snapshot that lists at least 50 trends
const HOUR = 3600_000;

const hhmm = (iso) => iso.slice(11, 16);
const hoursBetween = (a, b) => Math.round(((Date.parse(b) - Date.parse(a)) / HOUR) * 10) / 10;

// Every X snapshot per market: time and how many trends it listed.
export function xSnapshots(records) {
  const snaps = new Map();
  for (const r of records) {
    if (r.kind !== "observation" || r.source !== "trends24-x" || !r.observedAt) continue;
    const market = r.audience?.code ?? "?";
    const key = market + "|" + r.observedAt;
    snaps.set(key, { market, at: r.observedAt, depth: (snaps.get(key)?.depth ?? 0) + 1 });
  }
  const byMarket = new Map();
  for (const s of snaps.values()) {
    if (!byMarket.has(s.market)) byMarket.set(s.market, []);
    byMarket.get(s.market).push(s);
  }
  for (const list of byMarket.values()) list.sort((a, b) => a.at.localeCompare(b.at));
  return byMarket;
}

// One X market series -> stage + reason.
export function xSignal(points, snapshots) {
  const seen = new Map(points.map((p) => [p.at, p.rank]));
  const series = snapshots.map((s) => ({ at: s.at, rank: seen.get(s.at) ?? (s.depth >= 50 ? OFF_LIST : null) }))
    .filter((p) => p.rank !== null);
  const present = series.filter((p) => p.rank < OFF_LIST);
  if (!present.length) return null;
  const first = present[0];
  const last = series[series.length - 1];
  const lastPresent = present[present.length - 1];
  const wasAbsentBefore = series.some((p) => p.rank === OFF_LIST && p.at < first.at);
  const shown = (p) => (p.rank === OFF_LIST ? "off the list" : "#" + p.rank);
  if (last.rank === OFF_LIST) {
    return { stage: "declining", reason: "dropped off the X list after " + shown(lastPresent) + " at " + hhmm(lastPresent.at) };
  }
  if (series.length === 1) return { stage: "unknown", reason: "X #" + last.rank + " in a single snapshot" };
  const recentStart = series.length >= 3 ? series[series.length - 2].at : series[0].at;
  if (wasAbsentBefore && first.at >= recentStart) {
    return { stage: "emerging", reason: "new on X at " + hhmm(first.at) + ", now #" + last.rank };
  }
  const startPoint = series[0];
  const delta = startPoint.rank - last.rank; // positive = climbing
  const span = hoursBetween(startPoint.at, last.at);
  const move = shown(startPoint) + " to #" + last.rank + " on X in " + span + "h";
  if (delta >= 5) return { stage: "rising", reason: "climbed from " + move };
  if (delta <= -5) return { stage: "declining", reason: "fell from " + move };
  if (last.rank <= 10) return { stage: "peaking", reason: "holding the X top 10 (#" + last.rank + ") for " + span + "h" };
  return { stage: "steady", reason: "flat on X around #" + last.rank + " for " + span + "h" };
}

// Google Trending Now buckets ("200+", "5000+") -> number, so small trends cannot look "emerging".
const bucket = (value) => Number(String(value ?? "").replace(/\D/g, "")) || 0;

export function googleSignal(obs) {
  if (!obs.postedAt || !obs.observedAt) return null;
  const age = hoursBetween(obs.postedAt, obs.observedAt);
  const volume = obs.metric?.value ?? "?";
  const text = "on Google for " + age + "h (" + volume + " searches)";
  if (age <= 2 && bucket(volume) >= 500) return { stage: "emerging", reason: "just started trending " + text };
  if (age <= 6) return { stage: "rising", reason: "trending " + text };
  return { stage: "steady", reason: "trending " + text };
}

// One Wikipedia page series (sorted days) -> stage + reason.
export function wikiSignal(days, latestDay) {
  const last = days[days.length - 1];
  if (last.day < latestDay) return { stage: "declining", reason: "left Wikipedia's most-viewed list after " + last.day };
  if (days.length === 1) return { stage: "rising", reason: "new in Wikipedia's most-viewed (" + last.views.toLocaleString("en") + " views)" };
  const prev = days[days.length - 2];
  const ratio = last.views / prev.views;
  const change = (ratio >= 1 ? "+" : "") + Math.round((ratio - 1) * 100) + "% Wikipedia views day over day";
  if (ratio >= 1.5) return { stage: "rising", reason: change };
  if (ratio < 0.7) return { stage: "declining", reason: change };
  return { stage: last.rank <= 3 ? "peaking" : "steady", reason: change };
}

function stageFor(value) {
  if (value >= 0.85) return "emerging";
  if (value >= 0.7) return "rising";
  if (value >= 0.5) return "peaking";
  if (value >= 0.3) return "steady";
  return "declining";
}

export function scoreTopics(records, cleanRows) {
  const byId = new Map(records.filter((r) => r.kind === "observation").map((r) => [r.id, r]));
  const snapshots = xSnapshots(records);
  const latestWikiDay = records.filter((r) => r.source === "wikimedia-pageviews").map((r) => r.observedAt.slice(0, 10)).sort().pop();
  return cleanRows.map((row) => {
    const signals = [];
    const xByMarket = new Map();
    const wikiByPage = new Map();
    for (const id of row.observationIds) {
      const obs = byId.get(id);
      if (!obs) continue;
      if (obs.source === "trends24-x") {
        const market = obs.audience?.code ?? "?";
        if (!xByMarket.has(market)) xByMarket.set(market, []);
        xByMarket.get(market).push({ at: obs.observedAt, rank: obs.metric?.value?.rank });
      } else if (obs.source === "google-trending-now") {
        const s = googleSignal(obs);
        if (s) signals.push({ source: "google", market: obs.audience?.code, ...s });
      } else if (obs.source === "wikimedia-pageviews") {
        if (!wikiByPage.has(obs.sourceId)) wikiByPage.set(obs.sourceId, []);
        wikiByPage.get(obs.sourceId).push({ day: obs.observedAt.slice(0, 10), views: obs.metric.value, rank: obs.metric.rank });
      }
    }
    for (const [market, points] of xByMarket) {
      const s = xSignal(points, snapshots.get(market) ?? []);
      if (s) signals.push({ source: "x", market, ...s });
    }
    for (const [page, days] of wikiByPage) {
      days.sort((a, b) => a.day.localeCompare(b.day));
      signals.push({ source: "wiki", market: page.split(":")[0], ...wikiSignal(days, latestWikiDay) });
    }
    // Google gives one sighting per start time; keep only the newest per market.
    const google = new Map();
    for (const s of signals.filter((s) => s.source === "google")) {
      if (!google.has(s.market) || STAGE_VALUE[s.stage] > STAGE_VALUE[google.get(s.market).stage]) google.set(s.market, s);
    }
    const used = signals.filter((s) => s.source !== "google").concat([...google.values()]);
    const known = used.filter((s) => s.stage !== "unknown");
    const weight = known.reduce((sum, s) => sum + SOURCE_WEIGHT[s.source], 0);
    const momentum = weight ? known.reduce((sum, s) => sum + SOURCE_WEIGHT[s.source] * STAGE_VALUE[s.stage], 0) / weight : null;
    const stage = momentum === null ? "unknown" : stageFor(momentum);
    const ranked = row.tier !== "skip" && !row.contextOnly;
    const spread = Math.min(1, row.markets.length / 3);
    const score = ranked ? Math.round(100 * (0.6 * (momentum ?? STAGE_VALUE.unknown)
      + 0.25 * STRENGTH_VALUE[row.strength] + 0.15 * spread)) : null;
    return {
      ...row,
      kind: "scored-topic",
      stage, momentum: momentum === null ? null : Math.round(momentum * 100) / 100, score,
      reasons: used.sort((a, b) => STAGE_VALUE[b.stage] - STAGE_VALUE[a.stage])
        .slice(0, 4).map((s) => s.source + (s.market ? " " + s.market : "") + ": " + s.reason),
    };
  }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
}

export function momentumSummary(rows) {
  const ranked = rows.filter((r) => r.score !== null);
  const count = (list, f) => list.reduce((acc, r) => ({ ...acc, [r[f]]: (acc[r[f]] ?? 0) + 1 }), {});
  return {
    generatedAt: new Date().toISOString(),
    ranked: ranked.length,
    byStage: count(ranked, "stage"),
    top: ranked.filter((r) => r.origin === "trend-feed").slice(0, 15).map((r) => ({
      topic: r.canonical ?? r.label, score: r.score, stage: r.stage, tier: r.tier, category: r.category, reasons: r.reasons })),
  };
}
