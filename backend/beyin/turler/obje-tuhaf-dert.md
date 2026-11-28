---
tip: tur
ad: obje-tuhaf-dert
etiket: obje tuhaf dert
grup: karakter dramı
rota:
  kare: seedream-5-5
  klip: flux-3-max-i2v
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
karakter_tipi: obje-kafali
anlatim: seslendirme-diyalog
viral_sure: ~60 sn
---

# obje tuhaf dert

## Şablon

Vücutta saçma bir dert büyür; dert hem sorun hem çözüm olur; sonunda yeni bir tehlike.

- Grup: karakter dramı. Hareket: orta. Süre: 15 sn, 7 çekim. Altyazı: var. Karakter tipi: obje-kafali. Anlatım: seslendirme-diyalog. Viral örnek uzunluğu: ~60 sn. İnsan yok.
- Klip: `flux-3-max-i2v`, yedek `omni-flash-1-2-reference`. Karakter görseli seedream 5.5 (0,05 $): Mutfak eşyası kafalı çift: kaşık koca, fincan kafalı hamile eş; tencere kafalı doktor, tava kafalı müşteriler.. FLUX her çekimi o çekimin storyboard karesinden başlatır.
- Viral örnekler: Del1bjCKeo1 7.8M.

### Senaryo

- Çekim 1, 0-2.1 sn: Uyuyan eşin ağzından tuhaf ağaç çıkar
- Çekim 2, 2.1-4.3 sn: Koca görüp koşar
- Çekim 3, 4.3-6.4 sn: Ambulans ve hastane
- Çekim 4, 6.4-8.6 sn: Doktor: çok pahalı
- Çekim 5, 8.6-10.7 sn: Budları pazarda satar
- Çekim 6, 10.7-12.9 sn: Para çuvalıyla döner
- Çekim 7, 12.9-15 sn: Testere ve sonuç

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

### Altyazı

Kompozitte ffmpeg drawtext, çekim başına bir satır, çok kısa İngilizce; kelime bütçesi floor(sn × 2,8 × 0,9).

### Varyantlar

- **son vuruş:** Son vuruş tuhaflığın beklenmedik sonucunu gösterir; hikâye kapanır, 'to be continued' yok.
- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, siyah-beyaza döner, ses kısılır; yazı yok (lib/kurgu.ts sbSon).
