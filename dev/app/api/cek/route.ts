// Çek -> sınıflandır -> tut: vidIQ araması, Haiku ile kayda çevirme, havuza ekleme.
import { vidiqAra, havuzaEkle } from "@/lib/kaynak";
import { siniflandir } from "@/lib/brain";

export async function POST(req: Request) {
  const { sorgu, adet } = await req.json();
  try {
    const ham = await vidiqAra(sorgu, adet ?? 15);
    const kayitlar = await siniflandir(ham);
    const eklenen = havuzaEkle(kayitlar);
    return Response.json({ gelen: kayitlar.length, eklenen });
  } catch (e) {
    return Response.json({ hata: (e as Error).message }, { status: 400 });
  }
}
