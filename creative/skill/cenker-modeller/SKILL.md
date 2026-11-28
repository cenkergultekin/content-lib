---
name: cenker-modeller
description: Model choice rules from the owner's own tests and verdicts. Use for every image, video and audio generation, model choice, model comparison, draft or cost question in this account. These rules override fal's default recommendations.
---

## Priority

1. A model named by the user is final.
2. The owner's verdicts below come before fal's Auto choice and before your own preference.
3. fal recommendations only fill gaps the table does not cover. Say when you use one.
4. Cost first: draft with the cheapest fitting model at small size, run the expensive model once the idea is approved. Read the live price before an expensive run.

## Image

| Job | Use | Avoid |
| --- | --- | --- |
| Draft, idea check, collage element, background | `fal-ai/z-image/turbo` (0.005 $/MP, ~1 s). Can render text, cannot keep exact numbers | |
| Style frames from a reference (xerox, sketch, polaroid, kodachrome, linocut, manga, crt, pop-art) | `fal-ai/flux-2/klein/9b/edit` (0.011 $/MP) | |
| CCTV look | `fal-ai/flux-2/klein/4b/edit` | |
| Newspaper, noir, text, pattern, realism edits | `bytedance/seedream/v5.5/edit`, only when Klein fails (slower, 0.03 $) | |
| Realistic people, character poses | `google/nano-banana-2.1` | `fal-ai/nano-banana-pro` (bad on people, 3x price) |
| Cinematic or absurd scenes, creatures, exact counted objects | `openai/gpt-image-2.6/sunburst/text-to-image` (slowest, 0.05 $) | `fal-ai/flux/dev` for creatures |
| Reliable all-rounder for people, creatures, scenes | `bytedance/seedream/v5.5/text-to-image` (may add unwanted elements) | `bytedance/seedream/v4` (slow and costly for result) |
| Paper texture backgrounds | GPT Image | FLUX pro ultra |

## Video

| Job | Use |
| --- | --- |
| Main image-to-video | `kling/v4/image-to-video` (liked; 0.157 $/s, hands and faces can break in close-up) |
| Black and white video | `fal-ai/bytedance/seedance/v1/pro/image-to-video` |

Not chosen before: `minimax/h3-max`, `alibaba/wan-3.0`.

## Audio and tools

Sound effects `fal-ai/elevenlabs/sound-effects/v2`. Stem split `fal-ai/demucs`. Background removal `fal-ai/birefnet/v2`.
