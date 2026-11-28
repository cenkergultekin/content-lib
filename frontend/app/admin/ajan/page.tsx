import Link from "next/link";
import styles from "../admin.module.css";
import Isler from "./Isler";

export const dynamic = "force-dynamic";

export default function AjanIsleri() {
  return <>
    <nav className={styles.nav} aria-label="Admin">
      <Link href="/admin">Üretim</Link>
      <Link href="/admin/ajan" aria-current="page">Ajan</Link>
      <Link href="/admin/trendler">Trendler</Link>
      <Link className={styles.mapLink} href="/admin/akis">Akış haritası</Link>
    </nav>
    <main className={styles.diagram}>
      <Isler />
    </main>
  </>;
}
