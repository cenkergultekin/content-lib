---
tip: tur
ad: oyun-yanlis-secim
etiket: fail oyun reklamı
grup: oyun reklamı
rota:
  kare: seedream-5-5
  klip: flux-3-max-i2v
  yedek_klip: omni-flash-1-2-reference
  ses: yerlesik
hareket: orta
altyazi: true
sure: 10
insan: false
kurallar:
  - sahne
  - sureklilik
  - gercekcilik
  - kompozit
  - maliyet
  - senaryo
durum: kenarda
karakter_tipi: stilize-insansi
anlatim: altyazi
viral_sure: 10-20 sn
---

# fail oyun reklamı

## Şablon

Kahraman bariz yanlış seçimi yapar, felaket olur; izleyici 'ben yapardım' der. Üstte soru yazısı.

- Grup: oyun reklamı. Hareket: orta. Süre: 10 sn, 4 çekim. Altyazı: var. Karakter tipi: stilize-insansi. Anlatım: altyazi. Viral örnek uzunluğu: 10-20 sn. İnsan yok.
- Klip: `h3-reference`, yedek `omni-flash-1-2-reference`. Karakter görseli seedream 5.5 (0,05 $): maskot kahraman, iki kapı ya da pim. Storyboard karesi yok.
- Viral örnekler: doğrulanmadı: 'only 1% can solve' fail reklam kalıbı, vidIQ kredisi bitti.

### Senaryo

- Çekim 1, 0-2.5 sn: Soru: 'Which door?' iki kapı
- Çekim 2, 2.5-5 sn: Kahraman yanlış kapıyı açar
- Çekim 3, 5-7.5 sn: Felaket: lav, köpekbalığı
- Çekim 4, 7.5-10 sn: Yazı: 'Only 1% can solve'

### Prompt iskeleti

LLM senaryodaki süslü parantezleri (`{kahraman}` vb.) doldurur, her çekimi tek eylem ve bitiş pozuyla İngilizce yazar.

```text
Vertical 9:16 hyperrealistic or Pixar-quality 3D video, 10 seconds, exactly 4 shots in this order with hard cuts. Characters look exactly like the reference images (Image 1, Image 2, ...) in every shot. No humans. No speech, no lip movement.
Shot 1, 0 to 2.5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 2, 2.5 to 5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 3, 5 to 7.5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 4, 7.5 to 10 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Sound: [diegetic sounds in order], [music].
```

### Altyazı

Kompozitte ffmpeg drawtext, çekim başına bir satır, çok kısa İngilizce; kelime bütçesi floor(sn × 2,8 × 0,9).

### Varyantlar

- **doğru seçim:** Son çekimde geri sarılır, doğru kapı, hazine
- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, görüntü siyah-beyaza döner, ses tek bir notada kalır; yazı yok. ffmpeg ile kurguda: son 3 sn `setpts=2*PTS,hue=s=0`.
