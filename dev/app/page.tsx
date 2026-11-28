import { havuz, videoYolu } from "@/lib/kaynak";
import { oku } from "@/lib/brain";
import { recete } from "@/lib/pipeline";
import Tezgah from "./Tezgah";

export const dynamic = "force-dynamic";

export default function Sayfa() {
  const satirlar = havuz()
    .map((k) => {
      const b = oku(k);
      return { ...b, video: Boolean(videoYolu(k.id)), recete: recete(b) };
    })
    .sort((a, b) => b.oncelik - a.oncelik || b.izlenme - a.izlenme);
  return <Tezgah satirlar={satirlar} />;
}
