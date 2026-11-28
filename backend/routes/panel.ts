import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { TRENDS_DIR } from "../config.mjs";
import { havuz, videoYolu } from "../lib/kaynak";
import { oku, TURLER, type Beyin } from "../lib/brain";
import { recete, type Adim } from "../lib/pipeline";

export type Satir = Beyin & { video: boolean; recete: Adim[] | null };
export type PanelData = { turler: readonly string[]; satirlar: Satir[] };

export function panel() {
  const satirlar = havuz().map((kayit) => {
    const b = oku(kayit);
    return { ...b, video: Boolean(videoYolu(kayit.id)), recete: recete(b) };
  }).sort((a, b) => b.oncelik - a.oncelik || b.izlenme - a.izlenme);
  return Response.json({ turler: TURLER, satirlar } satisfies PanelData);
}

export async function trends(request: Request) {
  const market = (new URL(request.url).searchParams.get("market") ?? process.env.TRENDS_MARKET ?? "TR").toUpperCase();
  if (!/^(?:GLOBAL|[A-Z]{2})$/.test(market)) return Response.json({ hata: "Pazar geçersiz." }, { status: 400 });
  try {
    const { health, topic, template, xLatest, xTopic, search, web, timeZone } = JSON.parse(
      await readFile(resolve(TRENDS_DIR, market + ".json"), "utf8"),
    );
    return Response.json({ market, timeZone, health, topic, template, xLatest, xTopic, search, web });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return Response.json(null, { status: 404 });
    throw error;
  }
}
