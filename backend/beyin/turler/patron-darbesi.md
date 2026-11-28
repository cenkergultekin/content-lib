---
tip: tur
ad: patron-darbesi
etiket: patron darbesi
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
karakter_tipi: stilize-insansi
anlatim: seslendirme-diyalog
viral_sure: ~108 sn
---

# patron darbesi

## Şablon

Kibirli zengin patron ile sokaktan gelen genç; altın piramitli şirkette güç el değiştirir, patron her şeyini kaybedip ağlar.

- Grup: karakter dramı. Hareket: orta. Süre: 15 sn, 7 çekim. Altyazı: var. Karakter tipi: stilize-insansi. Anlatım: seslendirme-diyalog. Viral örnek uzunluğu: ~108 sn. İnsan yok.
- Klip: `flux-3-max-i2v`, yedek `omni-flash-1-2-reference`. Karakter görseli seedream 5.5 (0,05 $): Kibirli patron: güneş gözlüklü, altın zincirli, 'RICH AF' tişörtlü böcek, pembe flamingo şamandıra. Genç güvercin: altın bandana, 'LILSAX' tişörtü, zincirler. Ofis hayvanları: su aygırı, kunduz, fil, mirket ekibi, bulldog polis.. FLUX her çekimi o çekimin storyboard karesinden başlatır.
- Viral örnekler: DgMdfsfBleT 644.5K, Df-Ppr1hToM 2.1M.

### Senaryo

- Çekim 1, 0-2.1 sn: Patron şamandırayla altın saçar
- Çekim 2, 2.1-4.3 sn: Güvercin altın yığınında mikrofonda
- Çekim 3, 4.3-6.4 sn: Ofiste çalışanlar ve altın piramit
- Çekim 4, 6.4-8.6 sn: Polis şapkası güvercine geçer
- Çekim 5, 8.6-10.7 sn: Mirket ekibi ona dizilir
- Çekim 6, 10.7-12.9 sn: Patron her şeyini kaybeder
- Çekim 7, 12.9-15 sn: Altınların içinde ağlar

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
