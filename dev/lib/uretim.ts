// fal katmanı: üretim işi iki aşama (açılış karesi -> klip). İş kaydı creative/uretim/uretimler.jsonl.
// fal kuyruğu REST: POST queue.fal.run/<model>, durum ve sonuç kendi URL'lerinden okunur.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { CREATIVE, havuz } from "./kaynak";
import { oku } from "./brain";
import { promptYaz, MODELLER, type Promptlar } from "./pipeline";
import { anahtar } from "./env";

export type Asama = "gorsel" | "video" | "bitti" | "hata" | "kuru";
export type Uretim = {
  id: string;
  tur: string;
  ornek: string;
  promptlar: Promptlar;
  asama: Asama;
  istek?: { status_url: string; response_url: string };
  gorsel?: string;
  video?: string;
  hata?: string;
  zaman: string;
};

const DOSYA = path.join(CREATIVE, "uretim", "uretimler.jsonl");

export function uretimler(tur?: string): Uretim[] {
  if (!existsSync(DOSYA)) return [];
  const l = readFileSync(DOSYA, "utf-8").split("\n").filter(Boolean).map((s) => JSON.parse(s) as Uretim);
  return (tur ? l.filter((u) => u.tur === tur) : l).reverse();
}

function kaydet(u: Uretim) {
  const l = uretimler().reverse().filter((x) => x.id !== u.id);
  mkdirSync(path.dirname(DOSYA), { recursive: true });
  writeFileSync(DOSYA, [...l, u].map((x) => JSON.stringify(x)).join("\n") + "\n");
  return u;
}

async function falGonder(model: string, input: object) {
  const r = await fetch(`https://queue.fal.run/${model}`, {
    method: "POST",
    headers: { Authorization: `Key ${anahtar("FAL_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!r.ok) throw new Error(`fal ${model} ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  return { status_url: j.status_url as string, response_url: j.response_url as string };
}

async function falGetir(url: string) {
  const r = await fetch(url, { headers: { Authorization: `Key ${anahtar("FAL_KEY")}` } });
  return r.json();
}

// Türün sıradaki örneğini seçer (en yüksek öncelik, en az üretilmiş), prompt yazar, ilk aşamayı fal'a yollar.
export async function uretimBaslat(tur: string, kuru: boolean, ornekId?: string): Promise<Uretim> {
  const adaylar = havuz().map(oku).filter((b) => b.gun1 && b.kayit.kategori === tur).sort((a, b) => b.oncelik - a.oncelik);
  const kullanilan = new Set(uretimler(tur).map((u) => u.ornek));
  const b = adaylar.find((x) => x.kayit.id === ornekId) ?? adaylar.find((x) => !kullanilan.has(x.kayit.id)) ?? adaylar[0];
  if (!b) throw new Error(`${tur} için örnek yok`);
  const promptlar = await promptYaz(b);
  const u: Uretim = { id: crypto.randomUUID(), tur, ornek: b.kayit.id, promptlar, asama: "gorsel", zaman: new Date().toISOString() };
  if (kuru || !anahtar("FAL_KEY")) return kaydet({ ...u, asama: "kuru" });
  u.istek = await falGonder(MODELLER.gorsel, { prompt: promptlar.gorsel, image_size: "portrait_16_9" });
  return kaydet(u);
}

// Bekleyen işi bir adım ilerletir: kare bittiyse klibi yollar, klip bittiyse sonucu yazar.
export async function uretimIlerlet(u: Uretim): Promise<Uretim> {
  if (!u.istek || (u.asama !== "gorsel" && u.asama !== "video")) return u;
  try {
    const durum = await falGetir(u.istek.status_url);
    if (durum.status !== "COMPLETED") return u;
    const sonuc = await falGetir(u.istek.response_url);
    if (u.asama === "gorsel") {
      const gorsel = sonuc.images?.[0]?.url;
      if (!gorsel) throw new Error("kare dönmedi");
      const istek = await falGonder(MODELLER.video, { start_image_url: gorsel, prompt: u.promptlar.video, duration: 5, resolution: "720p" });
      return kaydet({ ...u, gorsel, istek, asama: "video" });
    }
    const video = sonuc.video?.url;
    if (!video) throw new Error("klip dönmedi");
    return kaydet({ ...u, video, asama: "bitti" });
  } catch (e) {
    return kaydet({ ...u, asama: "hata", hata: String((e as Error).message) });
  }
}
