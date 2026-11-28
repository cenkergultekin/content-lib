import { watchMetrics } from "./trend-watch.mjs";

export const normalize = (text) => text.toLocaleLowerCase("tr").normalize("NFKD")
  .replace(/\p{M}/gu, "").replaceAll("ı", "i").replace(/['’]/g, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export const localDay = (time, timeZone) => new Intl.DateTimeFormat("sv-SE", {
  year: "numeric", month: "2-digit", day: "2-digit", timeZone,
}).format(new Date(time));

const shift = (day, offset) => {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};
const weekday = (day) => new Date(day).getUTCDay();
const monday = (day) => shift(day, -((weekday(day) + 6) % 7));

const classes = [
  ["Spor", /\b(futbol|fenerbahce|galatasaray|besiktas|trabzonspor|uefa|fifa|spor|mac(?:i|inda)?|lig(?:i)?|basketbol|voleybol|aspor|fanatik|sports?)\b/],
  ["Eğlence / dizi", /\b(dizi(?:si)?|bolum(?:u)?|fragman|oyuncu|sinema|film|festival|sarki|muzik|tiyatro|konser|yarisma|show tv|magazin|episode|series|movie|music)\b/],
  ["Ekonomi", /\b(dolar|borsa|altin|faiz|ekonomi|enflasyon|kur|kredi|bitcoin|stocks?)\b/],
  ["Kamu / gündem", /\b(bakan|bakanlik|meclis|secim|deprem|valilik|yargi|hukumet|parlamento|election)\b/],
];

const trCalendar = [
  ["10-29", "Cumhuriyet Bayramı", /\b(29 ekim|cumhuriyet bayrami)\b/, "https://www.mfa.gov.tr/ulusal-gunler--kronolojik.tr.mfa"],
  ["11-24", "Öğretmenler Günü", /\b(24 kasim|ogretmenler gunu)\b/, "https://www.meb.gov.tr/24-kasim-ogretmenler-gunu-cesitli-etkinliklerle-kutlanacak/haber/42570/tr"],
];

function calendarFor(day, text, market) {
  if (market !== "TR") return null;
  for (const [monthDay, name, pattern, url] of trCalendar) {
    const date = day.slice(0, 5) + monthDay;
    if (date >= shift(day, -7) && date <= shift(day, 7) && pattern.test(text)) return { name, date, url };
  }
  return null;
}

export function topicKey(title, market, aliases) {
  const normalized = normalize(title);
  if (aliases[normalized]) return aliases[normalized];
  if (market !== "TR") return normalized;
  // Bölüm numarası değişen başlıkları dizi bazında izler. Kaynak başlıklar korunur.
  const series = normalized.replace(/\s+(?:(?:yeni|son|\d{1,4})\s+bolum(?:u|unde|unu)?(?:\s+.*)?|bolum\s+\d{1,4}(?:\s+.*)?)$/, "");
  return aliases[series] ?? series;
}

export function topicSummary(snapshots, market, timeZone, today, aliases) {
  const cutoff = shift(monday(today), -77);
  const byTopic = new Map();
  const sampled = new Set();
  for (const snapshot of snapshots) {
    if (snapshot.day < cutoff) continue;
    sampled.add(snapshot.day);
    for (const item of snapshot.items) {
      const key = topicKey(item.title, market, aliases);
      const day = localDay(item.startedAt, timeZone);
      if (!key || day < cutoff || day > today) continue;
      sampled.add(day);
      const group = byTopic.get(key) ?? { observations: new Map(), aliases: new Set(), samples: new Set() };
      group.aliases.add(item.title);
      for (const country of item.sampleMarkets ?? []) group.samples.add(country);
      const prior = group.observations.get(day);
      if (!prior || item.startedAt >= prior.startedAt) group.observations.set(day, { ...item, capturedAt: snapshot.collectedAt ?? null });
      byTopic.set(key, group);
    }
  }
  const coverage = Array.from({ length: 7 }, (_, index) => new Set([...sampled].filter((day) => weekday(day) === index).map(monday)));
  const items = [...byTopic.entries()].map(([id, group]) => {
    const days = [...group.observations.keys()].sort();
    const latestDay = days.at(-1);
    const item = group.observations.get(latestDay);
    const weekdays = coverage.map((weeks, index) => {
      const hits = new Set(days.filter((day) => weekday(day) === index).map(monday)).size;
      return { weekday: index, hits, weeks: weeks.size, frequency: weeks.size ? hits / weeks.size : null };
    }).filter((entry) => entry.hits);
    const recurring = weekdays.filter((entry) => entry.hits >= 3)
      .sort((a, b) => b.hits - a.hits || b.frequency - a.frequency)[0] ?? null;
    const evidence = normalize([item.title, ...item.news.flatMap((news) => [news.title, news.publisher])].join(" "));
    const calendar = calendarFor(latestDay, evidence, market);
    const category = classes.find(([, pattern]) => pattern.test(evidence))?.[0] ?? (calendar ? "Takvim" : "Genel");
    return { ...item, id, category, calendar, sampleMarkets: [...group.samples], aliases: [...group.aliases].filter((title) => title !== item.title),
      latestDay, observedDays: days.length, observedWeeks: new Set(days.map(monday)).size, weekdays, recurring };
  }).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  return { items, observedWeeks: new Set([...sampled].map(monday)).size, observedDays: sampled.size };
}

const formatRules = [
  ["Nasıl yapılır", /\b(how to|tutorial|nasil yapilir|adim adim)\b/],
  ["Kamera arkası", /\b(behind the scenes|behindthescenes|kamera arkasi)\b/],
  ["Önce / sonra", /\b(before and after|beforeafter|once sonra|oncesi sonrasi)\b/],
  ["POV", /\bpov\b/],
  ["Tepki", /\b(reaction|tepki videosu)\b/],
  ["Hızlandırılmış çekim", /\b(timelapse|time lapse)\b/],
  ["Dans koreografisi", /\b(dance challenge|dance cover|dans koreografisi)\b/],
];
const genericTag = /^#(?:fyp.*|fy|foryou.*|viral.*|trend.*|kesfet.*|explore.*|tiktok.*|reels|shorts)$/;

const latest = (state, source) => state.history[source]?.at(-1);
const chartRanks = (items) => JSON.stringify(items.map(({ id, rank }) => [id, rank]));

export function templateSummary(state, market, now = new Date().toISOString()) {
  const rankedSongs = latest(state, "tiktok-songs");
  const chart = latest(state, "apple");
  const currentRanks = chart ? chartRanks(chart.items) : null;
  const priorChart = state.history.apple?.findLast((entry) => entry.updatedAt !== chart?.updatedAt &&
    chartRanks(entry.items) !== currentRanks);
  const priorRanks = new Map(priorChart?.items.map((item) => [item.id, item.rank]));
  const chartSongs = (chart?.items ?? []).map((item) => ({ ...item, source: "apple",
    rankGain: priorRanks.has(item.id) ? priorRanks.get(item.id) - item.rank : null,
    newToChart: Boolean(priorChart) && !priorRanks.has(item.id),
  })).sort((a, b) => (b.rankGain ?? 0) - (a.rankGain ?? 0) || a.rank - b.rank);

  const rankedVideos = latest(state, "tiktok-videos");
  const feed = latest(state, "tiktok-feed");
  const videoSource = rankedVideos?.items.length && (
    state.health["tiktok-videos"]?.status === "ok" || !feed?.items.length
  ) ? "tiktok-videos" : "tiktok-feed";
  const videoSources = [videoSource, "instagram", "tiktok-search", "instagram-search", "tiktok-discovery", "instagram-discovery", "vidiq-outliers"]
    .filter((source) => latest(state, source)?.items.length);
  const clips = new Map();
  for (const source of videoSources) {
    const snapshots = source.endsWith("-discovery") || source === "vidiq-outliers" ? state.history[source].slice(-7) : [latest(state, source)];
    for (const { item, collectedAt } of snapshots.flatMap((snapshot) =>
      snapshot.items.map((item) => ({ item, collectedAt: snapshot.collectedAt })))) {
      const platform = item.platform ?? (source.startsWith("instagram") ? "instagram" : "tiktok");
      const id = platform + ":" + item.id;
      const prior = clips.get(id);
      const capturedAt = item.capturedAt ?? collectedAt;
      const newer = !prior || capturedAt >= prior.capturedAt;
      const preferred = newer ? { ...item, source, platform, capturedAt } : prior;
      clips.set(id, { ...preferred, query: item.query ?? prior?.query, outlier: item.outlier ?? prior?.outlier,
        sampleMarkets: [...new Set([...(prior?.sampleMarkets ?? []), ...(item.sampleMarkets ?? []),
          ...(item.sampleRegion ? [item.sampleRegion] : [])])] });
    }
  }
  const within = (date, hours) => {
    const age = Date.parse(now) - Date.parse(date);
    return age >= 0 && age <= hours * 3_600_000;
  };
  const videos = [...clips.values()].map((video) => {
    const caption = normalize(video.caption ?? "");
    const format = formatRules.find(([, pattern]) => pattern.test(caption))?.[0] ?? null;
    const watch = watchMetrics(state.watch?.[video.platform + ":" + video.id]);
    const viralEvidence = [];
    if (within(video.postedAt, 168)) {
      if (within(video.outlier?.observedAt, 48) && video.outlier?.multiple >= 3) viralEvidence.push("creator-outlier");
      if (within(watch?.at, 24) && watch.viewsPerHour >= 100) viralEvidence.push("observed-velocity");
    }
    return { ...video, format, viralEvidence, ...(watch && { watch }) };
  }).sort((a, b) => b.viralEvidence.length - a.viralEvidence.length || Number(b.region === market) - Number(a.region === market) ||
    (b.watch?.viewsPerHour ?? b.viewsPerHour ?? -1) - (a.watch?.viewsPerHour ?? a.viewsPerHour ?? -1) ||
    (b.views ?? 0) - (a.views ?? 0));
  const formats = new Map();
  const sounds = new Map();
  for (const video of videos) {
    const labels = video.tags.filter((tag) => !genericTag.test("#" + normalize(tag).replaceAll(" ", "")));
    if (video.format) labels.push(video.format);
    for (const label of labels) {
      const id = video.platform + ":" + label;
      const format = formats.get(id) ?? { label, platform: video.platform, videos: [] };
      format.videos.push(video);
      formats.set(id, format);
    }
    if (video.sound) {
      const id = video.platform + ":" + video.sound.id;
      const item = sounds.get(id) ?? { ...video.sound, platform: video.platform, source: video.source, videos: [] };
      item.videos.push({ id: video.id, url: video.url, creator: video.creator, platform: video.platform });
      sounds.set(id, item);
    }
  }
  return {
    songs: (rankedSongs?.items ?? []).map((item) => ({ ...item, source: "tiktok-songs" })),
    chart: chartSongs,
    chartUpdatedAt: chart?.updatedAt ?? null,
    chartPreviousAt: priorChart?.updatedAt ?? null,
    videoSource,
    videoSources,
    videoCollectedAt: videoSources.map((source) => latest(state, source).collectedAt).sort().at(-1) ?? null,
    videos,
    formats: [...formats.values()].flatMap((format) => {
      const creators = new Set(format.videos.map((video) => video.creator).filter(Boolean)).size;
      return creators >= 2 ? [{ ...format, creators }] : [];
    }).sort((a, b) => b.creators - a.creators),
    sounds: [...sounds.values()].sort((a, b) => b.videos.length - a.videos.length),
  };
}

export function record(state, source, payload, collectedAt, timeZone) {
  const day = localDay(collectedAt, timeZone);
  const history = state.history[source] ?? [];
  const previous = history.at(-1);
  let items = [...new Map(payload.items.map((item) => [item.id ?? (item.title + "|" + item.startedAt + "|" + (item.volumeSampleMarket ?? "")), item])).values()];
  if (["tiktok-feed", "tiktok-videos", "instagram", "tiktok-search", "instagram-search"].includes(source)) {
    const prior = new Map(previous?.items.map((item) => [item.id, item]));
    items = items.map((item) => {
      const earlier = prior.get(item.id);
      const elapsed = (Date.parse(collectedAt) - Date.parse(earlier?.capturedAt ?? previous?.collectedAt)) / 3600000;
      const views = item.provider === earlier?.provider && typeof item.views === "number" && typeof earlier?.views === "number" && item.views >= earlier.views
        ? item.views - earlier.views : null;
      return { ...item, capturedAt: collectedAt,
        viewsPerHour: views !== null && elapsed >= 0.25 && elapsed <= 168 ? Math.round(views / elapsed) : null };
    });
    if (previous?.day === day) items = [...new Map([...previous.items, ...items].map((item) => [item.id, item])).values()];
  }
  if (source === "x" && previous?.day === day) {
    items = [...new Map([...previous.items, ...items].map((item) => [normalize(item.title), item])).values()];
  }
  if (source === "google" && previous?.day === day) {
    items = [...new Map([...previous.items, ...items].map((item) => [item.title + "|" + item.startedAt + "|" + (item.volumeSampleMarket ?? ""), item])).values()];
  }
  const snapshot = { day, ...payload, collectedAt, items };
  // Apple can refresh its timestamp without changing the chart.
  if (source === "apple" && previous &&
    (previous.updatedAt === payload.updatedAt || chartRanks(previous.items) === chartRanks(items))) return;
  if (previous?.day === day && source !== "apple") history[history.length - 1] = snapshot;
  else history.push(snapshot);
  state.history[source] = history;
}
