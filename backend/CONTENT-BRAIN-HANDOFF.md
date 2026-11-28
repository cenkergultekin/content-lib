# Sude · Adım 2 · Content Brain

Viral Havuz örneklemini incele, kategori ve format eşleşmelerini iyileştir, sonuçları kaynak gözlemlerine bağlayan ilk Content Brain pilotunu kur.

## Başlangıç verisi

28 Kasım pilot paketinde 1.043 konu adayı, 17 kategoride örnek, 21 format ailesi ve 2.052 gözlem var. Son yedi günde yayımlanan 98 ayrı milyon izlenmeli referans, 76 konu adayına ve 11 formata bağlı. ZIP, Cenker tarafından kök `.env` dosyasından ayrı iletilir. Aynı tarihteki pilot ile yeni tarama çıktılarını ayrı değerlendir.

1. `summary.json` ile kategori dağılımını ve kaynak kapsamını oku. `format-examples.ndjson` üzerinden birkaç farklı kategoriden örnek seç ve kaynakları kontrol et.
2. `records.ndjson` içinde `topic`, `keyword`, `format`, `format-style` ve `observation` satırlarını `relation.from`, `relation.to` ve `observationId` ile birleştir. `basis` etiketiyle hazır sorgu önerileri içeren `scrape-seeds.csv` dosyasını ek taramada kullan.
3. Aynı konunun yazım varyantlarını ve tekrar eden format etiketlerini incele. Kategori, konu ve formatı ayrı tut. Az örnekli, eski, arama sonucundan türemiş veya kaynakları çelişen adayları pilotta işaretle.
4. Format başına kısa bir analiz üret. Hangi konu ve keyword’lerde görüldü, kaç bağımsız referans var, hangi kanıtlar eksik ve iyileştirme önerisi ne? Her çıkarımı gözlem kimlikleriyle geriye izlenebilir yap. Video dosyası ve yeni generation bu pilot için gerekmez.

## Tarama ve anahtarlar

Repo kökünde `npm run setup` ile bağımlılıkları kur. Cenker'in gönderdiği dosyayı `README.md` ile aynı dizine `.env` adıyla koy. Değerleri Git'e ekleme. Örnek alan adları kök `.env.example` dosyasında.

| Kök .env alanı | Nereden alınır | Ne sağlar |
| --- | --- | --- |
| `SC_KEY` | [ScrapeCreators Dashboard](https://app.scrapecreators.com/) | TikTok ve Instagram keşfi/arayıp getirme. HTTP 402 dönerse hesap kredisini kontrol et. |
| `APIFY_TOKEN` | [Apify Console · Integrations](https://console.apify.com/settings/integrations) | TikTok metin araması ve TikTok/Reels sayaç takibi için alternatif. |
| `VIDIQ_KEY` | [vidIQ](https://app.vidiq.com/) → Account Settings → MCP · [MCP kılavuzu](https://support.vidiq.com/en/articles/15082430-vidiq-mcp) | TikTok ve Reels üretici medyanına göre outlier örnekleri. |
| `X_BEARER_TOKEN` | [X Developer Console](https://console.x.com/) → App → Keys and tokens | Resmî TR/Worldwide TT ve konu gönderi sayımı. |
| `FAL_KEY` | [fal Dashboard · Keys](https://fal.ai/dashboard/keys) | Model destekli mevcut Brain uçları ve Generate servisi. Anahtarsız pilot taraması için gerekmez. |

1. **Anahtarsız, gerçek kaynaklı yeni örneklem:** Repo kökünde `npm run trends:topic-pilot`. Google Trending Now, Wikimedia, Google News ve kamuya açık X trend arşivi ile eldeki sosyal arşivi işler. Sayaç kaynağı olmayan gözlemler boş kalır.
2. **Canlı sosyal keşif:** `npm --prefix backend run trends:live`. Yapılandırılan ve zamanı gelen sağlayıcıları çalıştırır. Belirli bir konu için `npm --prefix backend run trends -- --market GLOBAL --query "aranacak konu"` kullan. Güncel tarama durumunu panelde veya komut çıktısında kontrol et.
3. **Yerel kontrol:** `npm run dev:backend` ve `npm run dev:frontend` çalışırken `http://127.0.0.1:3240/api/saglik` hangi erişimlerin bulunduğunu değerleri göstermeden listeler. Panel `http://127.0.0.1:3240/admin/trendler` adresindedir.

**İş bölümü.** Sude veri toplama, kaynak ve etiket kalitesi, konu/keyword/format analizi ve bunların nasıl içeriğe dönüşeceğini anlatan Content Brain pilotunu yürütür. Cenker tür başına video modelini seçer ve Viral Generate Engine'i yürütür.

## Kodun girişleri

- `topic-pilot.mjs` ve `lib/topic-pilot.mjs` örneklem ve ilişkileri üretir. `npm run trends:topic-pilot` repo kökünden yeniden örnek alır. Gözlem zamanları, canlı sonuçlar ve yerelde ayrıca gözden geçirilen X sayaçları koşular arasında değişebilir.
- `lib/brain.ts`, `lib/beyin.ts`, `lib/beyinler.ts` ve `beyin/` önceki video örneği merkezli classifier ve üretim reçetelerini içerir. Yeni topic merkezli pilot, bu katmana geçmeden önce kendi sonuçlarını okunabilir, kaynaklı bir çıktı olarak vermelidir.
- Model çağrısı olmadan mevcut Brain’i okumak için `GET /api/beyin/ai-karakter-drama?cozum=1` kullanılabilir. `POST /api/beyin/<tür>` kaynak model çağrısıyla Brain gövdesini yeniden yazar. API erişimi ve anahtar varlığı `GET /api/saglik` ile kontrol edilir.

## Devir çıktısı

Tekrarlanabilir pilot komutu, birkaç kategori için gözleme bağlı Brain analizi ve mevcut veri setinde önerdiğin en önemli iyileştirmelerin kısa listesi. İzlenme, X gönderi hacmi ve arama sırası farklı ölçülerdir. Arşiv, canlı gözlem ve hipotez ayrımı sonuçta görünür olmalı.
