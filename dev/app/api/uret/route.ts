// Generation: POST yeni iş başlatır (kuru: fal'a gitmez), GET türün işlerini ilerletip listeler.
import { uretimBaslat, uretimIlerlet, uretimler } from "@/lib/uretim";

export async function POST(req: Request) {
  const { tur, kuru, ornek } = await req.json();
  try {
    return Response.json(await uretimBaslat(tur, Boolean(kuru), ornek));
  } catch (e) {
    return Response.json({ hata: (e as Error).message }, { status: 400 });
  }
}

export async function GET(req: Request) {
  const tur = new URL(req.url).searchParams.get("tur") ?? undefined;
  const l = await Promise.all(uretimler(tur).map(uretimIlerlet));
  return Response.json(l);
}
