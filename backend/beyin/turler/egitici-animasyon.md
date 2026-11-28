---
tip: tur
ad: egitici-animasyon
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
durum: kenarda
etiket: 3D bilgi simülasyonu
grup: insanlı
hareket: dusuk
altyazi: true
sure: 15
insan: true
karakter_tipi: cizgi-insan
anlatim: seslendirme-diyalog
viral_sure: 30-60 sn
---

# egitici-animasyon

Gövde henüz yazılmadı: `POST /api/beyin/egitici-animasyon` türün viral örneklerinden yazar, frontmatter korunur.

## Şablon

'Bunu hiç görmemiştim': saydam vücutta ya da makinede bir süreç içeriden adım adım.

- Grup: insanlı. Hareket: dusuk. Süre: 15 sn, 4 çekim. Altyazı: var. Karakter tipi: cizgi-insan. Anlatım: seslendirme-diyalog. Viral örnek uzunluğu: 30-60 sn. İnsan karakter var (3D çizgi film).
- Klip: `h3-reference`, yedek `omni-flash-1-2-reference`. Karakter görseli seedream 5.5 (0,05 $): saydam 3D vücut ya da mekanizma; karakter görseli gerekmez. Storyboard karesi yok.
- Viral örnekler: 7710035002070682894 9.8M, 7706497207561768224 6.9M, 7702911677179776286 6.3M.

### Senaryo

- Çekim 1, 0-3.8 sn: Kanca: {nesne} vücuda girer
- Çekim 2, 3.8-7.5 sn: Sürecin ilk adımı yakın plan
- Çekim 3, 7.5-11.3 sn: Dönüşüm
- Çekim 4, 11.3-15 sn: Sonuç ve kısa bilgi yazısı

### Prompt iskeleti

LLM senaryodaki süslü parantezleri (`{kahraman}` vb.) doldurur, her çekimi tek eylem ve bitiş pozuyla İngilizce yazar.

```text
Vertical 9:16 3D animated video, 15 seconds, exactly 4 shots in this order with hard cuts. Characters look exactly like the reference images (Image 1, Image 2, ...) in every shot. Cartoon humans only, no photoreal faces. No speech, no lip movement.
Shot 1, 0 to 3.8 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 2, 3.8 to 7.5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 3, 7.5 to 11.3 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 4, 11.3 to 15 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Sound: [diegetic sounds in order], [music].
```

### Altyazı

Kompozitte ffmpeg drawtext, çekim başına bir satır, çok kısa İngilizce; kelime bütçesi floor(sn × 2,8 × 0,9).

### Varyantlar

- **anlatımsız:** Yalnız efekt sesi, altyazısız
- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, görüntü siyah-beyaza döner, ses tek bir notada kalır; yazı yok. ffmpeg ile kurguda: son 3 sn `setpts=2*PTS,hue=s=0`.
