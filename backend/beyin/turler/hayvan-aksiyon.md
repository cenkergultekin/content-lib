---
tip: tur
ad: hayvan-aksiyon
etiket: hayvan aksiyon parodisi
grup: hayvan hikayesi
rota:
  kare: seedream-5-5
  klip: omni-flash-1-2-reference
  yedek_klip: h3-reference
  ses: yerlesik
hareket: yogun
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
durum: kenarda
karakter_tipi: stilize-insansi
anlatim: sessiz
viral_sure: bilinmiyor
---

# hayvan aksiyon parodisi

## Şablon

Soygun ya da kovalamaca filmi parodisi; ciddi sinema dili, saçma hayvan davranışı.

- Grup: hayvan hikayesi. Hareket: yogun. Süre: 15 sn, 4 çekim. Altyazı: yok. Karakter tipi: stilize-insansi. Anlatım: sessiz. Viral örnek uzunluğu: bilinmiyor. İnsan yok.
- Klip: `omni-flash-1-2-reference`, yedek `h3-reference`. Karakter görseli seedream 5.5 (0,05 $): giydirilmiş kedi ekibi (karakter sayfası). Storyboard karesi yok.
- Viral örnekler: Df15HBxoIr1 21.9M, 7704348358432902430 5.8M.

### Senaryo

- Çekim 1, 0-3.8 sn: Plan: ekip masada haritaya bakıyor
- Çekim 2, 3.8-7.5 sn: Giriş: lazerlerin arasından süzülme
- Çekim 3, 7.5-11.3 sn: Kaçış: araba kovalamacası, devrilen balık tezgahı
- Çekim 4, 11.3-15 sn: Ganimet: kasa açılır, içinden {ödül} çıkar

### Prompt iskeleti

LLM senaryodaki süslü parantezleri (`{kahraman}` vb.) doldurur, her çekimi tek eylem ve bitiş pozuyla İngilizce yazar.

```text
Vertical 9:16 hyperrealistic or Pixar-quality 3D video, 15 seconds, exactly 4 shots in this order with hard cuts. Characters look exactly like the reference images (Image 1, Image 2, ...) in every shot. No humans. No speech, no lip movement.
Shot 1, 0 to 3.8 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 2, 3.8 to 7.5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 3, 7.5 to 11.3 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 4, 11.3 to 15 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Sound: [diegetic sounds in order], [music].
```

Omni filtresi: çocuk ya da kız görünümlü karakter tehlikedeyse ad cinsiyetsiz, tehlike çizgi film diliyle; ambalajda "plain unbranded".

### Altyazı

Yazı yok; anlam görüntüden. Varyant olarak yavaş çekim siyah-beyaz son kullanılabilir.

### Varyantlar

- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, görüntü siyah-beyaza döner, ses tek bir notada kalır; yazı yok. ffmpeg ile kurguda: son 3 sn `setpts=2*PTS,hue=s=0`.
- **fail son:** Ganimet sıradan bir şey çıkar, ekip donakalır
