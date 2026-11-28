---
tip: tur
ad: hibrit-yaratik
etiket: hibrit yaratık
grup: absürt
rota:
  kare: seedream-5-5
  klip: h3-reference
  yedek_klip: omni-flash-1-2-reference
  ses: yerlesik
hareket: orta
altyazi: false
sure: 10
insan: false
kurallar:
  - sahne
  - sureklilik
  - gercekcilik
  - kompozit
  - maliyet
  - senaryo
durum: sablon
karakter_tipi: gercekci-dogal
anlatim: sessiz
viral_sure: bilinmiyor
---

# hibrit yaratık

## Şablon

Çizimden gerçeğe ya da gerçek doğada ilk görünüş; yaratık yavaşça ortaya çıkar.

- Grup: absürt. Hareket: orta. Süre: 10 sn, 3 çekim. Altyazı: yok. Karakter tipi: gercekci-dogal. Anlatım: sessiz. Viral örnek uzunluğu: bilinmiyor. İnsan yok.
- Klip: `h3-reference`, yedek `omni-flash-1-2-reference`. Karakter görseli seedream 5.5 (0,05 $): iki hayvanın karışımı gerçekçi yaratık. Storyboard karesi yok.
- Viral örnekler: DfPVCE2Ptyi 1.8M, 7704606891569057054 481.5K.

### Senaryo

- Çekim 1, 0-3.3 sn: Kağıtta çizim ya da sisli çalı
- Çekim 2, 3.3-6.7 sn: Çizim canlanır ya da çalı aralanır
- Çekim 3, 6.7-10 sn: Yaratık tam görünür, kamera açılır

### Prompt iskeleti

LLM senaryodaki süslü parantezleri (`{kahraman}` vb.) doldurur, her çekimi tek eylem ve bitiş pozuyla İngilizce yazar.

```text
Vertical 9:16 hyperrealistic or Pixar-quality 3D video, 10 seconds, exactly 3 shots in this order with hard cuts. Characters look exactly like the reference images (Image 1, Image 2, ...) in every shot. No humans. No speech, no lip movement.
Shot 1, 0 to 3.3 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 2, 3.3 to 6.7 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 3, 6.7 to 10 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Sound: [diegetic sounds in order], [music].
```

### Altyazı

Yazı yok; anlam görüntüden. Varyant olarak yavaş çekim siyah-beyaz son kullanılabilir.

### Varyantlar

- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, görüntü siyah-beyaza döner, ses tek bir notada kalır; yazı yok. ffmpeg ile kurguda: son 3 sn `setpts=2*PTS,hue=s=0`.
- **evcil:** Yaratık bir evde kanepede uyuyor
