import Link from "next/link";
import styles from "../admin.module.css";

const steps = [
  { id: "havuz", label: "Viral Havuz" },
  { id: "brain", label: "Content Brain", status: "Pilot" },
  { id: "karar", label: "Kullanıcı kararı", status: "Bekliyor" },
  { id: "uretim", label: "Viral Generate Engine" },
];

export default function AkisHaritasi() {
  return <main className={styles.diagram}>
    <Link className={styles.back} href="/admin" aria-label="Geri">‹</Link>
    <h1>Akış haritası</h1>
    <ol className={styles.steps}>
      {steps.map(({ id, label, status }) => <li key={id} id={id}>
        <a href={"#" + id}>{label}</a>
        {status && <small>{status}</small>}
      </li>)}
    </ol>
  </main>;
}
