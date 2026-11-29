// Video -> kart. Her kartın iki anlamı var: FORMAT (nasıl yapılmış) ve KONU (ne hakkında).
// Kartlar kartlar.ndjson'da tutulur (yalnız metin, vektör yok), böylece yeniden kurulumda açıklamalar tekrar ödenmez.
import { existsSync, readFileSync, appendFileSync } from "node:fs";
import { BACKEND_ROOT } from "../../config.mjs";

export const KART_DOSYASI = new URL("./kartlar.ndjson", import.meta.url);
const HAVUZ = ["havuz/viral.jsonl", "havuz/tiktok-sc.jsonl"];
const LLM = "https://fal.run/openrouter/router/openai/v1/chat/completions";
const MODEL = "google/gemini-2.5-flash-lite";

// Testte işe yarayan sabit kalıp: format metni hep aynı şekilde yazılmazsa gruplar yazım stiline göre oluşuyor.
export const FORMAT_KALIBI = `"<core gimmick, 4-12 words>. Look: <ai 3d | ai realistic | ai cartoon | real footage | screen recording | text on screen | photo slideshow | mixed>. Structure: <single shot | story in parts | list/sequence | montage | pov skit | talking to camera | tutorial | loop>. People on camera: <yes | no | ai characters>. Text: <none | hook | captions | list | dialogue>. Sound: <song | original voice | music | asmr/sfx | unknown>."
The core gimmick is the repeatable idea someone would copy (e.g. "phone taped to subway window filming the view", "fruit characters in a soap-opera betrayal", "knife slicing objects with a counter"), with NO topic names, brands or people names. If there is not enough information, write "unclear".`;

const ISTEM = (caption, ipucu) => `This is a viral short video${ipucu ? "" : " (cover frame attached)"}. Caption: "${(caption || "").slice(0, 200).replace(/"/g, "'")}".${ipucu ? `\nNotes about the video: ${ipucu.slice(0, 400)}` : ""}
Return JSON only: {"format": "...", "topic": "...", "remake": "yes|partly|no"}
- format: HOW the video is made, one line in exactly this shape:
${FORMAT_KALIBI}
- topic: WHAT it is about, max 12 words (names of people/events are fine).
- remake: could this format be remade with AI-generated characters/scenes? People-led formats are fine (AI characters can play them).`;

export const genelEtiket = /^#(fyp|viral|trending|foryou|foryoupage|keşfet|kesfet|fypシ|fy|xyzbca|parati|explore|tiktok|capcut|fypage|ai|aistory|funny|edit|satisfying|asmr|animation|aianimation|brainrot|aitrend|aivideo|aiart|aigenerated|comedy|meme|memes|pov|relatable|usa|story|video|fun|humor|lol|shorts|reels)$/u;
export const etiketler = (metin) => [...new Set(((metin || "").match(/#[\p{L}\p{N}_]+/gu) || []).map((t) => t.toLowerCase()))];
export const konuMetni = (bas, caption) => {
  const temiz = (caption || "").replace(/#[\p{L}\p{N}_]+/gu, "").trim().slice(0, 200);
  const tag = etiketler(caption).filter((t) => !genelEtiket.test(t)).join(" ");
  return [bas, temiz, tag].filter(Boolean).join(" ").trim();
};
const sayi = (s) => { if (typeof s === "number") return s; const m = String(s ?? "").match(/([\d.]+)\s*([KMB]?)/); return m ? Math.round(+m[1] * ({ "": 1, K: 1e3, M: 1e6, B: 1e9 })[m[2]]) : null; };

// Parmak izi için format satırı etiketsiz ifadeye çevrilir ("Look:/Structure:" etiketleri benzerliği şişiriyordu; eşikler buna göre ayarlı).
export function formatIfadesi(t) {
  const m = (t ?? "").match(/^(.*?)\.\s*Look:\s*([^.]*)\.\s*Structure:\s*([^.]*)\.\s*People on camera:\s*([^.]*)\.\s*Text:\s*([^.]*)\.\s*Sound:\s*([^.]*)/i);
  if (!m) return t;
  const [, g, look, st, ppl, txt, snd] = m;
  return `${g} (${look}, ${st}${ppl === "yes" ? ", real people" : ppl === "ai characters" ? ", AI characters" : ""}${txt !== "none" ? ", " + txt + " text" : ""}${snd !== "unknown" ? ", " + snd : ""})`;
}

export function kartlariOku() {
  if (!existsSync(KART_DOSYASI)) return [];
  return readFileSync(KART_DOSYASI, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
}
export const kartYaz = (kartlar) => kartlar.length && appendFileSync(KART_DOSYASI, kartlar.map((k) => JSON.stringify(k)).join("\n") + "\n");

// Havuzdaki her video için ham kart (henüz açıklamasız). Aynı id iki dosyada varsa ilki kalır.
export function havuzVideolari() {
  const out = new Map();
  for (const dosya of HAVUZ) {
    const yol = BACKEND_ROOT + dosya;
    if (!existsSync(yol)) continue;
    for (const satir of readFileSync(yol, "utf8").split("\n").filter(Boolean)) {
      const r = JSON.parse(satir);
      if (!r.id || out.has(String(r.id))) continue;
      const f = r.format ?? {};
      out.set(String(r.id), {
        id: String(r.id), url: r.url, platform: r.platform ?? "tiktok", creator: r.creator ?? null, posted: r.tarih ?? null,
        views: r.views_n ?? sayi(r.views), region: r.bolge ?? null, caption: (r.caption ?? "").slice(0, 300), sound: r.muzik ?? null,
        sources: [dosya.split("/")[1] + (r.kaynak === "scrapecreators-feed" ? " (feed)" : "")],
        cover: r.kapak ?? null, ipucu: r.concept ? `${r.concept} Form: ${f.template ?? ""} Style: ${f.style ?? ""}` : null,
      });
    }
  }
  return [...out.values()];
}

// fal yoğunken ara sıra 504/429 döner: bir kez bekleyip tekrar dene.
async function sor(icerik, maliyet, deneme = 0) {
  try { return await sor1(icerik, maliyet); }
  catch (e) { if (deneme < 1 && /HTTP (5\d\d|429)/.test(e.message)) { await new Promise((r) => setTimeout(r, 3000)); return sor(icerik, maliyet, deneme + 1); } throw e; }
}
async function sor1(icerik, maliyet) {
  const r = await fetch(LLM, { method: "POST", signal: AbortSignal.timeout(60_000), redirect: "error",
    headers: { Authorization: "Key " + process.env.FAL_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 600, response_format: { type: "json_object" }, messages: [{ role: "user", content: icerik }] }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("llm HTTP " + r.status);
  maliyet.usd += j.usage?.cost ?? 0;
  const t = j.choices?.[0]?.message?.content ?? "";
  return JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));
}

// Ham kartı açıkla: kapak varsa görselden, yoksa elimizdeki analiz notundan, o da yoksa yalnız altyazıdan konu.
export async function acikla(ham, maliyet) {
  const kart = { ...ham }; delete kart.cover; delete kart.ipucu;
  try {
    let o = null;
    if (ham.cover) {
      const img = await fetch(ham.cover, { signal: AbortSignal.timeout(20_000) });
      if (img.ok) {
        const b64 = Buffer.from(await img.arrayBuffer()).toString("base64");
        o = await sor([{ type: "text", text: ISTEM(ham.caption) }, { type: "image_url", image_url: { url: "data:image/jpeg;base64," + b64 } }], maliyet);
        kart.described = "kapak-ai";
      }
    }
    if (!o && ham.ipucu) { o = await sor(ISTEM(ham.caption, ham.ipucu), maliyet); kart.described = "analiz"; }
    if (o) {
      kart.format = /^unclear/i.test(o.format ?? "") ? null : o.format;
      kart.topic = konuMetni(o.topic, ham.caption);
      kart.remake = ["yes", "partly", "no"].includes(o.remake) ? o.remake : null;
      return kart;
    }
  } catch (e) { if (process.env.HAFIZA_DEBUG) console.log(ham.id, e.message); return null; } // ağ/anahtar hatası: kart yazılmaz, bir sonraki turda yeniden denenir
  kart.described = "altyazi"; kart.format = null; kart.topic = konuMetni("", ham.caption); kart.remake = null;
  return kart;
}

// Yeni (kartı olmayan) havuz videolarını açıkla ve kartlar.ndjson'a ekle. limitUsd aşılınca durur.
export async function yeniKartlar({ limitUsd = 0.02, eszaman = 3 } = {}) {
  const var_ = new Set(kartlariOku().map((k) => k.id));
  const yeni = havuzVideolari().filter((v) => !var_.has(v.id));
  if (yeni.length && !process.env.FAL_KEY) throw new Error("FAL_KEY eksik (kök .env)");
  const maliyet = { usd: 0 }, hazir = [];
  for (let i = 0; i < yeni.length; i += eszaman) {
    if (maliyet.usd >= limitUsd) { console.log(`hafıza: maliyet sınırı ($${limitUsd}) doldu, ${yeni.length - i} video sonraki tura kaldı`); break; }
    hazir.push(...(await Promise.all(yeni.slice(i, i + eszaman).map((v) => acikla(v, maliyet)))));
  }
  const iyi = hazir.filter(Boolean);
  if (iyi.length < hazir.length) console.log(`hafıza: ${hazir.length - iyi.length} video açıklanamadı, sonraki turda denenecek`);
  kartYaz(iyi);
  return { kartlar: iyi, usd: maliyet.usd };
}
