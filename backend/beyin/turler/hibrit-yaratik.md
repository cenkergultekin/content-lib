---
tip: tur
ad: hibrit-yaratik
etiket: hibrit yaratık
grup: absürt
rota:
  kare: seedream-5-5
  klip: flux-3-max-i2v
  yedek_klip: omni-flash-1-2-reference
  ses: yerlesik
hareket: orta
altyazi: true
sure: 15
insan: false
kurallar:
  - sahne
  - sureklilik
  - gercekcilik
  - kompozit
  - maliyet
  - senaryo
durum: sablon
karakter_tipi: gercekci-dogal
anlatim: altyazi
viral_sure: ~25 sn
---

# hibrit yaratık

## Şablon

Ekranda iki hayvan adı ve '+' yazısı, ardından karışım yaratık doğada görünür; birkaç tur arka arkaya.

- Grup: absürt. Hareket: orta. Süre: 15 sn, 3 çekim. Altyazı: var. Karakter tipi: gercekci-dogal. Anlatım: altyazi. Viral örnek uzunluğu: ~25 sn. İnsan yok.
- Klip: `flux-3-max-i2v`, yedek `omni-flash-1-2-reference`. Karakter görseli seedream 5.5 (0,05 $): İki hayvanın gerçekçi karışımı (aslan + ahtapot gibi), doğal ortam.. FLUX her çekimi o çekimin storyboard karesinden başlatır.
- Viral örnekler: DfPVCE2Ptyi 1.8M, 7704606891569057054 481.5K.

### Senaryo

- Çekim 1, 0-5 sn: 'Lion + Octopus' ve yaratık
- Çekim 2, 5-10 sn: 'Eagle + Shark' ve yaratık
- Çekim 3, 10-15 sn: 'Turtle + Cat' ve yaratık

### Prompt iskeleti

LLM senaryodaki süslü parantezleri (`{kahraman}` vb.) doldurur, her çekimi tek eylem ve bitiş pozuyla İngilizce yazar.

```text
Vertical 9:16 hyperrealistic or Pixar-quality 3D video, 15 seconds, exactly 3 shots in this order with hard cuts. Characters look exactly like the reference images (Image 1, Image 2, ...) in every shot. No humans. No speech, no lip movement.
Shot 1, 0 to 5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 2, 5 to 10 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 3, 10 to 15 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Sound: [diegetic sounds in order], [music].
```

### Altyazı

Kompozitte ffmpeg drawtext, çekim başına bir satır, çok kısa İngilizce; kelime bütçesi floor(sn × 2,8 × 0,9).

### Varyantlar

- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, siyah-beyaza döner, ses kısılır; yazı yok (lib/kurgu.ts sbSon).
- **evcil:** Yaratık bir evde kanepede uyur
