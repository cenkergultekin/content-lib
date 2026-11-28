---
tip: tur
ad: hamam-baskin
etiket: hamam böceği baskın
grup: hamam böceği
rota:
  kare: seedream-5-5
  klip: omni-flash-1-2-reference
  yedek_klip: h3-reference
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
---

# hamam böceği baskın

## Şablon

Gece mutfak baskını: hazırlık, tek ganimet, ölümcül tehlike (terlik), eve dönüş ve kutlama. İnsan yok, yalnız terlik.

- Grup: hamam böceği. Hareket: yogun. Süre: 15 sn, 4 çekim. Altyazı: var. İnsan yok.
- Klip: `omni-flash-1-2-reference`, yedek `h3-reference`. Karakter görseli seedream 5.5 (0,05 $): Rocky: gerçekçi makro hamam böceği, fal tişörtü + gpu poor şapka. Storyboard karesi yok.
- Viral örnekler: 7702704272621800710 1.8M, DdB_ZtjMJeB 1M.

### Senaryo

- Çekim 1, 0-3.8 sn: Buzdolabı altında hazırlık: şişe kapağı kask
- Çekim 2, 3.8-7.5 sn: Fayanslarda koşu, tek {ganimet}
- Çekim 3, 7.5-11.3 sn: Terlik iner, son anda kaçış
- Çekim 4, 11.3-15 sn: Kibrit kutusu masada kutlama dansı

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

- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, görüntü siyah-beyaza döner, ses tek bir notada kalır; yazı yok. ffmpeg ile kurguda: son 3 sn `setpts=2*PTS,hue=s=0`.
- **terlik kazanır:** Son çekim terlik inerken yavaş çekim siyah-beyaz donar, altyazısız
