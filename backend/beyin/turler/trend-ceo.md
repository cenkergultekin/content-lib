---
tip: tur
ad: trend-ceo
etiket: trend CEO dizisi
grup: yeni konsept
rota:
  kare: seedream-5-5
  klip: flux-3-max-i2v
  yedek_klip: omni-flash-1-2-reference
  ses: yerlesik
hareket: orta
altyazi: true
sure: 15
insan: false
karakter_tipi: stilize-insansi
anlatim: altyazi
viral_sure: 45 sn hedef
kurallar:
  - sahne
  - sureklilik
  - gercekcilik
  - kompozit
  - maliyet
  - senaryo
durum: sablon
---

# trend CEO dizisi

## Şablon

Günün teknoloji ya da iş haberini, ünlüyü andıran tatlı bir hayvan CEO'nun pembe dizisi olarak anlatır; haberin dönüşü hikayenin dönüşüdür.

- Grup: yeni konsept. Hareket: orta. Süre: 15 sn, 5 çekim. Altyazı: var. Karakter tipi: stilize-insansi. Anlatım: altyazi. Viral örnek uzunluğu: 45 sn hedef. İnsan yok.
- Klip: `flux-3-max-i2v`, yedek `omni-flash-1-2-reference`. Karakter görseli seedream 5.5 (0,05 $): Gündemdeki ünlüyü andıran tatlı hayvan (birebir değil, imzası: deri ceket, gözlük ya da saç), şirket çalışanı hayvanlar; haysiyete saygılı, komik.. FLUX her çekimi o çekimin storyboard karesinden başlatır.
- Viral örnekler: konsept: patron darbesi kalıbı + günün trend konusu (topic ajanından).

### Senaryo

- Çekim 1, 0-3 sn: Sahnede ürün tanıtımı, alkış
- Çekim 2, 3-6 sn: Gece son GPU kasaya
- Çekim 3, 6-9 sn: Sabah kasa boş
- Çekim 4, 9-12 sn: Kaçıran böcek yakalanır
- Çekim 5, 12-15 sn: CEO ceketini ona giydirir

### Prompt iskeleti

LLM senaryodaki süslü parantezleri (`{kahraman}` vb.) doldurur, her çekimi tek eylem ve bitiş pozuyla İngilizce yazar.

```text
Vertical 9:16 hyperrealistic or Pixar-quality 3D video, 15 seconds, exactly 5 shots in this order with hard cuts. Characters look exactly like the reference images (Image 1, Image 2, ...) in every shot. No humans. No speech, no lip movement.
Shot 1, 0 to 3 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 2, 3 to 6 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 3, 6 to 9 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 4, 9 to 12 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 5, 12 to 15 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Sound: [diegetic sounds in order], [music].
```

### Altyazı

Kompozitte ffmpeg drawtext, çekim başına bir satır, çok kısa İngilizce; kelime bütçesi floor(sn × 2,8 × 0,9).

### Varyantlar

- **son vuruş:** Son vuruş tuhaflığın beklenmedik sonucunu gösterir; hikâye kapanır, 'to be continued' yok.
- **marka anı:** Ürün ya da logo sahnede doğal bir nesne olarak
