const amount = (value, unit) => Number(value.replaceAll(",", "")) * ({ K: 1e3, M: 1e6, B: 1e9 }[unit?.toUpperCase()] ?? 1);

export function vidiqClips(text, query, now = new Date().toISOString()) {
  const items = [];
  for (const block of text.split(/^\*\*@/m).slice(1)) {
    const line = block.match(/^\s*(https:\/\/(?:www\.)?(?:instagram\.com\/reel\/[\w-]+\/?|tiktok\.com\/@[\w.]+\/video\/\d+))\s*$/m);
    const stats = block.match(/^\s*([\d.,]+)([KMB]?)\s+views(?:\s*\(([\d.]+)x\s+their median of ([\d.,]+)([KMB]?)\))?[^\n]*\bposted\s+(\d{4}-\d{2}-\d{2})/mi);
    const creator = block.match(/^([\w.]+)\*\*/)?.[1];
    if (!line || !stats || !creator) continue;
    const postedAt = stats[6] + "T00:00:00.000Z";
    const age = Date.parse(now) - Date.parse(postedAt);
    if (!Number.isFinite(age) || age < 0 || age > 7 * 86400_000) continue;
    const url = new URL(line[1]);
    const platform = url.hostname.endsWith("instagram.com") ? "instagram" : "tiktok";
    const id = url.pathname.split("/").filter(Boolean).at(-1);
    const views = amount(stats[1], stats[2]);
    if (!Number.isFinite(views)) continue;
    const caption = block.slice(creator.length + 2, stats.index).trim().replace(/^—\s*"|"$/g, "").slice(0, 700);
    const multiple = Number(stats[3]);
    items.push({ id, url: url.href, platform, creator, caption, tags: [], postedAt, views, query,
      provider: "vidiq", scope: "vidiq-outlier-search", outlier: multiple > 0 ? {
        multiple, creatorMedian: amount(stats[4], stats[5]), provider: "vidiq", observedAt: now,
      } : null });
  }
  return items;
}
