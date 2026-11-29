// Prompt bar: a free-text request ("a koala wearing a fal t-shirt flies") -> which template fits, whether on-screen text
// (font) and the logo reference are needed, and a short parody scenario. Haiku decides (cheap); the script is then written
// by the normal studio writer. The mascot is never used from the prompt bar (Cenker, 2026-11-29).
import { SABLONLAR } from "./sablonlar";
import { jsonAl, yazDetay } from "./llm";

export const PLAN_MODEL = process.env.PROMPT_PLAN_MODEL || "anthropic/claude-haiku-5.5";
export type PromptPlan = { template: string; title: string; needsText: boolean; textLine: string; logo: boolean; scenario: string; why: string; usd: number | null };

export async function planPrompt(text: string, brandName: string): Promise<PromptPlan> {
  const list = SABLONLAR.map((s) => `- ${s.id} (${s.grup}): ${s.kalip}`).join("\n");
  const system = `You route a short video request to one viral template and write a parody scenario for it.
Templates:
${list}
Rules: pick the template whose world fits the request best. Keep every detail the user gave (who, what they wear, what they do).
needs_text is true only if the request needs readable words on screen (a slogan, a sign, a name); then text_line is that exact short text.
logo is true when the brand "${brandName}" or its logo should be visible (a shirt, a sign, a product). No real people, no brand mascot.
Keep it simple. If the request is long or complicated, crop it to its core: one main character (two at most), one place, one action.
scenario: 2-3 plain sentences, an absurd parody that follows the template's story pattern with a hook, a turn and a payoff.
Characters must be simple and original: everyday animals, food or objects in plain clothes or none. Never a famous film, cartoon or game
character, never an animal in a business suit or uniform that recalls one (a fox in a suit reads as a famous film character), no weapons,
no injuries, nothing scary.
Write title, scenario and why in English. Reply with JSON only: {"template":"<id>","title":"<max 6 words>","needs_text":bool,"text_line":"","logo":bool,"scenario":"...","why":"<one short sentence>"}`;
  const r = await yazDetay(system, text, { model: PLAN_MODEL, effort: "low", maxTokens: 700 });
  const j = jsonAl<Record<string, unknown>>(r.metin, "{", "}");
  const template = SABLONLAR.some((s) => s.id === j.template) ? String(j.template) : "hibrit-yaratik";
  return { template, title: String(j.title || text).slice(0, 80), needsText: j.needs_text === true, textLine: String(j.text_line ?? "").slice(0, 80),
    logo: j.logo === true, scenario: String(j.scenario ?? "").slice(0, 900), why: String(j.why ?? "").slice(0, 200), usd: r.kullanim.cost ?? null };
}

export function planDirection(p: PromptPlan, request: string, brandName: string) {
  return [`User request (follow it exactly): ${request}`, `Scenario: ${p.scenario}`,
    p.logo ? `The ${brandName} logo is visible exactly as in the brand logo reference (on clothing or a sign), never distorted.` : "",
    p.needsText ? `On-screen text, clean bold sans-serif font, spelled exactly: "${p.textLine}".` : "No on-screen text besides captions.",
    "No brand mascot. Characters belong to this template's world.",
    "At most 2 characters. Simple, original designs in plain clothes or none: no famous film, cartoon or game characters and no animals in business suits or uniforms."].filter(Boolean).join("\n");
}
