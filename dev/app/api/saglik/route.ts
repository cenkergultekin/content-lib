// Hangi anahtarlar yüklü (değerler değil, yalnız var/yok).
import { anahtar } from "@/lib/env";

export async function GET() {
  return Response.json({
    cwd: process.cwd(),
    fal: Boolean(anahtar("FAL_KEY")),
    anthropic: Boolean(anahtar("ANTHROPIC_API_KEY")),
    vidiq: Boolean(anahtar("VIDIQ_KEY")),
    scrapecreators: Boolean(anahtar("SC_KEY")),
  });
}
