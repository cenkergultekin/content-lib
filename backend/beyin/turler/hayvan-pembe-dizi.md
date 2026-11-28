---
tip: tur
ad: hayvan-pembe-dizi
etiket: hayvan pembe dizi
grup: hayvan hikayesi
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
karakter_tipi: stilize-insansi
anlatim: altyazi
viral_sure: 65-110 sn
---

# hayvan pembe dizi

## Şablon

Emekçi kahraman aldatılır ve kovulur; tesadüfen zengin birine iyilik eder, evlenip patron olur; hainler onun işçisi olur.

- Grup: hayvan hikayesi. Hareket: yogun. Süre: 15 sn, 7 çekim. Altyazı: var. Karakter tipi: stilize-insansi. Anlatım: altyazi. Viral örnek uzunluğu: 65-110 sn. İnsan yok.
- Klip: `omni-flash-1-2-reference`, yedek `flux-3-max-i2v`. Karakter görseli seedream 5.5 (0,05 $): İnsan gibi giyinmiş köpek ve kedi karakterler: emekçi kahraman (iş tulumu), hain sevgili (pembe tayt, telefon), zengin rakip (takım elbise, spor araba), güvenlik görevlisi sırtlanlar.. Storyboard karesi yok.
- Viral örnekler: 7703264171399433504 4.4M, 7708848375310945558 4.3M, DgJeMa3JDsR 3.3M.

### Senaryo

- Çekim 1, 0-2.1 sn: Kapıda veda, kapı kapanır
- Çekim 2, 2.1-4.3 sn: Telefon mesajı: 'Baby, he's gone'
- Çekim 3, 4.3-6.4 sn: Kahraman camdan ikisini görür, cam kırılır
- Çekim 4, 6.4-8.6 sn: Güvenlik onu sokağa atar
- Çekim 5, 8.6-10.7 sn: Zengin birini haydutlardan kurtarır
- Çekim 6, 10.7-12.9 sn: Düğün ve patron koltuğu
- Çekim 7, 12.9-15 sn: Hainler onun binasının camlarını siler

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
