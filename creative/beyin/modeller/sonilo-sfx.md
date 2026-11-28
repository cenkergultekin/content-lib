---
tip: model
ad: sonilo-sfx
endpoint: sonilo/v1.1/video-to-video-sound-effects
gorev: ses
girdi: video
fiyat: "0.009 $/sn (fal skill'indeki yayın fiyatı)"
sure: "girdi videosu kadar"
ses: uretir
negative_prompt: hayir
prompt_yapisi: serbest
durum: aday
---

# Sonilo, videoya efekt sesi

Sessiz klip rotalarından (H3 Max, Flux 3) sonra görüntüye uygun efekt sesi ekler, sesli video döner.

## Ne zaman

- Klip modeli ses üretmiyorsa ve türün sesi önemliyse.

## Prompt yapısı

Varsa kısa ses tarifi: malzeme ve olay sırası ("crisp knife clicks on wood, wet slices falling, quiet room tone").

## Ayar

<!-- ayar -->
`sonilo/v1.1/video-to-video-sound-effects` şeması, 2026-11-28. * zorunlu.

| Alan | Değer | Varsayılan |
| --- | --- | --- |
| `audio_format` | `wav`, `mp3`, `aac`, `flac` | `"aac"` |
| `prompt` | string |  |
| `video_url` * | string |  |
| `keep_speech_vocal` | boolean | `false` |
| `segments` | array |  |
<!-- /ayar -->
