import "server-only";
import { z } from "zod";
import { callChat, createModelClient } from "../ai";
import { interviewSystemPrompt } from "../agent/prompts";
import type { StepRecord } from "../agent/types";
import { query } from "../db";
import { HttpError } from "../session";
import { getEffectiveSettings } from "../settings";
import { eventsSince, getRun } from "./store";

export const InterviewSchema = z.object({
  ghostId: z.string().regex(/^g\d{1,2}$/),
  message: z.string().trim().min(1).max(800),
});

export interface InterviewMessage {
  role: "user" | "assistant";
  content: string;
  at: number;
}

const MAX_TURNS = 40;

export async function interviewHistory(runId: string, ghostId: string): Promise<InterviewMessage[]> {
  const rows = await query<{ role: "user" | "assistant"; content: string; created_at: number }>(
    "SELECT role, content, created_at FROM interviews WHERE run_id = $1 AND ghost_id = $2 ORDER BY id ASC",
    [runId, ghostId],
  );
  return rows.map((r) => ({ role: r.role, content: r.content, at: r.created_at }));
}

async function save(runId: string, ghostId: string, role: "user" | "assistant", content: string): Promise<void> {
  await query("INSERT INTO interviews (run_id, ghost_id, role, content, created_at) VALUES ($1, $2, $3, $4, $5)", [runId, ghostId, role, content, Date.now()]);
}

async function transcriptFor(runId: string, ghostId: string): Promise<StepRecord[]> {
  return (await eventsSince(runId, 0))
    .filter((e): e is Extract<typeof e, { type: "step" }> => e.type === "step" && e.ghostId === ghostId)
    .map((e) => e.record);
}

function mockReply(name: string, steps: readonly StepRecord[], question: string): string {
  const worst = [...steps].sort((a, b) => b.frustration - a.frustration)[0];
  if (!worst) return `I never really got going, honestly. Ask me after a proper run.`;
  if (/fix|change|improve|should/i.test(question)) {
    return `If I could change one thing: step ${worst.step}. I ${worst.action === "type" ? "was filling in a form" : `tried "${worst.action}${worst.target ? ` ${worst.target}` : ""}"`} and it ${worst.ok ? "didn't move me forward" : "just didn't work"}. Make that moment obvious and I'd have stayed.`;
  }
  return `I'm ${name}. The worst moment was step ${worst.step}: "${worst.thought}" My frustration was at ${worst.frustration}/100 by then.`;
}

/** One interview turn with a ghost about its own run. Mock mode answers from the log. */
export async function interviewGhost(userId: string, runId: string, ghostId: string, message: string): Promise<InterviewMessage[]> {
  const run = await getRun(userId, runId);
  if (!run) throw new HttpError(404, "Run not found.");
  const ghost = run.ghosts.find((g) => g.ghostId === ghostId);
  if (!ghost) throw new HttpError(404, "That ghost was not in this run.");
  const history = await interviewHistory(runId, ghostId);
  if (history.length >= MAX_TURNS) throw new HttpError(429, "This interview is long enough. Start a fresh run to keep talking.");

  const steps = await transcriptFor(runId, ghostId);
  const settings = await getEffectiveSettings(userId);
  const client = createModelClient(settings);
  await save(runId, ghostId, "user", message);

  let reply: string;
  if (!client) {
    reply = mockReply(ghost.persona.name, steps, message);
  } else {
    const transcript = steps
      .map((s) => `${s.step}. ${s.action}${s.target ? ` "${s.target}"` : ""} → ${s.result}. Thought: "${s.thought}" (frustration ${s.frustration})`)
      .join("\n");
    reply = await callChat(client, settings, {
      system: interviewSystemPrompt(ghost.persona, run.goal, transcript || "(no steps recorded)"),
      messages: [...history.map(({ role, content }) => ({ role, content })), { role: "user", content: message }],
    });
  }
  await save(runId, ghostId, "assistant", reply.trim() || "…");
  return interviewHistory(runId, ghostId);
}
