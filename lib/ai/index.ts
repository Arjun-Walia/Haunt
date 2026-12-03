import "server-only";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { z } from "zod";
import { dataDir, env } from "../env";
import type { EffectiveSettings } from "../settings";
import { extractJson, ProviderError, type ChatRequest, type JsonRequest, type ModelClient } from "./client";
import { geminiClient } from "./gemini";
import { openAICompatibleClient } from "./openai-compatible";
import { queued } from "./queue";

const DEEPSEEK_BASE = "https://api.deepseek.com";

/** Real model client for these settings, or null in mock mode / when not configured. */
export function createModelClient(s: EffectiveSettings): ModelClient | null {
  switch (s.provider) {
    case "mock":
      return null;
    case "gemini":
      return s.geminiApiKey
        ? geminiClient({ apiKey: s.geminiApiKey, agentModel: s.agentModel, reportModel: s.reportModel })
        : null;
    case "deepseek":
      return s.deepseekApiKey
        ? openAICompatibleClient({
            label: "DeepSeek",
            baseUrl: DEEPSEEK_BASE,
            apiKey: s.deepseekApiKey,
            model: s.deepseekModel,
            reportModel: s.deepseekReportModel,
            // Per DeepSeek's /models listing, the Flash line accepts image input; V4-Pro is text-only.
            supportsImages: /flash/i.test(s.deepseekModel),
          })
        : null;
    case "openai-compatible":
      return s.openaiBaseUrl && s.openaiApiKey && s.openaiModel
        ? openAICompatibleClient({ label: "OpenAI-compatible", baseUrl: s.openaiBaseUrl, apiKey: s.openaiApiKey, model: s.openaiModel })
        : null;
  }
}

function queueKey(s: EffectiveSettings): string {
  const secret = s.geminiApiKey ?? s.deepseekApiKey ?? s.openaiApiKey ?? "none";
  return `${s.provider}:${createHash("sha256").update(secret).digest("hex").slice(0, 12)}`;
}

async function cacheGet(key: string): Promise<string | null> {
  if (!env().HAUNT_CACHE) return null;
  return fs.readFile(path.join(dataDir(), "cache", `${key}.txt`), "utf8").catch(() => null);
}

async function cachePut(key: string, value: string): Promise<void> {
  if (!env().HAUNT_CACHE) return;
  const dir = path.join(dataDir(), "cache");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, `${key}.txt`), value, "utf8");
}

export interface CallHooks {
  onRetry?: (attempt: number, waitMs: number, message: string) => void;
}

/**
 * Structured call: rate-limited, cached in development, JSON-validated with one
 * self-correcting retry when the reply does not match the schema.
 */
export async function callJson<T>(
  client: ModelClient,
  s: EffectiveSettings,
  req: JsonRequest<T>,
  hooks: CallHooks = {},
): Promise<T> {
  const image = client.supportsImages ? req.image : undefined;
  const cacheKey = createHash("sha256")
    .update([client.label, req.purpose, s.agentModel, s.reportModel, s.deepseekModel, s.deepseekReportModel, s.openaiModel ?? "", req.system, req.prompt].join("\u0000"))
    .update(image ?? "")
    .digest("hex");

  const attempt = async (prompt: string): Promise<string> => {
    const cached = prompt === req.prompt ? await cacheGet(cacheKey) : null;
    if (cached) return cached;
    const text = await queued(queueKey(s), s.rpm, () => client.jsonText({ ...req, prompt, image } as JsonRequest<unknown>), {
      signal: req.signal,
      onRetry: (n, wait, err) => hooks.onRetry?.(n, wait, err.message),
    });
    return text;
  };

  const parse = (text: string): { ok: true; value: T } | { ok: false; error: string } => {
    try {
      const parsed = (req.schema as z.ZodType<T>).safeParse(extractJson(text));
      if (parsed.success) return { ok: true, value: parsed.data };
      return { ok: false, error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  };

  const first = await attempt(req.prompt);
  const firstParsed = parse(first);
  if (firstParsed.ok) {
    await cachePut(cacheKey, first);
    return firstParsed.value;
  }
  const retryPrompt = `${req.prompt}\n\nYour previous reply was invalid (${firstParsed.error}). Reply again with valid JSON that matches the schema exactly.`;
  const second = parse(await attempt(retryPrompt));
  if (second.ok) return second.value;
  throw new ProviderError(`${client.label} kept returning invalid JSON: ${second.error}`, 502);
}

export async function callChat(client: ModelClient, s: EffectiveSettings, req: ChatRequest): Promise<string> {
  return queued(queueKey(s), s.rpm, () => client.chat(req), { signal: req.signal });
}

export { ProviderError };
