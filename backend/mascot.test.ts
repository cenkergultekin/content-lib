import { mkdtempSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
process.env.STUDIO_FAKE_FAL = "1";
process.env.STUDIO_MASCOT_DIR = mkdtempSync(path.join(tmpdir(), "contenthub-mascot-test-"));
process.env.STUDIO_DB = path.join(process.env.STUDIO_MASCOT_DIR, "test-db.json");
const { approveMascot, createMascot, saveUpload, mascotImage, mascotSheet, sheetForExisting } = await import("./lib/mascot");
const { mascotArgs } = await import("./lib/studio-make");
import type { Brand } from "./lib/studio";
const brand = { id: "brand_test", name: "Test", colors: ["#ff0000", "#ffffff", "#222222"], mascot: { kind: "animal", animal: "fox", desc: "" } } as Brand;

test("chosen type gets separate saved reference and sheet without replacing earlier versions", async () => {
  const first = await createMascot(brand);
  const selected = { ...brand, mascot: { ...brand.mascot, image: first } } as Brand;
  const front = mascotImage(selected), sheet = mascotSheet(selected);
  assert.ok(front && sheet && front !== sheet && existsSync(front) && existsSync(sheet));
  assert.equal(first.animal, "fox");
  const second = await createMascot(brand);
  assert.notEqual(second.id, first.id);
  assert.ok(existsSync(front));
  assert.equal(mascotSheet({ ...selected, mascot: { ...selected.mascot, animal: "cat" } }), null);
});

test("uploaded character receives a stored sheet and both assets reach production", async () => {
  const seed = await createMascot(brand);
  const seedBrand = { ...brand, mascot: { ...brand.mascot, image: seed } } as Brand;
  const png = readFileSync(mascotImage(seedBrand)!);
  const image = await saveUpload(brand, `data:image/png;base64,${png.toString("base64")}`);
  const uploaded = { ...brand, mascot: { ...brand.mascot, kind: "own", image } } as Brand;
  const file = mascotImage(uploaded), sheet = mascotSheet(uploaded);
  assert.ok(file && sheet && existsSync(file) && existsSync(sheet));
  const pkg = { characters: [{ name: "Test mascot" }] } as never;
  assert.deepEqual(mascotArgs(pkg, { name: "Test mascot", file, sheet }), ["--karakter", `Test mascot=${file}`, "--karakter-sheet", `Test mascot=${sheet}`]);
});

test("legacy mascot remains accessible without inventing a sheet", () => {
  const legacy = { ...brand, mascot: { ...brand.mascot, image: { source: "generated", animal: "fox", at: "2026-01-01" } } } as Brand;
  assert.equal(mascotSheet(legacy), null);
});


test("existing mascot can gain a sheet while preserving its exact reference", async () => {
  const seed = await createMascot(brand);
  const original = { ...brand, mascot: { ...brand.mascot, image: seed } } as Brand;
  const updated = await sheetForExisting(original);
  const next = { ...brand, mascot: { ...brand.mascot, image: updated } } as Brand;
  assert.deepEqual(readFileSync(mascotImage(original)!), readFileSync(mascotImage(next)!));
  assert.ok(mascotSheet(next));
});

test("brand routes store selected and uploaded references and keep sheets private", async () => {
  const { studio } = await import("./routes/studio/route");
  const call = (method: string, route: string, body?: object, cookie?: string) => studio(new Request(`http://localhost/api/studio${route}`, { method, headers: { ...(cookie ? { cookie } : {}), ...(body ? { "content-type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), `/api/studio${route}`);
  const login = await call("POST", "/login", { email: "brand@fal.ai", password: "demo1234" });
  const cookie = login.headers.get("set-cookie")!.split(";")[0];
  const create = await call("POST", "/mascot/create", { animal: "cat" }, cookie);
  assert.equal(create.status, 200);
  const created = await create.json();
  assert.equal(created.brand.mascot.animal, "cat"); assert.equal(created.brand.mascot.image.sheet, true);
  const img = await call("GET", "/mascot/image", undefined, cookie);
  const png = Buffer.from(await img.arrayBuffer());
  const sheet = await call("GET", "/mascot/sheet", undefined, cookie);
  assert.equal(sheet.status, 200);
  const upload = await call("POST", "/mascot/upload", { image: `data:image/png;base64,${png.toString("base64")}` }, cookie);
  assert.equal(upload.status, 200);
  const uploaded = await upload.json(); assert.equal(uploaded.brand.mascot.kind, "own"); assert.equal(uploaded.brand.mascot.image.sheet, true);
  assert.notEqual(uploaded.brand.mascot.image.id, created.brand.mascot.image.id);
  assert.equal((await call("GET", "/mascot/sheet")).status, 401);
  const invalid = await call("POST", "/mascot/create", { animal: "not-an-animal" }, cookie);
  assert.equal(invalid.status, 400);
  const still = await call("GET", "/brand", undefined, cookie);
  assert.equal((await still.json()).brand.mascot.image.id, uploaded.brand.mascot.image.id);
});
