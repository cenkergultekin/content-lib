---
tip: tur
ad: patron-darbesi
etiket: patron darbesi
grup: karakter dramı
rota:
  kare: seedream-5-5
  klip: h3-reference
  yedek_klip: omni-flash-1-2-reference
  ses: yerlesik
hareket: orta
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
viral_sure: bilinmiyor
---

# patron darbesi

## Şablon

Kurumsal güç savaşı absürt servet metaforlarıyla; replikler altyazıda, son darbe.

- Grup: karakter dramı. Hareket: orta. Süre: 15 sn, 4 çekim. Altyazı: var. Karakter tipi: stilize-insansi. Anlatım: seslendirme-diyalog. Viral örnek uzunluğu: bilinmiyor. İnsan yok.
- Klip: `h3-reference`, yedek `omni-flash-1-2-reference`. Karakter görseli seedream 5.5 (0,05 $): altın zincirli böcek patron ve genç güvercin çırak. Storyboard karesi yok.
- Viral örnekler: DgMdfsfBleT 644.5K, 7682334344362396950 1.4M.

### Senaryo

- Çekim 1, 0-3.8 sn: Kanca: {patron} kameraya 'You need to learn business'
- Çekim 2, 3.8-7.5 sn: {çırak} işi öğrenir, altın yığılır
- Çekim 3, 7.5-11.3 sn: Toplantıda gerilim
- Çekim 4, 11.3-15 sn: Darbe: {çırak} koltuğa oturur, {patron} kapı dışarı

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

Kompozitte ffmpeg drawtext, çekim başına bir satır, çok kısa İngilizce; kelime bütçesi floor(sn × 2,8 × 0,9).

### Varyantlar

- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, görüntü siyah-beyaza döner, ses tek bir notada kalır; yazı yok. ffmpeg ile kurguda: son 3 sn `setpts=2*PTS,hue=s=0`.
- **iş görüşmesi:** Aynı dakikada işe alınıp emekli olma esprisi
