// Çek -> sınıflandır -> tut: vidIQ araması, Haiku ile kayda çevirme, havuza ekleme.
import { cek, havuzaEkle } from "../../lib/kaynak";
import { siniflandir } from "../../lib/brain";

export async function POST(req: Request) {
  const { sorgu, adet } = await req.json();
  try {
    const { kaynak, ham } = await cek(sorgu, adet ?? 15);
    const kayitlar = await siniflandir(ham);
    const eklenen = havuzaEkle(kayitlar);
    return Response.json({ kaynak, gelen: kayitlar.length, eklenen, gun1: kayitlar.filter((k) => k.gun1).length });
  } catch (e) {
    return Response.json({ hata: (e as Error).message }, { status: 400 });
  }
}
