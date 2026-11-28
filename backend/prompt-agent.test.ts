// Offline tests for the prompt agent: a fake LLM answer, no network, no cost.
import { test } from "node:test";
import assert from "node:assert/strict";
import { endWithAiTag, fixH3, loadTemplate, loadBrand, loadTopic, writePrompts, buildRequest, toMarkdown, brandStyles } from "./lib/prompt-agent";
import { coz } from "./lib/beyinler";

const LOOK = 'a photorealistic young tiger with vivid purple fur and black stripes, standing upright, wearing a black t-shirt with a small white fal logo and a black cap embroidered "gpu poor."';
const T = [0, 4, 8, 11, 15];
const h3 = (s: string) => `integrated_multimodal_description: ${s}\noverall_soundscape: soft room tone\nnon_diegetic_music: dramatic strings swell`;

const fake = (body: object) => async () => ({ metin: "```json\n" + JSON.stringify(body) + "\n```", model: "fake", kullanim: { prompt_tokens: 1, completion_tokens: 1, cost: 0 } });

const goodAnswer = {
  safety: { tier: "satire_only", reason: "public figure, keep it playful" },
  fit: { score: 4, why: "a CEO leaving is a natural soap-opera betrayal" },
  idea: { title: "The Jacket Walks Out", logline: "A leather-jacket banana CEO leaves the fruit company.", hook: "The banana drops his badge on the table." },
  characters: [{ name: "Banana CEO", look: "banana in a black leather jacket", sheet_prompt: "banana character sheet, front side back, plain grey background, vertical 9:16" }],
  shots: [1, 2, 3, 4].map((n) => ({
    n,
    start_s: T[n - 1],
    end_s: T[n],
    duration_s: T[n] - T[n - 1],
    beat: ["hook", "setup", "twist", "payoff"][n - 1],
    action: "x",
    camera: "close-up",
    on_screen_text: n === 1 ? "HE'S LEAVING?!" : "",
    image_prompt: `banana in a black leather jacket at a glass boardroom table, ${n === 4 ? LOOK + " peeks from the doorway, " : ""}vertical 9:16`,
    image_prompt_stand_in: "banana in a black leather jacket and rectangular glasses, vertical 9:16",
    video_prompt: `Banana CEO (Image 1) is here, the mascot is not. Glass boardroom. He slides the badge across the table and it stops at the edge. Ends on his raised eyebrow.`,
    sound: "strings",
    continuity: "black leather jacket",
    brand_moment: n === 4 ? "the fal tiger peeks in and adjusts its cap" : "",
    mascot_in_shot: n === 4,
    mascot_role: n === 4 ? "cameo" : null,
    references_to_use: [],
    why_mascot_fits: n === 4 ? "the gpu poor tiger is already applying for the job" : "",
  })),
  caption: { pattern: "caps hook", lines: [{ shot: 1, text: "HE'S LEAVING?!" }] },
  sound: { mode: "template-trend-sound", track_hint: "dramatic soap song", voiceover: [], sfx: [], mute_model_audio: true },
  brand: { style: "mascot", how: "fal tiger cameo in the payoff" },
  public_figure: { name: "Jensen Huang", approach: "real likeness first", stand_in: "leather jacket + glasses" },
  post_text: "The boardroom will never recover #fruitdrama #AI",
};

test("loads our templates (lib/sablonlar.ts) and the sample brands", () => {
  assert.equal(loadTemplate("ai-karakter-drama").shots, 4);
  assert.equal(loadTemplate("hamam-baskin").length_s, 15);
  assert.equal(loadBrand("fal").name, "fal");
  assert.deepEqual(brandStyles(loadBrand("fal")), ["prop", "punchline", "meta"]); // mascot dropped: fal.json has no mascot
  assert.deepEqual(brandStyles(loadBrand("fal-mascot")), ["mascot"]);
});

test("free-text topic falls back cleanly", () => {
  const t = loadTopic("Jensen Huang steps down", "/nonexistent.ndjson");
  assert.equal(t.source, "free text");
  assert.equal(t.tier, "unknown");
});

test("request carries the hard rules, the model files and the mascot lock", () => {
  const t = loadTemplate("ai-karakter-drama");
  const { system, user } = buildRequest({ label: "x" }, t, loadBrand("fal-mascot"), coz(t.id));
  assert.match(system, /Exactly 4 shots inside ONE video model call of 15 s/);
  assert.match(system, /9:16, 720p/);
  assert.ok(system.includes(LOOK));
  assert.match(system, /Omni safety filter/); // drama route is Omni 1.2 reference (beyin/turler)
  assert.match(system, /Follow the template beats in this order/);
  assert.match(user, /# BRAND/);
});

test("no-caption template forbids captions", () => {
  const t = loadTemplate("surreal-asmr");
  const { system } = buildRequest({ label: "x" }, t, null, coz(t.id));
  assert.match(system, /NO on-screen text/);
});

test("skip-tier topic stops before any LLM call", async () => {
  let called = false;
  const r = await writePrompts({ label: "war news", tier: "skip" }, loadTemplate("ai-karakter-drama"), null, {
    llm: async () => ((called = true), { metin: "{}", model: "x", kullanim: {} }),
  });
  assert.equal(called, false);
  assert.equal(r.package?.status, "skipped");
});

test("good answer parses into a package with no warnings", async () => {
  const r = await writePrompts({ label: "Jensen Huang steps down" }, loadTemplate("ai-karakter-drama"), loadBrand("fal-mascot"), { brief: { audio: "silent" }, llm: fake(goodAnswer) });
  const p = r.package!;
  assert.equal(p.status, "ok");
  assert.equal(p.shots.length, 4);
  assert.equal(p.route.video_model, "omni-flash-1-2-reference");
  assert.ok(p.estimated_media_usd > 0);
  assert.deepEqual(p.warnings, []);
  assert.match(p.clip.prompt, /Shot 4, 11 to 15 seconds\./);
  assert.match(p.clip.prompt, /Banana CEO is the character in Image 1/);
  assert.match(toMarkdown(p), /Shot 4 · payoff/);
});

test("a two-part story shares cast and converts global times into clip-local times", async () => {
  const answer = structuredClone(goodAnswer);
  answer.shots.push(...answer.shots.map((shot) => ({
    ...shot, n: shot.n + 4, start_s: shot.start_s + 15, end_s: shot.end_s + 15,
    video_prompt: shot.video_prompt.replace("Glass boardroom", "Rooftop garden"),
  })));
  answer.caption.lines.push({ shot: 5, text: "THE NEXT DAY" });
  const template = loadTemplate("sera-mirasi");
  const result = await writePrompts({ label: "x" }, template, null, { parts: 2, brief: { audio: "captions" }, llm: fake(answer) });
  const p = result.package!;
  assert.match(result.request!.system, /8 shots in 2 consecutive clips/);
  assert.doesNotMatch(result.request!.user, /this call writes the first clip/);
  assert.equal(p.format.length_s, 30);
  assert.equal(p.route.video_model, "omni-flash-1-2-reference");
  assert.deepEqual(p.clips?.map((clip) => clip.seconds), [15, 15]);
  assert.match(p.clips![0].prompt, /Shot 1, 0 to 4 seconds\..*Glass boardroom/);
  assert.match(p.clips![1].prompt, /Shot 1, 0 to 4 seconds\..*Rooftop garden/);
  assert.match(p.clips![1].prompt, /Banana CEO is the character in Image 1/);
  assert.equal(p.caption?.lines[1].shot, 5);
  assert.equal(p.shots[4].start_s, 15);
  assert.match(toMarkdown(p), /Clip prompt 2/);

  answer.shots[3].end_s = 16;
  await assert.rejects(writePrompts({ label: "x" }, template, null, { parts: 2, brief: { audio: "silent" }, llm: fake(answer) }), /invalid timeline at shot 4/);
  await assert.rejects(writePrompts({ label: "x" }, template, null, { parts: 5, dryRun: true }), /between 1 and 4/);
});

test("checks catch broken answers", async () => {
  const bad = structuredClone(goodAnswer);
  bad.shots[3].image_prompt = "a purple tiger peeks in, vertical 9:16"; // mascot look not pasted word for word
  bad.shots[1].image_prompt += ", the banana turns into a grape"; // transition verb
  bad.shots.pop(); // 3 shots instead of 4
  const r = await writePrompts({ label: "x" }, loadTemplate("ai-karakter-drama"), loadBrand("fal-mascot"), { brief: { audio: "silent" }, llm: fake(bad) });
  const w = r.package!.warnings.join("\n");
  assert.match(w, /expected 4 shots/);
  assert.match(w, /no shot has the mascot|look_locked/);
  assert.match(w, /shot 2: geçiş fiili/);
});

test("LLM-judged skip returns no shots", async () => {
  const r = await writePrompts({ label: "x" }, loadTemplate("kesim-sayac"), null, { llm: fake({ safety: { tier: "skip", reason: "tragedy" }, shots: [] }) });
  assert.equal(r.package!.status, "skipped");
  assert.equal(r.package!.estimated_media_usd, 0);
});

test("H3 prompts on one line or missing the first label are repaired", () => {
  const f = fixH3("Glossy 3D animated, the banana walks. overall_soundscape: strings. non_diegetic_music: N/A");
  assert.equal(f.split("\n").length, 3);
  assert.match(f, /^integrated_multimodal_description: Glossy/);
});

test("post text always ends with #AI", () => {
  assert.equal(endWithAiTag("Funny cat #funny"), "Funny cat #funny #AI");
  assert.equal(endWithAiTag("Made with fal #AI #fal"), "Made with fal #fal #AI");
});

test("brand moment missing from the image prompt is flagged", async () => {
  const a = structuredClone(goodAnswer);
  a.brand = { style: "prop", how: "fal sticker on a laptop" };
  a.shots.forEach((s: any) => { s.mascot_in_shot = false; s.brand_moment = ""; });
  a.shots[1].brand_moment = "fal sticker on the laptop";
  const r = await writePrompts({ label: "x" }, loadTemplate("ai-karakter-drama"), loadBrand("fal"), { brief: { audio: "silent" }, llm: fake(a) });
  assert.ok(r.package!.warnings.some((w) => /shot 2: brand moment is not in the image prompt/.test(w)));
});
