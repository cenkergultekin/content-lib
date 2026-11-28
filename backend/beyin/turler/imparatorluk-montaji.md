---
tip: tur
ad: imparatorluk-montaji
etiket: çöpten imparatorluk
grup: karakter dramı
rota:
  kare: seedream-5-5
  klip: flux-3-max-i2v
  yedek_klip: omni-flash-1-2-reference
  ses: yerlesik
hareket: orta
altyazi: false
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
anlatim: sessiz
viral_sure: ~62 sn
---

# imparatorluk montajı

## Şablon

Çöpten saçma bir ürün, sahte iş, hızla yükselen servet ve lüks, sonunda polis ve kaçış.

- Grup: karakter dramı. Hareket: orta. Süre: 15 sn, 7 çekim. Altyazı: yok. Karakter tipi: obje-kafali. Anlatım: sessiz. Viral örnek uzunluğu: ~62 sn. İnsan yok.
- Klip: `flux-3-max-i2v`, yedek `omni-flash-1-2-reference`. Karakter görseli seedream 5.5 (0,05 $): Tek yaramaz kahraman: odun kütüğü kafalı turuncu karakter (tung tung sahur tipi), önce yırtık kıyafet, sonra mor takım elbise.. FLUX her çekimi o çekimin storyboard karesinden başlatır.
- Viral örnekler: De7WfPqCQqv 3.4M, 7702118046659349782 3M.

### Senaryo

- Çekim 1, 0-2.1 sn: Çöplükte üzüm toplar
- Çekim 2, 2.1-4.3 sn: Makinede ezer, şişeler
- Çekim 3, 4.3-6.4 sn: Satar, para yığını
- Çekim 4, 6.4-8.6 sn: Takım elbise, lüks restoran
- Çekim 5, 8.6-10.7 sn: VIP BAR açılır
- Çekim 6, 10.7-12.9 sn: Spor araba önünde poz
- Çekim 7, 12.9-15 sn: Polis gelir, yatla kaçar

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

Yazı yok; anlam görüntüden. Varyant olarak yavaş çekim siyah-beyaz son kullanılabilir.

### Varyantlar

- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, siyah-beyaza döner, ses kısılır; yazı yok (lib/kurgu.ts sbSon).
- **yakalanma:** Son çekimde kafeste, kahkaha
