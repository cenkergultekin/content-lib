// ScrapeCreators istemcisi. Anahtar dev/.env içinde SC_KEY.
// node --env-file=.env sc.mjs /v1/tiktok/search/top query=kedi publish_time=yesterday
// node --env-file=.env sc.mjs bakiye
import { writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";

const KOK = "https://api.scrapecreators.com";
const key = process.env.SC_KEY;
if (!key) throw new Error("SC_KEY yok, dev/.env dosyasına bak");

export async function sc(path, params = {}) {
  const url = new URL(path, KOK);
  for (const [k, v] of Object.entries(params)) if (v != null) url.searchParams.set(k, v);
  const t = Date.now();
  const res = await fetch(url, { headers: { "x-api-key": key } });
  const ms = Date.now() - t;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${path}: ${JSON.stringify(body).slice(0, 300)}`);
  return { body, ms };
}

// Yanıttaki en uzun dizi = sonuç listesi (platformdan platforma alan adı değişiyor).
export function ogeler(body) {
  let en = [];
  const gez = (o, d = 0) => {
    if (!o || typeof o !== "object" || d > 3) return;
    for (const v of Object.values(o)) {
      if (Array.isArray(v) && v.length > en.length) en = v;
      else gez(v, d + 1);
    }
  };
  gez(body);
  return en;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [yol, ...rest] = process.argv.slice(2);
  if (!yol) throw new Error("kullanım: sc.mjs <yol|bakiye> anahtar=değer ...");
  if (yol === "bakiye") {
    const { body } = await sc("/v1/credit-balance");
    console.log(body);
  } else {
    const params = Object.fromEntries(rest.map((a) => a.split(/=(.*)/s).slice(0, 2)));
    const { body, ms } = await sc(yol, params);
    mkdirSync(new URL("./veri/", import.meta.url), { recursive: true });
    const ad = `veri/${yol.split("/").filter(Boolean).join("_")}-${Date.now()}.json`;
    writeFileSync(new URL(`./${ad}`, import.meta.url), JSON.stringify(body, null, 2));
    console.log(`${ogeler(body).length} öğe  ${ms} ms  ${ad}${body.credits_remaining != null ? `  kalan kredi ${body.credits_remaining}` : ""}`);
  }
}
