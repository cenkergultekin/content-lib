// Sınıflandır: viral kaydı "neden izleniyor, biz üretebilir miyiz" sorusuna indirir.
// Ham vidIQ metnini Haiku kayda çevirir ve sınıflandırır; mevcut kayıtlar kurallı okunur.
import type { Kayit } from "./kaynak";
import { yaz, jsonAl } from "./llm";
import { SABLONLAR, SABLON_IDLER, CIKARILAN } from "./sablonlar";

const INSAN = /\b(person|man|woman|men|women|girl|boy|guy|creator|people|human|influencer|couple|mother|father|child|kid|host|he|she|her|his)\b/i;

// Türler: 20 template (lib/sablonlar.ts) + kodla üretildiği için kenarda kalan üç tür (Cenker, 2026-11-28).
// Cenker'in 2026-11-28'de çıkardıkları da (CIKARILAN) kenarda: havuz kaydı türünü korur, üretime girmez.
export const KENARDA = ["kesim-sayac", "fizik-simulasyon", "surreal-asmr", ...CIKARILAN] as const;
export const TURLER = [...SABLON_IDLER, ...KENARDA];
const INSANLI = new Set(SABLONLAR.filter((s) => s.insan).map((s) => s.id));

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
  const gun1 = k.gun1 ?? ((k.ref_kaynagi === "yok" || k.ref_kaynagi === "uretilen") && (!insan || INSANLI.has(k.kategori)) && !(KENARDA as readonly string[]).includes(k.kategori));
  const izlenme = sayi(k.views);
  const kolay = k.ref_kaynagi === "yok" ? 1 : 0.8;
  const oncelik =
    k.oncelik ?? (gun1 ? Math.log10(Math.max(izlenme, 1)) * (1 + Math.log10(Math.max(k.outlier ?? 1, 1))) * kolay : 0);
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

// LLM: ham arama sonucunu sınıflandırılmış kayda çevirir. gun1 ve oncelik oku() ile hesaplanır.
export async function siniflandir(hamMetin: string): Promise<Kayit[]> {
  const cevap = await yaz(
    `Viral kısa video arama sonucunu (vidIQ markdown ya da ScrapeCreators JSON) JSON dizisine çevir. Kaynakta concept, hook ya da format yoksa caption, süre ve sayılardan çıkar; views metin olsun (ör. 3.9M), outlier yoksa null. Alanlar: id (video id ya da reel kısa kodu), url, platform (tiktok|instagram), creator, caption, views (metin, ör. 3.9M), outlier (sayı), tarih, concept, niche, hook_0_3s{visual,text,audio}, format{style,template,is_looped}, effort{time,barrier}, execution{pacing,text_overlays,visual_changes}, audio{audio_mix,sfx_present}, kategori, ref_kaynagi, ref_gerekce.
kategori şunlardan biri (id: ne): ${SABLONLAR.map((t) => `${t.id}: ${t.etiket}, ${t.kalip}`).join(" | ")} | kesim-sayac: 3D bıçakla kesme ve sayaç | fizik-simulasyon: top, düşen nesne simülasyonu | surreal-asmr: hidrolik pres, ezme ASMR. Hiçbirine uymuyorsa "diger".
ref_kaynagi: yok (tek prompt yeter), uretilen (karakter sürekliliği, ref'i biz üretiriz), kullanici (ürün ya da yüz birebir kalmalı), cekim (gerçek insan performansı).
ref_gerekce tek kısa cümle. Yalnız JSON dizisi döndür.`,
    hamMetin,
    16000,
  );
  return jsonAl<Kayit[]>(cevap).map((k) => {
    const b = oku({ ...k, insan: undefined, gun1: undefined, oncelik: undefined });
    return { ...k, gun1: b.gun1, oncelik: b.oncelik };
  });
}
