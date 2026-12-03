import type { Page } from "playwright";
import { act, isActionAllowed } from "./act";
import type { RunEvent } from "./events";
import { observe } from "./observe";
import type { Decision, GhostIssue, GhostResult, GhostStatus, Observation, Persona, StepRecord } from "./types";

export interface DecideContext {
  persona: Persona;
  goal: string;
  obs: Observation;
  step: number;
  maxSteps: number;
  frustration: number;
  history: readonly StepRecord[];
  notes: readonly string[];
  signal: AbortSignal;
}

export type DecideFn = (ctx: DecideContext) => Promise<Decision>;

export interface GhostRunInput {
  ghostId: string;
  persona: Persona;
  goal: string;
  page: Page;
  maxSteps: number;
  allowedOrigins: readonly string[];
  decide: DecideFn;
  emit: (event: RunEvent) => void;
  saveShot: (name: string, data: Buffer) => Promise<void>;
  signal: AbortSignal;
}

const SLOW_ACTION_MS = 5000;
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** Scales a model's frustration delta by the persona's temper (0-100 → ×0.6..×1.4). */
function temperScale(persona: Persona, delta: number): number {
  return delta > 0 ? delta * (0.6 + persona.temper / 125) : delta;
}

function detectorIssues(history: readonly StepRecord[], last: StepRecord, ms: number): Omit<GhostIssue, "id" | "ghostId" | "shot" | "url" | "step">[] {
  const found: Omit<GhostIssue, "id" | "ghostId" | "shot" | "url" | "step">[] = [];
  const recent = history.slice(-3);
  const repeatable = ["tab", "shift_tab", "scroll_down", "scroll_up", "wait"].includes(last.action);
  if (!repeatable && recent.length === 3 && recent.every((h) => h.url === last.url && h.action === last.action && h.target === last.target)) {
    found.push({ title: "Ghost went in circles", severity: "medium", detail: `Repeated "${last.action}${last.target ? ` ${last.target}` : ""}" three times on the same page without progress.`, source: "detector" });
  }
  const failures = history.slice(-2);
  if (failures.length === 2 && failures.every((h) => !h.ok && !h.result.startsWith("Blocked"))) {
    found.push({ title: "Controls stopped responding", severity: "high", detail: `Two actions in a row failed. Last error: ${last.result}`, source: "detector" });
  }
  if (ms > SLOW_ACTION_MS && last.ok) {
    found.push({ title: "Slow response after an action", severity: "medium", detail: `"${last.action}" took ${(ms / 1000).toFixed(1)}s to settle.`, source: "detector" });
  }
  return found;
}

/** observe → decide → validate → act → log, until done, give up, rage quit, or out of steps. */
export async function runGhost(input: GhostRunInput): Promise<GhostResult> {
  const { ghostId, persona, goal, page, maxSteps, decide, emit, signal } = input;
  const history: StepRecord[] = [];
  const issues: GhostIssue[] = [];
  const titles = new Set<string>();
  let frustration = 10;
  let status: GhostStatus = "out_of_steps";
  let notes: string[] = [];

  const addIssue = (step: number, shot: string, url: string, issue: Omit<GhostIssue, "id" | "ghostId" | "shot" | "url" | "step">) => {
    const key = issue.title.toLowerCase();
    if (titles.has(key)) return;
    titles.add(key);
    const full: GhostIssue = { ...issue, id: `${ghostId}-${issues.length + 1}`, ghostId, step, shot, url };
    issues.push(full);
    emit({ type: "issue", ghostId, issue: full });
  };

  emit({ type: "ghost_status", ghostId, phase: "walking", frustration });

  for (let step = 1; step <= maxSteps; step += 1) {
    if (signal.aborted) {
      status = "stopped";
      break;
    }
    const obs = await observe(page);
    const shot = `${ghostId}-${String(step).padStart(2, "0")}.jpg`;
    await input.saveShot(shot, obs.screenshot);
    emit({ type: "thinking", ghostId, step, shot, url: obs.url });

    let d: Decision = await decide({ persona, goal, obs, step, maxSteps, frustration, history, notes, signal });
    notes = [];
    if (!isActionAllowed(persona, d.action)) {
      notes.push(`"${d.action}" is not available to you. Use only your allowed actions.`);
      d = { ...d, action: "wait", elementId: -1, frustrationDelta: Math.max(d.frustrationDelta, 3) };
    }

    const started = Date.now();
    const outcome = await act(page, persona, d, obs.elements, input.allowedOrigins);
    const elapsed = Date.now() - started;
    if (outcome.blocked) notes.push(outcome.result);

    frustration = clamp(frustration + temperScale(persona, d.frustrationDelta) + (outcome.ok ? 0 : 4));
    const record: StepRecord = {
      step,
      url: obs.url,
      shot,
      thought: d.thought,
      action: d.action,
      target: outcome.target ? outcome.target.name || outcome.target.role : null,
      text: d.action === "type" ? d.text : null,
      result: outcome.result,
      ok: outcome.ok,
      frustration,
    };
    history.push(record);
    emit({ type: "step", ghostId, record });

    if (d.issueTitle.trim()) {
      addIssue(step, shot, obs.url, { title: d.issueTitle.trim(), severity: d.issueSeverity, detail: d.issueDetail.trim(), source: "ghost" });
    }
    for (const issue of detectorIssues(history, record, elapsed)) addIssue(step, shot, obs.url, issue);

    if (d.action === "done") {
      status = "completed";
      break;
    }
    if (d.action === "give_up") {
      status = "gave_up";
      break;
    }
    if (frustration >= 100) {
      status = "rage_quit";
      addIssue(step, shot, obs.url, { title: "Frustration boiled over", severity: "high", detail: `${persona.name} hit 100/100 frustration and left at step ${step}.`, source: "detector" });
      break;
    }
  }

  const dropOffStep = status === "completed" ? null : (history.at(-1)?.step ?? null);
  emit({ type: "ghost_status", ghostId, phase: status, frustration });
  return { ghostId, personaId: persona.id, status, steps: history, issues, frustration, dropOffStep };
}
