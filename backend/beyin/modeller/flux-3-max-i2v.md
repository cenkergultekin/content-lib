---
tip: model
ad: flux-3-max-i2v
endpoint: blackforestlabs/flux-3-max/image-to-video
gorev: klip
girdi: kare
fiyat: "0.17 $/sn liste (720p); 2026-11-23 ile 2026-12-07 UTC arası 0.1105 $/sn kampanya"
sure: "tamsayı 5-20 sn"
ses: yerlesik
negative_prompt: hayir
prompt_yapisi: serbest
durum: aday
---

# Flux 3 Max, görüntüden video

Cenker'in karakterli hikaye türleri için seçtiği klip modeli (2026-11-28). Başlangıç karesini alır, isteğe bağlı bitiş karesi (`end_image_url`), sesi kendisi üretir (`generate_audio`). Karakter referansı almaz: karakter sürekliliği seedream edit ile karakter görselinden üretilen sahne karelerinden gelir.

## Ne zaman

- Giydirilmiş hayvan ve obje karakterli anlatı sahneleri; 5 sn altı çekim gerekmiyorsa.
- Bir vuruş tek çekimde 5-20 sn sürebilir; kısa tepki çekimleri için en az 5 sn üretilip kurguda kırpılır.

## Prompt yapısı

Kare içeriğini tekrar anlatmaz; karakterin ne yaptığını, duygusunu ve kamerayı anlatır. Karakterler her sahnede aynı mutlak tarifle anılır.

```text
[character by fixed description] [one continuous action with emotional beat]. [Secondary motion: snow, steam, cloth]. [Camera: one motivated move or locked off]. [Lighting stays as in the frame].
Sound: [diegetic sounds in order], [ambient bed], no dialogue.
```

- Ağız hareketli replik yok; konuşma altyazıyla kompozitte.
- Kıyafet yazıları (tişört "fal", şapka "gpu poor.") karede var; prompt'ta "keeps the same clothes" denir, yazı tekrar tarif edilmez.

## Ayar

| Alan | Değer | Varsayılan |
| --- | --- | --- |
| `prompt` * | string |  |
| `image_url` * | string |  |
| `end_image_url` | string |  |
| `duration` | 5-20 tamsayı | `5` |
| `resolution` | `720p`, `1080p`, `2K`, `4K` | `720p` |
| `aspect_ratio` | `auto`, `9:16`, `16:9`, ... | `auto` |
| `generate_audio` | boolean | `true` |
| `reasoning_level` | `low`, `high` | `high` |
