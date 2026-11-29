# Content Play

`backend/` kaynak tarama, veri, Content Brain ve üretim uçlarını taşır. `frontend/` Next.js panelidir. Tarayıcının `/api/*` çağrılarını frontend aynı origin üzerinden backend'e iletir. Yerel frontend `http://127.0.0.1:3240`, backend `http://127.0.0.1:3241`.

## ContentHub (demo)

Markanın viral video panosu: `http://127.0.0.1:3240/studio`. Girişte **fal** düğmesi demo marka hesabıyla açar (`brand@fal.ai`, şifre `STUDIO.md` içinde). Çalışmak için yalnız kök `.env` içinde `FAL_KEY` gerekir; sistemde `ffmpeg`/`ffprobe` ve kodla ASMR için Python (numpy, Pillow) kurulu olmalı.

- **Prompt barı (Videos, alt):** bir cümle yaz. Haiku uygun template'i, yazı ve logo gerekip gerekmediğini seçer, karmaşık isteği özüne indirir, parodi senaryosu yazar; Sonnet senaryoyu, Seedream karakterleri (yedek GPT Image 2.6 Sunburst), Omni Flash 1.2 ya da FLUX 3 Max klipleri üretir. Kart anında düşer, adım, ilerleme ve kalan süre görünür. Safe ve Medium onay bekler, Dangerously hazır olunca yayınlar. Video takvim dışındadır, turuncu çerçeveyle gelir.
- **Ses:** yalnız Omni konuşur. Anlatıcılı template'lerde FLUX videosuna MiniMax Speech anlatıcısı eklenir; diyalogsuz videolar sessizdir, trend ses paylaşırken eklenir.
- **Maliyet:** her kartta dolar ikonu; 15 sn Omni ~1,44 $, FLUX ~2,02 $.
- **Trends:** solda canlı konular, sağda template konuları (görüntülenme ve viral oranı `backend/havuz/viral.jsonl` havuzundan).
- **Mascot:** hayvan seç ya da yükle; "Use this character" karakter asset'ini üretir. Maskot yalnız drama ve animal story'de oynar.
- **Kodla ASMR:** `npx --prefix backend tsx backend/asmr-kod.ts "lemon vs cuts ..." --model opus` (yedek Sonnet); maliyet `backend/ciktilar/asmr/maliyet.jsonl`.
- **Instagram:** rafta. Kod hazır: `.env` içine `INSTAGRAM_ACCESS_TOKEN` girilirse onaylanan video fal storage adresiyle Reel olarak yayınlanır (`backend/paylas.ts`).

**Medya klasörü:** panodaki videolar, onların verisi (`kutuphane/kutuphane.json`) ve giriş ekranı videoları (`showcase/`) git dışındaki `medya/` klasöründe. Paylaşılan `medya` klasörünü repo köküne (`backend/` ve `frontend/` yanına) koy; pano ve giriş ekranı oradan oynar. Klasörü bu makineden yeniden üretmek için `npx --prefix backend tsx backend/medya-paketle.ts`. Klasör yoksa pano yerel üretimlerle (`backend/ciktilar/`) açılır.

## Kurulum

Node.js 22 veya üstü ile proje kökünde `npm run setup` çalıştır. Sağlayıcı erişimi için `.env.example` dosyasını kökte `.env` olarak kopyala. Gerçek değerler yalnız bu dosyada tutulur. Frontend sunucusu kök dosyadan yalnız `BACKEND_ORIGIN` ayarını okur. Backend varsayılan olarak loopback üzerinde dinler. Servisler ayrı makinelerde çalışıyorsa gerektiğinde `BACKEND_HOST`, `BACKEND_PORT` ve `BACKEND_ORIGIN` değerlerini ağ ortamına göre ayarla.

İki ayrı terminalde, proje kökünden:

```sh
npm run dev:backend
npm run dev:frontend
```

`/` istekleri ContentHub'a (`/studio`) yönlendirilir. `/api/saglik` sağlayıcı anahtarlarının varlığını değerleri göstermeden bildirir. `npm run check` backend tip kontrolünü, trend testlerini ve frontend derlemesini çalıştırır.

## Content Brain devri

[Sude için adım 2 devir notu](backend/CONTENT-BRAIN-HANDOFF.md) ve [pilot veri şeması](backend/topic-pilot.md) ile başla. Pilot ZIP’i ayrı teslim edilir. Yeni örneklem için `npm run trends:topic-pilot` çalıştırılabilir. [Tarama ve sağlayıcı komutları](backend/trends.md).
