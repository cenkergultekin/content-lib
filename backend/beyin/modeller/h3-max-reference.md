---
tip: model
ad: h3-max-reference
endpoint: minimax/h3-max/reference-to-video
taslak: minimax/h3-max-turbo/reference-to-video
gorev: klip
girdi: referans
fiyat: "768P 0.08 $/sn (fal Agent, 2026-11-28); 480P 0.05 $/sn; 5. ve sonraki kare referans ~0.02 $ ek"
sure: "0.92-15 sn, ondalık"
ses: yerlesik
negative_prompt: hayir
prompt_yapisi: h3-uc-alan
durum: kenarda
---

# MiniMax H3 Max, referanstan video

Aynı karakterin ya da nesnenin sahneden sahneye korunması gereken türler için.

## Ne zaman

- Karakter dramı, hayvan hikayesi: önce karakter sayfası (kare modeliyle), sonra her sahne bu referansla.
- En çok 9 referans görsel. Prompt içinde `Image 1`, `Image 2` diye anılır.
- `image_url` tam ilk kare, `end_image_url` son kare; ikisi varsa `middle_image_url` ve `middle_frame_time` eklenebilir.

## Prompt yapısı

`h3-max-i2v` ile aynı üç alan. Fark: preamble yerine referans anılır.

```text
integrated_multimodal_description: [Shot 1] Live-action, cinematic, [slot-composed shot] frames the character from Image 1 ([absolute description: species, color, clothing]) in [place] as [one continuous action].
overall_soundscape: [...]
non_diegetic_music: N/A
```

- Karakterin tarifi her sahnede mutlak sözlerle tekrar yazılır; "same character as before" yazılmaz.
- `reference_conditions` ile `reference_*_urls` dizileri birlikte gönderilmez.

## Ayar

<!-- ayar -->
`minimax/h3-max/reference-to-video` şeması, 2026-11-28. * zorunlu.

| Alan | Değer | Varsayılan |
| --- | --- | --- |
| `resolution` | `480P`, `768P`, `1080P` | `"768P"` |
| `reference_video_urls` | array |  |
| `sync_mode` | boolean | `false` |
| `duration` | number | `5` |
| `prompt_expansion_mode` * | string | `"balanced"` |
| `prompt` * | string |  |
| `target_audio_url` | string |  |
| `middle_frame_time` | number |  |
| `reference_audio_urls` | array |  |
| `seed` | integer |  |
| `end_image_url` | string |  |
| `reference_image_urls` | array |  |
| `reference_conditions` | array |  |
| `enable_safety_checker` | boolean | `true` |
| `aspect_ratio` | `adaptive`, `21:9`, `16:9`, `4:3`, `1:1`, `3:4`, `9:16` | `"adaptive"` |
| `image_url` | string |  |
| `middle_image_url` | string |  |
<!-- /ayar -->

## Kaçın

- Fotogerçekçi insan yüzü: moderasyon reddi riski; gün 1'de insan zaten yok.
