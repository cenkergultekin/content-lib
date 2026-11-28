# Content Play trend toplayıcısı

Node 22 ile `backend/` içinde:

| Komut | İş |
| --- | --- |
| `npm run trends` | Google Trending Now Topic taraması |
| `node trends.mjs --templates` | Topic ve Template taraması. TikTok çağrıları için `kök .env` içinde `SC_KEY` |
| `npm run trends:tick` | Zamanı gelen taramaları bir kez çalıştırır |
| `npm run trends:live` | TR ve Global için, erişimi ve zamanı uygun kaynakları tek çalıştırmada toplar |
| `npm run test:trends` | RSS, yerel gün, haftalık tekrar, şarkı sırası ve TikTok şema testleri |

Ürün ekranı `/admin/trendler`. Topic ve Template ayrı sekmeler. Pazar seçimi `?market=TR` ile yapılır. Toplayıcı ile backend API aynı `TRENDS_DATA_DIR` değerini kullanır. Frontend verilere HTTP üzerinden erişir. Varsayılan `backend/veri/trends` git dışıdır. Başka bir dizin verirsen kalıcı, yazılabilir ve git dışı bir konum kullan. API ve toplayıcı ayrı işçilerse ikisi aynı kalıcı veri dizinini kullanır.

Zamanlayıcıdan örneğin her 15 dakikada `node trends.mjs --scheduled` çağır. Windows Task Scheduler'da çalışma dizini `backend`, program sistemi kullandığın Node yürütülebilir dosyasıdır. Komut argümanı `trends.mjs --scheduled`. Dış zamanlayıcı çağrısı aşağıdaki aralıklardan sık olabilir. Pazar başına kilit çakışan işlemi atlar, sonuç atomik olarak yayınlanır. Zorla kapatılmış bir işten `<PAZAR>.json.lock` kalırsa içindeki PID'nin çalışmadığını doğruladıktan sonra kilidi kaldır. Ağ çağrısı eksik sonuç verirse sağlık kaydedilir ve planlanan bir sonraki aralıkta yeni deneme yapılır. Bir tarama hedefi eksik kalırsa komut 1 döner.

| Ortam değişkeni | Varsayılan |
| --- | --- |
| `TRENDS_MARKET` | `TR`. Toplayıcıda `--market` ile değiştirilebilir |
| `TRENDS_TIMEZONE` | TR için `Europe/Istanbul`. Diğer ülkeler için IANA saat dilimi veya `--timezone` ver |
| `TRENDS_TOPIC_MINUTES` | `60` |
| `TRENDS_TEMPLATE_MINUTES` | `1440` |
| `TRENDS_TEMPLATES` | Kapalı. `1` ücretli Template taramasını açar. Tek iş için `--templates` |
| `TRENDS_DATA_DIR` | `veri/trends` |
| `TRENDS_ALIASES_FILE` | İsteğe bağlı JSON nesnesi. Örnek `{"Dizi Galası Yeni Bölüm":"Dizi Galası"}` |

## Türkiye ve Global canlı tarama

- Admin → Trendler → Topic → Gündemi yenile, bulunduğun görünüm için Google Trending Now verisini canlı toplar. Ücretsiz düğme aynı pazar için beş dakika aralığına ve eşzamanlı çalışma kilidine tabidir. Ücretli kaynaklar zamanlayıcı veya CLI ile yönetilir.
- `node trends.mjs --all` Türkiye ve Global'i bir kez tarar. `--templates` TikTok ve Instagram keşfini ekler. `node trends.mjs --all --scheduled` iki pazarı mevcut kaynak aralıklarına göre çalıştırır.
- Global Google ve TikTok, varsayılan TR, US, GB, BR ve JP akışlarından örnek alır. `TRENDS_GLOBAL_SAMPLES` arası virgülle ayrılmış 2–6 ülke koduyla değiştirilebilir. Konu ve videoda örneklem ülkeleri, varsa videonun kaynak ülkesi ve başarısız örnek akışlar ayrı tutulur. Google bölgesel hacmi dünya toplamı olarak toplanmaz. Global saat UTC.
- X Global, WOEID 1 Worldwide. TR için resmi konum kodu ve Bearer token gerekir. `TRENDS_X=1`, `X_BEARER_TOKEN` ve TR için `TRENDS_X_WOEID=23424969` ile açılır. Anahtar yoksa Google ve video kaynakları çalışmaya devam eder.
- `node trends.mjs --market GLOBAL --query "Jensen Huang"`, açık uçlu metinle TikTok/Instagram arar. X açıksa son 24 tamamlanmış saati sayar. Bu sayım pazar seçimine rağmen dünya genelindeki herkese açık gönderi sorgusudur. Instagram araması indekslenmiş Reel örnekleriyle sınırlıdır.
- Instagram keşfi, ScrapeCreators’ın [son yedi gün Reels örneklemi](https://docs.scrapecreators.com/v1/instagram/reels/trending/). Bir ülkenin sıralaması veya platformun resmi Global listesi olarak etiketlenmez. [Instagram konu araması](https://docs.scrapecreators.com/v2/instagram/reels/search/).
- `node trend-export.mjs --market GLOBAL` ve aynı komut `--market TR` ile ilgili NDJSON'u verir. Video kimliği `canonicalId` alanında platformdan türetilir. Sağlayıcı, örneklem, sorgu ve kaynak URL ayrı alanlardır.

## Ağ bağlantısı ve yerel işleme

| İş | Gereken erişim |
| --- | --- |
| Yeni gündem, TT, video ve ses gözlemi | Google Trending Now, X API veya TikTok/Instagram veri sağlayıcısı |
| Seçilmiş konuya doğrulama kaynağı ekleme | İsteğe bağlı fal / OpenRouter web araması |
| Kaydedilen gözlemi tekilleştirme, kaynakları ayırma, günlük/haftalık tekrar, video ivmesi ve çıktı | Node, kayıtlı gözlemler ve yerel depolama |

`node trends.mjs --all --rebuild`, TR ve Global'in mevcut gözlemlerinden özetleri yeniden hesaplar.
Hiçbir dış sağlayıcı çağrısı yapmaz. Kaynak sağlık verisi ve tarama zamanı korunur. Sonuç
`node trend-export.mjs --market GLOBAL` ile ağ bağlantısı olmadan NDJSON'a çıkar.

## Keşif genişletme ve video takibi

- `node trends.mjs --market GLOBAL --expand` güncel Google ve varsa X konularından en fazla üç başlık seçer. Yeni başlıkları, farklı kategorileri ve örnek pazarları öne alır. Her başlığı TikTok ve Reels'ta arar, sonuçları sorguyla birlikte saklar. Son yedi başarılı günlük keşif kaydı Template özetine katılır. `TRENDS_EXPAND=1` zamanlayıcıya ekler, varsayılan `TRENDS_EXPAND_MINUTES=360`.
- `node trends.mjs --market GLOBAL --watch` son yedi günde yayımlanan ya da yayın zamanı bilinmiyorsa bu aralıkta görülen videolardan iki platformu sırayla örnekler. `TRENDS_WATCH_LIMIT` varsayılan 6, aralık 1–20, pazar başına. `TRENDS_WATCH=1` zamanlayıcıya ekler, varsayılan `TRENDS_WATCH_MINUTES=120`. Aynı sağlayıcı ve ölçüm tipinden, aralarında en az 15 dakika olan iki sayaçla izlenme/saat hesaplanır. İlk ölçümden itibaren sağlayıcı, ölçüm zamanı ve örnek sayısı NDJSON'da `watch` alanında görünür.
- Varsayılan video sağlayıcısı ScrapeCreators. `TRENDS_WATCH_PROVIDER=apify` ve `APIFY_TOKEN` ile iki platformun video takibi Apify'a geçer. `TRENDS_TIKTOK_DISCOVERY_PROVIDER=apify` otomatik genişletmenin TikTok metin aramasını değiştirir. Instagram keşfi ve ana ülke trend listeleri mevcut kaynakları kullanır. Apify'da [Clockworks TikTok](https://apify.com/clockworks/tiktok-scraper) ve [Apify Instagram Reels](https://apify.com/apify/instagram-reel-scraper) kullanılır. İstek başına en fazla 15 TikTok arama sonucu, takipte ise platform başına bir toplu çağrı vardır. Apify ve ScrapeCreators sayaçları aynı hız hesabında kullanılmaz.
- Keşif ve takip ücretli otomasyonları varsayılan kapalıdır. Paneldeki ücretsiz Topic yenilemesi bu işleri çalıştırmaz. Başlangıç çağrı bütçesini pazar sayısı, çalışma sıklığı ve kullanılan Actor fiyatıyla birlikte hesapla.

## Birleşik canlı tarama ve kısa liste

- `npm run trends:live` Google Topic, varsa X, video keşfi, konu araması ve video takibini aynı pazar kayıtlarına işler. `node trends.mjs --market TR --live` tek pazar seçer. Arka arkaya çalıştırıldığında aynı iş için mevcut tarama aralığı uygulanır. Zamanlayıcı bu komutu kullanabilir. fal web doğrulaması bu akışta çağrılmaz.
- `APIFY_TOKEN` varsa otomatik TikTok metin araması ve TikTok/Reels takip ölçümü Apify'ı seçer. `SC_KEY` TikTok/Instagram başlangıç keşfine ve Instagram metin aramasına erişim verir. Apify anahtarı yoksa takip ve TikTok metin araması ScrapeCreators kullanır. Var olan sağlayıcı ayarları otomatik seçimi geçersiz kılabilir. `X_BEARER_TOKEN` ile Türkiye ve Worldwide gündemi eklenir.
- `VIDIQ_KEY` varsa vidIQ MCP'den günde bir güncel konu için TikTok ve Reels outlier araması yapılır. İki pazar birlikte çağrıldığında arama Global için yapılır. Her platform en çok on aday sağlar. Son yedi gün içindeki adaylarla üretici medyanı ve sağlayıcının oranı saklanır. Çalıştırma başına en fazla bir vidIQ araştırma isteği bu moda aittir. [vidIQ kredi tarifesi](https://support.vidiq.com/en/articles/15082430-vidiq-mcp)
- `node trend-export.mjs --market GLOBAL --viral` güncel video kısa listesini NDJSON verir. Pilot sınırlar: son yedi günde yayımlanmış video ve son 48 saatte vidIQ'nun bildirdiği en az 3× üretici medyanı veya son 24 saatte ölçülmüş en az 100 izlenme/saat. Hangi koşulun geçtiği kayıtta ayrı belirtilir. Bunlar ilk inceleme eşikleri. Platform/ülke bazlı isabet oranı ayrıca ölçülür. Normal dışa aktarım tüm adayları içerir.

## Topic

[Google Trending Now RSS](https://trends.google.com/trending/rss?geo=TR) başlık, yaklaşık arama sayısı, başlangıç zamanı ve haber kaynağı sağlar. Kültürel sınıf başlık ve haber meta verisinden tahmin edilir. Türkiye takvim eşlemesi doğrulanmış seçili günleri kapsar. Başlıklar Unicode, Türkçe harf biçimleri ve noktalama üzerinden normalize edilir. Alias dosyasındaki varyantlar doğrudan kanonik başlığa bağlanır.

Aynı konunun aynı yerel günde tekrar gelmesi tek gözlemdir. Haftanın her günü için konu görülen farklı haftalar, o güne dair RSS verisi yakalanan farklı haftalara bölünür. Son 12 takvim haftasında aynı hafta gününde en az üç ayrı haftada görüldüğünde tekrarlayan gün gösterilir. Yakalanan günler taramanın o yerel güne denk gelmesinden veya sağlayıcının yerel başlangıç tarihinden gelir. Bu, feed gözlem sıklığıdır. İlk çalıştırma otomatik olarak eski haftaları doldurmaz.

## Template

- ScrapeCreators [yükselen TikTok şarkıları](https://docs.scrapecreators.com/v1/tiktok/songs/popular/openapi.json) ve [popüler TikTok videoları](https://docs.scrapecreators.com/v1/tiktok/videos/popular/openapi.json), ülke ve yedi günlük pencereyle ilk sayfa. Bu iki uç nokta canlı kontrolde hizmet dışı döndü.
- Şarkı yedeği [Apple Music ülke listesi](https://rss.marketingtools.apple.com/). İlk 25 sıranın içeriği değiştiğinde bir önceki farklı listeyle kıyaslanır. Bu Apple Music dinlenme sırasıdır.
- Video yedeği [ScrapeCreators TikTok Trending Feed](https://docs.scrapecreators.com/v1/tiktok/get-trending-feed/). Proxy pazarı erişim kapsamını etkiler. Gönderinin sağlanan ülke bilgisi ayrıca gösterilir. Video bağlantıları referanstır ve oynatma doğrulaması yapılmaz. Format etiketi caption'dan çıkarılır ve ortak format/etiket için iki ayrı üretici gerekir. Video örneklerindeki sesler aynı ses kimliğiyle gruplanır. Keşif sorgu veya seed sözcük istemez.

Türkiye Template işi TikTok için en fazla üç ScrapeCreators isteği ve bir Instagram keşif isteği yapar. Global işi örneklem başına bir TikTok isteği ve tek Instagram keşif isteği yapar. İki pazar birlikte çalıştığında ortak istekler paylaşılır. TikTok sağlayıcısı başarısız olursa önceki veriler kaynak durumuyla birlikte görünür.

## İsteğe bağlı web kaynakları

Türkiye pilotunda `node trends.mjs --web` ilk uygun güncel Topic'i arar. Doğrudan konu için
`node trends.mjs --web-topic "Kızılcık Şerbeti"` kullanılır. Zamanlayıcıdan çalışması için
`TRENDS_WEB=1` ve `FAL_KEY` gerekir. Varsayılan kapalıdır. Yerel gün başına en fazla bir
ücretli istek atılır. İstek bir Exa araması ve en çok üç sonuçla sınırlandırılır.
Sonuçlar sağlayıcının URL atıflarından alınır ve konu sınıfına göre izinli alan adlarıyla süzülür.
Arama kanıtı gözlem sayısını ve trend sıralamasını değiştirmez. Kaynak hatası ham taramayı durdurmaz.
Dizi başlıklarında değişen bölüm numarası aynı dizinin önceki gözlemleriyle eşleştirilir.

## X ve ortak çıktı

`TRENDS_X=1` ayarlandığında resmi X Trends bağlantısı çalışır. `X_BEARER_TOKEN` ve [X konum listesindeki](https://docs.x.com/x-api/trends/trends-by-woeid/introduction) ülke düzeyi `TRENDS_X_WOEID` gerekir. `TRENDS_X_MINUTES` varsayılanı 60. Son listedeki sıra ve bir önceki listeye göre fark tutulur. Sağlayıcı gönderi sayısını vermediyse alan boş kalır. X kapalı ya da erişilemezken Google ve Template kendi kaynaklarıyla devam eder.

`node trend-export.mjs --market TR` son derlemeyi sürümlü NDJSON olarak standart çıktıya yazar. Kayıtlarda tür, pazar, sağlayıcı, yakalama zamanı, kaynağa özgü metrik, kanıt bağlantıları ve referans statüsü bulunur. Google arama hacmi ile X gönderi sayısı ayrı alanlardır. TikTok tür ve etiket kümeleri inceleme adayıdır. Bir video iki ayrı taramada görünürse gözlenen izlenme farkı saate bölünür. Video, şarkı veya tam gönderi içeriği dışa aktarılmaz.

## Kaynak seçimi ve birim maliyet

- [Viewstats](https://www.viewstats.com/info) YouTube aykırı performans, rakip ve paketleme analizi için ürün örneği. Business API $249/aydan başlıyor. [Kullanım şartları](https://www.viewstats.com/terms).
- [Shortimize](https://www.shortimize.com/pricing) takip edilecek URL veya hesap bilindiğinde geçmiş metrik sağlar. Launch $99/ay ve 24 saat yenileme, Scale $249/ay ve 12 saat. API/MCP ile daha sık yenileme ek ücretli. [Takip API’si](https://docs.shortimize.com/docs/video-management).
- [TikTok Creative Center](https://ads.tiktok.com/creative/creativeCenter/trends/hashtag?region=TR&period=7) bölgesel hashtag ve video keşfine örnek. Otomatik V1 için belgelenmiş sağlayıcı kullanılır. Apple Music, TikTok viral listesi yerine geçmez.
- [TwitterAPI.io](https://twitterapi.io/tools/twitter-trends) sıra, yeni gelenler ve 24 saat hareketini gösteriyor. [Uç bazlı fiyatı](https://twitterapi.io/pricing/details) dönen trend başına $0,00015. Tek ülke ve 30 günde 50 sonuç varsayımıyla saatlik $5,40, 15 dakikada bir $21,60. [Resmi X](https://docs.x.com/x-api/getting-started/pricing) $0,010/trend isteği, aynı aralıklar $7,20 ve $28,80. Gönderi okuma ayrı ücretlenir. V1 resmi X adaptörü, varsayılan kapalı.
- ScrapeCreators trend akışı [istek başına bir kredi](https://docs.scrapecreators.com/v1/tiktok/get-trending-feed/). Günlük Template taraması çağırdığı sağlayıcı uçlarına göre 30 günde 90 isteğe kadar çıkabilir. fal web araması isteğe bağlı, piyasa günü başına bir istekle sınırlı, canlı pilot $0,0113. Tek örnek fatura tahmini değildir.

## Saklama ve yeniden kullanım

Kamuya açık bir bağlantı ve sağlayıcının API erişimi, videoyu veya müziği başka bir içerikte kullanma iznini tek başına sağlamaz. Dışa aktarım referans URL, gözlem, metrik ve format bilgisi taşır. Yayımlamadan önce her sağlayıcının depolama, yeniden gösterim ve kaldırma hükümlerini kullanılan veri türü ve pazar için kontrol et. X için resmi API ve güncel içerik gösterim koşulları, YouTube için medya kopyası ve veri yenileme hükümleri, TikTok için ticari müzik koşulları farklıdır. Türkiye’de kişisel veri ve eser kullanımı ayrıca değerlendirilir. [X Developer Policy](https://docs.x.com/developer-terms/policy), [TwitterAPI.io AUP](https://twitterapi.io/acceptable-use), [YouTube API politikası](https://developers.google.com/youtube/terms/developer-policies), [TikTok ticari müzik](https://support.tiktok.com/en/business-and-creator/creator-and-business-accounts/commercial-use-of-music-on-tiktok), [ScrapeCreators şartları](https://scrapecreators.com/terms), [FSEK](https://mevzuat.adalet.gov.tr/mevzuat/104458), [KVKK ve alenileştirme](https://www.kvkk.gov.tr/Icerik/6843/-ALENILESTIRME-HAKKINDA-KAMUOYU-DUYURUSU).
