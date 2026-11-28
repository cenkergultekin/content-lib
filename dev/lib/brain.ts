// Content brain: viral kaydı "neden izleniyor, biz üretebilir miyiz" sorusuna indirir.
// Kurallı okuma her kayıtta çalışır; Haiku yalnız ham kaynak metnini (vidIQ markdown) kayda çevirirken devreye girer.
import type { Kayit } from "./kaynak";

const INSAN = /\b(person|man|woman|men|women|girl|boy|guy|creator|people|human|influencer|couple|mother|father|child|kid|host|he|she|her|his)\b/i;

export type Beyin = {
  kayit: Kayit;
  izlenme: number;
  gun1: boolean;
  oncelik: number;
  yapilabilirlik: string;
  kanca: string[];
};

export function sayi(s: string | undefined) {
  const m = String(s ?? "0").match(/([\d.]+)\s*([KMB]?)/);
  if (!m) return 0;
  return Number(m[1]) * ({ "": 1, K: 1e3, M: 1e6, B: 1e9 } as Record<string, number>)[m[2]];
}

const YAPILABILIRLIK: Record<Kayit["ref_kaynagi"], string> = {
  yok: "tek prompt",
  uretilen: "önce karakter ref'i",
  kullanici: "kullanıcı asset'i ister",
  cekim: "gerçek çekim ister",
};

export function oku(k: Kayit): Beyin {
  const insan = k.insan ?? INSAN.test(`${k.concept} ${k.hook_0_3s?.visual ?? ""}`);
  const gun1 = k.gun1 ?? ((k.ref_kaynagi === "yok" || k.ref_kaynagi === "uretilen") && !insan);
  const izlenme = sayi(k.views);
  const kolay = k.ref_kaynagi === "yok" ? 1 : 0.8;
  const oncelik =
    k.oncelik ??
    (gun1 ? Math.log10(Math.max(izlenme, 1)) * (1 + Math.log10(Math.max(k.outlier ?? 1, 1))) * kolay : 0);
  const h = k.hook_0_3s ?? {};
  return {
    kayit: k,
    izlenme,
    gun1,
    oncelik: Math.round(oncelik * 100) / 100,
    yapilabilirlik: YAPILABILIRLIK[k.ref_kaynagi],
    kanca: [h.visual, h.text && `“${h.text}”`, h.audio].filter(Boolean) as string[],
  };
}

// vidIQ outlier yanıtı markdown gelir; Haiku onu Kayit dizisine çevirip sınıflandırır.
export async function haikuIleOku(hamMetin: string): Promise<Kayit[]> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY yok");
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: "claude-haiku-5-5",
      max_tokens: 8000,
      system:
        "vidIQ outlier arama sonucunu JSON dizisine çevir. Alanlar: id, url, platform, creator, caption, views, outlier, tarih, concept, niche, hook_0_3s{visual,text,audio}, format{style,template,is_looped}, effort{time,barrier}, kategori (kısa tireli format etiketi), ref_kaynagi (yok: tek prompt yeter; uretilen: karakter sürekliliği, ref'i biz üretiriz; kullanici: ürün ya da yüz birebir kalmalı; cekim: gerçek insan performansı), ref_gerekce (tek cümle). Yalnız JSON dizisi döndür.",
      messages: [{ role: "user", content: hamMetin }],
    }),
  });
  if (!r.ok) throw new Error(`Haiku ${r.status}: ${await r.text()}`);
  const veri = await r.json();
  const metin: string = veri.content?.[0]?.text ?? "[]";
  return JSON.parse(metin.slice(metin.indexOf("["), metin.lastIndexOf("]") + 1));
}
