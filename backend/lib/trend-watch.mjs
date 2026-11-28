const hour = 3_600_000;
const week = 7 * 24 * hour;
const key = (video) => video.platform + ":" + video.id;

export function watchCandidates(videos, watch, now, limit, interval) {
  const end = Date.parse(now);
  const candidates = videos.filter((video) => {
    const seen = Date.parse(video.postedAt ?? video.capturedAt);
    const since = end - seen;
    const attempted = Date.parse(watch[key(video)]?.attemptedAt);
    return since >= 0 && since <= week && (!Number.isFinite(attempted) || end - attempted >= interval);
  }).sort((a, b) => (Date.parse(watch[key(a)]?.attemptedAt) || 0) -
    (Date.parse(watch[key(b)]?.attemptedAt) || 0) || Date.parse(b.capturedAt) - Date.parse(a.capturedAt));
  const batches = ["tiktok", "instagram"].map((platform) => {
    const rows = candidates.filter((video) => video.platform === platform);
    const followUp = rows.filter((video) => watch[key(video)]?.samples.length === 1);
    const others = rows.filter((video) => watch[key(video)]?.samples.length !== 1);
    return Array.from({ length: limit }, (_, index) => [followUp[index], others[index]].filter(Boolean)).flat();
  });
  return Array.from({ length: limit }, (_, index) => batches.map((batch) => batch[index]).filter(Boolean)).flat().slice(0, limit);
}

export function recordWatch(watch, video, attemptedAt, measurement) {
  const id = key(video);
  const entry = watch[id] ?? { samples: [] };
  const samples = measurement ? [...entry.samples, measurement].filter((sample) =>
    Date.parse(sample.at) >= Date.parse(attemptedAt) - week).slice(-24) : entry.samples;
  watch[id] = { attemptedAt, samples, status: measurement ? "ok" : "unavailable" };
}

export function watchMetrics(entry) {
  const last = entry?.samples.at(-1);
  if (!last) return null;
  const previous = entry.samples.slice(0, -1).reverse().find((sample) => sample.metric === last.metric && sample.provider === last.provider &&
    Date.parse(last.at) - Date.parse(sample.at) >= hour / 4);
  const elapsed = previous ? (Date.parse(last.at) - Date.parse(previous.at)) / hour : 0;
  return { views: last.views, at: last.at, metric: last.metric, provider: last.provider, samples: entry.samples.length,
    viewsPerHour: elapsed > 0 && elapsed <= 168 && last.views >= previous.views
      ? Math.round((last.views - previous.views) / elapsed) : null };
}
