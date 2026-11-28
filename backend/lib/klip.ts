// Prompt paketinden medya: karakter görseli (seedream) ve tek klip çağrısı (H3 ya da Omni reference). Kurgu lib/kurgu.ts.
// Model seçimi tür MD'sinin rotasından gelir; burada yalnız uç başına girdi biçimi var.
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { anahtar } from "./env";

const h = () => ({ Authorization: `Key ${anahtar("FAL_KEY")}`, "Content-Type": "application/json" });

export async function calis(ep: string, input: object): Promise<any> {
  const q = await fetch(`https://queue.fal.run/${ep}`, { method: "POST", headers: h(), body: JSON.stringify(input) }).then((r) => r.json());
  if (!q.status_url) throw new Error(JSON.stringify(q).slice(0, 400));
  for (;;) {
    await new Promise((r) => setTimeout(r, 3000));
    const s = await fetch(q.status_url, { headers: h() }).then((r) => r.json());
    if (s.status === "COMPLETED") break;
    if (s.status === "FAILED" || s.error) throw new Error(JSON.stringify(s).slice(0, 400));
  }
  return fetch(q.response_url, { headers: h() }).then((r) => r.json());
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
