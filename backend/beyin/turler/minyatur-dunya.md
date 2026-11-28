---
tip: tur
ad: minyatur-dunya
rota:
  kare: seedream-5-5
  klip: flux-3-max-i2v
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
sure: 15
insan: false
karakter_tipi: gercekci-giydirilmis
anlatim: sessiz
viral_sure: ~30 sn
---

# minyatur-dunya

Gövde henüz yazılmadı: `POST /api/beyin/minyatur-dunya` türün viral örneklerinden yazar, frontmatter korunur.

## Şablon

Arka arkaya üç minik felaket, her birini dev bir el ev eşyasıyla çözer, sakinler sevinir.

- Grup: absürt. Hareket: orta. Süre: 15 sn, 5 çekim. Altyazı: yok. Karakter tipi: gercekci-giydirilmis. Anlatım: sessiz. Viral örnek uzunluğu: ~30 sn. İnsan yok.
- Klip: `flux-3-max-i2v`, yedek `omni-flash-1-2-reference`. Karakter görseli seedream 5.5 (0,05 $): Minik sakinler (hayvan ya da sebze figürleri) ve dev bir pençe ya da el; ev eşyası araçlar (silikon tabancası, kulak çubuğu, sünger).. FLUX her çekimi o çekimin storyboard karesinden başlatır.
- Viral örnekler: DfcDhzjMZOd 11.7M, Dfk924SMgAQ 5M, DfPC6CJMps_ 1.5M.

### Senaryo

- Çekim 1, 0-3 sn: Barajda çatlak, endişeli sakinler
- Çekim 2, 3-6 sn: Silikon tabancasıyla kapatma
- Çekim 3, 6-9 sn: Petrol sızan liman, kulak çubuğu
- Çekim 4, 9-12 sn: Sel basmış sokak, sünger
- Çekim 5, 12-15 sn: Sakinler sevinir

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

Yazı yok; anlam görüntüden. Varyant olarak yavaş çekim siyah-beyaz son kullanılabilir.

### Varyantlar

- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, siyah-beyaza döner, ses kısılır; yazı yok (lib/kurgu.ts sbSon).
- **yanlış alet:** Dev el yanlış eşyayla işi büyütür
