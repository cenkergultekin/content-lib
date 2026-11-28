---
tip: model
ad: h3-reference
endpoint: minimax/h3/reference-to-video
gorev: klip
girdi: referans
fiyat: "0.06 $/sn (768P), fal kullanım API'siyle doğrulandı: 10 sn 0,60 $, 15 sn 0,90 $"
sure: "tamsayı 5-15 sn"
ses: yerlesik
negative_prompt: hayir
prompt_yapisi: serbest
durum: secildi
---

# MiniMax H3, referanstan video

Absürt ve saçma temalı türlerin klip modeli (Cenker, 2026-11-28): absürt sürreal (mor kaplan), kedi hikayesi. Yoğun harekette karakter tutarlılığı gerekiyorsa `omni-flash-1-2-reference`.

## Girdi

- `reference_image_urls` en çok 9 görsel; karakter görseli ya da sayfası. Storyboard karesi verilmez (Cenker kararı: panel referansı çekim sırasını bozdu).
- `resolution: "768P"` (varsayılan 2K, 768P'yi büyütür ve pahalıdır), `aspect_ratio: "9:16"`, `prompt_expansion_mode: "disabled"`.

## Prompt yapısı

Referans prompt'lar `absurd-kaplan.mjs` ve `drama-v2.mjs`. Karakter "the X in Image N" ile ve kısa mutlak tarifle; her çekim `Shot N, a to b seconds.` paragrafı, o çekimde kim var ve kim yok, tek eylem neden-sonuçla, `Ends on ...`. Absürtte yazı ve konuşma yok; geçiş duman, bulut ya da açılan kamerayla gizlenir. Sonda `Sound:`.
