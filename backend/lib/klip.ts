// Prompt paketinden medya: karakter görseli (seedream) ve tek klip çağrısı (H3 ya da Omni reference). Kurgu lib/kurgu.ts.
// Model seçimi tür MD'sinin rotasından gelir; burada yalnız uç başına girdi biçimi var.
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { anahtar } from "./env";

const h = () => ({ Authorization: `Key ${anahtar("FAL_KEY")}`, "Content-Type": "application/json" });

export const FLUX_VIDEO = "blackforestlabs/flux-3-max/image-to-video";
export const OMNI_VIDEO = "google/gemini-omni-flash/v1.2/reference-to-video";
export const H3_MAX_VIDEO = "minimax/h3-max/reference-to-video";

export function fallbackEndpoint(endpoint: string, duration: number) {
  if (endpoint === OMNI_VIDEO && duration >= 5) return FLUX_VIDEO;
  if (endpoint === FLUX_VIDEO && duration <= 15) return OMNI_VIDEO;
  if (endpoint.startsWith("minimax/h3/")) return H3_MAX_VIDEO;
}

export class ModelUnavailable extends Error {}

export async function calis(ep: string, input: object): Promise<any> {
  const r = await fetch(`https://queue.fal.run/${ep}`, { method: "POST", headers: h(), body: JSON.stringify(input), signal: AbortSignal.timeout(60_000) });
  if ([429, 502, 503, 504].includes(r.status)) throw new ModelUnavailable(`Model kullanılamıyor (HTTP ${r.status}).`);
  if (!r.ok) throw new Error(`Üretim isteği reddedildi (HTTP ${r.status}): ${(await r.text()).slice(0, 300)}`);
  const q = await r.json();
  if (!q.status_url) throw new Error("Üretim kuyruğu kimliği dönmedi.");
  const deadline = Date.now() + 20 * 60_000;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    const status = await fetch(q.status_url, { headers: h(), signal: AbortSignal.timeout(30_000) });
    if ([429, 502, 503, 504].includes(status.status)) continue;
    if (!status.ok) throw new Error(`Üretim durumu okunamadı (HTTP ${status.status}).`);
    const s = await status.json();
    if (s.status === "COMPLETED") {
      const result = await fetch(q.response_url, { headers: h(), signal: AbortSignal.timeout(60_000) });
      if (!result.ok) throw new Error(`Kuyruktaki üretim tamamlanamadı (HTTP ${result.status}): ${(await result.text()).slice(0, 300)}`);
      return result.json();
    }
    if (s.status === "FAILED" || s.error) {
      if (["service_unavailable", "rate_limit_exceeded", "model_unavailable"].includes(s.error?.type ?? s.error?.code)) {
        throw new ModelUnavailable("Model kuyruğu bu isteği çalıştıramadı.");
      }
      throw new Error(`Sağlayıcı üretimi tamamlayamadı: ${JSON.stringify(s.error ?? s).slice(0, 300)}`);
    }
  }
  throw new Error("Üretim kuyruğunun zaman sınırı aşıldı.");
}

export function fluxGirdisi(prompt: string, frame: string, seconds: number) {
  return { prompt, image_url: frame, duration: Math.max(5, Math.ceil(seconds)), aspect_ratio: "9:16", resolution: "720p", generate_audio: false };
}

export async function indir(url: string, dosya: string) {
  const yanit = await fetch(url);
  if (!yanit.ok) throw new Error(`medya indirilemedi (HTTP ${yanit.status})`);
  writeFileSync(dosya, Buffer.from(await yanit.arrayBuffer()));
  return dosya;
}

// Yerel görseli referans için küçük jpeg data URI'ye çevirir.
export function refUri(dosya: string) {
  const jpg = execFileSync("ffmpeg", ["-v", "error", "-i", dosya, "-vf", "scale='min(1280,iw)':-2", "-f", "image2", "-c:v", "mjpeg", "-q:v", "3", "pipe:1"]);
  return `data:image/jpeg;base64,${jpg.toString("base64")}`;
}

// Uç başına klip girdisi. Süre tamsayı; H3 768P (varsayılan 2K pahalı), prompt genişletme kapalı.
export function klipGirdisi(endpoint: string, prompt: string, refler: string[], sn: number) {
  const duration = Math.round(sn);
  if (endpoint.startsWith("minimax/h3")) return { prompt, reference_image_urls: refler.slice(0, 9), duration, resolution: "768P", aspect_ratio: "9:16", prompt_expansion_mode: "disabled" };
  if (endpoint.startsWith("google/gemini-omni-flash")) return { prompt, image_urls: refler.slice(0, 10), duration, resolution: "720p", aspect_ratio: "9:16" };
  throw new Error(`${endpoint} için klip girdisi tanımlı değil (yalnız H3 ve Omni reference)`);
}

// Bugünün uç başına faturası (fal kullanım API'si); önce/sonra farkı gerçek maliyettir.
export async function kullanim(): Promise<Record<string, number>> {
  const gun = new Date().toISOString().slice(0, 10);
  const r = await fetch(`https://api.fal.ai/v1/models/usage?start=${gun}T00:00:00Z&expand=time_series&timeframe=day`, { headers: h() }).then((r) => r.json());
  return Object.fromEntries((r.time_series?.[0]?.results ?? []).map((x: { endpoint_id: string; cost_total: number }) => [x.endpoint_id, x.cost_total]));
}

// Image calls: Seedream first; if it is flagged or fails, the same request goes to GPT Image 2.6 Sunburst (Cenker, 2026-11-29).
export const GORSEL_YEDEK = { edit: "openai/gpt-image-2.6/sunburst/edit", t2i: "openai/gpt-image-2.6/sunburst/text-to-image" };
export async function gorselCalis(ep: string, input: { prompt: string; image_urls?: string[]; image_size?: string; [k: string]: unknown }): Promise<any> {
  try { return await calis(ep, input); }
  catch (e) {
    if (e instanceof ModelUnavailable === false && !/content_policy|HTTP 4\d\d|HTTP 5\d\d|tamamlanamadı/i.test((e as Error).message)) throw e;
    const yedek = input.image_urls?.length ? GORSEL_YEDEK.edit : GORSEL_YEDEK.t2i;
    console.log(`görsel: ${ep} → ${yedek} (${(e as Error).message.slice(0, 120)})`);
    return calis(yedek, { prompt: input.prompt, ...(input.image_urls?.length ? { image_urls: input.image_urls } : {}),
      image_size: input.image_size ?? "portrait_4_3", quality: "medium", output_format: "png" });
  }
}

// Character pictures (front and turnaround sheet): GPT Image 2.6 Sunburst first (faster and cheaper, Cenker 2026-11-29), Seedream 5.5 if it fails.
export async function karakterCalis(seedreamEp: string, input: { prompt: string; image_urls?: string[]; image_size?: string; [k: string]: unknown }): Promise<any> {
  const ep = input.image_urls?.length ? GORSEL_YEDEK.edit : GORSEL_YEDEK.t2i;
  try {
    return await calis(ep, { prompt: input.prompt, ...(input.image_urls?.length ? { image_urls: input.image_urls } : {}),
      image_size: input.image_size ?? "portrait_4_3", quality: "medium", output_format: "png" });
  } catch (e) {
    console.log(`karakter: ${ep} → ${seedreamEp} (${(e as Error).message.slice(0, 120)})`);
    return calis(seedreamEp, input);
  }
}
