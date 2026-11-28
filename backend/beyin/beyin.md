---
tip: indeks
---

# Content brain

Üretimi yöneten MD'ler. Kod (`backend/lib/beyinler.ts`) bu klasörü okur; davranış değişikliği önce burada yapılır.

## Çözüm sırası

Bir tür için "üret" denince:

1. `turler/<tur>.md` okunur. Frontmatter'daki `rota` hangi modelin hangi işi yaptığını, `kurallar` hangi kural MD'lerinin uygulanacağını söyler. Gövde türün neden izlendiğini ve nasıl kurulduğunu anlatır.
2. Rotadaki her model için `modeller/<ad>.md` okunur: ne zaman kullanılır, kabul ettiği prompt yapısı, ayarlar.
3. `kurallar/` altında türün listelediği kurallar ve `uygulanir: tumu` olanlar eklenir.
4. Storyboard bu üçüyle yazılır: her sahnenin kare prompt'u kare modelinin yapısında, klip prompt'u klip modelinin yapısında. Ekran yazısı ve sayaç prompt'a girmez, kompozit katmanına gider.

## Dosya tipleri

| Tip | Klasör | Frontmatter |
| --- | --- | --- |
| tur | `turler/` | `ad`, `rota` (kare, klip, yedek_klip, ses), `kurallar`, `durum` |
| model | `modeller/` | `ad`, `endpoint`, `taslak`, `gorev` (kare, klip, ses), `girdi`, `fiyat`, `sure`, `ses`, `negative_prompt`, `prompt_yapisi`, `durum` |
| kural | `kurallar/` | `ad`, `uygulanir` (tumu ya da tür listesi), `asama` (storyboard, kare, klip, kompozit) |

`durum`: `denenmedi`, `aday`, `onayli`, `kenarda`. Cenker bir çıktıyı beğenince ya da reddedince ilgili satır değişir.

## Ayar tabloları

Model MD'lerindeki `<!-- ayar -->` blokları elle yazılmaz: `node beyin/sema.mjs` fal OpenAPI şemasından günceller. Üretim yapmaz, ücretsizdir.

## Kaynak

Prompt yapıları ve kurallar fal Agent'ın kendi skill'lerinden (`fal-video-generation`, `fal-shot-craft`, `fal-script-writer`, `h3-cinematic-prompter`, `cinematography`, `video-compositing`; 2026-11-28 okundu) ve Cenker'in model yargılarından (kasa `bilgi/teknik/fal-modeller.md`). Rotalar henüz canlı karşılaştırılmadı.
