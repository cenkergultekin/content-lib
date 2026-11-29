// Ağsız test: sahte parmak izleriyle gruplama, yerleştirme, sayımlar, takma adlar ve arama sıralaması.
import { test } from "node:test";
import assert from "node:assert/strict";
import { hac, grupla, yerlestir, istatistik, takmaAdlar, normalle, merkez, enYakin } from "./hafiza.mjs";
import { sirala } from "./ara.mjs";
import { formatIfadesi, konuMetni } from "./kartlar.mjs";

const yakin = (eksen, gurultu = 0.05) => normalle([0, 1, 2].map((i) => (i === eksen ? 1 : 0) + gurultu * Math.sin(eksen * 7 + i * 3 + gurultu * 100)));
const metro = [yakin(0, 0.02), yakin(0, 0.05), yakin(0, 0.08)];
const meyve = [yakin(1, 0.03), yakin(1, 0.06)];
const tek = [yakin(2, 0)];

test("benzer parmak izleri aynı gruba, farklılar ayrı gruba düşer", () => {
  const G = hac([...metro, ...meyve, ...tek], 0.9).map((g) => g.sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
  assert.deepEqual(G, [[0, 1, 2], [3, 4], [5]]);
});

test("çok büyük aile daha sıkı eşikle bölünür", () => {
  const v = [...metro, ...meyve];
  assert.equal(grupla(v, -1).length, 1);
  assert.equal(grupla(v, -1, { boyut: 3, artis: 1.8 }).length, 2);
});

test("yeni video eşik üstündeyse var olan gruba, değilse yeni gruba girer", () => {
  const gruplar = [{ id: "F1", centroid: merkez(metro) }, { id: "F2", centroid: merkez(meyve) }];
  let n = 2;
  assert.equal(yerlestir(yakin(0, 0.04), gruplar, 0.9, () => "F" + ++n).id, "F1");
  assert.equal(yerlestir(tek[0], gruplar, 0.9, () => "F" + ++n).id, "F3");
  assert.equal(gruplar.length, 3);
});

test("haftalık sayım, yayılma ve 3+ hafta işareti", () => {
  const v = (c, d) => ({ creator: c, posted: d });
  const s = istatistik([v("a", "2026-11-28"), v("b", "2026-11-27"), v("c", "2026-11-20"), v("d", "2026-11-19"), v("e", "2026-11-05"), v("a", "2026-11-04")], "2026-11-28");
  assert.equal(s.size, 6); assert.equal(s.creators, 5); assert.equal(s.this_week, 2); assert.equal(s.last_week, 2);
  assert.equal(s.spreading, true);
  assert.equal(s.lasting_3w, true);
  assert.equal(istatistik([v("a", "2026-11-28")], "2026-11-28").spreading, false);
});

test("hashtag'ler videolarının çoğunun durduğu konuya bağlanır, genel etiketler atlanır", () => {
  const kart = (id, caption) => ({ id, caption });
  const kartlar = [kart("1", "#nvidia #fyp"), kart("2", "#jensenhuang #nvidia"), kart("3", "#jensenhuang #nvidia #fyp"), kart("4", "#jensenhuang"), kart("5", "#gta6 #fyp")];
  const konu = { 1: "K1", 2: "K1", 3: "K1", 4: "K1", 5: "K2" };
  const a = takmaAdlar(kartlar, konu);
  assert.deepEqual(a.map((x) => [x.tag, x.group]).sort(), [["#jensenhuang", "K1"], ["#nvidia", "K1"]]);
});

test("arama en yakın grubu ve 'bende var' kararını verir", () => {
  const gruplar = [{ id: "F1", tur: "format", size: 3, centroid: merkez(metro) }, { id: "F2", tur: "format", size: 2, centroid: merkez(meyve) }, { id: "K1", tur: "konu", size: 5, centroid: merkez(metro) }];
  const r = sirala(yakin(0, 0.03), gruplar, "format", 0.9);
  assert.equal(r.var, true); assert.equal(r.liste[0].g.id, "F1"); assert.equal(r.liste.length, 2);
  assert.equal(sirala(tek[0], gruplar, "format", 0.9).var, false);
  assert.equal(enYakin(yakin(1), gruplar.slice(0, 2))[0].g.id, "F2");
});

test("format satırı etiketsiz ifadeye, konu metni genel etiketsiz hale gelir", () => {
  assert.equal(formatIfadesi("phone taped to subway window. Look: real footage. Structure: single shot. People on camera: no. Text: captions. Sound: song."),
    "phone taped to subway window (real footage, single shot, captions text, song)");
  assert.equal(konuMetni("Nvidia", "big news #nvidia #fyp #ai"), "Nvidia big news #nvidia");
});
