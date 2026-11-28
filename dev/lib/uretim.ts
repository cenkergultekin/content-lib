// Üretim: "üret" beyin MD mimarisinden storyboard çıkarır, her sahnenin karesini fal'a yollar. Klip aşaması storyboard onayından sonra gelecek.
// İş kaydı creative/uretim/uretimler.jsonl (git dışı). fal kuyruğu REST: POST queue.fal.run/<model>.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { CREATIVE, havuz } from "./kaynak";
import { oku } from "./brain";
import { storyboardYaz, type Storyboard, type Sahne } from "./pipeline";
import { model } from "./beyinler";
import { type Grup, type Talep } from "./akis";
import { anahtar } from "./env";

type Istek = { status_url: string; response_url: string };
export type Kare = Sahne & { istek?: Istek; gorsel?: string; hata?: string };
export type Uretim = {
  id: string;
  tur: string;
  grup?: Grup;
  talep?: string;
  ornek: string;
  baslik: string;
  kanca: string;
  model: string;
  rota: Storyboard["rota"];
  tahmini_usd: number;
  uyarilar: string[];
  sahneler: Kare[];
  asama: "kareler" | "bitti" | "hata" | "kuru";
  hata?: string;
  zaman: string;
};

const DOSYA = path.join(CREATIVE, "uretim", "uretimler.jsonl");

export function uretimler(tur?: string, grup?: Grup): Uretim[] {
  if (!existsSync(DOSYA)) return [];
  const l = readFileSync(DOSYA, "utf-8")
    .split("\n")
    .filter(Boolean)
    .map((s) => JSON.parse(s) as Uretim)
    .filter((u) => Array.isArray(u.sahneler));
  return l.filter((u) => (!tur || u.tur === tur) && (!grup || (u.grup ?? "genel") === grup)).reverse();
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

const falGetir = async (url: string) => (await fetch(url, { headers: yetki() })).json();

// Türün sıradaki örneğini seçer, storyboard yazar, sahne karelerini paralel yollar.
export async function uretimBaslat(tur: string, kuru: boolean, ornekId?: string, grup: Grup = "genel", talep?: Talep): Promise<Uretim> {
  const adaylar = havuz().map(oku).filter((b) => b.gun1 && b.kayit.kategori === tur).sort((a, b) => b.oncelik - a.oncelik);
  const kullanilan = new Set(uretimler(tur, grup).map((u) => u.ornek));
  const b = adaylar.find((x) => x.kayit.id === ornekId) ?? adaylar.find((x) => !kullanilan.has(x.kayit.id)) ?? adaylar[0];
  if (!b || (talep && b.kayit.id !== talep.konu.id)) throw new Error(`${tur} için örnek yok`);
  const sb: Storyboard = await storyboardYaz(b, talep);
  const u: Uretim = {
    id: crypto.randomUUID(),
    tur,
    grup,
    ...(talep && { talep: talep.id }),
    ornek: b.kayit.id,
    baslik: sb.baslik,
    kanca: sb.kanca,
    model: sb.model,
    rota: sb.rota,
    tahmini_usd: sb.tahmini_usd,
    uyarilar: sb.uyarilar,
    sahneler: sb.sahneler,
    asama: "kareler",
    zaman: new Date().toISOString(),
  };
  if (kuru) return kaydet({ ...u, asama: "kuru" });
  const kareUc = model(sb.rota.kare)?.veri.endpoint;
  if (!kareUc) throw new Error(`modeller/${sb.rota.kare}.md yok`);
  u.sahneler = await Promise.all(
    sb.sahneler.map(async (s) => {
      try {
        return { ...s, istek: await falGonder(kareUc, { prompt: s.kare_prompt, image_size: "portrait_16_9" }) };
      } catch (e) {
        return { ...s, hata: (e as Error).message };
      }
    }),
  );
  return kaydet(u);
}

// Bekleyen kareleri yoklar; hepsi gelince iş biter.
export async function uretimIlerlet(u: Uretim): Promise<Uretim> {
  if (u.asama !== "kareler") return u;
  const sahneler = await Promise.all(
    u.sahneler.map(async (s) => {
      if (s.gorsel || s.hata || !s.istek) return s;
      try {
        const d = await falGetir(s.istek.status_url);
        if (d.status !== "COMPLETED") return s;
        const sonuc = await falGetir(s.istek.response_url);
        const gorsel = sonuc.images?.[0]?.url;
        return gorsel ? { ...s, gorsel } : { ...s, hata: "kare dönmedi" };
      } catch (e) {
        return { ...s, hata: (e as Error).message };
      }
    }),
  );
  const bitti = sahneler.every((s) => s.gorsel || s.hata);
  return kaydet({ ...u, sahneler, asama: bitti ? (sahneler.some((s) => s.gorsel) ? "bitti" : "hata") : "kareler" });
}
