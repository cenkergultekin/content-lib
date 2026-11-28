---
tip: tur
ad: hayvan-spor
etiket: hayvan spor
grup: hayvan hikayesi
rota:
  kare: seedream-5-5
  klip: omni-flash-1-2-reference
  yedek_klip: flux-3-max-i2v
  ses: yerlesik
hareket: yogun
altyazi: false
sure: 13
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
anlatim: sessiz
viral_sure: 10-20 sn
---

# hayvan spor

## Şablon

Tek bir maç anı: hazırlık, şut, yavaş çekim kurtarış, tribün tepkisi.

- Grup: hayvan hikayesi. Hareket: yogun. Süre: 13 sn, 4 çekim. Altyazı: yok. Karakter tipi: gercekci-dogal. Anlatım: sessiz. Viral örnek uzunluğu: 10-20 sn. İnsan yok.
- Klip: `omni-flash-1-2-reference`, yedek `flux-3-max-i2v`. Karakter görseli seedream 5.5 (0,05 $): Gerçekçi savan hayvanları, giysisiz; yalnız sporun simgesi (eldiven, top). Seyirci hayvanlar.. Storyboard karesi yok.
- Viral örnekler: DfTlayKJIlf 6.8M, 7712127591695518998 2M.

### Senaryo

- Çekim 1, 0-3.3 sn: Sırtlan topu yerleştirir, zürafa kalede
- Çekim 2, 3.3-6.5 sn: Şut
- Çekim 3, 6.5-9.8 sn: Yavaş çekim kurtarış
- Çekim 4, 9.8-13 sn: Tribün tepkisi

### Prompt iskeleti

LLM senaryodaki süslü parantezleri (`{kahraman}` vb.) doldurur, her çekimi tek eylem ve bitiş pozuyla İngilizce yazar.

```text
Vertical 9:16 hyperrealistic or Pixar-quality 3D video, 13 seconds, exactly 4 shots in this order with hard cuts. Characters look exactly like the reference images (Image 1, Image 2, ...) in every shot. No humans. No speech, no lip movement.
Shot 1, 0 to 3.3 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 2, 3.3 to 6.5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 3, 6.5 to 9.8 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 4, 9.8 to 13 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Sound: [diegetic sounds in order], [music].
```

Omni filtresi: çocuk ya da kız görünümlü karakter tehlikedeyse ad cinsiyetsiz, tehlike çizgi film diliyle; ambalajda "plain unbranded".

### Altyazı

Yazı yok; anlam görüntüden. Varyant olarak yavaş çekim siyah-beyaz son kullanılabilir.

### Varyantlar

- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, siyah-beyaza döner, ses kısılır; yazı yok (lib/kurgu.ts sbSon).
- **fail:** Zirvede komik başarısızlık
