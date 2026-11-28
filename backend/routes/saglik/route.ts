// Hangi anahtarlar yüklü (değerler değil, yalnız var/yok).
import { anahtar } from "../../lib/env";

export async function GET() {
  return Response.json({
    fal: Boolean(anahtar("FAL_KEY")),
    anthropic: Boolean(anahtar("ANTHROPIC_API_KEY")),
    vidiq: Boolean(anahtar("VIDIQ_KEY")),
    scrapecreators: Boolean(anahtar("SC_KEY")),
    apify: Boolean(process.env.APIFY_TOKEN),
    x: Boolean(process.env.X_BEARER_TOKEN),
  });
}
