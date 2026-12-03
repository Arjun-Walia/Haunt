import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { RunEvent, RunStatus, StoredEvent } from "../agent/events";
import { db } from "../db";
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

export function insertRun(run: Run): void {
  db()
    .prepare(
      `INSERT INTO runs (id, user_id, url, goal, status, options, ghosts, report, error, created_at, finished_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, NULL)`,
    )
    .run(run.id, run.userId, run.url, run.goal, run.status, JSON.stringify(run.options), JSON.stringify(run.ghosts), run.createdAt);
}

/** Owner-scoped read. Returns null for someone else's run, same as a missing one. */
export function getRun(userId: string, runId: string): Run | null {
  const row = db().prepare("SELECT * FROM runs WHERE id = ? AND user_id = ?").get(runId, userId) as RunRow | undefined;
  return row ? toRun(row) : null;
}

export function listRuns(userId: string, limit = 50): Run[] {
  const rows = db()
    .prepare("SELECT * FROM runs WHERE user_id = ? ORDER BY created_at DESC LIMIT ?")
    .all(userId, limit) as unknown as RunRow[];
  return rows.map(toRun);
}

export function updateRun(
  runId: string,
  patch: Partial<{ status: RunStatus; ghosts: RunGhost[]; report: Report; error: string | null; finishedAt: number }>,
): void {
  const sets: string[] = [];
  const values: (string | number | null)[] = [];
  if (patch.status) (sets.push("status = ?"), values.push(patch.status));
  if (patch.ghosts) (sets.push("ghosts = ?"), values.push(JSON.stringify(patch.ghosts)));
  if (patch.report) (sets.push("report = ?"), values.push(JSON.stringify(patch.report)));
  if (patch.error !== undefined) (sets.push("error = ?"), values.push(patch.error));
  if (patch.finishedAt) (sets.push("finished_at = ?"), values.push(patch.finishedAt));
  if (!sets.length) return;
  db().prepare(`UPDATE runs SET ${sets.join(", ")} WHERE id = ?`).run(...values, runId);
}

export function deleteRun(userId: string, runId: string): boolean {
  const res = db().prepare("DELETE FROM runs WHERE id = ? AND user_id = ?").run(runId, userId);
  if (res.changes) fs.rmSync(runDir(runId), { recursive: true, force: true });
  return res.changes > 0;
}

export function appendEvent(runId: string, event: RunEvent): StoredEvent {
  const at = Date.now();
  const ghostId = "ghostId" in event ? (event.ghostId ?? null) : null;
  const res = db()
    .prepare("INSERT INTO run_events (run_id, ghost_id, type, payload, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(runId, ghostId, event.type, JSON.stringify(event), at);
  return { ...event, seq: Number(res.lastInsertRowid), at };
}

export function eventsSince(runId: string, afterSeq: number): StoredEvent[] {
  const rows = db()
    .prepare("SELECT seq, payload, created_at FROM run_events WHERE run_id = ? AND seq > ? ORDER BY seq ASC")
    .all(runId, afterSeq) as { seq: number; payload: string; created_at: number }[];
  return rows.map((r) => ({ ...(JSON.parse(r.payload) as RunEvent), seq: r.seq, at: r.created_at }));
}

/** Runs left mid-flight by a server restart can never finish; mark them. */
export function markInterruptedRuns(): number {
  const res = db()
    .prepare("UPDATE runs SET status = 'interrupted', finished_at = ? WHERE status IN ('queued','running','reporting')")
    .run(Date.now());
  return Number(res.changes);
}

export function userStats(userId: string) {
  const row = db()
    .prepare(
      `SELECT COUNT(*) AS runs,
              SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS finished
         FROM runs WHERE user_id = ?`,
    )
    .get(userId) as { runs: number; finished: number | null };
  return { runs: row.runs, finished: row.finished ?? 0 };
}
