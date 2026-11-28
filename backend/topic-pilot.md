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
