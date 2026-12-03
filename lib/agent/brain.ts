import "server-only";
import { callJson } from "../ai";
import { ProviderError, type ModelClient } from "../ai/client";
import type { EffectiveSettings } from "../settings";
import type { RunEvent } from "./events";
import type { DecideFn } from "./loop";
import { mockDecide } from "./mock-brain";
import { ghostStepPrompt, ghostSystemPrompt } from "./prompts";
import { DecisionSchema, type Decision } from "./types";

const FALLBACK: Decision = {
  thought: "I'm not sure what to do; I'll wait a second.",
  action: "wait",
  elementId: -1,
  text: "",
  frustrationDelta: 5,
  issueTitle: "",
  issueSeverity: "low",
  issueDetail: "",
};

/** Builds the per-step decision function: model-backed, or the scripted mock brain. */
export function createDecider(
  client: ModelClient | null,
  settings: EffectiveSettings,
  emit: (event: RunEvent) => void,
  ghostId: string,
): DecideFn {
  if (!client) {
    return async (ctx) => {
      await new Promise((r) => setTimeout(r, 450)); // pace mock runs so the monitor is watchable
      return mockDecide(ctx);
    };
  }
  return async (ctx) => {
    try {
      return await callJson(
        client,
        settings,
        {
          purpose: "agent",
          system: ghostSystemPrompt(ctx.persona, ctx.goal, client.supportsImages),
          prompt: ghostStepPrompt(ctx),
          image: ctx.obs.screenshot,
          schema: DecisionSchema,
          signal: ctx.signal,
        },
        {
          onRetry: (attempt, waitMs, message) =>
            emit({ type: "log", ghostId, level: "warn", message: `Model busy (${message.slice(0, 80)}). Retry ${attempt} in ${Math.round(waitMs / 1000)}s.` }),
        },
      );
    } catch (err) {
      if (ctx.signal.aborted) throw err;
      // Bad key, unknown model, bad request: retrying every step would just burn the run.
      if (err instanceof ProviderError && err.status !== null && [400, 401, 403, 404].includes(err.status)) throw err;
      emit({ type: "log", ghostId, level: "error", message: `Model call failed: ${(err as Error).message.slice(0, 200)}` });
      return FALLBACK;
    }
  };
}
