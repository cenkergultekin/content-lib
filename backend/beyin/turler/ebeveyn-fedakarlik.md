---
tip: tur
ad: ebeveyn-fedakarlik
etiket: ebeveyn fedakarlığı
grup: yeni konsept
rota:
  kare: seedream-5-5
  klip: omni-flash-1-2-reference
  yedek_klip: flux-3-max-i2v
  ses: yerlesik
hareket: orta
altyazi: true
sure: 15
insan: false
karakter_tipi: obje-kafali
anlatim: altyazi
viral_sure: 45 sn hedef
kurallar:
  - sahne
  - sureklilik
  - gercekcilik
  - kompozit
  - maliyet
  - senaryo
durum: sablon
---

# ebeveyn fedakarlığı

## Şablon

Ebeveyn çocukları için kendinden parça verir; çocuklar zengin olunca onu unutur; sonunda biri dönüp onu kurtarır.

- Grup: yeni konsept. Hareket: orta. Süre: 15 sn, 6 çekim. Altyazı: var. Karakter tipi: obje-kafali. Anlatım: altyazi. Viral örnek uzunluğu: 45 sn hedef. İnsan yok.
- Klip: `omni-flash-1-2-reference`, yedek `flux-3-max-i2v`. Karakter görseli seedream 5.5 (0,05 $): Yıpranmış ekmek somunu baba (her fedakarlıkta bir dilim eksilir), üç yavru kruvasan; büyüyünce takım elbiseli parlak kruvasanlar.. Storyboard karesi yok.
- Viral örnekler: konsept: banana dad (7688801734315019553 1.5M) ve melodram kalıbından.

### Senaryo

- Çekim 1, 0-2.5 sn: Baba dilimini koparıp verir
- Çekim 2, 2.5-5 sn: Her gece küçülür
- Çekim 3, 5-7.5 sn: 'Years later': zengin kruvasanlar
- Çekim 4, 7.5-10 sn: Telefonda babayı meşgul çevirirler
- Çekim 5, 10-12.5 sn: Biri vitrinde tek dilim babayı görür
- Çekim 6, 12.5-15 sn: Fırında yeniden aile

### Prompt iskeleti

LLM senaryodaki süslü parantezleri (`{kahraman}` vb.) doldurur, her çekimi tek eylem ve bitiş pozuyla İngilizce yazar.

```text
Vertical 9:16 hyperrealistic or Pixar-quality 3D video, 15 seconds, exactly 6 shots in this order with hard cuts. Characters look exactly like the reference images (Image 1, Image 2, ...) in every shot. No humans. No speech, no lip movement.
Shot 1, 0 to 2.5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 2, 2.5 to 5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 3, 5 to 7.5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 4, 7.5 to 10 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 5, 10 to 12.5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 6, 12.5 to 15 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Sound: [diegetic sounds in order], [music].
```

Omni filtresi: çocuk ya da kız görünümlü karakter tehlikedeyse ad cinsiyetsiz, tehlike çizgi film diliyle; ambalajda "plain unbranded".

### Altyazı

Kompozitte ffmpeg drawtext, çekim başına bir satır, çok kısa İngilizce; kelime bütçesi floor(sn × 2,8 × 0,9).

### Varyantlar

- **son vuruş:** Son vuruş tuhaflığın beklenmedik sonucunu gösterir; hikâye kapanır, 'to be continued' yok.
- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, siyah-beyaza döner, ses kısılır; yazı yok (lib/kurgu.ts sbSon).
