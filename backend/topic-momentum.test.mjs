import assert from "node:assert/strict";
import { test } from "node:test";
import { googleSignal, wikiSignal, xSignal } from "./lib/topic-momentum.mjs";

const snaps = ["05:00", "06:00", "07:00", "08:00"].map((t) => ({ at: "2026-11-28T" + t + ":00.000Z", depth: 50 }));
const at = (t) => "2026-11-28T" + t + ":00.000Z";

test("X: climbing, new, dropped and top-10 topics get the right stage", () => {
  assert.equal(xSignal([{ at: at("05:00"), rank: 20 }, { at: at("08:00"), rank: 4 }], snaps).stage, "rising");
  assert.equal(xSignal([{ at: at("08:00"), rank: 7 }], snaps).stage, "emerging");
  assert.equal(xSignal([{ at: at("05:00"), rank: 2 }, { at: at("06:00"), rank: 3 }], snaps).stage, "declining");
  assert.equal(xSignal(snaps.map((s) => ({ at: s.at, rank: 3 })), snaps).stage, "peaking");
});

test("Google: only big, fresh trends count as emerging", () => {
  const obs = (age, volume) => ({ postedAt: at("08:00"), observedAt: new Date(Date.parse(at("08:00")) + age * 3600_000).toISOString(),
    metric: { value: volume } });
  assert.equal(googleSignal(obs(1, "2000+")).stage, "emerging");
  assert.equal(googleSignal(obs(1, "100+")).stage, "rising");
  assert.equal(googleSignal(obs(20, "2000+")).stage, "steady");
});

test("Wikipedia: day-over-day change and leaving the list", () => {
  assert.equal(wikiSignal([{ day: "2026-11-26", views: 100, rank: 5 }, { day: "2026-11-27", views: 200, rank: 5 }], "2026-11-27").stage, "rising");
  assert.equal(wikiSignal([{ day: "2026-11-25", views: 100, rank: 5 }], "2026-11-27").stage, "declining");
});
