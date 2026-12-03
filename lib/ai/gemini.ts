import { ApiError, GoogleGenAI, type Part } from "@google/genai";
import { z } from "zod";
import { ProviderError, type ChatRequest, type JsonRequest, type ModelClient, type Purpose } from "./client";

interface GeminiConfig {
  apiKey: string;
  agentModel: string;
  reportModel: string;
}

function toProviderError(err: unknown): ProviderError {
  if (err instanceof ProviderError) return err;
  if (err instanceof ApiError) return new ProviderError(`Gemini: ${err.message}`, err.status);
  const message = err instanceof Error ? err.message : String(err);
  return new ProviderError(`Gemini: ${message}`, null);
}

/** Zod → JSON Schema in the subset Gemini's responseJsonSchema accepts. */
function jsonSchemaFor(schema: z.ZodType<unknown>): Record<string, unknown> {
  const { $schema: _ignored, ...rest } = z.toJSONSchema(schema, { target: "draft-2020-12" }) as Record<string, unknown>;
  return rest;
}

export function geminiClient(config: GeminiConfig): ModelClient {
  const ai = new GoogleGenAI({ apiKey: config.apiKey });
  const model = (purpose: Purpose) => (purpose === "agent" ? config.agentModel : config.reportModel);

  return {
    label: "Gemini",
    supportsImages: true,

    async jsonText(req: JsonRequest<unknown>): Promise<string> {
      const parts: Part[] = [{ text: req.prompt }];
      if (req.image) parts.push({ inlineData: { mimeType: "image/jpeg", data: req.image.toString("base64") } });
      try {
        const res = await ai.models.generateContent({
          model: model(req.purpose),
          contents: [{ role: "user", parts }],
          config: {
            systemInstruction: req.system,
            responseMimeType: "application/json",
            responseJsonSchema: jsonSchemaFor(req.schema),
            temperature: req.purpose === "agent" ? 0.5 : 0.3,
            abortSignal: req.signal,
          },
        });
        const text = res.text;
        if (!text) throw new ProviderError("Gemini returned an empty reply", 502);
        return text;
      } catch (err) {
        throw toProviderError(err);
      }
    },

    async chat(req: ChatRequest): Promise<string> {
      try {
        const res = await ai.models.generateContent({
          model: config.reportModel,
          contents: req.messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
          config: { systemInstruction: req.system, temperature: 0.8, abortSignal: req.signal },
        });
        return res.text ?? "";
      } catch (err) {
        throw toProviderError(err);
      }
    },

    async listModels(): Promise<string[]> {
      try {
        const pager = await ai.models.list({ config: { pageSize: 100 } });
        const names: string[] = [];
        for await (const m of pager) {
          if (m.name && (m.supportedActions ?? []).includes("generateContent")) names.push(m.name.replace(/^models\//, ""));
        }
        return names.sort();
      } catch (err) {
        throw toProviderError(err);
      }
    },
  };
}
