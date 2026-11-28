---
tip: model
ad: omni-flash-1-2-reference
endpoint: google/gemini-omni-flash/v1.2/reference-to-video
gorev: klip
girdi: referans
fiyat: "15 sn 9:16 720p ölçümü 1,25 $ (fal kullanım API'si; liste 0.0273 $/sn ama çıktı saniyesinin ~3 katı faturalanır) ≈ 0.083 $/sn"
sure: "tamsayı 3-15 sn"
ses: yerlesik
negative_prompt: hayir
prompt_yapisi: serbest
durum: secildi
---

# Gemini Omni Flash 1.2, referanstan video

Karakter dramı türünün klip modeli (Cenker, 2026-11-28; H3, Vidu Q4 ve Omni 1.2 aynı prompt'la karşılaştırıldıktan sonra). Ara sahne görseli ve storyboard yok: girdi yalnız karakter sayfaları (`image_urls`, en çok 10) ve senaryodan yazılan tek prompt. Tek çağrı 15 sn, 3-4 çekim.

## Prompt yapısı

Referans prompt `drama-v2.mjs` (Cips Kız, temel sayılır). Kurallar:

- Açılış: biçim, süre, "exactly N shots in this order with hard cuts", karakterler "the character in Image N" diye ve kısa mutlak tarifle; ortak kıyafet; "No humans, no other characters. No speech, no lip movement."
- Her çekim ayrı paragraf: `Shot N, a to b seconds.` + o çekimde kimin olduğu ve kimin olmadığı ("Golden Pot is not here") + mekan + tek eylem, neden-sonuçla ("flies backwards in an arc and plops into...") + `Ends on ...` bitiş pozu.
- Kurtarıcı ya da sürpriz karakter ilk göründüğü çekimde "appears for the first time" diye yazılır, önceki çekimlerde yokluğu açık.
- Sonda `Sound:` satırı.

## Filtre

Google "minor safety" filtresi kız ya da çocuk görünümlü karakterle tehlike (kızgın yağ, fırlatma) birleşince çıktıyı reddeder ve yine faturalar. Karakter adı cinsiyetsiz (Chippy), zamir yerine ad, tehlike çizgi film diliyle ("cartoon arc", "plops into an empty pan"), temas yerine "high-five".

## Bilinen kusur

Paket ve ambalaj karakterlerinde gerçek marka basabiliyor (Lay's görüldü): prompt'a "plain unbranded bag, no brand names" eklenir.
