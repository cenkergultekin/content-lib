import Link from "next/link";
import { SENARYOLAR, URETIM_ADIMLARI } from "@/lib/akis";
import styles from "../admin.module.css";

export default function AkisHaritasi() {
  return <main className={styles.diagram}>
    <Link className={styles.back} href="/admin" aria-label="Geri">‹</Link>
    <h1>Akış haritası</h1>
    <p className={styles.start} id="hesap-turu">Hesap türü</p>
    <div className={styles.lanes}>
      {SENARYOLAR.map(({ ad, adimlar }) => <section key={ad}>
        <h2>{ad}</h2>
        <ol>
          {adimlar.map((adim) => <li key={adim.id} id={adim.id} className={"dal" in adim ? styles.branch : undefined}>
            <a href={"#" + adim.id}>{adim.ad}</a>
          </li>)}
        </ol>
      </section>)}
    </div>
    <section className={styles.join}>
      <h2>Ortak üretim akışı</h2>
      <ol>
        {URETIM_ADIMLARI.map((adim) => <li key={adim.id} id={adim.id}>
          <a href={"#" + adim.id}>{adim.ad}</a>
          {"durum" in adim && <small>{adim.durum}</small>}
        </li>)}
      </ol>
    </section>
  </main>;
}
