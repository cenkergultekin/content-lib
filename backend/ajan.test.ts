import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout } from "node:timers/promises";
import { test } from "node:test";
import { createAgentRoute } from "./lib/ajan";
import { researchStory } from "./lib/ajan-baglam";
import { fallbackEndpoint, FLUX_VIDEO, H3_MAX_VIDEO, OMNI_VIDEO } from "./lib/klip";
import { loadTemplate, PlanValidationError, writePrompts, type RunOptions } from "./lib/prompt-agent";

const dialogue = { speaker: "Jensen", line: "Ofis anahtarını yine mi yediniz?" };
const example = {
  safety: { tier: "allow", reason: "" },
  idea: { title: "Anahtar", hook: "Masa ters çevrilir.", story: "Jensen'in masası devrilir. Ekip eve koşar. Jensen anahtarla döner." },
  characters: [{ name: "Jensen", look: "cockroach in black leather", sheet_prompt: "cockroach in black leather" }],
  shots: [0, 4, 8, 12].map((start, i) => ({
    n: i + 1, start_s: start, end_s: i === 3 ? 15 : start + 4, action: "A cockroach flips a desk",
    image_prompt: "Cockroach by a desk", video_prompt: "Jensen (Image 1) flips a desk. Ends on the desk.",
    dialogue: i === 2 ? [dialogue] : [],
  })),
  caption: { pattern: "short", lines: [{ shot: 1, text: "Kovuldun." }] },
};
const llm = (answer: unknown): NonNullable<RunOptions["llm"]> => async () => ({
  metin: JSON.stringify(answer), model: "test", kullanim: {},
});

test("exact Omni lines keep their speaker and move to the correct clip time", async () => {
  const template = loadTemplate("hamam-baskin");
  const shots = example.shots.map((shot) => ({ ...shot, dialogue: [] }));
  const answer = { ...example, shots: [...shots, ...example.shots.map((shot) => ({
    ...shot, start_s: shot.start_s + 15, end_s: shot.end_s + 15, n: shot.n + 4,
  }))] };
  const result = await writePrompts({ label: "Kovulma" }, template, null, {
    parts: 2, validateTimeline: true, brief: { audio: "dialogue", lines: [dialogue] }, llm: llm(answer),
  });
  const plan = result.package!;
  assert.ok(plan.clips);
  assert.doesNotMatch(plan.clips[0].prompt, /Ofis anahtarını/);
  assert.match(plan.clips[1].prompt, /Shot 3, 8 to 12 seconds.*Jensen says exactly "Ofis anahtarını yine mi yediniz\?"/);
  // Omni'de söylenen replik altyazı olur.
  assert.deepEqual(plan.caption?.lines, [{ shot: 7, text: "Ofis anahtarını yine mi yediniz?" }]);
  assert.equal(plan.sound.mute_model_audio, false);
  assert.equal(plan.route.fallback_video_endpoint, FLUX_VIDEO);
  await assert.rejects(writePrompts({ label: "Kovulma" }, template, null, {
    parts: 2, brief: { audio: "dialogue", lines: [{ ...dialogue, line: "Başka replik." }] }, llm: llm(answer),
  }), PlanValidationError);
});

test("non-Omni drops leaked dialogue and plans silent captioned output", async () => {
  const template = loadTemplate("hamam-baskin");
  const route = { klip: "h3-reference" };
  const plan = (await writePrompts({ label: "Kovulma" }, template, null, { route, llm: llm(example) })).package!;
  assert.equal(plan.route.fallback_video_endpoint, H3_MAX_VIDEO);
  assert.equal(plan.shots[2].dialogue, undefined);
  assert.equal(plan.sound.mute_model_audio, true);
  assert.deepEqual(plan.sound.voiceover, []);
  assert.equal(plan.caption?.lines[0].text, "Kovuldun.");
  await assert.rejects(writePrompts({ label: "Kovulma" }, template, null, { route, brief: { audio: "dialogue" }, llm: llm(example) }), /Omni/);
  assert.equal(fallbackEndpoint(FLUX_VIDEO, 15), OMNI_VIDEO);
  assert.equal(fallbackEndpoint(FLUX_VIDEO, 20), undefined);
});

test("research requires a provider citation that matches the event URL", async () => {
  process.env.FAL_KEY ||= "test";
  const url = "https://example.org/facts";
  const citation = { type: "url_citation", url_citation: { url, title: "Kamuya açık olay" } };
  const reply = (answer: object) => async (_url: RequestInfo | URL, init?: RequestInit) => {
    assert.equal(JSON.parse(init!.body as string).tools[0].type, "openrouter:web_search");
    return Response.json({ choices: [{ message: { content: JSON.stringify(answer), annotations: [citation] } }] });
  };
  const topic = { label: "Kovulma" };
  const template = loadTemplate("hamam-baskin");
  assert.deepEqual(await researchStory(topic, template, "geri dönüş", [], reply({ status: "match", fact: "Yönetim geri çağırdı.", url: url + "#source" })),
    { status: "match", fact: "Yönetim geri çağırdı.", sources: [{ url, title: citation.url_citation.title }] });
  assert.equal((await researchStory(topic, template, "kıskandırma", [], reply({ status: "no_match" }))).status, "no_match");
  await assert.rejects(researchStory(topic, template, "kıskandırma", [], reply({ status: "match", fact: "Bir iddia.", url: "https://elsewhere.org" })), /kaynakla/);
});

test("Safe, Medium and Full honor the research, planning and approval order", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "content-play-agent-"));
  t.after(() => rm(root, { force: true, recursive: true }));
  const calls: string[] = [];
  let invalidOnce = true;
  const route = createAgentRoute({
    root,
    dna: async () => { calls.push("dna"); return []; },
    research: async () => { calls.push("research"); return { status: "no_match", sources: [] }; },
    planner: async (topic, template, brand, options) => {
      calls.push("plan");
      assert.equal(topic.research?.status, "no_match");
      if (invalidOnce) { invalidOnce = false; throw new PlanValidationError("Eksik çekim."); }
      const answer = topic.label === "Satire" ? { ...example, safety: { tier: "satire_only", reason: "test" } } : example;
      return writePrompts(topic, template, brand, { ...options, llm: llm(answer) });
    },
    produce: async (packet, stage) => {
      calls.push(stage);
      const folder = path.join(root, "uretim", path.basename(packet, ".json"));
      await mkdir(folder, { recursive: true });
      await writeFile(path.join(folder, stage === "preview" ? "storyboard.jpg" : "sonuc.mp4"), "test media");
    },
  });
  const endpoint = "http://localhost/api/ajan";
  const start = async (mode: string, topic = "Kovulma") => {
    const res = await route(new Request(endpoint, { method: "POST", body: JSON.stringify({ tur: "hamam-baskin", mode, topic, research: true }) }));
    assert.equal(res.status, 202);
    return (await res.json()).id as string;
  };
  async function wait(id: string, phase: string) {
    for (let i = 0; i < 50; i++) {
      const job = await (await route(new Request(endpoint + "?id=" + id))).json();
      if (job.phase === phase) return job;
      assert.notEqual(job.phase, "failed", job.error);
      await setTimeout(10);
    }
    assert.fail("Aşama tamamlanmadı: " + phase);
  }
  const safe = await start("safe");
  await wait(safe, "plan");
  assert.deepEqual(calls.splice(0), ["dna", "research", "plan", "plan"]);
  const medium = await start("medium");
  await wait(medium, "review");
  assert.deepEqual(calls.splice(0), ["dna", "research", "plan", "preview"]);
  const approve = () => route(new Request(endpoint + "?id=" + medium, { method: "POST" }));
  assert.equal((await approve()).status, 202);
  assert.equal((await approve()).status, 409);
  const done = await wait(medium, "done");
  const response = await route(new Request("http://localhost" + done.video, { headers: { Range: "bytes=0-3" } }));
  assert.equal(response.status, 206);
  assert.equal(await response.text(), "test");
  assert.deepEqual(calls.splice(0), ["render"]);
  await wait(await start("full"), "done");
  assert.deepEqual(calls.splice(0), ["dna", "research", "plan", "preview", "render"]);
  await wait(await start("full", "Satire"), "review");
  assert.deepEqual(calls, ["dna", "research", "plan", "preview"]);
});
