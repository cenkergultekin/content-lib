# Content Play

- `backend/`: Node HTTP API, sağlayıcılar, trend toplayıcı, Content Brain ve üretim. Veri dizini `backend/veri/`, üretim kayıtları `backend/uretim/`. Bunlar yerelde kalır.
- `frontend/`: Next.js üretim paneli, trendler ve servis akışı. Backend'e HTTP üzerinden bağlanır.
- Gerçek anahtarlar repo kökündeki git dışı `.env` dosyasında. Başlangıç için `.env.example`, kurulum için `README.md`.
- Sude'nin Content Brain pilotu `backend/CONTENT-BRAIN-HANDOFF.md`. Canlı tarama ve pilot komutları `backend/trends.md`.
- Kasa: `C:/Users/gulte/Documents/Obsidian Vault`. Proje `projeler/fal-hackathon/fal-hackathon.md`. Durum `gunluk-fal-hackathon.md`.

- Senaryo katmanı (`backend/lib/cozumle.ts`, `pipeline.ts`): viral video ffmpeg ile kesmelere ayrılır, kareleri Sonnet'e görsel verilir (`beyin/analiz/<id>.json`); `npx tsx kalip.ts <tur> [adet]` türün `## Senaryo kalıbı` bölümünü yazar; `npx tsx senaryo.ts <id> [klip-model]` medya üretmeden senaryo + storyboard çıkarır. Storyboard artık senaryodan beslenir.
- Üretim akışı: `npx tsx prompt-agent.ts --topic "..." --template <id> [--brand fal]` paket yazar (template'ler `backend/lib/sablonlar.ts`, model rotası `beyin/turler/<id>.md`). Varsayılan tek klip; çok parçalı template'lerde `--parts 2` gibi vererek tüm hikayeyi aynı karakterlerle planla; `npx tsx uret-plan.ts <paket.json> [--karakter Ad=dosya] [--sb-son] [--dry-run]` yerel örnek video karelerinden özgün Seedream ön görünüşünü, bu tek görselden açık gri fonda ön/profil/arka sheet’i üretir. Sahne ve klipte tek ön görünüş kimlik referansıdır. `--yalniz-karakter` karakter görsellerinden sonra durur. Klipler sırayla birleştirilir, altyazı ya da siyah-beyaz son eklenir.
