// Storyboard katmanı: beyin MD mimarisinden (tür + rota modelleri + kurallar) sahne sahne storyboard.
// Her sahnenin kare prompt'u kare modelinin, klip prompt'u klip modelinin yapısında yazılır.
import type { Beyin } from "./brain";
import { beyinYaz } from "./beyin";
import { coz, baglam, denetle, tur as turMd, type Cozum } from "./beyinler";
import { yaz, jsonAl, LLM } from "./llm";

export type Adim = { ad: string; model: string; girdi: string };

export type Sahne = {
  sure: number;
  ne_olur: string;
  kamera: string;
  ses: string;
  capa: string;
  ekran_yazisi?: string;
  kare_prompt: string;
  klip_prompt: string;
};
export type Karakter = { ad: string; tarif: string; sheet_prompt: string };
export type Storyboard = {
  baslik: string;
  karakterler?: Karakter[];
  kanca: string;
  sahneler: Sahne[];
  model: string;
  rota: { kare: string; klip: string; ses?: string };
  tahmini_usd: number;
  uyarilar: string[];
};

// Arayüzde gösterilen reçete: türün rotası.
export function recete(b: Beyin): Adim[] | null {
  if (!b.gun1) return null;
  const t = turMd(b.kayit.kategori);
  if (!t) return null;
  const r = t.veri.rota;
  const kanca = b.kayit.hook_0_3s?.visual ?? b.kayit.concept;
  return [
    { ad: "storyboard", model: LLM.model, girdi: b.kayit.concept },
    { ad: "sahne kareleri", model: r.kare, girdi: kanca },
    { ad: "klip", model: r.klip, girdi: kanca },
    ...(r.ses ? [{ ad: "ses", model: r.ses, girdi: b.kayit.hook_0_3s?.audio ?? "" }] : []),
  ];
}

// Fiyat metninden saniye başı ilk sayıyı alır (ör. "0.05 $/sn sesli"); bilinmiyorsa 0.
function saniyeFiyati(fiyat: string) {
  const m = fiyat.match(/([\d.]+)\s*\$\/sn/);
  return m ? Number(m[1]) : 0;
}
function gorselFiyati(fiyat: string) {
  const m = fiyat.match(/([\d.]+)\s*\$\/görsel/);
  return m ? Number(m[1]) : 0;
}

export function sistemPromptu(c: Cozum) {
  const h3 = c.klip.veri.prompt_yapisi === "h3-uc-alan";
  const referans = c.klip.veri.girdi === "referans";
  return `Kısa dikey video yönetmenisin. Aşağıdaki tür beynine, model MD'lerine ve kurallara harfiyen uyarak bu formatın yeni ve özgün bir varyasyonu için storyboard yaz.

${baglam(c)}

# Çıktı
4-6 sahne, toplam 8-15 sn. Kare modeli: ${c.kare.ad}. Klip modeli: ${c.klip.ad}.
- kare_prompt: İngilizce, kare modelinin "Prompt yapısı" bölümündeki şablonda; sahnenin sabit durumu; yazı yok.
- klip_prompt: İngilizce, klip modelinin "Prompt yapısı" bölümündeki şablonda${h3 ? ` (üç alan, satır başlarında${referans ? ", preamble yok; karakterler karakterler dizisindeki sırayla Image 1, Image 2 diye anılır ve her sahnede mutlak tarifleriyle yeniden yazılır" : ", i2v preamble ile"})` : ""}; tek kesintisiz hareket.${referans ? `
- karakterler: 1-3 karakter; her biri için ad, kısa Türkçe tarif ve sheet_prompt (kare modelinin yapısında İngilizce karakter sayfası: aynı karakterin önden, yandan ve arkadan tam boy görünüşü, düz nötr zemin, yazı yok).` : ""}
- capa: sonraki sahneye taşınan süreklilik çapası, mutlak sözlerle.
- ekran_yazisi: kompozite gidecek yazı ya da sayaç (zaman damgasıyla) ya da boş.
- sure: klip modelinin süre kuralına uyan sayı.
Türkçe alanlar kısa. Yalnız JSON:
{"baslik": "...", "kanca": "ilk 3 saniyede ne olur",${referans ? ' "karakterler": [{"ad": "...", "tarif": "...", "sheet_prompt": "..."}],' : ""} "sahneler": [{"sure": 4, "ne_olur": "...", "kamera": "...", "ses": "...", "capa": "...", "ekran_yazisi": "", "kare_prompt": "...", "klip_prompt": "..."}]}`;
}

export async function storyboardYaz(b: Beyin, ezme: Parameters<typeof coz>[1] = {}): Promise<Storyboard> {
  const turAd = b.kayit.kategori;
  if (!/^#+ Neden izleniyor/m.test(turMd(turAd)?.govde ?? "")) await beyinYaz(turAd);
  const c = coz(turAd, ezme);
  const cevap = await yaz(
    sistemPromptu(c),
    `# Viral örnek\n${JSON.stringify({ izlenme: b.kayit.views, konsept: b.kayit.concept, kanca: b.kayit.hook_0_3s, format: b.kayit.format, tempo: b.kayit.execution })}`,
    12000,
  );
  const sb = jsonAl<{ baslik: string; kanca: string; karakterler?: Karakter[]; sahneler: Sahne[] }>(cevap, "{", "}");
  const saniye = sb.sahneler.reduce((a, s) => a + Number(s.sure || 0), 0);
  const tahmini =
    sb.sahneler.length * gorselFiyati(c.kare.veri.fiyat) +
    saniye * saniyeFiyati(c.klip.veri.fiyat) +
    (c.ses && c.ses.veri.gorev === "ses" ? saniye * saniyeFiyati(c.ses.veri.fiyat) : 0);
  return {
    ...sb,
    model: LLM.model,
    rota: { kare: c.kare.ad, klip: c.klip.ad, ses: c.ses?.ad },
    tahmini_usd: Math.round(tahmini * 100) / 100,
    uyarilar: denetle(sb.sahneler, c),
  };
}
