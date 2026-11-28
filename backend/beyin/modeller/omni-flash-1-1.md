---
tip: model
ad: omni-flash-1-1
endpoint: google/gemini-omni-flash/v1.1/image-to-video
gorev: klip
girdi: kare
fiyat: "şemada 0.03 $/sn; 2026-11-28 ölçümü 32 sn + 6 seedream = 3,40 $, yani klip ~0,10 $/sn"
sure: "tamsayı 3-10 sn, varsayılan 8"
ses: "var, klip kendi sesiyle gelir (2026-11-28 denemesi)"
negative_prompt: hayir
prompt_yapisi: serbest
durum: aday
---

# Gemini Omni Flash 1.1, görüntüden video

Cenker'in H3 Max yerine denemek istediği model (2026-11-28). Referans sürümü `google/gemini-omni-flash/v1.1/reference-to-video` görsel ve video referansı alır (`image_urls`, `reference_video_urls`).

## Ne zaman

- Tek çekim tırmanma (kesim sayacı) ve kısa anlatı çekimleri; ucuz.
- Karakterli türde referans sürümü: karakter sayfaları `image_urls` ile.

## Prompt yapısı

Fal skill'lerinde bu model için doğrulanmış gramer yok. Serbest betim, SCLCAM sırası, tek kesintisiz hareket, sonda ses cümlesi:

```text
[slot-composed shot] of [subject with material] in [place with three concrete details]. [One continuous physical action, cause and effect]. [Camera: locked off / one motivated move]. [Lighting and grade].
Sound: [material-specific sounds in order], [ambient bed].
```

- `negative_prompt` alanı yok: kaçınılan şey olumlu cümleyle.
- Sesi üretip üretmediği şemadan anlaşılmıyor; ilk denemede ölçülecek.

## Ayar

<!-- ayar -->
`google/gemini-omni-flash/v1.1/image-to-video` şeması, 2026-11-28. * zorunlu.

| Alan | Değer | Varsayılan |
| --- | --- | --- |
| `image_url` * | string |  |
| `resolution` | `360p`, `720p`, `1080p`, `4k` | `"720p"` |
| `aspect_ratio` | `16:9`, `9:16` | `"16:9"` |
| `end_image_url` | string |  |
| `duration` | integer | `8` |
| `prompt` * | string |  |
<!-- /ayar -->
