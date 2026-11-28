---
tip: model
ad: kling-v4
endpoint: kling/v4/image-to-video
gorev: klip
girdi: kare
fiyat: "0.157 $/sn"
sure: "tamsayı, varsayılan 5"
ses: yok
negative_prompt: hayir
prompt_yapisi: serbest
durum: aday
---

# Kling v4, görüntüden video

İlk canlı denemede (2026-11-28, nar kesimi, tek 5 sn klip) ~11 dk sürdü ve beğenilmedi; o deneme senaryosuz ve kuralsızdı. Cenker yeniden denemek istedi: referans sürümü `kling/v4/reference-to-video` `elements` ile karakter kilidi taşır.

## Ayar

<!-- ayar -->
`kling/v4/image-to-video` şeması, 2026-11-28. * zorunlu.

| Alan | Değer | Varsayılan |
| --- | --- | --- |
| `duration` | integer | `5` |
| `multi_prompt` | array |  |
| `prompt` | string |  |
| `end_image_url` | string |  |
| `middle_image_urls` | array |  |
| `hdr` | boolean | `false` |
| `start_image_url` * | string |  |
| `resolution` | `720p`, `1080p`, `4k` | `"1080p"` |
<!-- /ayar -->
