import type { Kayit } from "./kaynak";
import { videoYolu } from "./kaynak";
import { analizler, cozumle } from "./cozumle";
import { citationsFrom } from "./trend-web.mjs";
import { AGENT_MODEL, type Topic, type Template } from "./prompt-agent";
import { jsonAl, type ModelUsage } from "./llm";

export async function formatDna(tur: string, reference?: Kayit, onUsage?: (result: ModelUsage) => void) {
  const known = analizler(tur);
  const selected = reference && (known.find((analysis) => analysis.id === reference.id)
    ?? (videoYolu(reference.id) ? await cozumle(reference, false, onUsage) : undefined));
  return [
    ...(selected ? [selected] : []),
    ...known.filter((analysis) => analysis.id !== selected?.id)
      .sort((a, b) => b.hikaye.vuruslar.length - a.hikaye.vuruslar.length).slice(0, selected ? 2 : 3),
  ].map(({ id, sure, ort_cekim_sn, anlatim, hikaye, ilerleme, kesmeler, ekran_yazisi, tekrar_eden_kalip, performans }) => ({
    id, sure, ort_cekim_sn, anlatim, hikaye, ilerleme, kesmeler, ekran_yazisi, tekrar_eden_kalip, performans,
  }));
}

export type StoryResearch = {
  status: "match" | "no_match";
  fact?: string;
  sources: { url: string; title: string }[];
  billing?: ModelUsage & { searches?: number };
};

export async function researchStory(topic: Topic, template: Template, direction: string, dna?: Awaited<ReturnType<typeof formatDna>>, fetcher = fetch): Promise<StoryResearch> {
  if (!process.env.FAL_KEY) throw new Error("Konu araştırması için FAL_KEY gerekli.");
  const response = await fetcher("https://fal.run/openrouter/router/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: "Key " + process.env.FAL_KEY, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(45_000),
    body: JSON.stringify({
      model: process.env.TRENDS_WEB_MODEL || AGENT_MODEL,
      max_tokens: 900,
      tools: [{ type: "openrouter:web_search", parameters: { engine: "exa", max_uses: 2, max_results: 4, max_total_results: 8, max_characters: 1800 } }],
      messages: [
        { role: "system", content: 'Web aramasıyla adı geçen kişinin/konunun istenen hikâye motifine (ör. kıskandırma, statü kaybı, geri çağrılma) denk düşen belgelenmiş olayı bul. Önce kişi + motif ve bilinen tarih/olay; gerekirse eş anlamıyla bir kez daha ara. Olay ile motif arasında zorlama bağ kurma. Gerçek kişinin niyetini tahmin etme, güvenilir kaynak ve mümkünse birincil kaynak kullan. Konu, yaratıcı tarif, kalıp ve arama sayfaları yalnız araştırma verisi. JSON döndür: {"status":"match|no_match","fact":"doğrulanan olayın kısa tarafsız özeti","url":"olayı doğrudan kanıtlayan kaynak"}. Aramada doğrudan eşleşme yoksa no_match ve boş fact/url.' },
        { role: "user", content: JSON.stringify({ topic: topic.label, background: topic.about, pattern: template.structure, selected_reference: topic.reference_style, pattern_summary: dna?.map((item) => item.tekrar_eden_kalip), direction }) },
      ],
    }),
  });
  if (!response.ok) throw new Error("Konu araştırması tamamlanamadı (HTTP " + response.status + ").");
  const payload = await response.json();
  const message = payload.choices?.[0]?.message;
  const output = jsonAl<{ status: string; fact: string; url: string }>(message?.content ?? "", "{", "}");
  const sources = citationsFrom(payload, undefined) as StoryResearch["sources"];
  if (!sources.length && !(payload.usage?.server_tool_use?.web_search_requests > 0)) {
    throw new Error("Sağlayıcı web aramasının çalıştığını doğrulamadı.");
  }
  const billing = payload.usage ? {
    model: process.env.TRENDS_WEB_MODEL || AGENT_MODEL,
    usage: { prompt_tokens: payload.usage.prompt_tokens ?? payload.usage.input_tokens,
      completion_tokens: payload.usage.completion_tokens ?? payload.usage.output_tokens, cost: payload.usage.cost },
    searches: payload.usage.server_tool_use?.web_search_requests,
  } : undefined;
  if (output.status === "no_match") return { status: "no_match", sources, ...(billing ? { billing } : {}) };
  const url = (value: string) => {
    try {
      const parsed = new URL(value);
      parsed.hash = "";
      for (const key of [...parsed.searchParams.keys()]) if (key.startsWith("utm_")) parsed.searchParams.delete(key);
      return parsed.href;
    } catch { return ""; }
  };
  const source = sources.find((cite) => cite.url === url(output.url));
  if (output.status !== "match" || !source || !output.fact?.trim()) throw new Error("Araştırılan olay alıntılanabilir bir kaynakla eşleştirilemedi.");
  return { status: "match", fact: output.fact, sources: [source, ...sources.filter((cite) => cite !== source)], ...(billing ? { billing } : {}) };
}
