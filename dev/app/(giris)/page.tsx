import Link from "next/link";
import AsciiLogo from "./AsciiLogo";
import styles from "./giris.module.css";

export default function Acilis() {
  return (
    <main className={styles.surface}>
      <div className={styles.hero}>
        <AsciiLogo />
        <h1>Kimin için içerik üreteceksin?</h1>
        <nav aria-label="Hesap türü" className={styles.routes}>
          <Link href="/basla/bireysel">Bireysel</Link>
          <Link href="/basla/kurumsal">Kurumsal</Link>
        </nav>
      </div>
    </main>
  );
}
