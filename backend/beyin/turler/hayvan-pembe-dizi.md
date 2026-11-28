---
tip: tur
ad: hayvan-pembe-dizi
etiket: hayvan pembe dizi
grup: hayvan hikayesi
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
karakter_tipi: stilize-insansi
anlatim: seslendirme-diyalog
viral_sure: '65-85 sn, Part 1'
---

# hayvan pembe dizi

## Şablon

Melodram: ihanet, kaza, hamilelik; karakterler abartılı ciddi, olaylar ani. Part 1 diye biter.

- Grup: hayvan hikayesi. Hareket: yogun. Süre: 15 sn, 4 çekim. Altyazı: var. Karakter tipi: stilize-insansi. Anlatım: seslendirme-diyalog. Viral örnek uzunluğu: 65-85 sn, Part 1. İnsan yok.
- Klip: `omni-flash-1-2-reference`, yedek `h3-reference`. Karakter görseli seedream 5.5 (0,05 $): insan gibi giyinmiş kedi ve domuz hibrit karakterler (karakter sayfası). Storyboard karesi yok.
- Viral örnekler: 7708848375310945558 4.3M, DgJeMa3JDsR 3.3M, 7688701203936562454 858.7K.

### Senaryo

- Çekim 1, 0-3.8 sn: Kanca: ani darbe ya da kaza, {kurban} yere düşüyor
- Çekim 2, 3.8-7.5 sn: {hain} yeni partnerle uzaklaşıyor, {kurban} izliyor
- Çekim 3, 7.5-11.3 sn: {kurban} tek başına zorlanıyor (tekerlekli sandalye, yağmur)
- Çekim 4, 11.3-15 sn: Dönüş: beklenmedik biri yardıma geliyor, 'Part 1'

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

- **intikam:** Son çekim kurbanın güçlenmiş dönüşü
- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, görüntü siyah-beyaza döner, ses tek bir notada kalır; yazı yok. ffmpeg ile kurguda: son 3 sn `setpts=2*PTS,hue=s=0`.
