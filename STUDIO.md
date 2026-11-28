# Trend Studio (brand app)

The brand-facing product, at `http://127.0.0.1:3240/studio` (the root `/` now opens it; Cenker's panel is still at `/admin`).

## Run it

```sh
npm run setup            # once
npm run dev:backend      # terminal 1
npm run dev:frontend     # terminal 2
```

Demo accounts (password `demo1234`): `brand@fal.ai` (brand) and `admin@trendstudio.app` (admin). New brands can sign up from the login page.

Set `STUDIO_FAKE_FAL=1` in `.env` to try every screen without spending: scripts are placeholders and videos are a local test clip.

## What it does

1. **Sign in / sign up.** Admin or brand. Sessions are a cookie; accounts live in `backend/veri/studio/db.json` (gitignored).
2. **Brand setup** (5 steps, editable later in Settings): name, logo, tone, markets; topic categories, never-list, classic-story fallback; formats from `lib/sablonlar.ts` (Cenker's 20) plus "trending formats while hot"; mascot (pick an animal, describe it, or AI suggestion from a website) and brand styles; posting mode and videos per day.
3. **Dashboard:** setup at a glance, counts, next 7 days of posting slots, rising topics in the brand's categories (real data from `scored-topics.ndjson`), videos ready to review.
4. **Ideas:** "Find new ideas" (free) pairs the hottest matching topics with the brand's formats and rotates brand styles; falls back to classic stories. "Write script" (one LLM call, cost shown first) runs the prompt agent. "Make video" (fal, cost shown first) runs the same steps as `uret-plan.ts`: character image, one clip call, ffmpeg captions.
5. **Videos:** progress while making, play, approve or discard. Approve puts it in the queue at the next free slot; Safe mode (and Medium for satire topics) waits for the brand's final OK.
6. **Posting queue:** edit the post caption of posts waiting for OK, approve. Posting to TikTok itself is not connected yet.
7. **Admin:** overview with fal credit balance, trend radar, all ideas/videos/queue, brands list.

Code: `backend/lib/studio.ts` (storage, auth, setup, topics, ideas), `backend/lib/studio-make.ts` (script, video, mascot suggestion), `backend/routes/studio/route.ts` (API under `/api/studio/*`), `frontend/app/studio/` (screens).
Needs `ffmpeg` on the machine for videos and captions. Caption font is found per OS (`CAPTION_FONT` overrides).
