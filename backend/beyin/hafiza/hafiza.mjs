// Anlam hafızası: her kartın format ve konu parmak izi, benzer videoların grupları, haftalık sayımlar.
//   node beyin/hafiza/hafiza.mjs kur    tam yeniden kurulum (gruplar sıfırdan; yalnız eksik parmak izleri ödenir)
//   node beyin/hafiza/hafiza.mjs ekle   yalnız yeni videolar: açıkla, parmak izi çıkar, en yakın gruba koy
//   node beyin/hafiza/hafiza.mjs ozet   en büyük grupları yazdır
// Veritabanı: veri/hafiza/memory.db (gitignore). Kartlar (metin): beyin/hafiza/kartlar.ndjson (repoda).
import { mkdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { BACKEND_ROOT } from "../../config.mjs";
import { kartlariOku, yeniKartlar, etiketler, genelEtiket, formatIfadesi } from "./kartlar.mjs";

export const ESIK = { format: 0.5, konu: 0.4 };
export const BOLME = { boyut: 60, artis: 0.1 }; // 60'tan büyük format ailesi bir kez daha, 0.6 eşikle bölünür
export const DB_YOLU = process.env.HAFIZA_DB || BACKEND_ROOT + "veri/hafiza/memory.db";
const EMB = "https://fal.run/openrouter/router/openai/v1/embeddings";
const EMB_MODEL = "openai/text-embedding-3-small";
const HAFTALAR = 6;

// ---------- saf fonksiyonlar (testli) ----------
export const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
export const normalle = (v) => { const n = Math.sqrt(dot(v, v)) || 1; return v.map((x) => x / n); };
export const merkez = (vecs) => normalle(vecs.reduce((s, v) => s.map((x, i) => x + v[i]), new Array(vecs[0].length).fill(0)));

// Ortalama bağlantılı birleştirme: en benzer iki grubu, aralarındaki ortalama benzerlik eşiğin altına düşene kadar birleştir.
export function hac(vecs, esik) {
  const n = vecs.length; const S = Array.from({ length: n }, () => new Float32Array(n));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) S[i][j] = S[j][i] = dot(vecs[i], vecs[j]);
  const boy = new Array(n).fill(1), canli = new Array(n).fill(true), uye = Array.from({ length: n }, (_, i) => [i]);
  for (;;) {
    let best = -9, a = -1, b = -1;
    for (let i = 0; i < n; i++) if (canli[i]) { const r = S[i]; for (let j = i + 1; j < n; j++) if (canli[j] && r[j] > best) { best = r[j]; a = i; b = j; } }
    if (a < 0 || best < esik) break;
    for (let k = 0; k < n; k++) if (canli[k] && k !== a && k !== b) S[a][k] = S[k][a] = (S[a][k] * boy[a] + S[b][k] * boy[b]) / (boy[a] + boy[b]);
    boy[a] += boy[b]; canli[b] = false; uye[a].push(...uye[b]);
  }
  return uye.filter((_, i) => canli[i]);
}
export function grupla(vecs, esik, bolme = null) {
  let G = hac(vecs, esik);
  if (bolme) G = G.flatMap((g) => (g.length > bolme.boyut ? hac(g.map((i) => vecs[i]), esik + bolme.artis).map((alt) => alt.map((k) => g[k])) : [g]));
  return G;
}
export function enYakin(vec, gruplar) {
  return gruplar.map((g) => ({ g, s: dot(vec, g.centroid) })).sort((a, b) => b.s - a.s);
}
// Yeni bir vektörü en yakın gruba koy (eşik üstündeyse) ya da yeni grup aç. Grubu döndürür (gruplar dizisini değiştirir).
export function yerlestir(vec, gruplar, esik, yeniId) {
  const [en] = enYakin(vec, gruplar);
  if (en && en.s >= esik) return en.g;
  const g = { id: yeniId(), centroid: vec, name: null }; gruplar.push(g); return g;
}
const gunFarki = (bugun, d) => (Date.parse(bugun) - Date.parse(d)) / 864e5;
export const haftaEtiketi = (bugun, k) => { const son = new Date(Date.parse(bugun) - k * 7 * 864e5), bas = new Date(son - 6 * 864e5); const f = (d) => d.toISOString().slice(5, 10); return `${f(bas)}..${f(son)}`; };
// Grup sayımları: haftalık video/üretici, yayılıyor mu, 3+ haftadır mı sürüyor.
export function istatistik(uyeler, bugun) {
  const hafta = new Array(HAFTALAR + 1).fill(0), haftaUretici = Array.from({ length: HAFTALAR + 1 }, () => new Set());
  for (const v of uyeler) {
    if (!v.posted) continue;
    const k = Math.min(Math.max(Math.floor(gunFarki(bugun, v.posted) / 7), 0), HAFTALAR);
    hafta[k]++; if (v.creator) haftaUretici[k].add(v.creator);
  }
  const uretici = new Set(uyeler.map((v) => v.creator).filter(Boolean)).size;
  const yakin = hafta[0] + hafta[1], once = hafta[2] + hafta[3];
  const yakinUretici = new Set([...haftaUretici[0], ...haftaUretici[1]]).size;
  const tarihli = uyeler.map((v) => v.posted).filter(Boolean).sort();
  return {
    size: uyeler.length, creators: uretici, first_seen: tarihli[0] ?? null, last_seen: tarihli.at(-1) ?? null,
    weekly: Object.fromEntries(hafta.slice(0, HAFTALAR).map((n, k) => [haftaEtiketi(bugun, k), n])), this_week: hafta[0], last_week: hafta[1],
    spreading: uretici >= 5 && yakinUretici >= 4 && yakin > once,
    lasting_3w: hafta.slice(0, HAFTALAR).filter((n) => n >= 2).length >= 3,
  };
}
// Etiket takma adları: bir hashtag'in videolarının çoğu hangi konu grubundaysa o etiket o konunun adıdır (#nvidia, #jensenhuang -> aynı konu).
export function takmaAdlar(kartlar, konuGrubu, enAz = 3) {
  const etiketVideo = {};
  for (const k of kartlar) for (const t of etiketler(k.caption)) (etiketVideo[t] ??= []).push(k.id);
  const out = [];
  for (const [tag, ids] of Object.entries(etiketVideo)) {
    if (ids.length < enAz || genelEtiket.test(tag)) continue;
    const say = {}; ids.forEach((id) => konuGrubu[id] && (say[konuGrubu[id]] = (say[konuGrubu[id]] || 0) + 1));
    const [g, n] = Object.entries(say).sort((a, b) => b[1] - a[1])[0] ?? [];
    if (g && n / ids.length >= 0.5) out.push({ tag, group: g, videos: ids.length, share: +(n / ids.length).toFixed(2) });
  }
  return out;
}
export const cogunluk = (xs) => { const c = {}; xs.filter(Boolean).forEach((x) => (c[x] = (c[x] || 0) + 1)); return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null; };

// ---------- ağ: parmak izi ve grup adları ----------
async function gom(metinler, maliyet) {
  const out = [];
  for (let i = 0; i < metinler.length; i += 64) {
    const r = await fetch(EMB, { method: "POST", signal: AbortSignal.timeout(60_000), redirect: "error",
      headers: { Authorization: "Key " + process.env.FAL_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ model: EMB_MODEL, input: metinler.slice(i, i + 64).map((t) => t.slice(0, 1000)) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error("embedding HTTP " + r.status);
    maliyet.usd += j.usage?.cost ?? 0;
    out.push(...j.data.sort((a, b) => a.index - b.index).map((d) => d.embedding));
  }
  return out;
}
export const metniGom = async (metin) => { const m = { usd: 0 }; return { vec: (await gom([metin], m))[0], usd: m.usd }; };
async function adlandir(gruplar, tur, maliyet) {
  const liste = gruplar.filter((g) => g.size >= 3);
  if (!liste.length) return;
  const ask = tur === "format"
    ? "Each line is a group of viral short videos described by HOW they are made (form only). Give each group a plain-English name of 3-7 words describing the video format, no topic names."
    : "Each line is a group of viral short videos described by WHAT they are about. Give each group a plain-English topic name of 1-5 words (names of people/events are fine).";
  for (let i = 0; i < liste.length; i += 60) {
    const parca = liste.slice(i, i + 60);
    try {
      const r = await fetch("https://fal.run/openrouter/router/openai/v1/chat/completions", { method: "POST", signal: AbortSignal.timeout(120_000), redirect: "error",
        headers: { Authorization: "Key " + process.env.FAL_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "google/gemini-2.5-flash-lite", max_tokens: 4000, response_format: { type: "json_object" },
          messages: [{ role: "user", content: ask + ' Return JSON {"names": {"0": "...", "1": "..."}}.\n\n' + parca.map((g, k) => `${k}: ${g.sample.slice(0, 3).join(" || ")}`).join("\n") }] }) });
      const j = await r.json(); if (!r.ok) throw new Error("HTTP " + r.status);
      maliyet.usd += j.usage?.cost ?? 0;
      const t = j.choices[0].message.content; const o = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)).names;
      parca.forEach((g, k) => o[k] && (g.name = o[k]));
    } catch (e) { console.log("hafıza: grup adları alınamadı (" + e.message + "), kısa açıklama kullanılıyor"); }
  }
}
const yedekAd = (g) => (g.sample[0] ?? "").split(/[.;|]/)[0].slice(0, 60);

// ---------- veritabanı ----------
const blob = (v) => (v ? Buffer.from(new Float32Array(v).buffer) : null);
export const f32 = (b) => (b ? Array.from(new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4)) : null);
const ozet = (t) => createHash("sha1").update(t ?? "").digest("hex").slice(0, 12);
export async function ac() {
  const { DatabaseSync } = await import("node:sqlite");
  mkdirSync(new URL(".", pathToFileURL(DB_YOLU)), { recursive: true });
  const db = new DatabaseSync(DB_YOLU);
  db.exec(`CREATE TABLE IF NOT EXISTS vektor (id TEXT, tur TEXT, ozet TEXT, vec BLOB, PRIMARY KEY (id, tur));
    CREATE TABLE IF NOT EXISTS uye (id TEXT, tur TEXT, grup TEXT, PRIMARY KEY (id, tur));
    CREATE TABLE IF NOT EXISTS grup (id TEXT PRIMARY KEY, tur TEXT, name TEXT, size INTEGER, creators INTEGER, first_seen TEXT, last_seen TEXT, weekly TEXT,
      this_week INTEGER, last_week INTEGER, spreading INTEGER, lasting_3w INTEGER, classic TEXT, remake TEXT, examples TEXT, sample TEXT, centroid BLOB);
    CREATE TABLE IF NOT EXISTS takma_ad (tag TEXT PRIMARY KEY, grup TEXT, videos INTEGER, share REAL);
    CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);`);
  return db;
}
export const METIN = { format: (k) => (k.format ? formatIfadesi(k.format) : null), konu: (k) => k.topic };
// Eksik ya da metni değişmiş kartların parmak izlerini çıkar (yalnız onlar ödenir).
async function parmakIzleri(db, kartlar, maliyet) {
  const vec = { format: {}, konu: {} };
  const mevcut = {}; for (const r of db.prepare("SELECT id, tur, ozet, vec FROM vektor").all()) mevcut[r.tur + r.id] = r;
  for (const tur of ["format", "konu"]) {
    const eksik = [];
    for (const k of kartlar) {
      const t = METIN[tur](k); if (!t?.trim()) continue;
      const m = mevcut[tur + k.id];
      if (m && m.ozet === ozet(t)) vec[tur][k.id] = f32(m.vec); else eksik.push([k.id, t]);
    }
    if (eksik.length) {
      const vs = await gom(eksik.map((x) => x[1]), maliyet);
      const ins = db.prepare("INSERT OR REPLACE INTO vektor VALUES (?,?,?,?)");
      eksik.forEach(([id, t], i) => { vec[tur][id] = vs[i]; ins.run(id, tur, ozet(t), blob(vs[i])); });
    }
  }
  return vec;
}
// Klasik kütüphane maddeleri: 3+ haftadır süren bir konu grubu bunlardan birine yakınsa aday olarak işaretlenir.
async function klasikVektorleri(db, maliyet) {
  const lib = JSON.parse(readFileSync(new URL("./klasik-kutuphane.json", import.meta.url), "utf8")).maddeler;
  const kartlar = lib.map((m) => ({ id: "klasik:" + m.key, topic: `${m.name}. ${m.premise}` }));
  const v = (await parmakIzleri(db, kartlar, maliyet)).konu;
  return lib.map((m) => ({ ...m, vec: v["klasik:" + m.key] }));
}
function grupKaydi(tur, id, uyeler, vecs, bugun, klasik) {
  const c = merkez(uyeler.map((k) => vecs[k.id]));
  const merkezi = [...uyeler].sort((a, b) => dot(vecs[b.id], c) - dot(vecs[a.id], c));
  const g = { id, tur, members: uyeler.map((k) => k.id), centroid: c, ...istatistik(uyeler, bugun), remake: cogunluk(uyeler.map((k) => k.remake)),
    sample: merkezi.slice(0, 4).map((k) => METIN[tur](k).slice(0, 220)),
    examples: [...uyeler].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 3).map((k) => ({ url: k.url, views: k.views, creator: k.creator })), classic: null };
  if (tur === "konu" && g.lasting_3w && klasik?.length) {
    const [en] = klasik.map((m) => ({ m, s: dot(m.vec, c) })).sort((a, b) => b.s - a.s);
    if (en && en.s >= ESIK.konu) g.classic = en.m.key;
  }
  return g;
}
function kaydet(db, gruplar, kartlar) {
  db.exec("BEGIN");
  db.exec("DELETE FROM grup; DELETE FROM uye; DELETE FROM takma_ad;");
  const ig = db.prepare("INSERT INTO grup VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"), iu = db.prepare("INSERT INTO uye VALUES (?,?,?)");
  for (const g of gruplar) {
    ig.run(g.id, g.tur, g.name ?? yedekAd(g), g.size, g.creators, g.first_seen, g.last_seen, JSON.stringify(g.weekly), g.this_week, g.last_week, +g.spreading, +g.lasting_3w, g.classic, g.remake, JSON.stringify(g.examples), JSON.stringify(g.sample), blob(g.centroid));
    for (const id of g.members) iu.run(id, g.tur, g.id);
  }
  const konuGrubu = Object.fromEntries(gruplar.filter((g) => g.tur === "konu").flatMap((g) => g.members.map((id) => [id, g.id])));
  const ia = db.prepare("INSERT INTO takma_ad VALUES (?,?,?,?)");
  const adlar = takmaAdlar(kartlar, konuGrubu); adlar.forEach((a) => ia.run(a.tag, a.group, a.videos, a.share));
  const im = db.prepare("INSERT OR REPLACE INTO meta VALUES (?,?)");
  Object.entries({ guncellendi: new Date().toISOString(), model: EMB_MODEL, esik_format: ESIK.format, esik_konu: ESIK.konu, kart: kartlar.length }).forEach(([k, v]) => im.run(k, String(v)));
  db.exec("COMMIT");
  return adlar.length;
}
const bugunu = () => new Date().toISOString().slice(0, 10);

// Tam kurulum: tüm kartlar sıfırdan gruplanır.
export async function kur({ limitUsd = 0.05 } = {}) {
  const yeni = await yeniKartlar({ limitUsd: limitUsd / 2 });
  const maliyet = { usd: yeni.usd }, db = await ac(), kartlar = kartlariOku(), bugun = bugunu();
  const vecs = await parmakIzleri(db, kartlar, maliyet), klasik = await klasikVektorleri(db, maliyet);
  const gruplar = [];
  for (const tur of ["format", "konu"]) {
    const ks = kartlar.filter((k) => vecs[tur][k.id]);
    const G = grupla(ks.map((k) => vecs[tur][k.id]), ESIK[tur], tur === "format" ? BOLME : null);
    const tg = G.map((g, i) => grupKaydi(tur, (tur === "format" ? "F" : "K") + (i + 1), g.map((x) => ks[x]), vecs[tur], bugun, klasik));
    await adlandir(tg, tur, maliyet);
    gruplar.push(...tg);
  }
  const ad = kaydet(db, gruplar, kartlar); db.close();
  return { yeniKart: yeni.kartlar.length, kart: kartlar.length, format: gruplar.filter((g) => g.tur === "format").length, konu: gruplar.filter((g) => g.tur === "konu").length, takmaAd: ad, usd: maliyet.usd };
}

// Artımlı ekleme: yalnız yeni kartlar açıklanır ve gömülür; her biri en yakın grubun merkezine eşik üstündeyse o gruba, değilse yeni gruba girer.
export async function ekle({ limitUsd = 0.02 } = {}) {
  const yeni = await yeniKartlar({ limitUsd });
  const db = await ac();
  if (!db.prepare("SELECT COUNT(*) n FROM grup").get().n) { db.close(); console.log("hafıza: henüz kurulmamış, tam kurulum yapılıyor"); return kur({ limitUsd }); }
  const maliyet = { usd: yeni.usd }, kartlar = kartlariOku(), bugun = bugunu();
  const vecs = await parmakIzleri(db, kartlar, maliyet), klasik = await klasikVektorleri(db, maliyet);
  const uyelik = {}; for (const r of db.prepare("SELECT id, tur, grup FROM uye").all()) uyelik[r.tur + r.id] = r.grup;
  const eski = db.prepare("SELECT id, tur, name FROM grup").all();
  const byId = Object.fromEntries(kartlar.map((k) => [k.id, k]));
  const gruplar = [];
  for (const tur of ["format", "konu"]) {
    const uyeler = {};
    for (const k of kartlar) { const g = uyelik[tur + k.id]; if (g && vecs[tur][k.id]) (uyeler[g] ??= []).push(k); }
    let tg = eski.filter((g) => g.tur === tur && uyeler[g.id]).map((g) => ({ ...grupKaydi(tur, g.id, uyeler[g.id], vecs[tur], bugun, klasik), name: g.name }));
    let sira = Math.max(0, ...tg.map((g) => +g.id.slice(1)));
    const degisen = new Set();
    for (const k of kartlar) {
      if (uyelik[tur + k.id] || !vecs[tur][k.id]) continue;
      const g = yerlestir(vecs[tur][k.id], tg, ESIK[tur], () => (tur === "format" ? "F" : "K") + ++sira);
      (uyeler[g.id] ??= []).push(k); uyelik[tur + k.id] = g.id; degisen.add(g.id);
      // merkez her eklemede güncellenir ki aynı gün gelen benzer videolar aynı yeni gruba düşsün
      g.centroid = merkez(uyeler[g.id].map((x) => vecs[tur][x.id]));
    }
    tg = tg.map((g) => (degisen.has(g.id) ? { ...grupKaydi(tur, g.id, uyeler[g.id], vecs[tur], bugun, klasik), name: g.name } : g));
    for (const g of tg) if (!g.name) g.name = yedekAd(g);
    gruplar.push(...tg);
  }
  const ad = kaydet(db, gruplar, Object.values(byId)); db.close();
  return { yeniKart: yeni.kartlar.length, kart: kartlar.length, format: gruplar.filter((g) => g.tur === "format").length, konu: gruplar.filter((g) => g.tur === "konu").length, takmaAd: ad, usd: maliyet.usd };
}

export async function gruplariOku(db) {
  return db.prepare("SELECT * FROM grup").all().map((g) => ({ ...g, centroid: f32(g.centroid), weekly: JSON.parse(g.weekly), examples: JSON.parse(g.examples), sample: JSON.parse(g.sample) }));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const komut = process.argv[2] ?? "ozet";
  const limit = Number(process.argv.find((a) => a.startsWith("--limit="))?.slice(8) ?? (komut === "kur" ? 0.05 : 0.02));
  if (komut === "kur" || komut === "ekle") {
    const r = await (komut === "kur" ? kur : ekle)({ limitUsd: limit });
    console.log(`hafıza ${komut}: ${r.yeniKart} yeni kart, toplam ${r.kart} | ${r.format} format grubu, ${r.konu} konu grubu, ${r.takmaAd} etiket takma adı | $${r.usd.toFixed(5)}`);
  } else if (komut === "ozet") {
    const db = await ac(); const G = await gruplariOku(db); db.close();
    for (const tur of ["format", "konu"]) {
      console.log(`\n${tur.toUpperCase()}`);
      for (const g of G.filter((g) => g.tur === tur).sort((a, b) => b.creators - a.creators).slice(0, 15))
        console.log(`  ${g.id.padEnd(5)} ${String(g.size).padStart(4)}x ${String(g.creators).padStart(4)} üretici  +${g.this_week} bu hafta${g.spreading ? "  YAYILIYOR" : ""}${g.classic ? "  klasik: " + g.classic : ""}  ${g.name}`);
    }
  } else console.log("komutlar: kur | ekle | ozet");
}
