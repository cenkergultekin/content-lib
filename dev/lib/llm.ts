// Claude çağrısı. ANTHROPIC_API_KEY varsa doğrudan Anthropic, yoksa fal'ın openrouter/router ucu (FAL_KEY).
// İkisi de yoksa null döner; çağıran kurallı yedeğe düşer.
import { anahtar } from "./env";

export const MODEL = { hizli: "claude-haiku-5-5", derin: "claude-sonnet-5" } as const;
const FAL_MODEL: Record<string, string> = {
  "claude-haiku-5-5": "anthropic/claude-haiku-5.5",
  "claude-sonnet-5": "anthropic/claude-sonnet-5",
};

export async function yaz(system: string, icerik: string, model: string = MODEL.hizli, maxTokens = 4000): Promise<string | null> {
  const ak = anahtar("ANTHROPIC_API_KEY");
  if (ak) {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": ak, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: [{ role: "user", content: icerik }] }),
    });
    if (!r.ok) throw new Error(`Claude ${r.status}: ${(await r.text()).slice(0, 300)}`);
    const veri = await r.json();
    return veri.content?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
  }
  const fk = anahtar("FAL_KEY");
  if (!fk) return null;
  const r = await fetch("https://fal.run/openrouter/router", {
    method: "POST",
    headers: { Authorization: `Key ${fk}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: FAL_MODEL[model] ?? model, system_prompt: system, prompt: icerik, max_tokens: maxTokens }),
  });
  if (!r.ok) throw new Error(`fal LLM ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const veri = await r.json();
  if (veri.error) throw new Error(`fal LLM: ${veri.error}`);
  return veri.output ?? "";
}

export function jsonAl<T>(metin: string, ac = "[", kapa = "]"): T {
  return JSON.parse(metin.slice(metin.indexOf(ac), metin.lastIndexOf(kapa) + 1));
}
