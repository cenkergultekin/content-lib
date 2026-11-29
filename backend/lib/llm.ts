// LLM katmanı: yalnız fal içindeki OpenRouter (OpenAI uyumlu uç, FAL_KEY).
// Model ve effort tek yerden: LLM_MODEL, LLM_EFFORT (env) ya da aşağıdaki varsayılan.
import { anahtar } from "./env";

export const LLM = {
  model: process.env.LLM_MODEL || "anthropic/claude-sonnet-5.5",
  effort: process.env.LLM_EFFORT || "medium",
};

const UC = "https://fal.run/openrouter/router/openai/v1/chat/completions";

export type Parca = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };

// icerik metin ya da metin + görsel parçaları (görsel: data URL).
export async function yaz(system: string, icerik: string | Parca[], maxTokens = 8000): Promise<string> {
  const key = anahtar("FAL_KEY");
  if (!key) throw new Error("FAL_KEY yok");
  const r = await fetch(UC, {
    method: "POST",
    headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: LLM.model,
      reasoning: { effort: LLM.effort },
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: system },
        { role: "user", content: icerik },
      ],
    }),
  });
  if (!r.ok) throw new Error(`LLM ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const veri = await r.json();
  return veri.choices?.[0]?.message?.content ?? "";
}

export function jsonAl<T>(metin: string, ac = "[", kapa = "]"): T {
  return JSON.parse(metin.slice(metin.indexOf(ac), metin.lastIndexOf(kapa) + 1));
}

// Model ve token kullanımını da döndüren çağrı (prompt ajanı maliyeti raporlar).
export type Kullanim = { prompt_tokens?: number; completion_tokens?: number; cost?: number };
export type ModelUsage = { model: string; usage: Kullanim };
export function estimateTextCost(model: string, input: number, output: number) {
  return model === "anthropic/claude-sonnet-5.5" ? (input * 2 + output * 10) / 1_000_000 : null;
}
export async function yazDetay(
  system: string,
  icerik: string | Parca[],
  secenek: { model?: string; effort?: string; maxTokens?: number } = {},
): Promise<{ metin: string; model: string; kullanim: Kullanim }> {
  const key = anahtar("FAL_KEY");
  if (!key) throw new Error("FAL_KEY yok");
  const model = secenek.model || LLM.model;
  const r = await fetch(UC, {
    method: "POST",
    headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      // effort "off" sends no reasoning block (long code outputs, cheap routing calls).
      reasoning: secenek.effort === "off" ? { enabled: false } : { effort: secenek.effort || LLM.effort },
      max_tokens: secenek.maxTokens ?? 8000,
      messages: [
        { role: "system", content: system },
        { role: "user", content: icerik },
      ],
    }),
  });
  if (!r.ok) throw new Error(`LLM ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const veri = await r.json();
  return { metin: veri.choices?.[0]?.message?.content ?? "", model, kullanim: veri.usage ?? {} };
}
