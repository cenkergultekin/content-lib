---
tip: tur
ad: minyatur-dunya
rota:
  kare: seedream-5-5
  klip: h3-reference
  yedek_klip: omni-flash-1-2-reference
  ses: yerlesik
kurallar:
  - sahne
  - sureklilik
  - gercekcilik
  - kompozit
  - maliyet
  - senaryo
durum: sablon
etiket: minyatür dünya
grup: absürt
hareket: orta
altyazi: false
sure: 10
insan: false
karakter_tipi: gercekci-giydirilmis
anlatim: sessiz
viral_sure: 10-20 sn
---

# minyatur-dunya

Gövde henüz yazılmadı: `POST /api/beyin/minyatur-dunya` türün viral örneklerinden yazar, frontmatter korunur.

## Şablon

Minik kasabada felaket, dev bir el ev eşyasıyla çözer, sakinler sevinir.

- Grup: absürt. Hareket: orta. Süre: 10 sn, 4 çekim. Altyazı: yok. Karakter tipi: gercekci-giydirilmis. Anlatım: sessiz. Viral örnek uzunluğu: 10-20 sn. İnsan yok.
- Klip: `h3-reference`, yedek `omni-flash-1-2-reference`. Karakter görseli seedream 5.5 (0,05 $): dev el yerine maskotun pençesi; minik sakinler hayvan ya da sebze. Storyboard karesi yok.
- Viral örnekler: DfcDhzjMZOd 11.7M, Dfk924SMgAQ 5M, DfPC6CJMps_ 1.5M.

### Senaryo

- Çekim 1, 0-2.5 sn: Felaket: kirli ya da kızıl su, minik sakinler endişeli
- Çekim 2, 2.5-5 sn: Dev pençe {ev eşyası}yla iner
- Çekim 3, 5-7.5 sn: Su berraklaşır
- Çekim 4, 7.5-10 sn: Sakinler kollarını kaldırır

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

### Altyazı

Yazı yok; anlam görüntüden. Varyant olarak yavaş çekim siyah-beyaz son kullanılabilir.

### Varyantlar

- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, görüntü siyah-beyaza döner, ses tek bir notada kalır; yazı yok. ffmpeg ile kurguda: son 3 sn `setpts=2*PTS,hue=s=0`.
- **yanlış alet:** Pençe yanlış eşyayla işi büyütür
