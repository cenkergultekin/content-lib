# Prompt agent

Takes ONE topic + ONE template (+ optional brand) and writes the ready-to-use prompts for one video. It does not generate media. One LLM call, Claude Haiku 5.5 through fal's OpenRouter router (billed to fal credits, about $0.002 per call).

```bash
cd backend
npx tsx prompt-agent.ts --list
npx tsx prompt-agent.ts --topic "Jensen Huang steps down" --template ai-karakter-drama --brand fal --dry-run   # free, shows the request
npx tsx prompt-agent.ts --topic "Jensen Huang steps down" --template ai-karakter-drama --brand fal-mascot        # paid LLM call
npm run test:prompt-agent                                                                                         # offline tests
```

## Inputs

| Input | Where it comes from |
| --- | --- |
| Topic | Free text, or an id / label from `veri/trends/content-brain/scored-topics.ndjson`, or a key / name from `veri/trends/tiktok-test/classic-topic-library.json` (`--topic-file` to point elsewhere). Its guardrail tier is used: `skip` stops before any call, `satire_only` forces satire. |
| Template | 4-part template (structure, visual style, caption pattern, sound; DECISIONS 9) from `prompt-agent/templates.json`, or one `.json` file. The id is also the `beyin/turler` file, which sets the image and video model route and brings in the model prompt structures and rules. |
| Brand | `prompt-agent/brands/<name>.json`: description, tone, allowed styles (prop, punchline, meta, mascot), props, meta facts, avoid list, disclosure, optional mascot (fields from `research/mascot-plan.md` section 5). |

## Output

`ciktilar/prompt-agent/<time>-<template>-<topic>.json` and a readable `.md`:

- safety tier, fit score (1–5) and why, title, logline, hook
- 9:16, 720p, the template's shot count (2 or 3 shots of ~5 s)
- per shot: beat, action, camera, image prompt, stand-in image prompt (public figures, used only if a model refuses the face), video prompt, on-screen text, sound, continuity, brand moment, mascot fields
- characters with sheet prompts (for reference-to-video routes)
- caption lines (only if the template uses captions), sound plan (trend sound / voiceover / native SFX), post text
- model route, estimated media cost, LLM cost
- warnings from automatic checks: shot count, length, caption and voiceover word budgets, captions on a no-caption template, missing stand-in, mascot look not pasted word for word, brand avoid list, plus the existing brain checks (transition verbs, text in frames, H3 three-field format, Veo durations)

Settings: `PROMPT_AGENT_MODEL` (default `anthropic/claude-haiku-5.5`), `PROMPT_AGENT_EFFORT` (default `low`).
