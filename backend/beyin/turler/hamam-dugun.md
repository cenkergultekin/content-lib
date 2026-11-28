---
tip: tur
ad: hamam-dugun
etiket: hamam böceği düğün
grup: hamam böceği
rota:
  kare: seedream-5-5
  klip: omni-flash-1-2-reference
  yedek_klip: h3-reference
  ses: yerlesik
hareket: yogun
altyazi: false
sure: 10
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

# hamam böceği düğün

## Şablon

Gerçekçi böcekler kibrit kutusu kürsülerde nikah, sonra Latin müziğiyle toplu dans.

- Grup: hamam böceği. Hareket: yogun. Süre: 10 sn, 4 çekim. Altyazı: yok. İnsan yok.
- Klip: `omni-flash-1-2-reference`, yedek `h3-reference`. Karakter görseli seedream 5.5 (0,05 $): gelinlik ve smokinli gerçekçi hamam böcekleri; damat Rocky olabilir. Storyboard karesi yok.
- Viral örnekler: DdB_ZtjMJeB 1M.

### Senaryo

- Çekim 1, 0-2.5 sn: Gelin ve damat kibrit kutularında oturur, 'You look beautiful'
- Çekim 2, 2.5-5 sn: Müzik başlar, misafir böcekler toplanır
- Çekim 3, 5-7.5 sn: Toplu dans, şişe kapağı pist
- Çekim 4, 7.5-10 sn: Geniş plan: tüm salon dans ediyor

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

Omni filtresi: çocuk ya da kız görünümlü karakter tehlikedeyse ad cinsiyetsiz, tehlike çizgi film diliyle; ambalajda "plain unbranded".

### Altyazı

Yazı yok; anlam görüntüden. Varyant olarak yavaş çekim siyah-beyaz son kullanılabilir.

### Varyantlar

- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, görüntü siyah-beyaza döner, ses tek bir notada kalır; yazı yok. ffmpeg ile kurguda: son 3 sn `setpts=2*PTS,hue=s=0`.
- **terlik baskını:** Dans ortasında terlik iner, herkes dağılır
