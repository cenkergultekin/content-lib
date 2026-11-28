import Link from "next/link";
import type { PanelData } from "@/lib/types";
import { backendJson } from "@/lib/backend";
import Tezgah from "../Tezgah";
import styles from "./admin.module.css";

export const dynamic = "force-dynamic";

export default async function Admin({ searchParams }: { searchParams: Promise<{ tur?: string; konu?: string }> }) {
  const { tur, konu } = await searchParams;
  const panel = await backendJson<PanelData>("/api/panel").catch(() => null);
  const ilkTur = tur && panel?.turler.includes(tur) ? tur : undefined;

  return <>
    <nav className={styles.nav} aria-label="Admin">
      <Link href="/admin" aria-current="page">Üretim</Link>
      <Link href="/admin/ajan">Ajan</Link>
      <Link href="/admin/trendler">Trendler</Link>
      <Link className={styles.mapLink} href="/admin/akis">Akış haritası</Link>
    </nav>
    {panel ? <Tezgah key={ilkTur} satirlar={panel.satirlar} ilkTur={ilkTur} ilkKonu={typeof konu === "string" ? konu : undefined} /> :
      <main className={styles.diagram}><p role="alert">Backend bağlantısı kurulamadı.</p></main>}
  </>;
}
