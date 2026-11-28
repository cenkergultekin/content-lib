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

Üretim ekranı `/admin/ajan`: tarzı seç, Safe / Medium / Full seç, Generate. Storyboard kareleri üretildikçe ızgaraya düşer; Medium'da Approve / Reject, sonra video. Referans örneği ajan seçer.

Video modeli iki tane: Omni Flash 1.2 reference (konuşmalı tarzlar) ve FLUX 3 Max image-to-video (diğerleri, her çekim kendi storyboard karesinden başlar). H3 kullanılmıyor. Omni'de karakterler replikleri söyler; altyazı whisper kelime zamanlarıyla yalnız söylendiği anda görünür. FLUX videolarında model sesi yerine hikâyeye uyan enstrümantal müzik (`fal-ai/elevenlabs/music`) eklenir. Senaryo süreye göre ölçeklenir: 15 sn tek çatışma, 30 sn ve üstü tırmanış ve twist; "to be continued" yok. Omni 422, içerik filtresi ya da herhangi bir hata verirse klip FLUX ile üretilir; FLUX erişim hatasında Omni'ye geçer. Üretim çıktısı ve model geçişleri iş klasöründe `uretim.log`.

İş durumları ve plan paketleri `backend/ciktilar/ajan/`, storyboard ve klipler `backend/ciktilar/uretim/` altında yerel tutulur. Geliştirme testi `npm --prefix backend run test:ajan`.
