import { z } from "zod";

/** Zod → plain JSON Schema (no $schema key), for providers' structured-output hints. */
export function jsonSchemaFor(schema: z.ZodType<unknown>): Record<string, unknown> {
  const { $schema: _ignored, ...rest } = z.toJSONSchema(schema, { target: "draft-2020-12" }) as Record<string, unknown>;
  void _ignored;
  return rest;
}

export type Purpose = "agent" | "report" | "chat";

export interface JsonRequest<T> {
  purpose: Purpose;
  system: string;
  prompt: string;
  image?: Buffer;
  schema: z.ZodType<T>;
  signal?: AbortSignal;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  system: string;
  messages: ChatMessage[];
  signal?: AbortSignal;
}

/** One configured model provider. Implementations: gemini.ts, openai-compatible.ts. */
export interface ModelClient {
  readonly label: string;
  readonly supportsImages: boolean;
  /** Raw JSON text for a structured request; parsing/validation is done by the caller. */
  jsonText(req: JsonRequest<unknown>): Promise<string>;
  chat(req: ChatRequest): Promise<string>;
  listModels(): Promise<string[]>;
}

export class ProviderError extends Error {
  constructor(
    message: string,
    public readonly status: number | null,
    public readonly retryAfterMs: number | null = null,
  ) {
    super(message);
  }

  get retryable(): boolean {
    return this.status === null || this.status === 429 || this.status >= 500;
  }
}

/** Pulls the first JSON object out of a model reply (tolerates ```json fences and chatter). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (fenced ? fenced[1] : text).trim();
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("Reply contained no JSON object");
  return JSON.parse(body.slice(start, end + 1));
}
