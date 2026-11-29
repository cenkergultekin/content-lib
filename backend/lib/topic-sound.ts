import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, readFile, readdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { TRENDS_DIR } from "../config.mjs";
import { normalize } from "./trend-model.mjs";
import { tiktokAudioUrl, tiktokClips, tiktokSound } from "./trend-sources.mjs";
import { SES_DIR } from "./sablon-ses";
import type { Topic } from "./prompt-agent";

type Track = NonNullable<ReturnType<typeof tiktokSound>>;
type Clip = { id: string; caption: string; creator: string; views?: number | null; sound?: Track | null };
const numeral = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];

function aliases(label: string) {
  const base = normalize(label);
  const version = /^(.*) (10|[1-9])$/.exec(base);
  const roman = version ? version[1] + " " + numeral[+version[2] - 1] : "";
  return [...new Set([base, base.replaceAll(" ", ""), roman, roman.replaceAll(" ", "")])].filter((alias) => alias.length >= 3);
}

function matches(text: string, names: string[]) {
  const padded = " " + normalize(text) + " ";
  return names.some((name) => padded.includes(" " + name + " "));
}

export function rankTopicSounds(topic: Topic, clips: Clip[]) {
  const names = aliases(topic.label);
  const groups = new Map<string, { track: Track; creators: Set<string>; official: boolean; views: number }>();
  const seen = new Set<string>();
  for (const clip of clips) {
    const track = clip.sound;
    if (!track || !/^\d+$/.test(track.id) || !track.commercial || track.original || /^original sound\b/i.test(track.title) ||
      !clip.creator || !matches(clip.caption, names)) continue;
    const official = /\b(soundtrack|original score|original motion picture|official score)\b/i.test(track.title) && matches(track.title, names);
    const group = groups.get(track.id) ?? { track, creators: new Set(), official: false, views: 0 };
    if (tiktokAudioUrl(track.audio) && !tiktokAudioUrl(group.track.audio)) group.track = track;
    const appearance = track.id + ":" + clip.id;
    if (!seen.has(appearance)) {
      group.creators.add(clip.creator.toLowerCase());
      group.official ||= official;
      group.views += clip.views ?? 0;
      seen.add(appearance);
    }
    groups.set(track.id, group);
  }
  return [...groups.values()]
    .filter(({ creators, official }) => official || creators.size >= 2)
    .sort((a, b) => Number(b.official) - Number(a.official) || b.creators.size - a.creators.size || b.views - a.views)
    .map(({ track }) => track);
}

async function json(file: string) {
  return readFile(file, "utf8").then(JSON.parse).catch(() => null);
}

async function topicClips(topic: Topic, trendsDir: string): Promise<Clip[]> {
  const markets = [...new Set([...(topic.markets ?? []), "GLOBAL", "US", "TR"])].filter((market) => /^[A-Z]{2}$|^GLOBAL$/.test(market));
  const legacyDir = path.join(trendsDir, "tiktok-test", "backtest", "raw");
  const keys = new Set(aliases(topic.label).map((name) => name.replaceAll(" ", "").replace(/[^a-z0-9]/g, "")));
  // Older backtest snapshots predate normalized sound metadata. Import only this topic's archived search pages.
  const legacyFiles = (await readdir(legacyDir).catch(() => [])).filter((file) =>
    keys.has(/^([a-z0-9]+)-p\d+\.json$/.exec(file)?.[1] ?? ""));
  const [states, pages] = await Promise.all([
    Promise.all(markets.map((market) => json(path.join(trendsDir, market + ".json")))),
    Promise.all(legacyFiles.map((file) => json(path.join(legacyDir, file)))),
  ]);
  const current: Clip[] = states.flatMap((state) => ["tiktok-search", "tiktok-feed", "tiktok-discovery"].flatMap((source) =>
    (state?.history?.[source] ?? []).slice(-7).reverse().flatMap((snapshot: { items: Clip[] }) => snapshot.items)));
  const legacy: Clip[] = pages.flatMap((page) => page ? tiktokClips(
    (page.search_item_list ?? []).map((row: { aweme_info?: unknown }) => row.aweme_info), "archive", "",
  ) : []);
  return [...current, ...legacy];
}

const MAX_BYTES = 10 * 1024 * 1024;

async function cacheAudio(url: string, file: string) {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(12000) });
  if (!response.ok || !response.body) throw new Error("audio download failed (HTTP " + response.status + ")");
  const partial = file + "." + randomUUID() + ".part";
  try {
    let bytes = 0;
    await pipeline(response.body, async function* (chunks) {
      for await (const chunk of chunks) {
        bytes += chunk.length;
        if (bytes > MAX_BYTES) throw new Error("audio is too large");
        yield chunk;
      }
    }, createWriteStream(partial, { mode: 0o600 }));
    const stream = execFileSync("ffprobe", ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=index", "-of", "csv=p=0", partial], { encoding: "utf8" });
    if (!stream.trim()) throw new Error("download has no audio stream");
    await rename(partial, file);
  } finally {
    await rm(partial, { force: true });
  }
}

export async function resolveTopicSound(topic: Topic | undefined, trendsDir = TRENDS_DIR, soundDir = SES_DIR) {
  if (!topic?.label || topic.tier === "skip") return null;
  for (const track of rankTopicSounds(topic, await topicClips(topic, trendsDir))) {
    const file = path.join(soundDir, "tiktok-" + track.id + ".mp3");
    if (!(await stat(file).catch(() => null))?.size) {
      const url = tiktokAudioUrl(track.audio);
      if (!url) continue;
      try {
        await mkdir(soundDir, { recursive: true });
        await cacheAudio(url, file);
      } catch (error) {
        console.warn("topic sound unavailable:", track.title, (error as Error).message);
        continue;
      }
    }
    return { id: track.id, title: track.title, artist: track.artist, file };
  }
  return null;
}
