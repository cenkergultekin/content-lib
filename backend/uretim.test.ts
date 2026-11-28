import assert from "node:assert/strict";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import path from "node:path";
import { test } from "node:test";
import { BACKEND_ROOT } from "./config.mjs";
import { karakterOnGirdisi, karakterPartileri, karakterSheetGirdisi } from "./lib/karakter";
import { uretimIlerlet, type Uretim } from "./lib/uretim";

const seedream = "bytedance/seedream/v5.5/text-to-image";
const edit = "bytedance/seedream/v5.5/edit";
const front = "https://example.com/front.jpg";
const sheet = "https://example.com/sheet.jpg";

test("video frames set the front view's style, the sheet only receives the canonical front", () => {
  const fromVideo = karakterOnGirdisi(seedream, "Mandarin Soda", ["frame-1", "frame-2"]);
  assert.equal(fromVideo.endpoint, edit);
  assert.deepEqual(fromVideo.input.image_urls, ["frame-1", "frame-2"]);
  assert.match(fromVideo.input.prompt, /style references only/);
  const fallback = karakterOnGirdisi(seedream, "Mandarin Soda", []);
  assert.equal(fallback.endpoint, seedream);
  assert.equal(fallback.input.image_urls, undefined);
  const turnaround = karakterSheetGirdisi(seedream, "Mandarin Soda", front)!;
  assert.deepEqual(turnaround.input.image_urls, [front]);
  assert.equal(turnaround.input.image_size, "landscape_16_9");
  assert.match(turnaround.input.prompt, /90-degree profile/);
});

test("a production queues the sheet once and uses the front image in the scene", async (t) => {
  const file = path.join(BACKEND_ROOT, "uretim", "uretimler.jsonl");
  const read = fs.readFileSync;
  const write = fs.writeFileSync;
  const mkdir = fs.mkdirSync;
  const exists = fs.existsSync;
  let log = "";
  t.mock.method(fs, "existsSync", (name: Parameters<typeof exists>[0]) => name === file ? Boolean(log) : exists(name));
  t.mock.method(fs, "readFileSync", (name: Parameters<typeof read>[0], options?: Parameters<typeof read>[1]) => name === file ? log : read(name, options ?? {}));
  t.mock.method(fs, "writeFileSync", (name: Parameters<typeof write>[0], data: Parameters<typeof write>[1], options?: Parameters<typeof write>[2]) => {
    if (name === file) log = String(data);
    else write(name, data, options);
  });
  t.mock.method(fs, "mkdirSync", (name: Parameters<typeof mkdir>[0], options?: Parameters<typeof mkdir>[1]) => name === path.dirname(file) ? undefined : mkdir(name, options));
  syncBuiltinESMExports();
  t.after(() => {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  });

  const sent: { prompt: string; image_urls?: string[] }[] = [];
  t.mock.method(globalThis, "fetch", async (url: Parameters<typeof fetch>[0], options?: RequestInit) => {
    const address = String(url);
    if (options?.method === "POST") {
      assert.equal(address, "https://queue.fal.run/" + edit);
      sent.push(JSON.parse(String(options.body)));
      return Response.json({ status_url: "https://example.com/done", response_url: sent.length === 1 ? "https://example.com/sheet" : "https://example.com/scene" });
    }
    if (address.endsWith("/done")) return Response.json({ status: "COMPLETED" });
    return Response.json({ images: [{ url: address.endsWith("/front") ? front : address.endsWith("/sheet") ? sheet : "https://example.com/scene.png" }] });
  });

  const job: Uretim = {
    id: "test", tur: "ai-karakter-drama", ornek: "test", baslik: "Test", kanca: "", model: "test", tahmini_usd: 0,
    uyarilar: [], zaman: "2026-11-28", asama: "kareler", rota: { kare: "seedream-5-5", klip: "omni-flash-1-2-reference" },
    sahneler: [{ sure: 5, ne_olur: "", kamera: "", ses: "", capa: "", kare_prompt: "Soda at the bakery", klip_prompt: "" }],
    karakterler: [{ ad: "Soda", tarif: "an orange can", sheet_prompt: "an orange can", on: { istek: { status_url: "https://example.com/done", response_url: "https://example.com/front" } } }],
  };
  const [first, duplicate] = await Promise.all([uretimIlerlet(job), uretimIlerlet(job)]);
  assert.equal(first, duplicate);
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].image_urls, [front]);

  const second = await uretimIlerlet(first);
  assert.equal(second.karakterler?.[0].sheet?.gorsel, sheet);
  assert.equal(sent.length, 2);
  assert.deepEqual(sent[1].image_urls, [front]);
  assert.match(sent[1].prompt, /Soda at the bakery/);
  const done = await uretimIlerlet(second);
  assert.equal(done.asama, "bitti");
  assert.equal(done.sahneler[0].gorsel, "https://example.com/scene.png");
});

test("character batches run roughly half at once without changing reference order", async () => {
  let active = 0;
  let peak = 0;
  const ids = ["a", "b", "c", "d", "e"];
  const refs = await karakterPartileri(ids, async (id, i) => {
    peak = Math.max(peak, ++active);
    await new Promise<void>((resume) => setImmediate(resume));
    active--;
    return `${i}:${id}`;
  });
  assert.equal(peak, 3);
  assert.deepEqual(refs, ["0:a", "1:b", "2:c", "3:d", "4:e"]);
});
