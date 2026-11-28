# AGENTS.md

Kasa: `C:/Users/gulte/Documents/Obsidian Vault`. Akış `beceriler/hackathon/SKILL.md`, proje `projeler/fal-hackathon/fal-hackathon.md`, durum `gunluk-fal-hackathon.md`. İş bitince oraya yazılır.

- `dev/`: dev track, uygulama kodu.
- `creative/`: creative track. fal SDK `@fal-ai/client@1.11.0-alpha.4` (agent metotları yalnız bu alpha'da; alpha.6 ve 1.11.0'da yok), fal MCP `creative/.mcp.json`.
  - `npm run uret -- "prompt"`: doğrudan model, varsayılan Z-Image Turbo.
  - `node --env-file=.env ajan.mjs "istek"`: fal Agent, `cenker-modeller` skill'i açık.
  - `skill/cenker-modeller/SKILL.md`: Cenker'in model yargıları; değişince `node --env-file=.env ajan-skill-yukle.mjs`. Kaynağı kasadaki `bilgi/teknik/fal-modeller.md`, fal önerisinin üstündedir.

Anahtar `creative/.env` içinde `FAL_KEY` (AGENT yetkili); okunup ekrana basılmaz, commit edilmez. Çıktılar `creative/ciktilar/` içinde kalır, git'e girmez.
