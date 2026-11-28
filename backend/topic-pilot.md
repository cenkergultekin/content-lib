# Content Brain pilot örneklemi

`npm run trends:topic-pilot` dosyaları `backend/veri/trends/topic-brain-pilot/` içine yazar. Veri yalnız gerçek kaynak gözlemlerinden ve proje arşivindeki sağlayıcı sonuçlarından gelir.

| Dosya | Kullanım |
| --- | --- |
| `records.ndjson` | Türü `kind` ile belirtilen kategori, konu, keyword, format, stil etiketi, gözlem ve ilişki kayıtları. |
| `summary.json` | Kaynak başına gözlem, kategori dağılımı, 1 milyon eşiği, X eşleşmeleri, formatlar ve sorgu sağlığı. |
| `format-examples.ndjson` | Format başına görüntülenme sayacı olan veya arşivde bulunan en fazla sekiz farklı referansa kolay erişim. |
| `scrape-seeds.csv` | TR ve Global kategori/format sorguları ve tekrarlayan gerçek sosyal etiketler. `basis` alanı önerilen sorguyla ölçülen etiketi ayırır. |

## İlişkiler ve sayım

- `relation.from` ve `relation.to` kayıt kimliklerine, `observationId` ilişkiyi destekleyen gözleme bağlanır. Kimlikler normalize edilmiş tam metin ve kaynak kimliğinden oluşur. Diller arası semantik birleştirme yapılmaz.
- `observed_topic` trend veya sayfa ilgisi, `headline_candidate` haber sorgusundan gelen aday, `retrieved_for_topic` önceki sosyal aramanın girdisi, `hashtag_topic_candidate` en az üç gözlenen üreticide bulunan etiketten türetilen adaydır. Arama sonucu ve haber başlığı bağımsız viral kanıtı değildir.
- `classified_format` ve `classified_style` önceki kayıtların sınıflandırması veya açıklama kuralıdır. Stil etiketleri birleştirme ve insan incelemesi bekleyen alt etiketlerdir.
- `millionViewEvidence` ayrı kaynaklarda tekrar görülen aynı platform içeriğini bir kez sayar. Konu sayısı için bir milyon üzeri video, ortak hashtag veya doğrulanmış eşleşme gerekir. `publishedLast7Days` yayın zamanına dayanır, güncel sayaç garantisi vermez. `archive` kaydında çekim saati bilinmiyorsa alan boş kalır.
- Public X gözlemleri Trends24'ün saatlik anlık görüntülerinden gelir. `reportedXTrend.postsApprox` sağlayıcının bildirdiği yaklaşık gönderi adedidir. `reportedVideoViews` bağlı klip sayacıdır. Sayaç ve orijinal gönderi için ayrı bağlantı vardır. X TT düzeyinde toplam izlenme varsayılmaz. Kullanıcının sağladığı elle gözden geçirilmiş kayıtlar `backend/veri/trends/topic-pilot-x-reviewed.ndjson` varsa eklenir.
- Vikipedi dili ülke yerine dil baskısıdır. Google News sorgu kapsamı dağılımı dengelerken haber popülerliğini ölçmez. İçerik dosyası, ham caption veya uydurma test satırı pilot pakette yer almaz.

## Konu temizliği (Content Brain adım 1)

`npm run trends:topic-cleanup` pilot klasörünü okur ve `clean-topics.ndjson` ile `clean-summary.json` yazar. Her satır tek bir gerçek konudur: kategori, birleştirilen yazım varyantları (`variants`), guardrail seviyesi (`tier`: allow / satire_only / skip), kanıt gücü (`strength`: strong / medium / weak) ve köken (`origin`: trend-feed / social-hashtag / news-only).

- Ücretsiz mod (varsayılan): yalnız kurallar. `--estimate` AI geçişinin boyutunu ve tahmini maliyetini yazar.
- `--ai`: fal OpenRouter üzerinden Haiku (`TOPIC_CLEANUP_MODEL`) ile 25'lik gruplar halinde kategori, birleştirme ve guardrail. `FAL_KEY` gerekir. İlk koşu: 744 konu, 30 çağrı, $0.085. Cevaplar `ai-cleanup-cache.json` içinde saklanır, tekrar koşuda yalnız yeni konular gönderilir.
- Haber sonuçları (`google-news-query`) yalnız bağlamdır, viral kanıt sayılmaz ve AI'a gönderilmez.
- Kural `skip` kararını AI gevşetemez. Birleştirilen grupta en sıkı seviye geçerlidir.

## Momentum (Content Brain adım 2)

`npm run trends:topic-momentum` (ücretsiz, ağ çağrısı yok) `clean-topics.ndjson` ve `records.ndjson` okur, `scored-topics.ndjson` ve `momentum-summary.json` yazar. Her konuya aşama (`stage`: emerging / rising / peaking / steady / declining / unknown), 0–100 `score` ve düz dilde `reasons` verilir.

- X: saatlik Trends24 anlık görüntülerinde sıra değişimi. Listeye yeni giren = emerging, ≥5 sıra yükselen = rising, listeden düşen = declining, ilk 10'da sabit = peaking.
- Google Trending Now: başlangıçtan bu yana geçen süre ve hacim (≤2 saat ve 500+ = emerging).
- Wikipedia: günlük izlenme değişimi (≥+50% rising, <−30% declining).
- Skor = 0.6 × momentum + 0.25 × kanıt gücü + 0.15 × pazar yayılımı. `skip` ve yalnız-haber konular sıralanmaz.
