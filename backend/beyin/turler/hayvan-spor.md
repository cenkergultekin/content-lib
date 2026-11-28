---
tip: tur
ad: hayvan-spor
etiket: hayvan spor
grup: hayvan hikayesi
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
karakter_tipi: gercekci-dogal
anlatim: sessiz
viral_sure: 10-20 sn
---

# hayvan spor

## Şablon

Hangi hayvan kazanacak merakı: tek bir spor anı, yavaş çekim zirve, seyirci hayvanların tepkisi.

- Grup: hayvan hikayesi. Hareket: yogun. Süre: 10 sn, 4 çekim. Altyazı: yok. Karakter tipi: gercekci-dogal. Anlatım: sessiz. Viral örnek uzunluğu: 10-20 sn. İnsan yok.
- Klip: `omni-flash-1-2-reference`, yedek `h3-reference`. Karakter görseli seedream 5.5 (0,05 $): gerçekçi savan hayvanları, forma ya da tişörtle. Storyboard karesi yok.
- Viral örnekler: DfTlayKJIlf 6.8M, 7712127591695518998 2M.

### Senaryo

- Çekim 1, 0-2.5 sn: Hazırlık: {sporcu} pozisyon alır, seyirci hayvanlar
- Çekim 2, 2.5-5 sn: Hamle: şut ya da atlayış
- Çekim 3, 5-7.5 sn: Zirve: yavaş çekim kurtarış ya da iniş
- Çekim 4, 7.5-10 sn: Tepki: tribün çılgına döner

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
- **fail:** Zirvede komik başarısızlık
