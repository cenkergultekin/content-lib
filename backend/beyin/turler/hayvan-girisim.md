---
tip: tur
ad: hayvan-girisim
etiket: hayvan girişim
grup: hayvan hikayesi
rota:
  kare: seedream-5-5
  klip: flux-3-max-i2v
  yedek_klip: omni-flash-1-2-reference
  ses: yerlesik
hareket: orta
altyazi: false
sure: 15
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
anlatim: sessiz
viral_sure: ~73 sn
---

# hayvan girişim

## Şablon

Çöpten imparatorluğa hızlı montaj: absürt bir bolluk anı, iş kurma, zenginlik, sonda kovalamaca.

- Grup: hayvan hikayesi. Hareket: orta. Süre: 15 sn, 4 çekim. Altyazı: yok. Karakter tipi: stilize-insansi. Anlatım: sessiz. Viral örnek uzunluğu: ~73 sn. İnsan yok.
- Klip: `h3-reference`, yedek `omni-flash-1-2-reference`. Karakter görseli seedream 5.5 (0,05 $): iki giydirilmiş güvercin ya da sokak hayvanı. Storyboard karesi yok.
- Viral örnekler: 7682334344362396950 1.4M, DgMdfsfBleT 644.5K.

### Senaryo

- Çekim 1, 0-3.8 sn: Kanca: çöp kamyonu {kahraman}ların üstüne yığın döker
- Çekim 2, 3.8-7.5 sn: Yığından iş kurarlar: tezgah, ilk müşteri
- Çekim 3, 7.5-11.3 sn: Zincir büyür: tabela, kuyruk, para
- Çekim 4, 11.3-15 sn: Takım elbiseli büyük yırtıcılar kapıda, kaçış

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

### Altyazı

Yazı yok; anlam görüntüden. Varyant olarak yavaş çekim siyah-beyaz son kullanılabilir.

### Varyantlar

- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, görüntü siyah-beyaza döner, ses tek bir notada kalır; yazı yok. ffmpeg ile kurguda: son 3 sn `setpts=2*PTS,hue=s=0`.
- **patron darbesi:** Son çekimde çırak patronu koltuktan atar
