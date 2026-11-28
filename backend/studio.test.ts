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
