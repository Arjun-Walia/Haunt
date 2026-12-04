import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { Browser } from "playwright";
import { createModelClient } from "../ai";
import type { ModelClient } from "../ai/client";
import { createDecider } from "../agent/brain";
import type { RunEvent } from "../agent/events";
import { runGhost } from "../agent/loop";
import { customPersona, presetPersona } from "../agent/personas";
import { isAllowedUrl, normalizeOrigin } from "../agent/safety";
import type { GhostResult, Persona } from "../agent/types";
import { HttpError, type SessionUser } from "../session";
import { agentModelFor, getEffectiveSettings, providerProblem, type EffectiveSettings } from "../settings";
import { publish } from "./bus";
import { buildReport } from "./reporter";
import { appendEvent, getRun, insertRun, runDir, updateRun } from "./store";
import type { NewRunInput, Run, RunGhost } from "./types";

const MAX_ACTIVE_PER_USER = 2;
const NAV_TIMEOUT_MS = 25_000;

interface ActiveRun {
  userId: string;
  abort: AbortController;
}

const globalForRuns = globalThis as unknown as { __hauntActive?: Map<string, ActiveRun> };
const active = (globalForRuns.__hauntActive ??= new Map<string, ActiveRun>());

const queues = new Map<string, Promise<void>>();

/** Runs one run's DB writes in call order, so events keep their seq order and ghost updates don't race. */
function serial(runId: string, task: () => Promise<unknown>): Promise<void> {
  const next = (queues.get(runId) ?? Promise.resolve())
    .then(task)
    .then(() => undefined, (err: unknown) => console.error(`[run ${runId}] write failed`, err));
  queues.set(runId, next);
  return next;
}

function emitter(runId: string) {
  return (event: RunEvent) => void serial(runId, async () => publish(runId, await appendEvent(runId, event)));
}

function personasFor(input: NewRunInput): Persona[] {
  const presets = input.personas.map((id) => presetPersona(id)).filter((p): p is Persona => Boolean(p));
  return [...presets, ...input.customPersonas.map((c, i) => customPersona(c, i))];
}

function validateStart(user: SessionUser, input: NewRunInput, settings: EffectiveSettings): void {
  const problem = providerProblem(settings);
  if (problem) throw new HttpError(400, `${problem} (Dashboard → Settings)`);
  if (!isAllowedUrl(input.url, settings.allowedOrigins)) {
    throw new HttpError(
      400,
      `${normalizeOrigin(input.url) ?? input.url} is not on your allowed sites. Ghosts only visit sites you own: add it in Settings → Allowed sites.`,
    );
  }
  const mine = [...active.values()].filter((r) => r.userId === user.id).length;
  if (mine >= MAX_ACTIVE_PER_USER) throw new HttpError(429, "You already have two runs in flight. Stop one or wait for it to finish.");
}

/** Validates, records and launches a run in the background. Returns immediately. */
export async function startRun(user: SessionUser, input: NewRunInput): Promise<Run> {
  if (process.env.VERCEL) {
    throw new HttpError(503, "Ghost runs need a real Chromium browser, which this hosted demo can't run. Run Haunt locally to watch ghosts walk a site (see the README).");
  }
  const settings = await getEffectiveSettings(user.id);
  validateStart(user, input, settings);

  const run: Run = {
    id: randomUUID(),
    userId: user.id,
    url: input.url,
    goal: input.goal,
    status: "queued",
    options: {
      maxSteps: input.maxSteps ?? settings.maxSteps,
      viewport: input.viewport ?? settings.viewport,
      network: input.network ?? settings.network,
      provider: settings.provider,
      agentModel: agentModelFor(settings),
    },
    ghosts: personasFor(input).map((persona, i) => ({
      ghostId: `g${i + 1}`,
      persona,
      status: "waiting",
      frustration: 0,
      steps: 0,
      dropOffStep: null,
    })),
    report: null,
    error: null,
    createdAt: Date.now(),
    finishedAt: null,
  };
  await insertRun(run);
  const abort = new AbortController();
  active.set(run.id, { userId: user.id, abort });
  emitter(run.id)({ type: "run_status", status: "queued" });

  void execute(run, settings, abort.signal).finally(async () => {
    active.delete(run.id);
    await queues.get(run.id);
    queues.delete(run.id);
  });
  return run;
}

export function stopRun(userId: string, runId: string): boolean {
  const entry = active.get(runId);
  if (!entry || entry.userId !== userId) return false;
  entry.abort.abort(new Error("Stopped by user"));
  return true;
}

export function isRunActive(runId: string): boolean {
  return active.has(runId);
}

async function walkOne(args: {
  run: Run;
  ghost: RunGhost;
  browser: Browser;
  settings: EffectiveSettings;
  client: ModelClient | null;
  signal: AbortSignal;
  emit: (e: RunEvent) => void;
  onProgress: (g: RunGhost) => void;
}): Promise<GhostResult> {
  const { run, ghost, browser, settings, client, signal, emit } = args;
  const base: GhostResult = { ghostId: ghost.ghostId, personaId: ghost.persona.id, status: "error", steps: [], issues: [], frustration: 0, dropOffStep: 0 };
  // Loaded on demand: Playwright can't load on serverless hosts, and every runs route imports this file.
  const { ghostContext, ghostPage } = await import("../agent/browser");
  const context = await ghostContext(browser, { viewport: run.options.viewport, network: run.options.network, allowedOrigins: settings.allowedOrigins });
  try {
    emit({ type: "ghost_status", ghostId: ghost.ghostId, phase: "starting" });
    const page = await ghostPage(context, run.options.network);
    await page.goto(run.url, { waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT_MS });
    const dir = runDir(run.id);
    return await runGhost({
      ghostId: ghost.ghostId,
      persona: ghost.persona,
      goal: run.goal,
      page,
      maxSteps: run.options.maxSteps,
      allowedOrigins: settings.allowedOrigins,
      decide: createDecider(client, settings, emit, ghost.ghostId),
      emit: (e) => {
        emit(e);
        if (e.type === "step") args.onProgress({ ...ghost, status: "walking", steps: e.record.step, frustration: e.record.frustration });
      },
      saveShot: (name, data) => fs.writeFile(path.join(dir, name), data),
      signal,
    });
  } catch (err) {
    const message = signal.aborted ? "Stopped" : (err as Error).message.split("\n")[0].slice(0, 300);
    emit({ type: "ghost_status", ghostId: ghost.ghostId, phase: signal.aborted ? "stopped" : "error", message });
    return { ...base, status: signal.aborted ? "stopped" : "error", error: message };
  } finally {
    await context.close().catch(() => undefined);
  }
}

async function execute(run: Run, settings: EffectiveSettings, signal: AbortSignal): Promise<void> {
  const emit = emitter(run.id);
  let ghosts = run.ghosts;
  const saveGhost = (g: RunGhost) => {
    ghosts = ghosts.map((x) => (x.ghostId === g.ghostId ? g : x));
    const snapshot = ghosts;
    void serial(run.id, () => updateRun(run.id, { ghosts: snapshot }));
  };
  const save = (patch: Parameters<typeof updateRun>[1]) => serial(run.id, () => updateRun(run.id, patch));
  let browser: Browser | null = null;
  try {
    await fs.mkdir(runDir(run.id), { recursive: true });
    const client = createModelClient(settings);
    await save({ status: "running" });
    emit({ type: "run_status", status: "running", message: client ? `${client.label} · ${agentModelFor(settings)}${client.supportsImages ? " · sees screenshots" : " · text only"}` : "Mock mode: scripted ghosts" });

    const { launchBrowser } = await import("../agent/browser");
    browser = await launchBrowser(settings.headful);
    signal.addEventListener("abort", () => void browser?.close().catch(() => undefined), { once: true });

    const results = await Promise.all(
      run.ghosts.map((ghost) => walkOne({ run, ghost, browser: browser as Browser, settings, client, signal, emit, onProgress: saveGhost })),
    );
    for (const r of results) {
      const g = ghosts.find((x) => x.ghostId === r.ghostId);
      if (g) saveGhost({ ...g, status: r.status, frustration: r.frustration, steps: r.steps.length, dropOffStep: r.dropOffStep, error: r.error });
    }

    await save({ status: "reporting" });
    emit({ type: "run_status", status: "reporting", message: "Writing the friction report" });
    await serial(run.id, async () => undefined); // let queued ghost updates land before reading back
    const fresh = (await getRun(run.userId, run.id)) ?? run;
    const report = await buildReport(fresh, results, signal.aborted ? null : client, settings, new AbortController().signal);
    const status = signal.aborted ? "stopped" : "done";
    await save({ report, status, finishedAt: Date.now() });
    emit({ type: "report_ready" });
    emit({ type: "run_status", status });
  } catch (err) {
    const message = (err as Error).message.split("\n")[0].slice(0, 400);
    console.error(`[run ${run.id}] failed`, err);
    await save({ status: "failed", error: message, finishedAt: Date.now() });
    emit({ type: "run_status", status: "failed", message });
  } finally {
    await browser?.close().catch(() => undefined);
  }
}
