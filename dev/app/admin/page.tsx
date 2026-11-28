import Link from "next/link";
import { havuz, videoYolu } from "@/lib/kaynak";
import { oku } from "@/lib/brain";
import { recete } from "@/lib/pipeline";
import { GRUPLAR, TUR_ADLARI, grupAl } from "@/lib/akis";
import { talepler } from "@/lib/talepler";
import Tezgah from "../Tezgah";
import styles from "./admin.module.css";

export const dynamic = "force-dynamic";

export default async function Admin({ searchParams }: { searchParams: Promise<{ grup?: string; talep?: string; tur?: string }> }) {
  const { grup: param, talep: id, tur } = await searchParams;
  const grup = grupAl(param);
  const ilkTur = tur && Object.hasOwn(TUR_ADLARI, tur) ? tur : undefined;
  const kayitlar = grup === "genel" ? [] : talepler().filter((entry) => entry.grup === grup);
  const talep = kayitlar.find((entry) => entry.id === id);
  const satirlar = havuz()
    .map((kayit) => {
      const b = oku(kayit);
      return { ...b, video: Boolean(videoYolu(kayit.id)), recete: recete(b) };
    })
    .sort((a, b) => b.oncelik - a.oncelik || b.izlenme - a.izlenme);

  return <>
    <nav className={styles.nav} aria-label="Üretim grubu">
      {Object.entries(GRUPLAR).map(([key, ad]) =>
        <Link key={key} href={key === "genel" ? "/admin" : "/admin?grup=" + key} aria-current={key === grup ? "page" : undefined}>{ad}</Link>
      )}
      <Link href="/admin/trendler">Trendler</Link>
      <Link className={styles.mapLink} href="/admin/akis">Akış haritası</Link>
    </nav>
    {grup !== "genel" && <section className={styles.requests} aria-label="Video talepleri">
      {kayitlar.length ? <details open={!talep}>
        <summary>Video talepleri ({kayitlar.length})</summary>
        <ul>
          {kayitlar.map((entry) => <li key={entry.id}>
            <Link href={"/admin?grup=" + grup + "&talep=" + entry.id} aria-current={entry.id === talep?.id ? "page" : undefined}>
              {entry.marka ? entry.marka + " / " : ""}{entry.konu.ad}
            </Link>
          </li>)}
        </ul>
      </details> : <p>Bu grupta henüz video talebi yok.</p>}
      {talep && <div>
        <p><strong>{talep.konu.ad}</strong></p>
        {talep.marka && <p>{talep.marka} / {talep.kitle} / {talep.amac}</p>}
        <p>{talep.konseptler.map((key) => TUR_ADLARI[key]).join(" + ")}</p>
      </div>}
    </section>}
    <Tezgah key={talep?.id ?? grup + (ilkTur ?? "")} satirlar={satirlar} grup={grup} talep={talep} ilkTur={ilkTur} />
  </>;
}
