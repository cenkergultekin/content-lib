---
tip: model
ad: seedream-5-5
endpoint: bytedance/seedream/v5.5/text-to-image
gorev: kare
girdi: metin
fiyat: "0.05 $/görsel (ölçülen, Cenker: karakter üretimi 5 sent)"
sure: "~25 sn"
ses: yok
negative_prompt: hayir
prompt_yapisi: sclcam
durum: aday
---

# Seedream 5.5 (kare)

Storyboard'un sahne karelerini ve klip modellerinin başlangıç karesini üretir.

## Ne zaman

- Her sahnenin sabit durumu (settled state). Hareket klipte, durum karede.
- Cenker'in yargısı: insan, yaratık ve saçma sahnede iyi; renk doygunluğu ve gerçeklik güçlü; istenmeyen öğe ekleyebiliyor.

## Prompt yapısı

SCLCAM sırası, tek paragraf, İngilizce, şimdiki zaman:

```text
[subject with material and state] in [context with three concrete details],
[slot-composed framing: size/angle], [lens feel], [lighting setup],
[color grade], [texture], vertical 9:16
```

- Konu nesnesi her karede aynı sözcüklerle yeniden tanımlanır (malzeme, renk, boyut).
- Negatif alan yok: kaçınılacak şey olumlu cümleyle yazılır ("empty wooden board" gibi), olumsuz liste eklenmez.
- Kare yazı içermez; sayaç ve başlık kompozitte basılır.

## Ayar

<!-- ayar -->
`bytedance/seedream/v5.5/text-to-image` şeması, 2026-11-28. * zorunlu.

| Alan | Değer | Varsayılan |
| --- | --- | --- |
| `watermark` | boolean | `false` |
| `image_size` | ImageSize / `square_hd`, `square`, `portrait_4_3`, `portrait_16_9`, `landscape_4_3`, `landscape_16_9`, `auto_1K`, `auto_1.5K`, `auto_2K` | `"auto_2K"` |
| `enable_safety_checker` | boolean | `true` |
| `sync_mode` | boolean | `false` |
| `background` | `auto`, `opaque`, `transparent` | `"auto"` |
| `num_images` | integer | `1` |
| `prompt` * | string |  |
| `output_format` | `jpeg`, `png` | `"png"` |
<!-- /ayar -->

## Kaçın

- "becomes", "turns into" gibi geçiş fiilleri: kare tek durumdur.
- Kare başına birden çok nesne durumu.
