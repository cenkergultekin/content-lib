# AGENTS.md

Kasa: `C:/Users/gulte/Documents/Obsidian Vault`. Akış `beceriler/hackathon/SKILL.md`, proje `projeler/fal-hackathon/fal-hackathon.md`, durum `gunluk-fal-hackathon.md`. İş bitince oraya yazılır.

- `dev/`: content brain (Next.js, `npm run dev`, port 3220). Akış ve katmanlar `dev/lib/`:
  - çek ve tut `kaynak.ts` (vidIQ MCP, havuz `creative/havuz/viral.jsonl`), sınıflandır `brain.ts` (Haiku, gün 1 türleri `TURLER`), beyin MD `beyin.ts` (`creative/beyin/<tur>.md`, Sonnet), prompt `pipeline.ts` (Haiku), fal `uretim.ts` (kare seedream 5.5, klip kling v4; iş kaydı `creative/uretim/`, git dışı).
  - API: `POST /api/cek {sorgu}`, `GET|POST /api/beyin/<tur>`, `POST /api/uret {tur, kuru}`, `GET /api/uret?tur=`. LLM: yalnız fal içindeki OpenRouter (`fal.run/openrouter/router/openai/v1/chat/completions`, FAL_KEY), varsayılan `anthropic/claude-sonnet-5.5` medium effort (`LLM_MODEL`, `LLM_EFFORT`). Üret: storyboard (4-6 sahne) + seedream sahne kareleri; klip storyboard onayından sonra. `GET /api/bakiye` fal kredisi, bar başlangıcı `FAL_BASLANGIC` (123.78). Çek: `VIDIQ_KEY` yoksa ScrapeCreators (`dev/.env` içinde `SC_KEY`). `GET /api/saglik` hangi anahtarın yüklü olduğunu söyler. lib dosyası değişince Turbopack eski modülü tutabiliyor, sunucuyu yeniden başlat.
  - Content Play: `/` ASCII giriş, `/basla/{bireysel,kurumsal}` brief ve viral konu seçimi, `/admin` grup bazlı üretim, `/admin/akis` senaryo haritası. `POST /api/talep` briefi git dışı `creative/uretim/talepler/` altında saklar. `/api/uret` grup ve talep alır; grup alanı olmayan eski işler Genel olarak görünür. Klip ve kompozit review sonrası.
  - Trendler: `/admin/trendler`, `npm run trends` ve `npm run trends:tick`. Kaynaklar, env ve zamanlayıcı: `dev/trends.md`.
  - Arayüz: geometrik afiş ızgarası (tür), türün viral baskıları ve generation şeridi, three.js stüdyo natürmortu (`app/Studyo.tsx`).
- `creative/beyin/`: content brain MD mimarisi. `beyin.md` indeks; `turler/<tur>.md` frontmatter'da rota (kare, klip, yedek_klip, ses) ve kurallar; `modeller/<ad>.md` model ayarı ve kabul ettiği prompt yapısı (`<!-- ayar -->` blokları `node beyin/sema.mjs` ile fal şemasından); `kurallar/` sahne, süreklilik, gerçeklik, kesim fiziği, kompozit, maliyet. Kod `dev/lib/beyinler.ts` çözer ve denetler; davranış önce MD'de değişir. Üretimsiz inceleme: `GET /api/beyin/<tur>?cozum=1`.
- `creative/`: creative track. fal SDK `@fal-ai/client@1.11.0-alpha.4` (agent metotları yalnız bu alpha'da; alpha.6 ve 1.11.0'da yok), fal MCP `creative/.mcp.json`.
  - `npm run uret -- "prompt"`: doğrudan model, varsayılan Z-Image Turbo.
  - `node --env-file=.env ajan.mjs "istek"`: fal Agent, `cenker-modeller` skill'i açık.
  - `node --env-file=.env vidiq.mjs "konu" [tiktok|instagram|ikisi] [adet]`: vidIQ outlier araması (MCP üstünden, REST yok), ham yanıt `ciktilar/vidiq/`; `vidiq.mjs bakiye` kredi. Arama 5 kredi, ücretsiz plan ayda 150. `python havuz/indir.py` gün 1 videolarını indirir (TikTok için `yt-dlp[curl-cffi]`).
  - `skill/cenker-modeller/SKILL.md`: Cenker'in model yargıları; değişince `node --env-file=.env ajan-skill-yukle.mjs`. Kaynağı kasadaki `bilgi/teknik/fal-modeller.md`, fal önerisinin üstündedir.

Anahtarlar `creative/.env` içinde: `FAL_KEY` (AGENT yetkili), `VIDIQ_KEY` (salt okunur MCP anahtarı), `ANTHROPIC_API_KEY`; dev tarafı da buradan okur; okunup ekrana basılmaz, commit edilmez. Çıktılar `creative/ciktilar/` içinde kalır, git'e girmez.
