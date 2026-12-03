import { ProviderError, type ChatRequest, type JsonRequest, type ModelClient } from "./client";

interface OpenAICompatConfig {
  label: string;
  baseUrl: string;
  apiKey: string;
  model: string;
}

const TIMEOUT_MS = 60_000;

function retryAfter(res: Response): number | null {
  const v = res.headers.get("retry-after");
  if (!v) return null;
  const seconds = Number(v);
  return Number.isFinite(seconds) ? seconds * 1000 : null;
}

/**
 * DeepSeek and any OpenAI-compatible endpoint. Text-only: ghosts see the
 * numbered element list and page text, not the screenshot.
 */
export function openAICompatibleClient(config: OpenAICompatConfig): ModelClient {
  const base = config.baseUrl.replace(/\/+$/, "");

  async function post(path: string, body: unknown, signal?: AbortSignal): Promise<unknown> {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    const res = await fetch(`${base}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    }).catch((err: unknown) => {
      throw new ProviderError(`${config.label}: ${(err as Error).message}`, null);
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => "")).slice(0, 300);
      throw new ProviderError(`${config.label} ${res.status}: ${detail}`, res.status, retryAfter(res));
    }
    return res.json();
  }

  function content(json: unknown): string {
    const text = (json as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message?.content;
    if (!text) throw new ProviderError(`${config.label} returned an empty reply`, 502);
    return text;
  }

  return {
    label: config.label,
    supportsImages: false,

    async jsonText(req: JsonRequest<unknown>): Promise<string> {
      const json = await post(
        "/chat/completions",
        {
          model: config.model,
          temperature: req.purpose === "agent" ? 0.5 : 0.3,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: `${req.system}\n\nReply with one JSON object only.` },
            { role: "user", content: req.prompt },
          ],
        },
        req.signal,
      );
      return content(json);
    },

    async chat(req: ChatRequest): Promise<string> {
      const json = await post(
        "/chat/completions",
        { model: config.model, temperature: 0.8, messages: [{ role: "system", content: req.system }, ...req.messages] },
        req.signal,
      );
      return content(json);
    },

    async listModels(): Promise<string[]> {
      const res = await fetch(`${base}/models`, {
        headers: { authorization: `Bearer ${config.apiKey}` },
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new ProviderError(`${config.label} ${res.status}`, res.status);
      const json = (await res.json()) as { data?: { id: string }[] };
      return (json.data ?? []).map((m) => m.id).sort();
    },
  };
}
