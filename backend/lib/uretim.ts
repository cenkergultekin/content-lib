// Üretim: "üret" beyin MD mimarisinden storyboard çıkarır, her sahnenin karesini fal'a yollar. Klip aşaması storyboard onayından sonra gelecek.
// İş kaydı backend/uretim/uretimler.jsonl (git dışı).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { BACKEND_ROOT } from "../config.mjs";
import { havuz } from "./kaynak";
import { oku } from "./brain";
import { storyboardYaz, type Storyboard, type Sahne, type Karakter } from "./pipeline";
import { model } from "./beyinler";
import { anahtar } from "./env";
import { karakterKareleri, karakterOnGirdisi, karakterPartileri, karakterSheetGirdisi, seedreamEdit } from "./karakter";

type Istek = { status_url: string; response_url: string };
type GorselIs = { istek?: Istek; gorsel?: string; hata?: string };
type UretimKarakteri = Karakter & { on: GorselIs; sheet?: GorselIs };
type GorselGirdisi = { endpoint: string; input: object };
export type Kare = Sahne & GorselIs;
export type Uretim = {
  id: string;
  tur: string;
  ornek: string;
  baslik: string;
  kanca: string;
  model: string;
  rota: Storyboard["rota"];
  tahmini_usd: number;
  uyarilar: string[];
  sahneler: Kare[];
  karakterler?: UretimKarakteri[];
  asama: "kareler" | "bitti" | "hata" | "kuru";
  hata?: string;
  zaman: string;
};

const DOSYA = path.join(BACKEND_ROOT, "uretim", "uretimler.jsonl");

export function uretimler(tur?: string): Uretim[] {
  if (!existsSync(DOSYA)) return [];
  const l = readFileSync(DOSYA, "utf-8")
    .split("\n")
    .filter(Boolean)
    .map((s) => JSON.parse(s) as Uretim)
    .filter((u) => Array.isArray(u.sahneler));
  return l.filter((u) => !tur || u.tur === tur).reverse();
}

function kaydet(u: Uretim) {
  const l = uretimler().reverse().filter((x) => x.id !== u.id);
  mkdirSync(path.dirname(DOSYA), { recursive: true });
  writeFileSync(DOSYA, [...l, u].map((x) => JSON.stringify(x)).join("\n") + "\n");
  return u;
}

const yetki = () => ({ Authorization: `Key ${anahtar("FAL_KEY")}`, "Content-Type": "application/json" });

async function falGonder(model: string, input: object): Promise<Istek> {
  const r = await fetch(`https://queue.fal.run/${model}`, { method: "POST", headers: yetki(), body: JSON.stringify(input) });
  if (!r.ok) throw new Error(`fal ${model} ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  return { status_url: j.status_url, response_url: j.response_url };
}

async function falGetir(url: string) {
  const r = await fetch(url, { headers: yetki() });
  if (!r.ok) throw new Error(`fal yanıtı: HTTP ${r.status}`);
  return r.json();
}

async function isGonder(girdi: GorselGirdisi): Promise<GorselIs> {
  try {
    return { istek: await falGonder(girdi.endpoint, girdi.input) };
  } catch (e) {
    return { hata: (e as Error).message };
  }
}

async function isYokla<T extends GorselIs>(is: T): Promise<T> {
  if (is.gorsel || is.hata || !is.istek) return is;
  try {
    const d = await falGetir(is.istek.status_url);
    if (d.status === "FAILED" || d.error) return { ...is, hata: String(d.error ?? "fal görsel işi başarısız") };
    if (d.status !== "COMPLETED") return is;
    const sonuc = await falGetir(is.istek.response_url);
    const gorsel = sonuc.images?.[0]?.url;
    return gorsel ? { ...is, gorsel } : { ...is, hata: "görsel dönmedi" };
  } catch (e) {
    return { ...is, hata: (e as Error).message };
  }
}

async function sahneleriGonder(kareUc: string, sahneler: Kare[], refler: { ad: string; gorsel: string }[] = []) {
  const edit = refler.length ? seedreamEdit(kareUc) : null;
  const kimlikler = refler.map((ref, i) => `Image ${i + 1}: ${ref.ad}`).join("; ");
  return Promise.all(sahneler.map(async (s) => ({
    ...s,
    ...await isGonder({
      endpoint: edit ?? kareUc,
      input: {
        prompt: edit ? `${s.kare_prompt} Use the individual reference images only to preserve each recurring character's shape, material and outfit. References: ${kimlikler}. Render one complete scene.` : s.kare_prompt,
        image_size: "portrait_16_9",
        ...(edit ? { image_urls: refler.map((ref) => ref.gorsel) } : {}),
      },
    }),
  })));
}

// Türün sıradaki örneğini seçer, storyboard yazar, sahne karelerini paralel yollar.
export async function uretimBaslat(tur: string, kuru: boolean, ornekId?: string): Promise<Uretim> {
  const adaylar = havuz().map(oku).filter((b) => b.gun1 && b.kayit.kategori === tur).sort((a, b) => b.oncelik - a.oncelik);
  const kullanilan = new Set(uretimler(tur).map((u) => u.ornek));
  const b = adaylar.find((x) => x.kayit.id === ornekId) ?? adaylar.find((x) => !kullanilan.has(x.kayit.id)) ?? adaylar[0];
  if (!b) throw new Error(`${tur} için örnek yok`);
  const sb: Storyboard = await storyboardYaz(b);
  const u: Uretim = {
    id: crypto.randomUUID(),
    tur,
    ornek: b.kayit.id,
    baslik: sb.baslik,
    kanca: sb.kanca,
    model: sb.model,
    rota: sb.rota,
    tahmini_usd: sb.tahmini_usd,
    uyarilar: sb.uyarilar,
    sahneler: sb.sahneler,
    karakterler: sb.karakterler?.map((ch) => ({ ...ch, on: {} })),
    asama: "kareler",
    zaman: new Date().toISOString(),
  };
  if (kuru) return kaydet({ ...u, asama: "kuru" });
  const kareUc = model(sb.rota.kare)?.veri.endpoint;
  if (!kareUc) throw new Error(`modeller/${sb.rota.kare}.md yok`);
  if (u.karakterler?.length && seedreamEdit(kareUc)) {
    const refs = karakterKareleri(tur, b.kayit.id);
    u.karakterler = await karakterPartileri(u.karakterler, async (ch) => ({
      ...ch, on: await isGonder(karakterOnGirdisi(kareUc, ch.sheet_prompt || ch.tarif, refs)),
    }));
  } else {
    u.sahneler = await sahneleriGonder(kareUc, u.sahneler);
  }
  return kaydet(u);
}

// Aynı işe eşzamanlı gelen yoklamalar sıradaki ücretli adımı bir kez başlatır.
const ilerleyenler = new Map<string, Promise<Uretim>>();

export function uretimIlerlet(u: Uretim): Promise<Uretim> {
  if (u.asama !== "kareler") return Promise.resolve(u);
  const mevcut = ilerleyenler.get(u.id);
  if (mevcut) return mevcut;
  const is = bekleyenleriYokla(u).finally(() => ilerleyenler.delete(u.id));
  ilerleyenler.set(u.id, is);
  return is;
}

async function bekleyenleriYokla(u: Uretim): Promise<Uretim> {
  const kareUc = model(u.rota.kare)?.veri.endpoint;
  if (kareUc && seedreamEdit(kareUc) && u.karakterler?.length && !u.sahneler.some((s) => s.istek || s.hata)) {
    const karakterler = await karakterPartileri(u.karakterler, async (ch) => {
      const on = await isYokla(ch.on);
      if (!on.gorsel) return { ...ch, on };
      const girdi = karakterSheetGirdisi(kareUc, ch.tarif, on.gorsel)!;
      return { ...ch, on, sheet: ch.sheet ? await isYokla(ch.sheet) : await isGonder(girdi) };
    });
    const hata = karakterler.find((ch) => ch.on.hata || ch.sheet?.hata);
    if (hata) return kaydet({ ...u, karakterler, asama: "hata", hata: `karakter ${hata.ad}: ${hata.on.hata ?? hata.sheet?.hata}` });
    const hazir = karakterler.every((ch) => ch.sheet?.gorsel);
    const sahneler = hazir ? await sahneleriGonder(kareUc, u.sahneler, karakterler.map((ch) => ({ ad: ch.ad, gorsel: ch.on.gorsel! }))) : u.sahneler;
    return kaydet({ ...u, karakterler, sahneler });
  }

  const sahneler = await Promise.all(u.sahneler.map(isYokla));
  const bitti = sahneler.every((s) => s.gorsel || s.hata);
  return kaydet({ ...u, sahneler, asama: bitti ? (sahneler.some((s) => s.gorsel) ? "bitti" : "hata") : "kareler" });
}
