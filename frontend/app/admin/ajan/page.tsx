import Link from "next/link";
import type { PanelData } from "@/lib/types";
import { backendJson } from "@/lib/backend";
import { TUR_ADI } from "@/lib/turAdi";
import styles from "../admin.module.css";
import Uret from "./Uret";

export const dynamic = "force-dynamic";

export default async function AjanUret() {
  const panel = await backendJson<PanelData>("/api/panel").catch(() => null);
  const turler = Object.keys(TUR_ADI).map((id) => ({
    id,
    ornekler: (panel?.satirlar ?? [])
      .filter((s) => s.kayit.kategori === id && s.video)
      .sort((a, b) => b.izlenme - a.izlenme)
      .slice(0, 4)
      .map((s) => ({ id: s.kayit.id, views: s.kayit.views })),
  })).filter((t) => t.ornekler.length);

  return <>
    <nav className={styles.nav} aria-label="Admin">
      <Link href="/admin">Üretim</Link>
      <Link href="/admin/ajan" aria-current="page">Ajan</Link>
      <Link href="/admin/trendler">Trendler</Link>
    </nav>
    <main className={styles.diagram}>
      {panel ? <Uret turler={turler} /> : <p role="alert">Backend bağlantısı kurulamadı.</p>}
    </main>
  </>;
}
