"use client";
import { useMemo, useState } from "react";
import type { Beyin } from "@/lib/brain";
import type { Adim } from "@/lib/pipeline";

type Satir = Beyin & { video: boolean; recete: Adim[] | null };

const TUR: Record<string, string> = {
  "kesim-sayac": "kesim sayacı",
  "fizik-simulasyon": "fizik",
  "ai-hayvan-hikaye": "hayvan hikayesi",
  "ai-karakter-drama": "karakter dramı",
  "ai-absurd-surreal": "absürt",
  "surreal-asmr": "asmr",
  "egitici-animasyon": "bilgi",
  "minyatur-dunya": "minyatür",
  "yemek-asmr": "yemek",
  "anlatim-broll": "anlatım",
};
const tur = (k: string) => TUR[k] ?? k.replace(/-/g, " ");
const MODEL = (m: string) => m.split("/").filter((p) => !/^(fal-ai|bytedance|text-to-image|image-to-video|edit)$/.test(p)).join(" ");
const ilkCumle = (s?: string) => (s ?? "").split(/[.;]/)[0];

function Video({ id, oynat }: { id: string; oynat?: boolean }) {
  return (
    <video
      src={`/api/video/${id}#t=1`}
      muted
      loop
      playsInline
      preload="metadata"
      autoPlay={oynat}
      onMouseEnter={(e) => e.currentTarget.play()}
      onMouseLeave={(e) => !oynat && e.currentTarget.pause()}
    />
  );
}

export default function Tezgah({ satirlar }: { satirlar: Satir[] }) {
  const gun1 = useMemo(() => satirlar.filter((s) => s.gun1), [satirlar]);
  const turler = useMemo(() => {
    const m = new Map<string, Satir[]>();
    for (const s of gun1) m.set(s.kayit.kategori, [...(m.get(s.kayit.kategori) ?? []), s]);
    return [...m.entries()]
      .filter(([, l]) => l.length >= 3)
      .map(([ad, l]) => ({ ad, l, vitrin: l.find((x) => x.video), en: Math.max(...l.map((x) => x.izlenme)) }))
      .sort((a, b) => b.l.length - a.l.length);
  }, [gun1]);

  const [secTur, setSecTur] = useState<string | null>(null);
  const [secId, setSecId] = useState<string | null>(null);
  const [recete, setRecete] = useState(false);

  const t = turler.find((x) => x.ad === secTur);
  const s = gun1.find((x) => x.kayit.id === secId);
  const geri = () => (s ? (setSecId(null), setRecete(false)) : setSecTur(null));

  return (
    <main className="sahne">
      {(t || s) && (
        <button className="geri" aria-label="geri" onClick={geri}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
      )}

      {!t && (
        <section className="duvar" aria-label="content type">
          {turler.map((x) => (
            <button key={x.ad} className="karo" onClick={() => setSecTur(x.ad)}>
              {x.vitrin ? <Video id={x.vitrin.kayit.id} oynat /> : <span className="isik" />}
              <span className="ad">{tur(x.ad)}</span>
              <span className="alt">{x.l.length}</span>
            </button>
          ))}
        </section>
      )}

      {t && !s && (
        <section className="seri" aria-label={tur(t.ad)}>
          <h1>{tur(t.ad)}</h1>
          <div className="serit">
            {t.l.map((x) => (
              <button key={x.kayit.id} className="karo kucuk" onClick={() => setSecId(x.kayit.id)}>
                {x.video ? <Video id={x.kayit.id} /> : <span className="isik" />}
                <span className="alt">{x.kayit.views}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {s && (
        <section className="numune">
          {s.video && (
            <div className="fon" aria-hidden>
              <Video id={s.kayit.id} oynat />
            </div>
          )}
          <div className="cerceve">{s.video ? <Video id={s.kayit.id} oynat /> : <span className="isik" />}</div>
          <div className="okuma">
            <p className="izlenme">{s.kayit.views}</p>
            {s.kayit.outlier ? <p className="kat">{s.kayit.outlier}× medyan</p> : null}
            <p className="kanca">{ilkCumle(s.kayit.hook_0_3s?.visual || s.kayit.concept)}</p>
            <p className="durum">{s.yapilabilirlik}</p>
            {!recete ? (
              <button className="eylem" onClick={() => setRecete(true)}>
                reçete
              </button>
            ) : (
              <ul className="recete">
                {s.recete?.map((a) => (
                  <li key={a.ad}>
                    <span>{a.ad}</span>
                    <code>{MODEL(a.model)}</code>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
