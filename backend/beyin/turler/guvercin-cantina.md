---
tip: tur
ad: guvercin-cantina
etiket: güvercin cantina
grup: hayvan hikayesi
rota:
  kare: seedream-5-5
  klip: flux-3-max-i2v
  yedek_klip: omni-flash-1-2-reference
  ses: yerlesik
hareket: orta
altyazi: true
sure: 15
insan: false
karakter_tipi: stilize-insansi
anlatim: sessiz
viral_sure: ~73 sn
kurallar:
  - sahne
  - sureklilik
  - gercekcilik
  - kompozit
  - maliyet
  - senaryo
durum: sablon
---

# güvercin cantina

## Şablon

Çöplükte saçma bir bolluk, ondan iş kurma, para yağmuru, kötüler gelir, çöpe geri dönüş.

- Grup: hayvan hikayesi. Hareket: orta. Süre: 15 sn, 8 çekim. Altyazı: var. Karakter tipi: stilize-insansi. Anlatım: sessiz. Viral örnek uzunluğu: ~73 sn. İnsan yok.
- Klip: `flux-3-max-i2v`, yedek `omni-flash-1-2-reference`. Karakter görseli seedream 5.5 (0,05 $): İki iri Pixar güvercin: biri kirli fanila ve şortlu, öteki parlak siyah kostümlü; sonra takım elbise. Kötüler takım elbiseli beyaz başlı kartallar.. FLUX her çekimi o çekimin storyboard karesinden başlatır.
- Viral örnekler: 7682334344362396950 1.4M, DgMdfsfBleT 644.5K.

### Senaryo

- Çekim 1, 0-1.9 sn: Çöp kamyonu tavuk yığınını boşaltır
- Çekim 2, 1.9-3.8 sn: El arabasıyla taşırlar, mutfakta yığarlar
- Çekim 3, 3.8-5.6 sn: Fabrikada kızartma, ilk tadım
- Çekim 4, 5.6-7.5 sn: Dükkân açılışı, tabela
- Çekim 5, 7.5-9.4 sn: Malikanede para yağmuru
- Çekim 6, 9.4-11.3 sn: Kartallar kapıyı kırar
- Çekim 7, 11.3-13.1 sn: Sokakta kaçış
- Çekim 8, 13.1-15 sn: Çöp konteynerinin önünde; başa dönüş

### Prompt iskeleti

LLM senaryodaki süslü parantezleri (`{kahraman}` vb.) doldurur, her çekimi tek eylem ve bitiş pozuyla İngilizce yazar.

```text
Vertical 9:16 hyperrealistic or Pixar-quality 3D video, 15 seconds, exactly 8 shots in this order with hard cuts. Characters look exactly like the reference images (Image 1, Image 2, ...) in every shot. No humans. No speech, no lip movement.
Shot 1, 0 to 1.9 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 2, 1.9 to 3.8 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 3, 3.8 to 5.6 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 4, 5.6 to 7.5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 5, 7.5 to 9.4 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 6, 9.4 to 11.3 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 7, 11.3 to 13.1 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 8, 13.1 to 15 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Sound: [diegetic sounds in order], [music].
```

### Altyazı

Kompozitte ffmpeg drawtext, çekim başına bir satır, çok kısa İngilizce; kelime bütçesi floor(sn × 2,8 × 0,9).

### Varyantlar

- **son vuruş:** Son vuruş tuhaflığın beklenmedik sonucunu gösterir; hikâye kapanır, 'to be continued' yok.
- **patron darbesi:** Son vuruşta çırak kartal patronu koltuktan atar
