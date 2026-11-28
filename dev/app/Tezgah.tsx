"use client";
import { useMemo, useState } from "react";
import type { Beyin } from "@/lib/brain";
import type { Adim } from "@/lib/pipeline";

type Satir = Beyin & { video: boolean; recete: Adim[] | null };

const kisa = (s: string) => {
  const t = s
    .replace(/^(this is |the video (is |features |presents |showcases ))?(an? |the )?/i, "")
    .replace(/^((ai-generated|3d|animated|whimsical|rapid-fire|cinematic) )+/i, "")
    .replace(/^(video|compilation|montage|series|simulation video)( of)?( featuring| showing| depicting| depicts| shows| that)? /i, "")
    .replace(/^((ai-generated|3d|animated) )+/i, "")
    .split(/[.,;]/)[0];
  return t.length <= 64 ? t : t.slice(0, t.lastIndexOf(" ", 64)) + "…";
};

const DISI: Record<string, string> = {
  kullanici: "ürün ya da yüz birebir kalmalı",
  cekim: "viral olan gerçek insan performansı",
};

export default function Tezgah({ satirlar }: { satirlar: Satir[] }) {
  const [hepsi, setHepsi] = useState(false);
  const liste = useMemo(() => (hepsi ? satirlar : satirlar.filter((s) => s.gun1)), [hepsi, satirlar]);
  const [secili, setSecili] = useState(liste[0]?.kayit.id);
  const s = satirlar.find((x) => x.kayit.id === secili) ?? liste[0];
  if (!s) return <main className="bos">havuz boş</main>;
  const k = s.kayit;

  return (
    <main className="tezgah">
      <nav className="dizin" aria-label="viral havuz">
        <header>
          <h1>content brain</h1>
          <div className="suzgec" role="group" aria-label="süzgeç">
            <button aria-pressed={!hepsi} onClick={() => setHepsi(false)}>
              gün 1
            </button>
            <button aria-pressed={hepsi} onClick={() => setHepsi(true)}>
              tümü
            </button>
            <span className="sayac">{liste.length}</span>
          </div>
        </header>
        <ul>
          {liste.map((x) => (
            <li key={x.kayit.id}>
              <button aria-current={x.kayit.id === s.kayit.id} onClick={() => setSecili(x.kayit.id)}>
                <span className="baslik">{kisa(x.kayit.concept)}</span>
                <span className="olcu">
                  <span>{x.kayit.views}</span>
                  {x.gun1 ? <span className="puan">{x.oncelik.toFixed(1)}</span> : <span className="disi">{x.kayit.ref_kaynagi}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <section className="numune" aria-label="video">
        {s.video ? (
          <video key={k.id} src={`/api/video/${k.id}`} autoPlay muted loop playsInline controls />
        ) : (
          <p className="kanca-buyuk">{k.hook_0_3s?.text || k.hook_0_3s?.visual || k.concept}</p>
        )}
        <div className="kunye">
          <a href={k.url} target="_blank" rel="noreferrer">
            @{k.creator}
          </a>
          <span>{k.platform}</span>
          <span>{k.tarih}</span>
        </div>
      </section>

      <article className="okuma">
        <div className="skor">
          <span className="izlenme">{k.views}</span>
          {k.outlier ? <span className="kat">{k.outlier}×</span> : null}
        </div>
        <p className="konsept">{k.concept}</p>

        <h2>kanca</h2>
        {s.kanca.map((c) => (
          <p key={c} className="satir">
            {c}
          </p>
        ))}

        <h2>format</h2>
        <p className="satir">{k.format?.template}</p>
        <p className="etiket">
          {k.kategori} <span>{s.yapilabilirlik}</span>
        </p>

        <h2>üretim</h2>
        {s.recete ? (
          <ol className="recete">
            {s.recete.map((a) => (
              <li key={a.ad}>
                <span className="adim">{a.ad}</span>
                <code>{a.model}</code>
                <span className="girdi">{a.girdi}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="satir soluk">{DISI[k.ref_kaynagi] ?? "insan ana karakter"}, gün 1 dışı</p>
        )}
      </article>
    </main>
  );
}
