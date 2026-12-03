import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { RunEvent, RunStatus, StoredEvent } from "../agent/events";
import { pool, query } from "../db";
import { dataDir } from "../env";
import type { Report, Run, RunGhost, RunOptions } from "./types";

interface RunRow {
  id: string;
  user_id: string;
  url: string;
  goal: string;
  status: RunStatus;
  options: string;
  ghosts: string;
  report: string | null;
  error: string | null;
  created_at: number;
  finished_at: number | null;
}

function toRun(row: RunRow): Run {
  return {
    id: row.id,
    userId: row.user_id,
    url: row.url,
    goal: row.goal,
    status: row.status,
    options: JSON.parse(row.options) as RunOptions,
    ghosts: JSON.parse(row.ghosts) as RunGhost[],
    report: row.report ? (JSON.parse(row.report) as Report) : null,
    error: row.error,
    createdAt: row.created_at,
    finishedAt: row.finished_at,
  };
}

export function runDir(runId: string): string {
  if (!/^[a-z0-9-]+$/i.test(runId)) throw new Error("Bad run id");
  return path.join(dataDir(), "runs", runId);
}

export async function insertRun(run: Run): Promise<void> {
  await query(
    `INSERT INTO runs (id, user_id, url, goal, status, options, ghosts, report, error, created_at, finished_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, NULL, NULL, $8, NULL)`,
    [run.id, run.userId, run.url, run.goal, run.status, JSON.stringify(run.options), JSON.stringify(run.ghosts), run.createdAt],
  );
}

/** Owner-scoped read. Returns null for someone else's run, same as a missing one. */
export async function getRun(userId: string, runId: string): Promise<Run | null> {
  const [row] = await query<RunRow>("SELECT * FROM runs WHERE id = $1 AND user_id = $2", [runId, userId]);
  return row ? toRun(row) : null;
}

export async function listRuns(userId: string, limit = 50): Promise<Run[]> {
  const rows = await query<RunRow>("SELECT * FROM runs WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2", [userId, limit]);
  return rows.map(toRun);
}

export async function updateRun(
  runId: string,
  patch: Partial<{ status: RunStatus; ghosts: RunGhost[]; report: Report; error: string | null; finishedAt: number }>,
): Promise<void> {
  const sets: string[] = [];
  const values: (string | number | null)[] = [];
  const set = (column: string, value: string | number | null) => {
    values.push(value);
    sets.push(`${column} = $${values.length}`);
  };
  if (patch.status) set("status", patch.status);
  if (patch.ghosts) set("ghosts", JSON.stringify(patch.ghosts));
  if (patch.report) set("report", JSON.stringify(patch.report));
  if (patch.error !== undefined) set("error", patch.error);
  if (patch.finishedAt) set("finished_at", patch.finishedAt);
  if (!sets.length) return;
  await query(`UPDATE runs SET ${sets.join(", ")} WHERE id = $${values.length + 1}`, [...values, runId]);
}

export async function deleteRun(userId: string, runId: string): Promise<boolean> {
  const res = await pool().query("DELETE FROM runs WHERE id = $1 AND user_id = $2", [runId, userId]);
  if (!res.rowCount) return false;
  fs.rmSync(runDir(runId), { recursive: true, force: true });
  return true;
}

export async function appendEvent(runId: string, event: RunEvent): Promise<StoredEvent> {
  const at = Date.now();
  const ghostId = "ghostId" in event ? (event.ghostId ?? null) : null;
  const [row] = await query<{ seq: number }>(
    "INSERT INTO run_events (run_id, ghost_id, type, payload, created_at) VALUES ($1, $2, $3, $4, $5) RETURNING seq",
    [runId, ghostId, event.type, JSON.stringify(event), at],
  );
  return { ...event, seq: row.seq, at };
}

export async function eventsSince(runId: string, afterSeq: number): Promise<StoredEvent[]> {
  const rows = await query<{ seq: number; payload: string; created_at: number }>(
    "SELECT seq, payload, created_at FROM run_events WHERE run_id = $1 AND seq > $2 ORDER BY seq ASC",
    [runId, afterSeq],
  );
  return rows.map((r) => ({ ...(JSON.parse(r.payload) as RunEvent), seq: r.seq, at: r.created_at }));
}

/** Runs left mid-flight by a server restart can never finish; mark them. */
export async function markInterruptedRuns(): Promise<number> {
  const res = await pool().query(
    "UPDATE runs SET status = 'interrupted', finished_at = $1 WHERE status IN ('queued','running','reporting')",
    [Date.now()],
  );
  return res.rowCount ?? 0;
}

export async function userStats(userId: string) {
  const [row] = await query<{ runs: number; finished: number }>(
    `SELECT COUNT(*) AS runs,
            COALESCE(SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END), 0)::int AS finished
       FROM runs WHERE user_id = $1`,
    [userId],
  );
  return { runs: row.runs, finished: row.finished };
}
