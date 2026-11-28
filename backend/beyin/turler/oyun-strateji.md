---
tip: tur
ad: oyun-strateji
etiket: strateji oyun reklamı
grup: oyun reklamı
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
viral_sure: 15-30 sn
---

# strateji oyun reklamı

## Şablon

Sinematik strateji oyunu reklamı: küçük köy, ordu büyür, dev savaş, kale yükselir; sonda 'Build your kingdom' kartı.

- Grup: oyun reklamı. Hareket: yogun. Süre: 15 sn, 4 çekim. Altyazı: var. Karakter tipi: stilize-insansi. Anlatım: seslendirme-diyalog. Viral örnek uzunluğu: 15-30 sn. İnsan yok.
- Klip: `omni-flash-1-2-reference`, yedek `h3-reference`. Karakter görseli seedream 5.5 (0,05 $): maskot komutan (mor kaplan zırhlı), ordular ve kale. Storyboard karesi yok.
- Viral örnekler: doğrulanmadı: Rise of Kingdoms reklam kalıbı, vidIQ kredisi bitti.

### Senaryo

- Çekim 1, 0-3.8 sn: Kanca: küçük ahşap köy saldırı altında
- Çekim 2, 3.8-7.5 sn: Komutan {maskot} orduyu toplar
- Çekim 3, 7.5-11.3 sn: Dev meydan savaşı, kuş bakışı
- Çekim 4, 11.3-15 sn: Kale altın ışıkla yükselir, son kart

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

- **seçim:** İki yol: savaş ya da ittifak, ekranda seçim butonu
- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, görüntü siyah-beyaza döner, ses tek bir notada kalır; yazı yok. ffmpeg ile kurguda: son 3 sn `setpts=2*PTS,hue=s=0`.
