// Content brain MD: GET okur, POST türün örneklerinden yeniden yazar.
import { beyinOku, beyinYaz } from "@/lib/beyin";

type P = { params: Promise<{ tur: string }> };

export async function GET(_: Request, { params }: P) {
  const md = beyinOku((await params).tur);
  return md ? new Response(md, { headers: { "Content-Type": "text/markdown; charset=utf-8" } }) : new Response(null, { status: 404 });
}

export async function POST(_: Request, { params }: P) {
  try {
    return Response.json(await beyinYaz((await params).tur));
  } catch (e) {
    return Response.json({ hata: (e as Error).message }, { status: 400 });
  }
}
