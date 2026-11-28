// Senaryo katmanının girdisi: viral videonun kendisinden hikaye, kesme ve ilerleme kalıbı çıkarılır.
// Kesme noktaları ffmpeg ile (bedava), çekim kareleri ve üstlerindeki yazı Sonnet'e görsel olarak verilir.
// Çıktı beyin/analiz/<id>.json; türün kalıbı bunların birleşiminden tür MD'sine yazılır.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Kayit } from "./kaynak";
import { videoYolu } from "./kaynak";
import { BEYIN } from "./beyinler";
import { yaz, yazDetay, jsonAl, type ModelUsage, type Parca } from "./llm";

const ANALIZ = path.join(BEYIN, "analiz");
const ESIK = 0.3; // ffmpeg sahne değişimi eşiği
const EN_COK_KARE = 24;

export type Cekim = { bas: number; son: number };

export function sure(video: string) {
  return Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video]).toString().trim());
}

// Kesme noktaları: sahne değişim skoru eşiği geçen karelerin zamanı.
export function cekimler(video: string): Cekim[] {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-i", video, "-vf", `select='gt(scene,${ESIK})',showinfo`, "-an", "-f", "null", "-"], { encoding: "utf-8" });
  return kesmeleriAyikla(r.stderr ?? "", sure(video));
}

function kesmeleriAyikla(log: string, toplam: number): Cekim[] {
  const zamanlar = [...log.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1])).filter((t) => t > 0.2 && t < toplam - 0.2);
  const sinirlar = [0, ...zamanlar.filter((t, i, a) => i === 0 || t - a[i - 1] > 0.25), toplam];
  return sinirlar.slice(0, -1).map((b, i) => ({ bas: +b.toFixed(2), son: +sinirlar[i + 1].toFixed(2) }));
}

// Örnek kareler: çok çekimde çekim ortaları, az çekimde (tek plan simülasyon gibi) zamana eşit aralık. Her kare hangi çekimde olduğunu taşır.
function kareler(video: string, l: Cekim[]) {
  const toplam = l.at(-1)!.son;
  const zamanlar =
    l.length >= 12
      ? (l.length <= EN_COK_KARE ? l : Array.from({ length: EN_COK_KARE }, (_, k) => l[Math.round((k * (l.length - 1)) / (EN_COK_KARE - 1))])).map((c) => (c.bas + c.son) / 2)
      : Array.from({ length: 16 }, (_, k) => ((k + 0.5) * toplam) / 16);
  return zamanlar.map((t) => {
    const i = Math.max(0, l.findIndex((c) => t >= c.bas && t < c.son));
    const jpg = execFileSync("ffmpeg", ["-v", "error", "-ss", t.toFixed(2), "-i", video, "-frames:v", "1", "-vf", "scale=-2:448", "-f", "image2", "-c:v", "mjpeg", "-q:v", "5", "pipe:1"]);
    return { i, t: +t.toFixed(2), url: `data:image/jpeg;base64,${jpg.toString("base64")}` };
  });
}

export type Analiz = {
  id: string;
  tur: string;
  izlenme: string;
  sure: number;
  cekim_sayisi: number;
  ort_cekim_sn: number;
  anlatim: { araclar: string[]; dil?: string; ozet: string };
  hikaye: { oncul: string; istek?: string; ihtiyac?: string; donus?: string; vuruslar: { ad: string; bas: number; son: number; ne_olur: string }[] };
  ilerleme: { tip: string; aciklama: string; basamaklar?: string[] };
  kesmeler: { zaman: number; tur: string; neden: string }[];
  ekran_yazisi: string[];
  tekrar_eden_kalip: string;
  performans?: { hareket: string; tepki: string; komedi: string; altyazi_ve_konusma: string };
};

const SISTEM = `Kısa dikey viral video çözümleyicisisin. Sana videonun çekim zaman çizelgesi (ffmpeg kesme tespiti) ve her çekimin orta karesi verilir.
Görüntüde gördüğüne ve karedeki yazıya dayan; görmediğini uydurma, emin değilsen "belirsiz" yaz.
Çıkar:
- anlatim: hikayeyi ne taşıyor (altyazi, seslendirme, diyalog, ekran_yazisi, sayac, muzik, yok) ve tek cümle özet.
- hikaye: öncül, istek, ihtiyaç, dönüş (varsa) ve vuruşlar. Vuruş adları: kanca, kurulum, baski, donus, tirmanma, odul, kapanis, devam_edecek, basamak. Her vuruşun saniye aralığı.
- ilerleme: tip (anlati, tirmanma, dongu, karsilastirma, liste, gosteri) ve nasıl ilerlediği; tırmanma ise basamaklar.
- kesmeler: önemli kesmeler ve türü (sert, eslesme, ziplama, tepki, acilim, zaman_atlama, ayni_kadraj_yeni_durum, hizlanan_montaj) ve neden kesildiği.
- ekran_yazisi: okunan yazı örnekleri (en çok 8).
- performans: karakterin hareket ve jesti, yüz tepkisinin zamanı, komik ölçek/malzeme kuralı, karede okunabilen replik ritmi. Ses verilmediği için duyulan replik iddiası kurma.
- tekrar_eden_kalip: bu videoyu bu türde yeniden üretmek için kopyalanması gereken yapı, tek paragraf.
Türkçe yaz. Yalnız JSON:
{"anlatim": {"araclar": [], "dil": "", "ozet": ""}, "hikaye": {"oncul": "", "istek": "", "ihtiyac": "", "donus": "", "vuruslar": [{"ad": "", "bas": 0, "son": 0, "ne_olur": ""}]}, "ilerleme": {"tip": "", "aciklama": "", "basamaklar": []}, "kesmeler": [{"zaman": 0, "tur": "", "neden": ""}], "ekran_yazisi": [], "performans": {"hareket":"","tepki":"","komedi":"","altyazi_ve_konusma":""}, "tekrar_eden_kalip": ""}`;

export async function cozumle(k: Kayit, yeniden = false, onUsage?: (result: ModelUsage) => void): Promise<Analiz> {
  mkdirSync(ANALIZ, { recursive: true });
  const hedef = path.join(ANALIZ, `${k.id}.json`);
  if (!yeniden && existsSync(hedef)) return JSON.parse(readFileSync(hedef, "utf-8"));
  const video = videoYolu(k.id);
  if (!video) throw new Error(`${k.id} videosu yerelde yok`);
  const l = cekimler(video);
  const toplam = l.at(-1)!.son;
  const kare = kareler(video, l);
  const parcalar: Parca[] = [
    {
      type: "text",
      text: `Tür: ${k.kategori}. İzlenme ${k.views}. Süre ${toplam.toFixed(1)} sn, ${l.length} çekim.\nvidIQ konsepti: ${k.concept}\nÇekim çizelgesi (sn): ${l.map((c, i) => `${i + 1}:${c.bas}-${c.son}`).join(" ")}`,
    },
    ...kare.flatMap((x): Parca[] => [
      { type: "text", text: `Çekim ${x.i + 1} (${l[x.i].bas}-${l[x.i].son} sn), kare t=${x.t}` },
      { type: "image_url", image_url: { url: x.url } },
    ]),
  ];
  const result = await yazDetay(SISTEM, parcalar, { maxTokens: 6000 });
  onUsage?.({ model: result.model, usage: result.kullanim });
  const j = jsonAl<Omit<Analiz, "id" | "tur" | "izlenme" | "sure" | "cekim_sayisi" | "ort_cekim_sn">>(result.metin, "{", "}");
  const a: Analiz = { id: k.id, tur: k.kategori, izlenme: k.views, sure: +toplam.toFixed(1), cekim_sayisi: l.length, ort_cekim_sn: +(toplam / l.length).toFixed(2), ...j };
  writeFileSync(hedef, JSON.stringify(a, null, 1));
  return a;
}

export function analizler(tur: string): Analiz[] {
  if (!existsSync(ANALIZ)) return [];
  return readdirSync(ANALIZ)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(path.join(ANALIZ, f), "utf-8")) as Analiz)
    .filter((a) => a.tur === tur);
}

// Türün çözümlemelerinden "## Senaryo kalıbı" bölümü; tür MD'sinde varsa yerine yazılır, frontmatter korunur.
export async function kalipYaz(tur: string) {
  const l = analizler(tur);
  if (!l.length) throw new Error(`${tur} için çözümleme yok`);
  const kalip = await yaz(
    `Viral kısa video senaristisin. Bir türün birkaç viral örneğinin çözümlemesinden o türün senaryo kalıbını çıkar. Markdown, Türkçe, kısa; başlık "## Senaryo kalıbı" ile başla.
Alt başlıklar: "### Süre ve tempo" (toplam süre aralığı, çekim sayısı, ortalama çekim süresi, hızlanma), "### Vuruşlar" (sırayla vuruş, süre oranı, ne olur), "### İlerleme" (tip ve basamak mantığı), "### Kesme dili" (hangi kesme nerede ve neden), "### Anlatım" (altyazı, seslendirme, sayaç; kelime yoğunluğu), "### Kopyalanacak çekirdek" (tek paragraf), "### Kaçın".
Yalnız çözümlemelerde görülene dayan; örnekler arasında çelişki varsa söyle.`,
    JSON.stringify(l, null, 1),
    5000,
  );
  const dosya = path.join(BEYIN, "turler", `${tur}.md`);
  const m = matter(readFileSync(dosya, "utf-8"));
  const govde = m.content.replace(/\n## Senaryo kalıbı[\s\S]*?(?=\n## (?!#)|$)/, "").trimEnd();
  writeFileSync(dosya, matter.stringify(`${govde}\n\n${kalip.trim()}\n`, { ...m.data, kalip_kaynak: l.map((a) => a.id) }));
  return kalip;
}

export function kalipOku(tur: string) {
  const dosya = path.join(BEYIN, "turler", `${tur}.md`);
  if (!existsSync(dosya)) return null;
  return matter(readFileSync(dosya, "utf-8")).content.match(/## Senaryo kalıbı[\s\S]*?(?=\n## (?!#)|$)/)?.[0] ?? null;
}
