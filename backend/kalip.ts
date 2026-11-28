// npx tsx kalip.ts <tur> [adet=3]  ->  türün en yüksek öncelikli, videosu yerelde olan N örneğini çözümler,
// beyin/analiz/<id>.json yazar, sonra tür MD'sine "## Senaryo kalıbı" bölümünü yazar. Yalnız LLM çağırır (görsel girdili), medya üretmez.
import "./lib/env";
import { havuz, videoYolu } from "./lib/kaynak";
import { oku } from "./lib/brain";
import { cozumle, kalipYaz } from "./lib/cozumle";

const [tur, adet = "3"] = process.argv.slice(2);
if (!tur) throw new Error("kullanım: npx tsx kalip.ts <tur> [adet]");

const secim = havuz()
  .map(oku)
  .filter((b) => b.gun1 && b.kayit.kategori === tur && videoYolu(b.kayit.id))
  .sort((a, b) => b.oncelik - a.oncelik)
  .slice(0, Number(adet));

for (const b of secim) {
  const a = await cozumle(b.kayit);
  console.log(`${a.id}  ${a.izlenme}  ${a.sure} sn  ${a.cekim_sayisi} çekim  ${a.ilerleme.tip}  ${a.anlatim.araclar.join(",")}`);
}
console.log((await kalipYaz(tur)).slice(0, 2500));
