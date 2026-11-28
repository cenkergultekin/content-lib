---
tip: model
ad: seedance-2-5-flash
endpoint: bytedance/seedance-2.5/flash/image-to-video
gorev: klip
girdi: kare
fiyat: "0.014 $/1000 token; token ≈ en × boy × sn × 24 / 1024; 480p ~0.13 $/sn, 720p ~0.30 $/sn"
sure: "metin enum: auto ya da \"4\"-\"30\""
ses: yerlesik
negative_prompt: hayir
prompt_yapisi: serbest-kamera
durum: kenarda
---

# Seedance 2.5 Flash, görüntüden video

2026-11-15'te çıktı. Fizik, çarpışma ve dağılmanın gerçekçi olması gereken türler için aday.

## Ne zaman

- Fizik simülasyonu, ezme, dağılma, sıvı.
- Ses varsayılan açık.
- Moderasyon alanı yok; red gelirse rota değişir, tekrar denenmez.

## Prompt yapısı

Serbest betim; kamera hareketi açıkça ve bir kez:

```text
[subject with material] in [place]. [One continuous physical action with cause and effect: contact, resistance, how pieces fall]. Camera [locked off | one motivated move]. [Lighting]. [Sound of the visible action].
```

- `negative_prompt` yok: kaçınılan şey olumlu cümleyle.
- `duration` çıplak sayı metni ("5"), "5s" değil; 422 verir.
- Görüntü rotasında `aspect_ratio` kareden gelir.

## Ayar

<!-- ayar -->
`bytedance/seedance-2.5/flash/image-to-video` şeması, 2026-11-28. * zorunlu.

| Alan | Değer | Varsayılan |
| --- | --- | --- |
| `resolution` | `480p`, `720p` | `"720p"` |
| `output_format` | `mp4`, `mov` | `"mp4"` |
| `aspect_ratio` | string | `"auto"` |
| `bitrate_mode` | `standard`, `high` | `"standard"` |
| `return_last_frame` | boolean | `false` |
| `duration` | `auto`, `4`, `5`, `6`, `7`, `8`, `9`, `10`, `11`, `12`, `13`, `14`, `15`, `16`, `17`, `18`, `19`, `20`, `21`, `22`, `23`, `24`, `25`, `26`, `27`, `28`, `29`, `30` | `"auto"` |
| `image_url` * | string |  |
| `codec` | `auto`, `H264`, `H265` | `"auto"` |
| `end_user_id` | string |  |
| `end_image_url` | string |  |
| `prompt` | string |  |
| `generate_audio` | boolean | `true` |
<!-- /ayar -->

## Kaçın

- 720p üstü: maliyet hızla artar; taslak 480p.
