import "server-only";
import type { Severity } from "../agent/types";
import { PRESET_PERSONAS } from "../agent/personas";
import { SEVERITY_RANK, type Run } from "./types";

export type Range = "7d" | "30d" | "all";
export const RANGES: { id: Range; label: string; ms: number }[] = [
  { id: "7d", label: "7 days", ms: 7 * 864e5 },
  { id: "30d", label: "30 days", ms: 30 * 864e5 },
  { id: "all", label: "all time", ms: Number.POSITIVE_INFINITY },
];

export interface Kpi {
  label: string;
  value: number | null;
  format: "int" | "pct";
  /** Signed change vs the previous window of the same length (null when there is none). */
  delta: number | null;
  /** True when a rising number is good news. */
  upIsGood: boolean;
  trend: number[];
}

export interface FrictionPoint {
  runId: string;
  at: number;
  score: number;
  goal: string;
  url: string;
}

export interface PersonaStat {
  id: string;
  name: string;
  walks: number;
  completed: number;
  completionRate: number;
  avgFrustration: number;
  avgSteps: number;
}

export interface SeverityColumn {
  runId: string;
  at: number;
  counts: Record<Severity, number>;
}

export interface RecurringIssue {
  title: string;
  severity: Severity;
  runs: number;
  ghosts: string[];
  lastRunId: string;
  lastAt: number;
}

export interface DropOffBin {
  label: string;
  count: number;
}

export interface TargetStat {
  target: string;
  runs: number;
  latest: number | null;
  best: number | null;
  lastRunId: string;
}

export interface Analytics {
  range: Range;
  kpis: Kpi[];
  friction: FrictionPoint[];
  personas: PersonaStat[];
  severity: SeverityColumn[];
  recurring: RecurringIssue[];
  dropOff: DropOffBin[];
  targets: TargetStat[];
  totalRuns: number;
}

const DROP_BINS: [string, number, number][] = [
  ["1–3", 1, 3],
  ["4–6", 4, 6],
  ["7–9", 7, 9],
  ["10–12", 10, 12],
  ["13+", 13, Number.POSITIVE_INFINITY],
];

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const round = (n: number | null, d = 0) => (n === null ? null : Math.round(n * 10 ** d) / 10 ** d);

function target(url: string): string {
  try {
    const u = new URL(url);
    return `${u.host}${u.pathname === "/" ? "" : u.pathname}`;
  } catch {
    return url;
  }
}

function windowStats(runs: Run[]) {
  const done = runs.filter((r) => r.report);
  const ghosts = done.flatMap((r) => r.report?.ghosts ?? []);
  return {
    friction: avg(done.map((r) => r.report?.frictionScore ?? 0)),
    completion: ghosts.length ? ghosts.filter((g) => g.status === "completed").length / ghosts.length : null,
    blocking: done.reduce((a, r) => a + (r.report?.issues.filter((i) => SEVERITY_RANK[i.severity] >= 3).length ?? 0), 0),
    steps: ghosts.reduce((a, g) => a + g.steps, 0),
  };
}

function kpis(current: Run[], previous: Run[] | null, chrono: Run[]): Kpi[] {
  const now = windowStats(current);
  const before = previous ? windowStats(previous) : null;
  const delta = (a: number | null, b: number | null | undefined) => (a === null || b === null || b === undefined ? null : a - b);
  const finished = chrono.filter((r) => r.report).slice(-12);
  return [
    { label: "Avg friction", value: round(now.friction), format: "int", delta: round(delta(now.friction, before?.friction)), upIsGood: false, trend: finished.map((r) => r.report?.frictionScore ?? 0) },
    {
      label: "Ghosts who made it",
      value: now.completion === null ? null : Math.round(now.completion * 100),
      format: "pct",
      delta: now.completion === null || !before || before.completion === null ? null : Math.round((now.completion - before.completion) * 100),
      upIsGood: true,
      trend: finished.map((r) => {
        const g = r.report?.ghosts ?? [];
        return g.length ? Math.round((g.filter((x) => x.status === "completed").length / g.length) * 100) : 0;
      }),
    },
    { label: "Blocking issues", value: now.blocking, format: "int", delta: delta(now.blocking, before?.blocking), upIsGood: false, trend: finished.map((r) => r.report?.issues.filter((i) => SEVERITY_RANK[i.severity] >= 3).length ?? 0) },
    { label: "Steps walked", value: now.steps, format: "int", delta: delta(now.steps, before?.steps), upIsGood: true, trend: finished.map((r) => (r.report?.ghosts ?? []).reduce((a, g) => a + g.steps, 0)) },
  ];
}

function personaStats(runs: Run[]): PersonaStat[] {
  return PRESET_PERSONAS.map((p) => {
    const walks = runs.flatMap((r) => {
      const ghost = r.ghosts.find((g) => g.persona.id === p.id);
      const rep = ghost && r.report?.ghosts.find((x) => x.ghostId === ghost.ghostId);
      return rep ? [rep] : [];
    });
    const completed = walks.filter((w) => w.status === "completed").length;
    return {
      id: p.id,
      name: p.name,
      walks: walks.length,
      completed,
      completionRate: walks.length ? Math.round((completed / walks.length) * 100) : 0,
      avgFrustration: Math.round(avg(walks.map((w) => w.frustration)) ?? 0),
      avgSteps: round(avg(walks.map((w) => w.steps)), 1) ?? 0,
    };
  });
}

function recurring(runs: Run[]): RecurringIssue[] {
  const map = new Map<string, RecurringIssue>();
  // Which runs each problem appeared in, kept apart so the result needs no clean-up.
  const seenIn = new Map<string, Set<string>>();
  for (const r of runs) {
    const names = new Map(r.ghosts.map((g) => [g.ghostId, g.persona.name]));
    for (const issue of r.report?.issues ?? []) {
      const key = issue.title.toLowerCase().replace(/["“”'`]/g, "").replace(/\s+/g, " ").trim();
      const prev = map.get(key);
      const ghosts = issue.ghosts.map((g) => names.get(g) ?? g);
      if (!prev) {
        map.set(key, { title: issue.title, severity: issue.severity, runs: 1, ghosts, lastRunId: r.id, lastAt: r.createdAt });
        seenIn.set(key, new Set([r.id]));
        continue;
      }
      const runIds = seenIn.get(key) ?? new Set<string>();
      runIds.add(r.id);
      seenIn.set(key, runIds);
      prev.runs = runIds.size;
      prev.ghosts = [...new Set([...prev.ghosts, ...ghosts])];
      if (SEVERITY_RANK[issue.severity] > SEVERITY_RANK[prev.severity]) prev.severity = issue.severity;
      if (r.createdAt > prev.lastAt) Object.assign(prev, { lastRunId: r.id, lastAt: r.createdAt });
    }
  }
  return [...map.values()]
    .sort((a, b) => b.runs - a.runs || SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity])
    .slice(0, 6);
}

function targets(runs: Run[]): TargetStat[] {
  const map = new Map<string, TargetStat>();
  for (const r of [...runs].sort((a, b) => a.createdAt - b.createdAt)) {
    const key = target(r.url);
    const score = r.report?.frictionScore ?? null;
    const prev = map.get(key) ?? { target: key, runs: 0, latest: null, best: null, lastRunId: r.id };
    map.set(key, {
      target: key,
      runs: prev.runs + 1,
      latest: score ?? prev.latest,
      best: score === null ? prev.best : prev.best === null ? score : Math.min(prev.best, score),
      lastRunId: r.id,
    });
  }
  return [...map.values()].sort((a, b) => b.runs - a.runs).slice(0, 6);
}

/** Everything the overview needs, computed from the user's runs in one pass. */
export function computeAnalytics(all: Run[], range: Range, now = Date.now()): Analytics {
  const span = RANGES.find((r) => r.id === range)?.ms ?? Number.POSITIVE_INFINITY;
  const chrono = [...all].sort((a, b) => a.createdAt - b.createdAt);
  const inRange = chrono.filter((r) => now - r.createdAt <= span);
  const previous = Number.isFinite(span) ? chrono.filter((r) => now - r.createdAt > span && now - r.createdAt <= span * 2) : null;
  const finished = inRange.filter((r) => r.report);
  const dropSteps = finished.flatMap((r) => (r.report?.ghosts ?? []).filter((g) => g.status !== "completed" && g.dropOffStep !== null).map((g) => g.dropOffStep as number));

  return {
    range,
    totalRuns: inRange.length,
    kpis: kpis(inRange, previous && previous.length ? previous : null, inRange),
    friction: finished.slice(-24).map((r) => ({ runId: r.id, at: r.createdAt, score: r.report?.frictionScore ?? 0, goal: r.goal, url: target(r.url) })),
    personas: personaStats(finished),
    severity: finished.slice(-14).map((r) => {
      const counts: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0 };
      for (const i of r.report?.issues ?? []) counts[i.severity] += 1;
      return { runId: r.id, at: r.createdAt, counts };
    }),
    recurring: recurring(finished),
    dropOff: DROP_BINS.map(([label, lo, hi]) => ({ label, count: dropSteps.filter((s) => s >= lo && s <= hi).length })),
    targets: targets(inRange),
  };
}
