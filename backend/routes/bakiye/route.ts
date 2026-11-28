// fal kredi bakiyesi: canlı bakiye ve barın başlangıcı (FAL_BASLANGIC, varsayılan 123.78 $).
import { anahtar } from "../../lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const baslangic = Number(process.env.FAL_BASLANGIC || 123.78);
  const r = await fetch("https://api.fal.ai/v1/account/billing?expand=credits", {
    headers: { Authorization: `Key ${anahtar("FAL_KEY")}` },
    cache: "no-store",
  });
  if (!r.ok) return Response.json({ hata: `fal ${r.status}`, baslangic }, { status: 502 });
  const c = (await r.json()).credits ?? {};
  return Response.json({ bakiye: c.current_balance as number, birim: c.currency ?? "USD", baslangic });
}
