import Link from "next/link";
import { notFound } from "next/navigation";
import { talepOku } from "@/lib/talepler";
import { uretimler } from "@/lib/uretim";
import styles from "../../giris.module.css";

export const dynamic = "force-dynamic";

export default async function VideoTalebi({ params }: { params: Promise<{ id: string }> }) {
  const talep = talepOku((await params).id);
  if (!talep) notFound();
  const uretim = uretimler(talep.konu.tur, talep.grup).find((u) => u.talep === talep.id);
  return <main className={styles.surface}>
    <section className={styles.step}>
      <Link href="/" className={styles.back} aria-label="Geri">‹</Link>
      <h1>{uretim?.baslik ?? talep.konu.ad}</h1>
      <p>{uretim?.asama === "hata" ? "Sahne kareleri hazırlanamadı."
        : uretim?.asama === "bitti" ? "Sahne kareleri hazır. Klip için review bekleniyor."
        : uretim ? "Storyboard hazırlanıyor." : "Video talebin üretim sırasına alındı."}</p>
      {uretim?.sahneler.some((s) => s.gorsel) && <ol className={styles.frames}>
        {uretim.sahneler.map((s, i) => s.gorsel && <li key={i}><img src={s.gorsel} alt={s.ne_olur} /></li>)}
      </ol>}
    </section>
  </main>;
}
