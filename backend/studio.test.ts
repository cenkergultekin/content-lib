// Studio videos are always 15 s: 3 shots of 5 s (Omni and FLUX make every shot as its own 5 s request).
import assert from "node:assert/strict";
import { test } from "node:test";
process.env.STUDIO_FAKE_FAL = "1"; // test-mode script writer: no AI call, nothing paid
const { STUDIO_SECONDS, STUDIO_SHOTS, templateFor, writeScript } = await import("./lib/studio-make");
const { SABLONLAR } = await import("./lib/sablonlar");
const { FLUX_VIDEO, OMNI_VIDEO } = await import("./lib/klip");
import type { Brand } from "./lib/studio";

const brand = { id: "brand_test", name: "fal", logo: "", colors: [], tones: ["Witty"], markets: ["US"], cats: [], never: "", fallback: true, ctops: [], fmts: [],
  autoFmt: true, mascot: { kind: "animal", animal: "falcon", desc: "" }, styles: { prop: true }, pmode: "safe", perDay: 2, days: [], setupDone: true, createdAt: "" } as unknown as Brand;

test("every Studio format is 3 shots and 15 s, one clip", () => {
  assert.equal(STUDIO_SHOTS * 5, STUDIO_SECONDS);
  for (const s of SABLONLAR) {
    const t = templateFor(s.id);
    assert.equal(t.shots, 3, s.id);
    assert.equal(t.length_s, 15, s.id);
    assert.equal(t.max_parts, 1, s.id);
  }
});

test("a Studio script has 3 shots ending at 15 s and bills 15 video seconds on scene-based models", async () => {
  for (const s of SABLONLAR.slice(0, 4)) {
    const pkg = await writeScript({ label: "Coffee prices", kind: "news", tier: "allow" }, s.id, brand, "prop");
    assert.equal(pkg.shots.length, 3, s.id);
    assert.equal(Math.max(...pkg.shots.map((x) => Number(x.end_s))), 15, s.id);
    assert.equal(pkg.format.length_s, 15, s.id);
    if ([FLUX_VIDEO, OMNI_VIDEO].includes(pkg.route.video_endpoint)) assert.equal(pkg.media_cost?.billed_video_seconds, 15, s.id);
    assert.deepEqual(pkg.warnings.filter((w) => /shots|total length/.test(w)), [], s.id);
  }
});

test("the brand's mascot picture is passed to production as the mascot character's reference", async () => {
  const { mascotArgs } = await import("./lib/studio-make");
  const pkg = { characters: [{ name: "Foxy the fox" }, { name: "Barista" }] } as never;
  assert.deepEqual(mascotArgs(pkg, { name: "Foxy the fox", file: "/m/brand.png" }), ["--karakter", "Foxy the fox=/m/brand.png"]);
  assert.deepEqual(mascotArgs({ characters: [{ name: "Foxy" }] } as never, { name: "Foxy the fox", file: "/m/brand.png" }), ["--karakter", "Foxy=/m/brand.png"]);
  assert.deepEqual(mascotArgs(pkg, { name: "Foxy the fox", file: null }), []);
  assert.deepEqual(mascotArgs({ characters: [{ name: "Barista" }] } as never, { name: "Foxy the fox", file: "/m/brand.png" }), []);
});

test("mascot modes: star writes the falcon as the only character, commentator puts it in a booth; both are checked", async () => {
  const { agentBrand } = await import("./lib/studio-make");
  const { mascotModeText, check } = await import("./lib/prompt-agent");
  const { coz } = await import("./lib/beyinler");
  const b = { ...brand, styles: { mascot: true }, mascot: { kind: "animal", animal: "falcon", desc: "", card: { superpower: "speed, does things in a blink", personality: "cocky, deadpan", catchphrase: "Done." } } } as unknown as Brand;
  const star = agentBrand(b, "star").mascot!, com = agentBrand(b, "commentator").mascot!;
  assert.equal(star.mode, "star");
  assert.match(mascotModeText(star, 3), /ONLY character.*superpower.*catchphrase/s);
  assert.match(mascotModeText(com, 3), /commentator booth with a microphone/);
  assert.match(mascotModeText(star, 3), /at least a third of the frame/);
  assert.match(mascotModeText(star, 3), /Done\./);
  const t = templateFor("ai-hayvan-hikaye");
  const shot = (n: number, inShot: boolean) => ({ n, start_s: (n - 1) * 5, end_s: n * 5, duration_s: 5, image_prompt: inShot ? star.look_locked : "a gamer", video_prompt: "x", mascot_in_shot: inShot });
  const pkg = { safety: { tier: "allow" }, brand: { style: "mascot" }, characters: [{ name: star.name }, { name: "Gamer" }], shots: [shot(1, true), shot(2, false), shot(3, true)] } as never;
  const w = check(pkg, t, agentBrand(b, "star"), coz(t.id));
  assert.ok(w.some((x) => /shot 2: star mode/.test(x)), w.join("|"));
  assert.ok(w.some((x) => /star mode but other characters: Gamer/.test(x)), w.join("|"));
});

test("template sound: a template with a local example sound gets --ses, others keep their sound", async () => {
  const { soundArgs } = await import("./lib/studio-make");
  const { sesHaritasi } = await import("./lib/sablon-ses");
  const { existsSync } = await import("node:fs");
  for (const id of Object.keys(sesHaritasi())) {
    const a = soundArgs({ input: { template: { id } } } as never);
    if (a.length) { assert.equal(a[0], "--ses"); assert.ok(existsSync(a[1])); }
  }
  assert.deepEqual(soundArgs({ input: { template: { id: "trend-ceo" } } } as never), []);
});

test("topic sound prefers a soundtrack identified in relevant clips and ignores unrelated viral audio", async () => {
  const { rankTopicSounds } = await import("./lib/topic-sound");
  const track = (id: string, title: string, commercial = true, original = false) =>
    ({ id, title, commercial, original, artist: "Artist", url: "", audio: "https://sf19.tiktokcdn-us.com/obj/test" });
  const official = track("1", "Flower In A Hurricane [From GTAVI: Original Score]");
  const generic = track("2", "Viral song");
  const clip = (id: string, caption: string, creator: string, sound = generic) => ({ id, caption, creator, sound });
  const clips = [
    clip("01", "Funny #gtavi park #gta6", "a", official),
    clip("02", "A strong drive #gta6", "b"),
    clip("03", "A strange drive #gta6", "c"),
    clip("04", "Hot take #gta60", "x", track("3", "Unrelated original score")),
    clip("05", "A GTA 6 edit", "d", track("4", "Original sound - driver", true, true)),
    clip("06", "A GTA 6 edit", "e", track("5", "From GTA 6: Soundtrack", false)),
  ];
  assert.deepEqual(rankTopicSounds({label: "GTA 6"}, clips).map(({ id }) => id), ["1", "2"]);
  assert.deepEqual(rankTopicSounds({label: "Coffee prices"}, clips), []);
  assert.deepEqual(rankTopicSounds({label: "GTA 6"}, [clips[1], { ...clips[1], creator: "reposted" }]), []);
});

test("Studio resolves a soundtrack from collected TikTok clips without fetching a cached track", async () => {
  const { tiktokClips } = await import("./lib/trend-sources.mjs");
  const { resolveTopicSound } = await import("./lib/topic-sound");
  const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { tmpdir } = await import("node:os");
  const root = mkdtempSync(join(tmpdir(), "topic-sound-"));
  try {
    const soundDir = join(root, "audio");
    mkdirSync(soundDir);
    writeFileSync(join(soundDir, "tiktok-10.mp3"), "cached");
    const clips = tiktokClips([{
      aweme_id: "20", author: { unique_id: "a" }, video: {}, desc: " #gta6 ", music: {
        id_str: "10", title: "Flower In A Hurricane [From GTAVI: Original Score]", author: "Justice",
        is_commerce_music: true, play_url: { url_list: ["https://sf19.tiktokcdn-us.com/obj/test"] },
      },
    }], "proxy-feed-sample", "US");
    assert.equal(clips[0]?.sound?.audio, "https://sf19.tiktokcdn-us.com/obj/test");
    writeFileSync(join(root, "US.json"), JSON.stringify({history: {"tiktok-feed": [{items: clips}]}}));
    assert.equal((await resolveTopicSound({label: "GTA 6"}, root, soundDir))?.id, "10");
    assert.equal(await resolveTopicSound({label: "GTA 6", tier: "skip"}, root, soundDir), null);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
