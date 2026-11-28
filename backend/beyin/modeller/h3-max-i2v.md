---
tip: model
ad: h3-max-i2v
endpoint: minimax/h3-max/image-to-video
taslak: minimax/h3-max-turbo/image-to-video
gorev: klip
girdi: kare
fiyat: "480P 0.0375 $/sn (hesap); 768P 0.08 $/sn (fal Agent, 2026-11-28, indirim bitti); 1080P 0.16 $/sn; turbo 480P 0.01875 $/sn"
sure: "0.92-15 sn, ondalık; çıktı ~0.7 sn uzun gelebilir"
ses: yerlesik
negative_prompt: hayir
prompt_yapisi: h3-uc-alan
durum: kenarda
---

# MiniMax H3 Max, görüntüden video

fal'ın kendi varsayılan video rotası. Storyboard karesini hareketlendirir.

## Ne zaman

- Kısa, ondalıklı sahneler (hızlı kurguda 1-2,5 sn). Süre tabanı düşük olduğu için kesilen süre ile üretilen süre aynı kalır.
- Taslak `taslak` uçtan (turbo) aynı gramerle; son çıktı 768P.
- Ses klibin içinde gelir (ayar alanı yok; `overall_soundscape` belirler). fal Agent 2026-11-28'de doğruladı.

## Prompt yapısı

`prompt_expansion_mode: "disabled"` ile gönderilir; prompt aşağıdaki sözleşmeye tam uyar (fal `h3-cinematic-prompter`):

```text
integrated_multimodal_description: For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced. [Shot 1] Live-action, cinematic, [slot-composed shot] frames [subject] in [place] as [one continuous action].
overall_soundscape: [continuous bed], then [material-specific sounds in screen order].
non_diegetic_music: N/A
```

- Tam üç başlık, bu sırada, bir kez. Dördüncü alan yok.
- Görüntüden videoda ilk satır baytı baytına yukarıdaki preamble.
- Tek klip tek çekim: `[Shot 1]`. Bir klipte ikinci çekim gerekiyorsa `[Shot 2] At 00:02.500,` yarım saniye ızgarasında, her çekim en az 2 sn.
- Kamera niteleyicisi: genlik `small` ya da `large`, hız `slow` ya da `fast`. `medium` yasak.
- Ses betimi bir iki cümle, ekrandaki sırayla ve görünen eylemin sesi.

## Ayar

<!-- ayar -->
`minimax/h3-max/image-to-video` şeması, 2026-11-28. * zorunlu.

| Alan | Değer | Varsayılan |
| --- | --- | --- |
| `seed` | integer |  |
| `resolution` | `480P`, `768P`, `1080P` | `"768P"` |
| `end_image_url` | string |  |
| `duration` | number | `5` |
| `sync_mode` | boolean | `false` |
| `enable_safety_checker` | boolean | `true` |
| `prompt_expansion_mode` * | string | `"balanced"` |
| `prompt` * | string |  |
| `target_audio_url` | string |  |
| `image_url` | string |  |
<!-- /ayar -->

## Kaçın

- `negative_prompt` alanı yok; kaçınılan şey olumlu cümleyle.
- Prompt genişletmeyi açık bırakmak: zamanlama kayar.
