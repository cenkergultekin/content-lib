# Content Play trend toplayıcısı

Node 22 ile `dev/` içinde:

| Komut | İş |
| --- | --- |
| `npm run trends` | Google Trending Now Topic taraması |
| `node trends.mjs --templates` | Topic ve Template taraması. TikTok çağrıları için `dev/.env` içinde `SC_KEY` |
| `npm run trends:tick` | Zamanı gelen taramaları bir kez çalıştırır |
| `npm run test:trends` | RSS, yerel gün, haftalık tekrar, şarkı sırası ve TikTok şema testleri |

Ürün ekranı `/admin/trendler`. Topic ve Template ayrı sekmeler. Pazar seçimi `?market=TR` ile yapılır. Toplayıcı ve web aynı `TRENDS_DATA_DIR` değerini kullanır. Varsayılan `dev/veri/trends` git dışıdır. Başka bir dizin verirsen kalıcı, yazılabilir ve git dışı bir konum kullan. Sunucusuz web ile ayrı işçi kullanıyorsan ortak diski ayrıca bağla.

Zamanlayıcıdan örneğin her 15 dakikada `node trends.mjs --scheduled` çağır. Windows Task Scheduler'da çalışma dizini `dev`, program sistemi kullandığın Node yürütülebilir dosyasıdır. Komut argümanı `trends.mjs --scheduled`. Dış zamanlayıcı çağrısı aşağıdaki aralıklardan sık olabilir. Pazar başına kilit çakışan işlemi atlar, sonuç atomik olarak yayınlanır. Zorla kapatılmış bir işten `<PAZAR>.json.lock` kalırsa içindeki PID'nin çalışmadığını doğruladıktan sonra kilidi kaldır. Ağ çağrısı eksik sonuç verirse sağlık kaydedilir ve planlanan bir sonraki aralıkta yeni deneme yapılır. Bir tarama hedefi eksik kalırsa komut 1 döner.

| Ortam değişkeni | Varsayılan |
| --- | --- |
| `TRENDS_MARKET` | `TR`. Toplayıcıda `--market` ile değiştirilebilir |
| `TRENDS_TIMEZONE` | TR için `Europe/Istanbul`. Diğer ülkeler için IANA saat dilimi veya `--timezone` ver |
| `TRENDS_TOPIC_MINUTES` | `60` |
| `TRENDS_TEMPLATE_MINUTES` | `1440` |
| `TRENDS_TEMPLATES` | Kapalı. `1` ücretli Template taramasını açar. Tek iş için `--templates` |
| `TRENDS_DATA_DIR` | `veri/trends` |
| `TRENDS_ALIASES_FILE` | İsteğe bağlı JSON nesnesi. Örnek `{"Dizi Galası Yeni Bölüm":"Dizi Galası"}` |

## Topic

[Google Trending Now RSS](https://trends.google.com/trending/rss?geo=TR) başlık, yaklaşık arama sayısı, başlangıç zamanı ve haber kaynağı sağlar. Kültürel sınıf başlık ve haber meta verisinden tahmin edilir. Türkiye takvim eşlemesi doğrulanmış seçili günleri kapsar. Başlıklar Unicode, Türkçe harf biçimleri ve noktalama üzerinden normalize edilir. Alias dosyasındaki varyantlar doğrudan kanonik başlığa bağlanır.

Aynı konunun aynı yerel günde tekrar gelmesi tek gözlemdir. Haftanın her günü için konu görülen farklı haftalar, o güne dair RSS verisi yakalanan farklı haftalara bölünür. Son 12 takvim haftasında aynı hafta gününde en az üç ayrı haftada görüldüğünde tekrarlayan gün gösterilir. Yakalanan günler taramanın o yerel güne denk gelmesinden veya sağlayıcının yerel başlangıç tarihinden gelir. Bu, feed gözlem sıklığıdır. İlk çalıştırma otomatik olarak eski haftaları doldurmaz.

## Template

- ScrapeCreators [yükselen TikTok şarkıları](https://docs.scrapecreators.com/v1/tiktok/songs/popular/openapi.json) ve [popüler TikTok videoları](https://docs.scrapecreators.com/v1/tiktok/videos/popular/openapi.json), ülke ve yedi günlük pencereyle ilk sayfa. Bu iki uç nokta canlı kontrolde hizmet dışı döndü.
- Şarkı yedeği [Apple Music ülke listesi](https://rss.marketingtools.apple.com/). İlk 25 sıranın içeriği değiştiğinde bir önceki farklı listeyle kıyaslanır. Bu Apple Music dinlenme sırasıdır.
- Video yedeği [ScrapeCreators TikTok Trending Feed](https://docs.scrapecreators.com/v1/tiktok/get-trending-feed/). Proxy pazarı erişim kapsamını etkiler. Gönderinin sağlanan ülke bilgisi ayrıca gösterilir. Video bağlantıları referanstır ve oynatma doğrulaması yapılmaz. Format etiketi caption'dan çıkarılır ve ortak format/etiket için iki ayrı üretici gerekir. Video örneklerindeki sesler aynı ses kimliğiyle gruplanır. Keşif sorgu veya seed sözcük istemez.

Her Template işinde en fazla üç ScrapeCreators isteği yapılır. TikTok sağlayıcısı başarısız olursa önceki veriler kaynak durumuyla birlikte görünür.
