---
tip: model
ad: flux-3-keyframes
endpoint: blackforestlabs/flux-3/keyframes-to-video
taslak: blackforestlabs/flux-3/keyframes-to-video/draft
gorev: klip
girdi: kareler
fiyat: "0.085 $/sn hesap fiyatı"
sure: "5-20 sn, tamsayı enum"
ses: yerlesik
negative_prompt: hayir
prompt_yapisi: serbest
durum: aday
---

# Flux 3, anahtar karelerden video

Storyboard karelerini doğrudan anahtar kare olarak alır; sahneler arası geçişi model kurar.

## Ne zaman

- Bir nesnenin durumları kare kare belli olduğunda (bütün, yarım, dilim, küp) ve geçişlerin bir arada akması istendiğinde.
- Kesim sayacında her sayaç aşaması bir anahtar kare olabilir.

## Prompt yapısı

Kısa, ortak hareket betimi; kare içeriğini tekrar anlatmaz, aradaki hareketi anlatır:

```text
[continuous action that connects the keyframes], [camera: locked off], [lighting stays constant].
```

## Ayar

<!-- ayar -->
`blackforestlabs/flux-3/keyframes-to-video` şeması, 2026-11-28. * zorunlu.

| Alan | Değer | Varsayılan |
| --- | --- | --- |
| `safety_tolerance` | integer | `2` |
| `resolution` | `720p`, `1080p`, `1440p`, `2160p` | `"720p"` |
| `aspect_ratio` | `auto`, `21:9`, `2:1`, `16:9`, `4:3`, `1:1`, `3:4`, `9:16` | `"auto"` |
| `generate_audio` | boolean | `true` |
| `prompt` * | string |  |
| `keyframes` * | array |  |
| `duration` | `5`, `6`, `7`, `8`, `9`, `10`, `11`, `12`, `13`, `14`, `15`, `16`, `17`, `18`, `19`, `20` | `5` |
<!-- /ayar -->

## Kaçın

- Kareler arası ışık ve kadraj farkı: geçiş glitch'e döner. Kareler aynı kadrajla üretilmeli.
