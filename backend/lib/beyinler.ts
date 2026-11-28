// Beyin MD mimarisi: backend/beyin/{turler,modeller,kurallar}. Bir tür için rota ve kurallar çözülür.
// Kuralların ve modellerin anlamı MD'lerde; burada yalnız okuma, çözme ve denetim var.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { BACKEND_ROOT } from "../config.mjs";

export const BEYIN = path.join(BACKEND_ROOT, "beyin");

export type Md<T> = { ad: string; veri: T; govde: string };
export type TurVeri = {
  ad: string;
  rota: { kare: string; klip: string; yedek_klip?: string; ses?: string };
  kurallar: string[];
  durum: string;
};
export type ModelVeri = {
  ad: string;
  endpoint: string;
  taslak?: string;
  gorev: "kare" | "klip" | "ses";
  girdi: string;
  fiyat: string;
  sure: string;
  ses: string;
  negative_prompt: string;
  prompt_yapisi: string;
  durum: string;
};
export type KuralVeri = { ad: string; uygulanir: "tumu" | string[]; asama: string[] };

function oku<T>(klasor: string, ad: string): Md<T> | null {
  const yol = path.join(BEYIN, klasor, `${ad.replace(/[^\w-]/g, "")}.md`);
  if (!existsSync(yol)) return null;
  const m = matter(readFileSync(yol, "utf-8"));
  return { ad, veri: m.data as T, govde: m.content.trim() };
}

const hepsi = <T,>(klasor: string) =>
  readdirSync(path.join(BEYIN, klasor))
    .filter((f) => f.endsWith(".md"))
    .map((f) => oku<T>(klasor, f.slice(0, -3))!)
    .filter(Boolean);

export const tur = (ad: string) => oku<TurVeri>("turler", ad);
export const model = (ad: string) => oku<ModelVeri>("modeller", ad);
export const modeller = () => hepsi<ModelVeri>("modeller");
export const kurallar = () => hepsi<KuralVeri>("kurallar");

export type Cozum = {
  tur: Md<TurVeri>;
  kare: Md<ModelVeri>;
  klip: Md<ModelVeri>;
  ses: Md<ModelVeri> | null;
  kurallar: Md<KuralVeri>[];
};

// Tür -> rota modelleri + uygulanacak kurallar (türün listesi ve "tumu" olanlar).
// ezme: A/B denemesinde türün rotası yerine verilen model MD'leri kullanılır.
export function coz(turAd: string, ezme: Partial<TurVeri["rota"]> = {}): Cozum {
  const t = tur(turAd);
  if (!t) throw new Error(`turler/${turAd}.md yok`);
  const kare = model(ezme.kare ?? t.veri.rota.kare);
  const klip = model(ezme.klip ?? t.veri.rota.klip);
  if (!kare || !klip) throw new Error(`${turAd} rotasındaki model MD'si eksik`);
  const sesAd = ezme.ses ?? t.veri.rota.ses;
  const ses = sesAd ? model(sesAd) : null;
  const istenen = new Set(t.veri.kurallar ?? []);
  const k = kurallar().filter(
    (r) => istenen.has(r.ad) || r.veri.uygulanir === "tumu" || (Array.isArray(r.veri.uygulanir) && r.veri.uygulanir.includes(turAd)),
  );
  return { tur: t, kare, klip, ses, kurallar: k };
}

// Storyboard'a giden bağlam: tür beyni, iki modelin prompt yapısı, kurallar.
export function baglam(c: Cozum) {
  const bolum = (md: Md<ModelVeri>) =>
    `## ${md.veri.gorev}: ${md.ad} (\`${md.veri.endpoint}\`)\nfiyat ${md.veri.fiyat}; süre ${md.veri.sure}; ses ${md.veri.ses}; negative_prompt ${md.veri.negative_prompt}\n\n${md.govde.replace(/<!-- ayar -->[\s\S]*?<!-- \/ayar -->/, "")}`;
  return [
    `# Tür beyni\n${c.tur.govde}`,
    `# Modeller\n${bolum(c.kare)}\n\n${bolum(c.klip)}${c.ses ? `\n\n${bolum(c.ses)}` : ""}`,
    `# Kurallar\n${c.kurallar.map((r) => r.govde).join("\n\n")}`,
  ].join("\n\n");
}

// Denetim: kural MD'lerindeki ölçülebilir maddeler. Uyarı döner, üretimi durdurmaz.
const GECIS = /\b(becomes?|turns? into|transforms?|transforming|morph(s|ing)?|shifts? to|resolves? into|dönüşür|haline gelir)\b/i;
export function denetle(sahneler: { kare_prompt: string; klip_prompt: string; sure: number }[], c: Cozum) {
  const uyari: string[] = [];
  sahneler.forEach((s, i) => {
    const n = i + 1;
    if (GECIS.test(s.kare_prompt) || GECIS.test(s.klip_prompt)) uyari.push(`sahne ${n}: geçiş fiili (tek durum, tek hareket kuralı)`);
    // Kıyafet baskısı ("fal" logosu, "gpu poor." şapka) karakterin parçası, yazı sayılmaz.
    const kare = s.kare_prompt.replace(/["“](fal|gpu poor\.?)["”]/gi, "");
    if (/\b(text|caption|counter|title)\b.*\b(reads|says|shows)\b|["“].*["”]/i.test(kare)) uyari.push(`sahne ${n}: karede yazı var (kompozit kuralı)`);
    if (c.klip.veri.prompt_yapisi === "h3-uc-alan") {
      const basliklar = s.klip_prompt.match(/^(integrated_multimodal_description|overall_soundscape|non_diegetic_music):/gm) ?? [];
      if (basliklar.length !== 3) uyari.push(`sahne ${n}: H3 üç alan sözleşmesi bozuk`);
      if (/\bmedium (amplitude|speed)\b/i.test(s.klip_prompt)) uyari.push(`sahne ${n}: H3'te medium niteleyici yasak`);
    }
    if (c.klip.ad === "veo-3-1-lite" && ![4, 6, 8].includes(s.sure)) uyari.push(`sahne ${n}: Veo süresi 4/6/8 sn olmalı (${s.sure})`);
  });
  return uyari;
}
