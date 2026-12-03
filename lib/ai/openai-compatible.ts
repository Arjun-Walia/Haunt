import { jsonSchemaFor, ProviderError, type ChatRequest, type JsonRequest, type ModelClient } from "./client";

interface OpenAICompatConfig {
  label: string;
  baseUrl: string;
  apiKey: string;
  /** Model for every ghost step. */
  model: string;
  /** Model for the report and interviews (defaults to `model`). */
  reportModel?: string;
  /** Send screenshots as image_url parts (vision-capable models only). */
  supportsImages?: boolean;
}

const TIMEOUT_MS = 60_000;

function retryAfter(res: Response): number | null {
  const v = res.headers.get("retry-after");
  if (!v) return null;
  const seconds = Number(v);
  return Number.isFinite(seconds) ? seconds * 1000 : null;
}

type UserContent = string | ({ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } })[];

/**
 * DeepSeek and any OpenAI-compatible /chat/completions endpoint. Sends screenshots
 * when the model accepts images; if the endpoint rejects an image once, the client
 * falls back to text-only (element list + page text) for the rest of the run.
 */
export function openAICompatibleClient(config: OpenAICompatConfig): ModelClient {
  const base = config.baseUrl.replace(/\/+$/, "");
  let imagesEnabled = Boolean(config.supportsImages);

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

  async function complete(req: JsonRequest<unknown>, userContent: UserContent): Promise<string> {
    const model = req.purpose === "agent" ? config.model : (config.reportModel ?? config.model);
    const json = await post(
      "/chat/completions",
      {
        model,
        temperature: req.purpose === "agent" ? 0.5 : 0.3,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `${req.system}\n\nReply with one JSON object only, no prose, matching this JSON Schema exactly (every property is required):\n${JSON.stringify(jsonSchemaFor(req.schema))}`,
          },
          { role: "user", content: userContent },
        ],
      },
      req.signal,
    );
    return content(json);
  }

  return {
    label: config.label,
    get supportsImages() {
      return imagesEnabled;
    },

    async jsonText(req: JsonRequest<unknown>): Promise<string> {
      if (!(imagesEnabled && req.image)) return complete(req, req.prompt);
      const withImage: UserContent = [
        { type: "text", text: req.prompt },
        { type: "image_url", image_url: { url: `data:image/jpeg;base64,${req.image.toString("base64")}` } },
      ];
      try {
        return await complete(req, withImage);
      } catch (err) {
        if (!(err instanceof ProviderError) || (err.status !== 400 && err.status !== 422)) throw err;
        imagesEnabled = false;
        console.warn(`[${config.label}] image input rejected; continuing text-only. ${err.message}`);
        return complete(req, req.prompt);
      }
    },

    async chat(req: ChatRequest): Promise<string> {
      const json = await post(
        "/chat/completions",
        { model: config.reportModel ?? config.model, temperature: 0.8, messages: [{ role: "system", content: req.system }, ...req.messages] },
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
