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
durum: kenarda
---

# Kling v4, görüntüden video

İlk canlı denemede kullanıldı (2026-11-28, nar kesimi): ~11 dk sürdü, Cenker beğenmedi; kesim gerçekçi değildi. Yeni rotalarda kullanılmıyor.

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
