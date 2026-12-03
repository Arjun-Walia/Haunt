import type { GhostIssue, GhostStatus, StepRecord } from "./types";

export type RunStatus = "queued" | "running" | "reporting" | "done" | "failed" | "stopped" | "interrupted";

export type GhostPhase = "waiting" | "starting" | "walking" | GhostStatus;

/** Everything the monitor can receive over SSE. Persisted in run_events. */
export type RunEvent =
  | { type: "run_status"; status: RunStatus; message?: string }
  | { type: "ghost_status"; ghostId: string; phase: GhostPhase; message?: string; frustration?: number }
  | { type: "thinking"; ghostId: string; step: number; shot: string; url: string }
  | { type: "step"; ghostId: string; record: StepRecord }
  | { type: "issue"; ghostId: string; issue: GhostIssue }
  | { type: "log"; ghostId?: string; level: "info" | "warn" | "error"; message: string }
  | { type: "report_ready" };

export type StoredEvent = RunEvent & { seq: number; at: number };
