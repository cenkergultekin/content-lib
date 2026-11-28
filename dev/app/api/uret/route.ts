// Generation: POST yeni iş başlatır (kuru: fal'a gitmez), GET türün işlerini ilerletip listeler.
import { grupAl } from "@/lib/akis";
import { talepOku } from "@/lib/talepler";
import { uretimBaslat, uretimIlerlet, uretimler } from "@/lib/uretim";

export async function POST(req: Request) {
  try {
    const { tur, kuru, ornek, grup: grupDegeri, talep: talepId } = await req.json();
    const grup = grupAl(grupDegeri);
    if (grupDegeri && grup !== grupDegeri) throw new Error("Üretim grubu geçersiz.");
    const talep = typeof talepId === "string" ? talepOku(talepId) : null;
    if (talepId && (!talep || talep.grup !== grup || talep.konu.tur !== tur)) {
      throw new Error("Talep bu grup ve içerik türüyle eşleşmiyor.");
    }
    return Response.json(await uretimBaslat(tur, Boolean(kuru), talep?.konu.id ?? ornek, grup, talep ?? undefined));
  } catch (e) {
    return Response.json({ hata: (e as Error).message }, { status: 400 });
  }
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const tur = params.get("tur") ?? undefined;
  const grup = params.has("grup") ? grupAl(params.get("grup")) : undefined;
  const talep = params.get("talep");
  const isler = uretimler(tur, grup).filter((u) => !talep || u.talep === talep);
  const l = await Promise.all(isler.map(uretimIlerlet));
  return Response.json(l);
}
