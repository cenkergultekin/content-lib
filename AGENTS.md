# AGENTS.md

Kasa: `C:/Users/gulte/Documents/Obsidian Vault`. Akış `beceriler/hackathon/SKILL.md`, proje `projeler/fal-hackathon/fal-hackathon.md`, durum `gunluk-fal-hackathon.md`. İş bitince oraya yazılır.

- `dev/`: content brain uygulaması (Next.js, `npm run dev`, port 3220). `lib/kaynak.ts` havuzu `../creative/havuz/viral.jsonl`'den okur, `lib/brain.ts` kaydı okur ve gün 1 önceliğini verir (Haiku yalnız ham vidIQ metnini kayda çevirirken, `ANTHROPIC_API_KEY`), `lib/pipeline.ts` üretim reçetesi çıkarır, çalıştırmaz. Akış: tür duvarı, türün örnekleri, video ile beyin ve reçete. Tasarım (design-eye: geometrik dizi, reklam, küçük figür): krem kâğıt zemin, her tür geometrik afiş ve video şeklin içinden görünür; video ekranı three.js stüdyo natürmortu (`app/Studyo.tsx`); az kelime.
- `creative/`: creative track. fal SDK `@fal-ai/client@1.11.0-alpha.4` (agent metotları yalnız bu alpha'da; alpha.6 ve 1.11.0'da yok), fal MCP `creative/.mcp.json`.
  - `npm run uret -- "prompt"`: doğrudan model, varsayılan Z-Image Turbo.
  - `node --env-file=.env ajan.mjs "istek"`: fal Agent, `cenker-modeller` skill'i açık.
  - `node --env-file=.env vidiq.mjs "konu" [tiktok|instagram|ikisi] [adet]`: vidIQ outlier araması (MCP üstünden, REST yok), ham yanıt `ciktilar/vidiq/`; `vidiq.mjs bakiye` kredi. Arama 5 kredi, ücretsiz plan ayda 150.
  - `skill/cenker-modeller/SKILL.md`: Cenker'in model yargıları; değişince `node --env-file=.env ajan-skill-yukle.mjs`. Kaynağı kasadaki `bilgi/teknik/fal-modeller.md`, fal önerisinin üstündedir.

Anahtarlar `creative/.env` içinde: `FAL_KEY` (AGENT yetkili), `VIDIQ_KEY` (salt okunur MCP anahtarı); okunup ekrana basılmaz, commit edilmez. Çıktılar `creative/ciktilar/` içinde kalır, git'e girmez.
