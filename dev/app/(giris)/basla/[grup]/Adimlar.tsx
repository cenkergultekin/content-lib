"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { TUR_ADLARI, type Konu, type MusteriGrubu } from "@/lib/akis";
import styles from "../../giris.module.css";

export default function Adimlar({ grup, konular }: { grup: MusteriGrubu; konular: Konu[] }) {
  const router = useRouter();
  const kurumsal = grup === "kurumsal";
  const [adim, setAdim] = useState<"marka" | "konsept" | "konu">(kurumsal ? "marka" : "konsept");
  const [marka, setMarka] = useState("");
  const [kitle, setKitle] = useState("");
  const [amac, setAmac] = useState("");
  const [konseptler, setKonseptler] = useState<string[]>([]);
  const [konu, setKonu] = useState("");
  const [bekle, setBekle] = useState(false);
  const [hata, setHata] = useState("");

  const kategoriSec = (tur: string) => {
    setKonu("");
    setKonseptler((prev) => prev.includes(tur) ? prev.filter((k) => k !== tur) : kurumsal ? [tur] : [...prev, tur]);
  };
  const secenekler = konseptler.flatMap((tur) => konular.filter((k) => k.tur === tur).slice(0, 8));

  async function gonder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHata("");
    if (adim === "marka") return setAdim("konsept");
    if (adim === "konsept") return setAdim("konu");
    setBekle(true);
    try {
      const response = await fetch("/api/talep", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grup, marka, kitle, amac, konseptler, konu }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.hata);
      router.push("/video/" + data.id);
    } catch (error) {
      setHata(error instanceof Error ? error.message : "Talep kaydedilemedi.");
      setBekle(false);
    }
  }

  const ustAdim = adim === "konu" ? "konsept" : adim === "konsept" && kurumsal ? "marka" : null;
  return <main className={styles.surface}>
    <form className={styles.step} onSubmit={gonder}>
      {ustAdim
        ? <button type="button" className={styles.back} aria-label="Geri" onClick={() => { setAdim(ustAdim); setHata(""); }}>‹</button>
        : <Link href="/" className={styles.back} aria-label="Geri">‹</Link>}
      <h1>{adim === "marka" ? "Markanı anlat" : adim === "konsept" ? (kurumsal ? "İçerik konseptini seç" : "Nasıl bir hesap açmak istiyorsun?") : "Viral konunu seç"}</h1>
      {adim === "marka" && <div className={styles.fields}>
        <label>Marka adı<input required maxLength={100} value={marka} onChange={(e) => setMarka(e.target.value)} /></label>
        <label>Hedef kitle<input required maxLength={160} value={kitle} onChange={(e) => setKitle(e.target.value)} /></label>
        <label>Videonun amacı<textarea required maxLength={500} rows={3} value={amac} onChange={(e) => setAmac(e.target.value)} /></label>
      </div>}
      {adim === "konsept" && <>
        {!kurumsal && <p>Tek konsept seç veya ikisini birleştir.</p>}
        <div className={styles.choices}>
          {Object.entries(TUR_ADLARI).filter(([tur]) => konular.some((k) => k.tur === tur)).map(([tur, ad]) =>
            <button key={tur} type="button" aria-pressed={konseptler.includes(tur)} disabled={!kurumsal && konseptler.length === 2 && !konseptler.includes(tur)} onClick={() => kategoriSec(tur)}>{ad}</button>
          )}
        </div>
      </>}
      {adim === "konu" && <div className={styles.topics}>
        {secenekler.map((k) => <label key={k.id}>
          <input type="radio" name="konu" required checked={konu === k.id} onChange={() => setKonu(k.id)} />
          <span>{k.ad}</span><small>{k.izlenme}</small>
        </label>)}
      </div>}
      {hata && <p role="alert">{hata}</p>}
      <button className={styles.next} disabled={bekle || (adim === "konsept" && !konseptler.length) || (adim === "konu" && !konu)}>
        {bekle ? "Kaydediliyor…" : adim === "konu" ? "Video talebi oluştur" : "Devam et"}
      </button>
    </form>
  </main>;
}
