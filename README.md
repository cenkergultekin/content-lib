# Content Play

`backend/` kaynak tarama, veri, Content Brain ve üretim uçlarını taşır. `frontend/` Next.js panelidir. Tarayıcının `/api/*` çağrılarını frontend aynı origin üzerinden backend'e iletir. Yerel frontend `http://127.0.0.1:3240`, backend `http://127.0.0.1:3241`.

## Kurulum

Node.js 22 veya üstü ile proje kökünde `npm run setup` çalıştır. Sağlayıcı erişimi için `.env.example` dosyasını kökte `.env` olarak kopyala. Gerçek değerler yalnız bu dosyada tutulur. Frontend sunucusu kök dosyadan yalnız `BACKEND_ORIGIN` ayarını okur. Backend varsayılan olarak loopback üzerinde dinler. Servisler ayrı makinelerde çalışıyorsa gerektiğinde `BACKEND_HOST`, `BACKEND_PORT` ve `BACKEND_ORIGIN` değerlerini ağ ortamına göre ayarla.

İki ayrı terminalde, proje kökünden:

```sh
npm run dev:backend
npm run dev:frontend
```

`/` istekleri `/admin` paneline yönlendirilir. Trendler `/admin/trendler`, servis akışı `/admin/akis` altında. `/api/saglik` sağlayıcı anahtarlarının varlığını değerleri göstermeden bildirir. `npm run check` backend tip kontrolünü, trend testlerini ve frontend derlemesini çalıştırır.

## Content Brain devri

[Sude için adım 2 devir notu](backend/CONTENT-BRAIN-HANDOFF.md) ve [pilot veri şeması](backend/topic-pilot.md) ile başla. Pilot ZIP’i ayrı teslim edilir. Yeni örneklem için `npm run trends:topic-pilot` çalıştırılabilir. [Tarama ve sağlayıcı komutları](backend/trends.md).

## Video ajanı

Üretimde bir video tarzı seçip **Ajanla üret** düğmesini aç. Örnek video üzerinden **Bu örnekle üret**, trend satırından **Konudan video yap** ile konu ve stil bağlamı taşınır. Tarama eşleşmesi bulunan konular otomatik araştırılır. Serbest konular için web araştırması seçilebilir.

- **Safe** kaynak araştırması ve çekim planı yazar. Planlama çağrısı metin modeli kullanır.
- **Medium** Seedream 5.5 ile karakter sheet’leri ve storyboard kareleri üretir. Akış video onayında bekler.
- **Full Access** aynı adımlardan otomatik videoya ilerler. `satire_only` sınıfında storyboard onayı gerekir.

Omni 1.2 için diyalog seçip `Karakter: Replik` biçiminde satır girilebilir. Diğer video modellerinde anlatım altyazılı veya sessizdir. Omni ve FLUX 3 Max, klip süresi uygunsa birbirinin yedeğidir. FLUX, storyboard karelerini çekimlerin ilk karesi olarak alır. Omni'den FLUX'a geçen klipte replikler altyazıya dönüşür. H3 reference için yedek H3 Max reference. Yedekler sağlayıcının teknik erişim hatasında devreye girer.

İş durumları ve plan paketleri `backend/ciktilar/ajan/`, storyboard ve klipler `backend/ciktilar/uretim/` altında yerel tutulur. Geliştirme testi `npm --prefix backend run test:ajan`.
