---
tip: tur
ad: oyun-strateji
etiket: strateji oyun reklamı
grup: oyun reklamı
rota:
  kare: seedream-5-5
  klip: omni-flash-1-2-reference
  yedek_klip: flux-3-max-i2v
  ses: yerlesik
hareket: yogun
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
karakter_tipi: stilize-insansi
anlatim: altyazi
viral_sure: 15-30 sn
---

# strateji oyun reklamı

## Şablon

Küçük köy saldırı altında, komutan orduyu toplar, dev savaş, kale altın ışıkla yükselir; son kart.

- Grup: oyun reklamı. Hareket: yogun. Süre: 15 sn, 4 çekim. Altyazı: var. Karakter tipi: stilize-insansi. Anlatım: altyazi. Viral örnek uzunluğu: 15-30 sn. İnsan yok.
- Klip: `omni-flash-1-2-reference`, yedek `flux-3-max-i2v`. Karakter görseli seedream 5.5 (0,05 $): Zırhlı hayvan komutan, ordular ve kale.. Storyboard karesi yok.
- Viral örnekler: doğrulanmadı: Rise of Kingdoms reklam kalıbı.

### Senaryo

- Çekim 1, 0-3.8 sn: Köy saldırı altında
- Çekim 2, 3.8-7.5 sn: Komutan orduyu toplar
- Çekim 3, 7.5-11.3 sn: Dev savaş, kuş bakışı
- Çekim 4, 11.3-15 sn: Kale yükselir, son kart

### Prompt iskeleti

LLM senaryodaki süslü parantezleri (`{kahraman}` vb.) doldurur, her çekimi tek eylem ve bitiş pozuyla İngilizce yazar.

```text
Vertical 9:16 hyperrealistic or Pixar-quality 3D video, 15 seconds, exactly 4 shots in this order with hard cuts. Characters look exactly like the reference images (Image 1, Image 2, ...) in every shot. No humans. No speech, no lip movement.
Shot 1, 0 to 3.8 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 2, 3.8 to 7.5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 3, 7.5 to 11.3 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 4, 11.3 to 15 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Sound: [diegetic sounds in order], [music].
```

Omni filtresi: çocuk ya da kız görünümlü karakter tehlikedeyse ad cinsiyetsiz, tehlike çizgi film diliyle; ambalajda "plain unbranded".

### Altyazı

Kompozitte ffmpeg drawtext, çekim başına bir satır, çok kısa İngilizce; kelime bütçesi floor(sn × 2,8 × 0,9).

### Varyantlar

- **seçim:** İki yol: savaş ya da ittifak
- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, siyah-beyaza döner, ses kısılır; yazı yok (lib/kurgu.ts sbSon).
