// Claude çağrısı. Anahtar yoksa null döner; çağıran kurallı yedeğe düşer.
import { anahtar } from "./env";

export const MODEL = { hizli: "claude-haiku-5-5", derin: "claude-sonnet-5-5" } as const;

export async function yaz(system: string, icerik: string, model: string = MODEL.hizli, maxTokens = 4000): Promise<string | null> {
  const key = anahtar("ANTHROPIC_API_KEY");
  if (!key) return null;
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: [{ role: "user", content: icerik }] }),
  });
  if (!r.ok) throw new Error(`Claude ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const veri = await r.json();
  return veri.content?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
}

export function jsonAl<T>(metin: string, ac = "[", kapa = "]"): T {
  return JSON.parse(metin.slice(metin.indexOf(ac), metin.lastIndexOf(kapa) + 1));
}
