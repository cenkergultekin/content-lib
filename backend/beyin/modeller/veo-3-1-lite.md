---
tip: model
ad: veo-3-1-lite
endpoint: fal-ai/veo3.1/lite/image-to-video
gorev: klip
girdi: kare
fiyat: "0.05 $/sn sesli, 0.03 $/sn sessiz (720p)"
sure: "yalnız 4s, 6s, 8s (metin enum)"
ses: yerlesik
negative_prompt: evet
prompt_yapisi: veo-serbest
durum: aday
---

# Veo 3.1 Lite, görüntüden video (sesli)

Sesi klibin içinde üretir. ASMR, kesim, yemek gibi sesin izlenmeyi taşıdığı türler için.

## Ne zaman

- Bıçak, ezme, sıvı gibi malzeme sesinin görüntüyle aynı karede olması gerektiğinde.
- Sahne 4, 6 ya da 8 saniyeye yuvarlanabiliyorsa. Daha kısa kesim kurguda kırpılır, faturası yine 4 sn.
- fal skill'inin taslak rotası; düşük maliyet.

## Prompt yapısı

Serbest betim, tek paragraf, şimdiki zaman, ekrandaki sırayla; sonda ayrı ses cümlesi:

```text
[slot-composed shot] of [subject with material] in [place with three concrete details]. [One continuous physical action, described as the camera sees it]. [Camera: locked off / one motivated move]. [Lighting and grade].
Audio: [material-specific sounds in order], [ambient bed], no music.
```

- `negative_prompt` alanı var: kaçınılacakları oraya yaz (ör. "text, captions, hands, morphing"), prompt'a değil.
- `generate_audio` varsayılan açık; sessiz istenirse `false` gönder ve fiyat düşer.
- `duration` "4s" biçiminde metin.

## Ayar

<!-- ayar -->
`fal-ai/veo3.1/lite/image-to-video` şeması, 2026-11-28. * zorunlu.

| Alan | Değer | Varsayılan |
| --- | --- | --- |
| `negative_prompt` | string |  |
| `safety_tolerance` | `1`, `2`, `3`, `4`, `5`, `6` | `"4"` |
| `generate_audio` | boolean | `true` |
| `prompt` * | string |  |
| `aspect_ratio` | `auto`, `16:9`, `9:16` | `"auto"` |
| `duration` | `4s`, `6s`, `8s` | `"8s"` |
| `seed` | integer |  |
| `auto_fix` | boolean | `false` |
| `resolution` | `720p`, `1080p` | `"720p"` |
| `image_url` * | string |  |
<!-- /ayar -->

## Kaçın

- 8 sn'yi aşan tek sahne.
- `safety_tolerance` yükselterek reddi aşmaya çalışmak.
