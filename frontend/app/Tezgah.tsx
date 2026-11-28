"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import type { Satir, Uretim } from "@/lib/types";


const Studyo = dynamic(() => import("./Studyo"), { ssr: false });
import Bakiye from "./Bakiye";
import Logo from "./Logo";


// 20 template (backend/lib/sablonlar.ts); kesim, fizik ve ASMR pres kodla üretildiği için listede yok.
const TUR: Record<string, string> = {
  "ai-hayvan-hikaye": "kedi hikayesi",
  "hayvan-pembe-dizi": "hayvan pembe dizi",
  "hayvan-spor": "hayvan spor",
  "vahsi-yasam": "vahşi yaşam",
  "guvercin-cantina": "güvercin cantina",
  "ai-karakter-drama": "yemek melodramı",
  "yemek-intikam": "yemek intikam",
  "obje-tuhaf-dert": "obje tuhaf dert",
  "imparatorluk-montaji": "çöpten imparatorluk",
  "patron-darbesi": "patron darbesi",
  "hamam-baskin": "hamam böceği ailesi",
  "minyatur-dunya": "minyatür",
  "hibrit-yaratik": "hibrit yaratık",
  "oyun-strateji": "strateji reklamı",
  "sahte-zengin": "sahte zengin",
  "ebeveyn-fedakarlik": "ebeveyn fedakarlığı",
  "yillar-sonra": "yıllar sonra",
  "trend-ceo": "trend CEO",
};
const tur = (k: string) => TUR[k] ?? k.replace(/-/g, " ");
const MODEL = (m: string) => m.split("/").filter((p) => !/^(fal-ai|bytedance|text-to-image|image-to-video|edit)$/.test(p)).join(" ");
const ilkCumle = (s?: string) => (s ?? "").split(/[.;]/)[0];

// Afiş paleti: zemin, şekil
const RENK: [string, string][] = [
  ["#d2491e", "#241a17"],
  ["#2747a8", "#f4efe6"],
  ["#e3a224", "#241a17"],
  ["#241a17", "#d2491e"],
  ["#8fc3b3", "#2747a8"],
  ["#e98aa2", "#241a17"],
  ["#f4efe6", "#2747a8"],
  ["#5c6b2e", "#e3a224"],
];

// Geometrik pencereler: viral video bu şekillerin içinden görünür
const svg = (s: string) => `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'>${s}</svg>`)}")`;
const SEKIL = [
  svg("<path d='M15 100V45a35 35 0 0 1 70 0v55z'/>"),
  svg("<circle cx='50' cy='50' r='40'/>"),
  svg("<path d='M10 90a40 40 0 0 1 80 0zM10 50a40 40 0 0 1 80 0z'/>"),
  svg("<path d='M50 8C80 30 80 70 50 92 20 70 20 30 50 8z'/>"),
  svg("<path d='M0 0h50v50H0zM50 50h50v50H50z'/>"),
  svg("<path d='M50 2l9 30 31-6-22 22 22 22-31-6-9 30-9-30-31 6 22-22-22-22 31 6z'/>"),
  svg("<path d='M8 10h16v80H8zM34 10h16v80H34zM60 10h16v80H60zM86 10h8v80h-8z'/>"),
  svg("<path d='M0 100V60a50 50 0 0 1 100 0v40zM20 40a30 30 0 0 1 60 0z'/>"),
];

function Pencere({ id, sekil, oynat }: { id?: string; sekil: string; oynat?: boolean }) {
  return (
    <span className="pencere" style={{ maskImage: sekil, WebkitMaskImage: sekil }}>
      {id ? (
        <video
          src={`/api/video/${id}#t=1`}
          muted
          loop
          playsInline
          preload="metadata"
          autoPlay={oynat}
          onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
          onMouseLeave={(e) => !oynat && e.currentTarget.pause()}
        />
      ) : null}
    </span>
  );
}

export default function Tezgah({ satirlar, ilkTur }: {
  satirlar: Satir[];
  ilkTur?: string;
}) {
  const gun1 = useMemo(() => satirlar.filter((s) => s.gun1), [satirlar]);
  const turler = useMemo(() => {
    const m = new Map<string, Satir[]>();
    for (const s of gun1) m.set(s.kayit.kategori, [...(m.get(s.kayit.kategori) ?? []), s]);
    return [...m.entries()]
      .filter(([ad]) => ad in TUR || ilkTur === ad)
      .sort((a, b) => b[1].length - a[1].length)
      .map(([ad, l], i) => ({ ad, l, i, vitrin: l.find((x) => x.video), en: l.reduce((a, x) => (x.izlenme > a.izlenme ? x : a)) }));
  }, [gun1, ilkTur]);

  const [secTur, setSecTur] = useState<string | null>(ilkTur ?? null);
  const [secId, setSecId] = useState<string | null>(null);
  const [recete, setRecete] = useState(false);

  const t = turler.find((x) => x.ad === secTur);
  const s = t?.l.find((x) => x.kayit.id === secId);
  const geri = () => (s ? (setSecId(null), setRecete(false)) : setSecTur(null));
  const renk = t ? RENK[t.i % RENK.length] : RENK[0];

  // generation: türün işleri; bekleyen varsa 5 sn'de bir ilerletilir
  const [uretimler, setUretimler] = useState<Uretim[]>([]);
  const [bekle, setBekle] = useState(false);
  const [uretimHatasi, setUretimHatasi] = useState("");
  useEffect(() => {
    if (!secTur) return setUretimler([]);
    let dur = false;
    const getir = async () => {
      const params = new URLSearchParams({ tur: secTur });
      const response = await fetch("/api/uret?" + params);
      if (!response.ok) return;
      const l: Uretim[] = await response.json();
      if (dur) return;
      setUretimler(l);
      if (l.some((u) => u.asama === "kareler")) setTimeout(getir, 4000);
    };
    getir().catch(() => {});
    return () => {
      dur = true;
    };
  }, [secTur, bekle]);
  const uret = async () => {
    setBekle(true);
    setUretimHatasi("");
    try {
      const response = await fetch("/api/uret", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tur: secTur }),
      });
      if (!response.ok) throw new Error((await response.json()).hata);
    } catch (error) {
      setUretimHatasi(error instanceof Error ? error.message : "Üretim başlatılamadı.");
    } finally {
      setBekle(false);
    }
  };

  return (
    <main className="sayfa">
      <header className="ust">
        {t ? (
          <button className="geri" aria-label="geri" onClick={geri}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
        ) : null}
        <Logo />
        <Bakiye />
      </header>

      {!t && (
        <section className="izgara" aria-label="content type">
          {turler.map((x) => {
            const [zemin, sekilRenk] = RENK[x.i % RENK.length];
            return (
              <button key={x.ad} className="afis" style={{ background: zemin, color: sekilRenk }} onClick={() => setSecTur(x.ad)}>
                <span className="golge" style={{ maskImage: SEKIL[x.i % SEKIL.length], WebkitMaskImage: SEKIL[x.i % SEKIL.length], background: sekilRenk }} />
                <Pencere id={x.vitrin?.kayit.id} sekil={SEKIL[x.i % SEKIL.length]} oynat />
                <span className="kunye">
                  <b>{tur(x.ad)}</b>
                  <span className="olcumler">
                    <span>{x.l.length}</span>
                    <span>{x.en.kayit.views}</span>
                  </span>
                </span>
              </button>
            );
          })}
        </section>
      )}

      {t && !s && (
        <section className="seri">
          <div className="seri-ust">
            <h1 style={{ color: renk[0] === "#f4efe6" ? "#241a17" : renk[0] }}>{tur(t.ad)}</h1>
            <button className="eylem" style={{ background: renk[0] === "#f4efe6" ? "#2747a8" : renk[0] }} disabled={bekle} onClick={uret}>
              üret
            </button>
          </div>
          {bekle && <p className="yaziliyor">storyboard yazılıyor</p>}
          {uretimHatasi && <p role="alert">{uretimHatasi}</p>}
          {uretimler.map((u) => (
            <article key={u.id} className="storyboard" aria-label={u.baslik}>
              <h2>{u.baslik}</h2>
              {u.rota ? (
                <p className="sb-kunye">
                  {u.rota.kare} → {u.rota.klip}
                  {u.rota.ses ? ` + ${u.rota.ses}` : ""}  ~${u.tahmini_usd}
                  {u.uyarilar?.length ? <span title={u.uyarilar.join("\n")}>  {u.uyarilar.length} uyarı</span> : null}
                </p>
              ) : null}
              {u.hata ? <p role="alert">{u.hata}</p> : null}
              {(u.karakterler ?? []).some((ch) => ch.sheet?.gorsel) && (
                <div className="karakter-sayfalari">
                  {u.karakterler?.map((ch) => ch.sheet?.gorsel && (
                    <a key={ch.ad} href={ch.sheet.gorsel} target="_blank" rel="noreferrer">
                      <img src={ch.sheet.gorsel} alt="" />
                      {ch.ad}
                    </a>
                  ))}
                </div>
              )}
              <div className="sahneler">
                {u.sahneler.map((sh, i) => (
                  <figure key={i} className="sahne" title={`${sh.ne_olur}
${sh.kamera}
${sh.ses}`}>
                    <div className="baski" style={{ background: renk[1] }}>
                      {sh.gorsel ? (
                        <img src={sh.gorsel} alt={sh.ne_olur} />
                      ) : (
                        <span className="bos-baski bekliyor" style={{ maskImage: SEKIL[t.i % SEKIL.length], WebkitMaskImage: SEKIL[t.i % SEKIL.length], background: renk[0] }} />
                      )}
                      <span className="etiket">{sh.sure} sn</span>
                    </div>
                    {sh.ekran_yazisi ? <figcaption>{sh.ekran_yazisi}</figcaption> : null}
                  </figure>
                ))}
              </div>
            </article>
          ))}
          <div className="baskilar">
            {t.l.map((x) => (
              <button key={x.kayit.id} className="baski" onClick={() => setSecId(x.kayit.id)} style={{ background: renk[0] }}>
                {x.video ? (
                  <video src={`/api/video/${x.kayit.id}#t=1`} muted loop playsInline preload="metadata" onMouseEnter={(e) => e.currentTarget.play().catch(() => {})} onMouseLeave={(e) => e.currentTarget.pause()} />
                ) : (
                  <span className="bos-baski" style={{ maskImage: SEKIL[t.i % SEKIL.length], WebkitMaskImage: SEKIL[t.i % SEKIL.length], background: renk[1] }} />
                )}
                <span className="etiket">{x.kayit.views}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {s && t && (
        <section className="naturmort">
          <Studyo src={s.video ? `/api/video/${s.kayit.id}` : null} renk={renk[0] === "#f4efe6" ? "#2747a8" : renk[0]} />
          <div className="vaat">
            <p className="sayi">{s.kayit.views}</p>
            {s.kayit.outlier ? <p className="kat">{s.kayit.outlier}× medyan</p> : null}
            <p className="kanca">{ilkCumle(s.kayit.hook_0_3s?.visual || s.kayit.concept)}</p>
            <p className="durum">{s.yapilabilirlik}</p>
            {!recete ? (
              <button className="eylem" style={{ background: renk[0] === "#f4efe6" ? "#2747a8" : renk[0] }} onClick={() => setRecete(true)}>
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
