---
tip: tur
ad: yemek-intikam
etiket: yemek intikam
grup: karakter dramı
rota:
  kare: seedream-5-5
  klip: omni-flash-1-2-reference
  yedek_klip: flux-3-max-i2v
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
karakter_tipi: obje-kafali
anlatim: seslendirme-diyalog
viral_sure: 75-130 sn
---

# yemek intikam

## Şablon

Herkesin canavar sandığı karakter aslında iyidir; gerçek kötü en masum görünen çıkar.

- Grup: karakter dramı. Hareket: yogun. Süre: 15 sn, 7 çekim. Altyazı: var. Karakter tipi: obje-kafali. Anlatım: seslendirme-diyalog. Viral örnek uzunluğu: 75-130 sn. İnsan yok.
- Klip: `omni-flash-1-2-reference`, yedek `flux-3-max-i2v`. Karakter görseli seedream 5.5 (0,05 $): Meyve ve sebze kafalı insansı karakterler; görünüşü korkutucu ama iyi kalpli kahraman (kirli muz adam), yargılayan kalabalık (elma, şeftali kadınlar), sırrı olan kadın (çilek).. Storyboard karesi yok.
- Viral örnekler: 7705910682461506822 2.5M, 7695740578675363102 1.4M, DetCB8mMFf3 1.6M.

### Senaryo

- Çekim 1, 0-2.1 sn: TV'de kaçak hasta haberi
- Çekim 2, 2.1-4.3 sn: Sokakta muz adam, elinde gazete
- Çekim 3, 4.3-6.4 sn: Kalabalık onu kovar
- Çekim 4, 6.4-8.6 sn: Kayıp kızı ailesine götürür
- Çekim 5, 8.6-10.7 sn: Polis onu arar
- Çekim 6, 10.7-12.9 sn: Çilek kadınla yüzleşme
- Çekim 7, 12.9-15 sn: Gerçek kötü telefonda güler

### Prompt iskeleti

LLM senaryodaki süslü parantezleri (`{kahraman}` vb.) doldurur, her çekimi tek eylem ve bitiş pozuyla İngilizce yazar.

```text
Vertical 9:16 hyperrealistic or Pixar-quality 3D video, 15 seconds, exactly 7 shots in this order with hard cuts. Characters look exactly like the reference images (Image 1, Image 2, ...) in every shot. No humans. No speech, no lip movement.
Shot 1, 0 to 2.1 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 2, 2.1 to 4.3 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 3, 4.3 to 6.4 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 4, 6.4 to 8.6 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 5, 8.6 to 10.7 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 6, 10.7 to 12.9 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 7, 12.9 to 15 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Sound: [diegetic sounds in order], [music].
```

Omni filtresi: çocuk ya da kız görünümlü karakter tehlikedeyse ad cinsiyetsiz, tehlike çizgi film diliyle; ambalajda "plain unbranded".

### Altyazı

Kompozitte ffmpeg drawtext, çekim başına bir satır, çok kısa İngilizce; kelime bütçesi floor(sn × 2,8 × 0,9).

### Varyantlar

- **son vuruş:** Son vuruş tuhaflığın beklenmedik sonucunu gösterir; hikâye kapanır, 'to be continued' yok.
- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, siyah-beyaza döner, ses kısılır; yazı yok (lib/kurgu.ts sbSon).
