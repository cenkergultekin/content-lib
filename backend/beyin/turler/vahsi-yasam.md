---
tip: tur
ad: vahsi-yasam
etiket: vahşi yaşam dramı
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
viral_sure: 10-30 sn
---

# vahşi yaşam dramı

## Şablon

Belgesel görünümlü uydurma av ya da koruma anı; gerilim ve anne-yavru duygusu. Kan yok.

- Grup: hayvan hikayesi. Hareket: yogun. Süre: 10 sn, 4 çekim. Altyazı: yok. Karakter tipi: gercekci-dogal. Anlatım: sessiz. Viral örnek uzunluğu: 10-30 sn. İnsan yok.
- Klip: `omni-flash-1-2-reference`, yedek `h3-reference`. Karakter görseli seedream 5.5 (0,05 $): giydirilmemiş gerçekçi hayvanlar; maskot yok. Storyboard karesi yok.
- Viral örnekler: 7709597076178504983 15.8M, 7691941091737652494 5.1M, DeDP7vIPOW5 2.5M.

### Senaryo

- Çekim 1, 0-2.5 sn: Geniş belgesel plan: {avcı} {av}ı fark eder
- Çekim 2, 2.5-5 sn: Yaklaşma: alçak açı, sessizlik
- Çekim 3, 5-7.5 sn: Atak: ani hareket, toz
- Çekim 4, 7.5-10 sn: Sonuç: anne araya girer ya da av kaçar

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
- **beklenmedik dostluk:** Atak yerine avcı yavruyu korur
