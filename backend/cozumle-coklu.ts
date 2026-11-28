// npx tsx cozumle-coklu.ts <id> <id> ...  ->  verilen havuz kayıtlarını paralel çözümler (beyin/analiz/<id>.json). Yalnız LLM (görsel girdili).
import "./lib/env";
import { havuz } from "./lib/kaynak";
import { cozumle } from "./lib/cozumle";

const ids = process.argv.slice(2);
const l = havuz();
await Promise.all(
  ids.map(async (id) => {
    const k = l.find((x) => x.id === id);
    if (!k) return console.log(`${id}: havuzda yok`);
    try {
      const a = await cozumle(k);
      console.log(`${id} ${a.tur} ${a.izlenme} ${a.sure} sn ${a.cekim_sayisi} çekim | ${a.anlatim.araclar.join(",")} | ${a.anlatim.ozet.slice(0, 140)}`);
    } catch (e) {
      console.log(`${id}: HATA ${(e as Error).message.slice(0, 200)}`);
    }
  }),
);
