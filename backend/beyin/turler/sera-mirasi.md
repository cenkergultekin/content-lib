---
tip: tur
ad: sera-mirasi
etiket: sera mirası
grup: karakter dramı
rota:
  kare: seedream-5-5
  klip: omni-flash-1-2-reference
  yedek_klip: flux-3-max-i2v
  ses: yerlesik
hareket: orta
altyazi: true
sure: 15
insan: false
karakter_tipi: obje-kafali
anlatim: seslendirme-diyalog
viral_sure: 70 sn civarı (bölüm başına)
kurallar:
  - sahne
  - sureklilik
  - gercekcilik
  - kompozit
  - maliyet
  - senaryo
durum: sablon
---

# sera mirası

## Şablon

Bitki karakterleriyle iki bölümlü aile melodramı. Ailenin dışladığı karakter elinde kalan küçük bir ipucunu izler; ilk bölüm bir soruyla biter, ikincisi cevabı gösterir.

- Grup: karakter dramı. Hareket: orta. Süre: 15 sn, 7 çekim. Altyazı: var. Karakter tipi: obje-kafali. Anlatım: seslendirme-diyalog. Viral örnek uzunluğu: 70 sn civarı (bölüm başına). İnsan yok.
- Klip: `omni-flash-1-2-reference`, yedek `flux-3-max-i2v`. Karakter görseli seedream 5.5 (0,05 $): Lacivert önlüklü nar bahçıvanı, krem ceketli enginar kuzen ve mor eşarplı mor lahana komşu. Bitki yüzeyleri ve yaprak dokuları belirgin, insanı andıran ifadeler.. Storyboard karesi yok.
- Viral örnekler: https://www.tiktok.com/@aivideostar4/video/7706063022241959182 (23,7M), https://www.tiktok.com/@aivideostar4/video/7706067830642445581 (10,1M).

### Senaryo

- Çekim 1, 0-2.1 sn: Kuzen kovanın kulpunu bahçıvana doğru iter
- Çekim 2, 2.1-4.3 sn: Nar kovanın dibindeki işareti görür
- Çekim 3, 4.3-6.4 sn: Komşu seranın kapısında suyun kesildiğini söyler
- Çekim 4, 6.4-8.6 sn: Nar vananın kolunu kavrar
- Çekim 5, 8.6-10.7 sn: Vana döner ve kuru oluğa su yürür
- Çekim 6, 10.7-12.9 sn: Komşular ilk kasaları toplar
- Çekim 7, 12.9-15 sn: Nar yedek anahtarı komşusuna verir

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
