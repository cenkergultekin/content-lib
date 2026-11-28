---
tip: tur
ad: insan-skec
etiket: aile skeçleri
grup: insanlı
rota:
  kare: seedream-5-5
  klip: flux-3-max-i2v
  yedek_klip: omni-flash-1-2-reference
  ses: yerlesik
hareket: orta
altyazi: false
sure: 15
insan: true
kurallar:
  - sahne
  - sureklilik
  - gercekcilik
  - kompozit
  - maliyet
  - senaryo
durum: kenarda
karakter_tipi: cizgi-insan
anlatim: sessiz
viral_sure: ~93 sn derleme
---

# aile skeçleri

## Şablon

Arka arkaya bağımsız kısa skeçler; her biri bir kurulum ve hızlı punchline, yalnız müzik.

- Grup: insanlı. Hareket: orta. Süre: 15 sn, 3 çekim. Altyazı: yok. Karakter tipi: cizgi-insan. Anlatım: sessiz. Viral örnek uzunluğu: ~93 sn derleme. İnsan karakter var (3D çizgi film).
- Klip: `h3-reference`, yedek `omni-flash-1-2-reference`. Karakter görseli seedream 5.5 (0,05 $): 3D çizgi film çılgın büyükanne ve aile (karakter sayfası). Storyboard karesi yok.
- Viral örnekler: DfLAvPfTTUl 1.6M.

### Senaryo

- Çekim 1, 0-5 sn: Skeç 1: kasada ürünler uçarak sepete dolar
- Çekim 2, 5-10 sn: Skeç 2: büyükanne kaykayla market koridorunda
- Çekim 3, 10-15 sn: Skeç 3: büyükanne torununu yarışta geçer

### Prompt iskeleti

LLM senaryodaki süslü parantezleri (`{kahraman}` vb.) doldurur, her çekimi tek eylem ve bitiş pozuyla İngilizce yazar.

```text
Vertical 9:16 3D animated video, 15 seconds, exactly 3 shots in this order with hard cuts. Characters look exactly like the reference images (Image 1, Image 2, ...) in every shot. Cartoon humans only, no photoreal faces. No speech, no lip movement.
Shot 1, 0 to 5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 2, 5 to 10 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 3, 10 to 15 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Sound: [diegetic sounds in order], [music].
```

### Altyazı

Yazı yok; anlam görüntüden. Varyant olarak yavaş çekim siyah-beyaz son kullanılabilir.

### Varyantlar

- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, görüntü siyah-beyaza döner, ses tek bir notada kalır; yazı yok. ffmpeg ile kurguda: son 3 sn `setpts=2*PTS,hue=s=0`.
- **tek skeç:** Tek skeç 10 sn, daha uzun kurulum
