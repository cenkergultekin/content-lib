import { XMLParser, XMLValidator } from "fast-xml-parser";

export const googleUrl = (market) => "https://trends.google.com/trending/rss?geo=" + market;
export const appleUrl = (market) => "https://rss.marketingtools.apple.com/api/v2/" + market.toLowerCase() + "/music/most-played/25/songs.json";

const list = (value) => Array.isArray(value) ? value : value == null ? [] : [value];
const clean = (value) => typeof value === "string" ? value.trim() : "";
const number = (value) => typeof value === "number" && Number.isFinite(value) ? value : null;
const id = (value) => typeof value === "string" && /^\d+$/.test(value) ? value : Number.isSafeInteger(value) && value >= 0 ? String(value) : null;
const dateTime = (value) => {
  const time = typeof value === "number" ? value : Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
};

export function https(value, domain) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    if (domain && url.hostname !== domain && !url.hostname.endsWith("." + domain)) return null;
    return url.href;
  } catch {
    return null;
  }
}

async function request(url, key) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(18000),
    headers: key ? { "x-api-key": key } : {},
    redirect: key ? "error" : "follow",
  });
  if (!key) {
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response;
  }
  const body = await response.json();
  if (!response.ok || body.success === false) {
    const code = clean(body.error);
    throw new Error(/^\w+$/.test(code) ? code + " (" + (number(body.errorStatus) ?? response.status) + ")" : "HTTP " + response.status);
  }
  return body;
}

function scrapeCreators(path, params = {}) {
  const key = process.env.SC_KEY;
  if (!key) throw new Error("SC_KEY eksik");
  const url = new URL(path, "https://api.scrapecreators.com");
  url.search = new URLSearchParams(params).toString();
  return request(url, key);
}

const scrapers = (path, params) => scrapeCreators("/v1/tiktok/" + path, params);
const countryCode = (value) => /^[A-Z]{2}$/.test(clean(value).toUpperCase()) ? clean(value).toUpperCase() : "";
const searchTerm = (value) => {
  const query = clean(typeof value === "string" ? value : value?.query);
  if (!query || query.length > 200) throw new Error("Arama konusu 1–200 karakter olmalı.");
  return query;
};

const tags = (caption) => [...new Set((caption.match(/#[\p{L}\p{M}\p{N}_]+/gu) ?? []).map((tag) => tag.toLowerCase()))];
const tiktokVideo = /^\/@([^/]+)\/video\/\d+\/?$/;

function videoLink(value, handle, videoId) {
  const url = https(value, "tiktok.com");
  if (url && tiktokVideo.test(new URL(url).pathname)) return url;
  if (handle && /^[\w.]+$/.test(handle) && videoId) return "https://www.tiktok.com/@" + handle + "/video/" + videoId;
  return null;
}

export function parseGoogle(xml, market) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true) throw new Error("RSS şeması değişti");
  const channel = new XMLParser({ parseTagValue: false }).parse(xml)?.rss?.channel;
  if (!channel?.title) throw new Error("RSS şeması değişti");
  return list(channel.item).flatMap((entry) => {
    const title = clean(entry.title);
    const startedAt = dateTime(entry.pubDate);
    if (!title || !startedAt) return [];
    const news = list(entry["ht:news_item"]).flatMap((item) => {
      const url = https(item["ht:news_item_url"]);
      const title = clean(item["ht:news_item_title"]);
      return url && title ? [{ title, url, publisher: clean(item["ht:news_item_source"]) }] : [];
    }).slice(0, 3);
    return [{ title, startedAt, traffic: clean(entry["ht:approx_traffic"]), news,
      url: "https://trends.google.com/trending?geo=" + market + "&q=" + encodeURIComponent(title) }];
  });
}

async function google(market) {
  const xml = await (await request(googleUrl(market))).text();
  return { items: parseGoogle(xml, market) };
}

async function songs(market) {
  const body = await scrapers("songs/popular", { countryCode: market, timePeriod: 7, rankType: "surging", page: 1 });
  if (!Array.isArray(body.sound_list)) throw new Error("sound_list eksik");
  return { items: body.sound_list.flatMap((item) => {
    const songId = id(item.clip_id) ?? id(item.song_id);
    const url = https(item.link, "tiktok.com");
    if (!songId || !url || !clean(item.title) || item.country_code !== market) return [];
    const videos = list(item.related_items).flatMap((video) => {
      const videoId = id(video.item_id);
      return videoId ? [{ id: videoId, url: "https://www.tiktok.com/player/v1/" + videoId }] : [];
    });
    return [{ id: songId, title: clean(item.title), artist: clean(item.author), url, rank: number(item.rank), videos }];
  }) };
}

async function popularVideos(market) {
  const body = await scrapers("videos/popular", { countryCode: market, period: 7, orderBy: "hot", page: 1 });
  if (!Array.isArray(body.videos)) throw new Error("videos eksik");
  return { items: body.videos.flatMap((item) => {
    const videoId = id(item.item_id) ?? id(item.id);
    const url = videoLink(item.item_url, null, videoId);
    if (!videoId || !url || item.country_code !== market) return [];
    const caption = clean(item.title);
    return [{ id: videoId, url, caption, creator: new URL(url).pathname.match(tiktokVideo)[1],
      region: item.country_code, platform: "tiktok", scope: "regional-ranking",
      sampleRegion: market, duration: number(item.duration), tags: tags(caption) }];
  }) };
}

export function tiktokAudioUrl(value) {
  const audio = https(value);
  if (!audio) return null;
  const url = new URL(audio);
  return !url.port && /^[\w.-]+\.tiktokcdn(?:-[a-z]+)?\.com$/.test(url.hostname) ? audio : null;
}

export function tiktokSound(music) {
  const soundId = id(music?.id_str) ?? id(music?.id);
  const title = clean(music?.title);
  if (!soundId || !title) return null;
  const audio = list(music.play_url?.url_list).map(tiktokAudioUrl).find(Boolean);
  return {
    id: soundId, title, artist: clean(music.author), original: music.is_original_sound === true,
    url: "https://www.tiktok.com/music/sound-" + soundId,
    commercial: music.is_commerce_music === true,
    ...(audio && { audio }),
  };
}

export function tiktokClips(items, scope, sampleRegion) {
  return [...new Map(items.flatMap((item) => {
    const creator = clean(item?.author?.unique_id);
    const videoId = id(item?.aweme_id);
    const url = videoLink(item?.url, creator, videoId);
    if (!videoId || !url || !item.video || list(item.image_post_info?.images).length > 0 || item.is_ad) return [];
    const caption = clean(item.desc).slice(0, 700);
    return [[videoId, { id: videoId, url, caption, creator: creator || new URL(url).pathname.match(tiktokVideo)[1],
      platform: "tiktok", scope, sampleRegion, region: countryCode(item.region), views: number(item.statistics?.play_count),
      postedAt: number(item.create_time) == null ? null : dateTime(item.create_time * 1000),
      duration: number(item.video.duration) == null ? null : Math.round(item.video.duration / 1000),
      tags: tags(caption),
      mediaReference: list(item.video.play_addr?.url_list).some((value) => https(value)),
      sound: tiktokSound(item.music) }]];
  })).values()];
}

async function tiktokFeed(market) {
  const sampleRegion = countryCode(market);
  if (!sampleRegion) throw new Error("TikTok akışı için iki harfli proxy ülke kodu gerekli.");
  const body = await scrapers("get-trending-feed", { region: sampleRegion });
  if (!Array.isArray(body.aweme_list)) throw new Error("aweme_list eksik");
  const scope = "proxy-feed-sample";
  return { scope, sampleRegion, items: tiktokClips(body.aweme_list, scope, sampleRegion) };
}

async function tiktokSearch(market, selection) {
  const query = searchTerm(selection);
  const sampleRegion = countryCode(market) || "US";
  const scope = "proxy-keyword-search";
  const body = await scrapers("search/keyword", { query, region: sampleRegion, date_posted: "this-week", sort_by: "most-liked" });
  if (!Array.isArray(body.search_item_list)) throw new Error("search_item_list eksik");
  return { scope, sampleRegion, items: tiktokClips(body.search_item_list.map((item) => item?.aweme_info), scope, sampleRegion) };
}

const reelPath = /^\/reels?\/([\w-]+)\/?$/;
const shortcode = (value) => /^[\w-]{3,32}$/.test(clean(value)) ? clean(value) : "";

function instagramAudio(item) {
  const metadata = item.clips_metadata;
  const attribution = item.clips_music_attribution_info;
  const music = metadata?.music_info?.music_asset_info;
  const original = metadata?.original_sound_info;
  const title = clean(attribution?.song_name ?? music?.title ?? original?.original_audio_title);
  const audioId = id(attribution?.audio_id) ?? id(music?.audio_id) ??
    id(original?.audio_asset_id) ?? id(metadata?.audio_ranking_info?.best_audio_cluster_id);
  if (!audioId || !title) return null;
  return { id: audioId, title,
    artist: clean(attribution?.artist_name ?? music?.display_artist ?? original?.ig_artist?.username),
    original: attribution?.uses_original_audio === true || Boolean(original && !music && !attribution),
    url: "https://www.instagram.com/reels/audio/" + audioId + "/" };
}

function instagramClips(body, scope) {
  if (!Array.isArray(body.reels)) throw new Error("reels eksik");
  return { scope, items: [...new Map(body.reels.flatMap((item) => {
    if (!item || item.is_video === false || item.is_ad || item.is_paid_partnership) return [];
    const link = https(item.url, "instagram.com");
    const asPath = link ? reelPath.exec(new URL(link).pathname)?.[1] : "";
    const code = shortcode(item.shortcode) || shortcode(item.code) || shortcode(asPath);
    if (!code || (link && !asPath)) return [];
    const caption = clean(typeof item.caption === "string" ? item.caption : item.caption?.text).slice(0, 700);
    const time = item.taken_at ?? item.created_at;
    return [[code, { id: code, url: "https://www.instagram.com/reel/" + code + "/", caption,
      creator: clean(item.user?.username ?? item.owner?.username),
      platform: "instagram", scope, region: countryCode(item.country_code),
      views: number(item.play_count) ?? number(item.ig_play_count) ?? number(item.video_view_count),
      postedAt: dateTime(typeof time === "number" && time < 1e12 ? time * 1000 : time),
      duration: number(item.video_duration), tags: tags(caption),
      mediaReference: Boolean(https(item.video_url) || list(item.video_versions).some((video) => https(video?.url))),
      sound: instagramAudio(item) }]];
  })).values()] };
}

async function instagram() {
  const body = await scrapeCreators("/v1/instagram/reels/trending");
  return instagramClips(body, "provider-global-sample");
}

async function instagramSearch(_market, selection) {
  const body = await scrapeCreators("/v2/instagram/reels/search", { query: searchTerm(selection), date_posted: "last-week" });
  return instagramClips(body, "indexed-search");
}

async function apple(market) {
  const body = await (await request(appleUrl(market))).json();
  const feed = body.feed;
  const updatedAt = dateTime(feed?.updated);
  if (feed?.country?.toUpperCase() !== market || !Array.isArray(feed?.results) || !updatedAt) throw new Error("Apple liste şeması değişti");
  return { updatedAt, items: feed.results.flatMap((item, index) => {
    const songId = id(item.id);
    const url = https(item.url, "music.apple.com");
    if (!songId || !url || !clean(item.name)) return [];
    return [{ id: songId, title: clean(item.name), artist: clean(item.artistName), url, rank: index + 1 }];
  }) };
}

export async function videoMeasurement(video) {
  let views;
  let metric;
  if (video.platform === "tiktok") {
    const url = https(video.url, "tiktok.com");
    if (!url || !/^\d+$/.test(video.id) || !["/video/" + video.id, "/player/v1/" + video.id]
      .some((path) => new URL(url).pathname.replace(/\/$/, "").endsWith(path))) return null;
    const { aweme_detail: item } = await scrapeCreators("/v2/tiktok/video", {
      url: new URL(url).origin + new URL(url).pathname, region: countryCode(video.region || video.sampleRegion) || "US",
    });
    if (id(item?.aweme_id) !== video.id) return null;
    views = number(item.statistics?.play_count);
    metric = "tiktok-play-count";
  } else if (video.platform === "instagram" && shortcode(video.id) === video.id && video.id) {
    const { data } = await scrapeCreators("/v1/instagram/post", {
      url: "https://www.instagram.com/reel/" + video.id + "/",
    });
    const item = data?.xdt_shortcode_media;
    if (item?.shortcode !== video.id) return null;
    views = number(item.video_play_count);
    metric = "instagram-play-count";
  }
  return views >= 0 && views != null ? { views, metric, provider: "scrapecreators", at: new Date().toISOString() } : null;
}

export const sources = {
  google, apple, "tiktok-songs": songs, "tiktok-videos": popularVideos, "tiktok-feed": tiktokFeed,
  "tiktok-search": tiktokSearch, instagram, "instagram-search": instagramSearch,
};
