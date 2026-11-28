// Content brain MD: GET gövdeyi okur (?cozum=1: rota, kurallar ve storyboard'a gidecek sistem prompt'u; hiçbir model çağrılmaz),
// POST türün örneklerinden gövdeyi yeniden yazar (frontmatter korunur).
import { beyinOku, beyinYaz } from "../../../lib/beyin";
import { coz } from "../../../lib/beyinler";
import { sistemPromptu } from "../../../lib/pipeline";

type P = { params: Promise<{ tur: string }> };

export async function GET(req: Request, { params }: P) {
  const tur = (await params).tur;
  if (new URL(req.url).searchParams.get("cozum")) {
    try {
      const c = coz(tur);
      return Response.json({
        tur: c.tur.veri,
        kare: c.kare.veri,
        klip: c.klip.veri,
        ses: c.ses?.veri ?? null,
        kurallar: c.kurallar.map((k) => k.ad),
        sistem_promptu: sistemPromptu(c),
      });
    } catch (e) {
      return Response.json({ hata: (e as Error).message }, { status: 404 });
    }
  }
  const md = beyinOku(tur);
  return md ? new Response(md, { headers: { "Content-Type": "text/markdown; charset=utf-8" } }) : new Response(null, { status: 404 });
}

export async function POST(_: Request, { params }: P) {
  try {
    return Response.json(await beyinYaz((await params).tur));
  } catch (e) {
    return Response.json({ hata: (e as Error).message }, { status: 400 });
  }
}
