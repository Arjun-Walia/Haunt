"use client";

import { useEffect, useReducer } from "react";
import type { GhostPhase, RunStatus, StoredEvent } from "@/lib/agent/events";
import type { GhostIssue, StepRecord } from "@/lib/agent/types";
import type { Run } from "@/lib/runs/types";

export interface GhostView {
  ghostId: string;
  phase: GhostPhase;
  frustration: number;
  shot: string | null;
  url: string | null;
  isThinking: boolean;
  steps: StepRecord[];
  issues: GhostIssue[];
  message?: string;
}

export interface StreamState {
  status: RunStatus;
  statusMessage: string | null;
  ghosts: Record<string, GhostView>;
  feed: StoredEvent[];
  lastSeq: number;
  isReportReady: boolean;
  isConnected: boolean;
}

type Action = { kind: "event"; event: StoredEvent } | { kind: "connected"; value: boolean };

const FEED_LIMIT = 250;

function initial(run: Run): StreamState {
  const ghosts: Record<string, GhostView> = {};
  for (const g of run.ghosts) {
    ghosts[g.ghostId] = { ghostId: g.ghostId, phase: "waiting", frustration: 0, shot: null, url: null, isThinking: false, steps: [], issues: [] };
  }
  return { status: run.status, statusMessage: run.error, ghosts, feed: [], lastSeq: 0, isReportReady: Boolean(run.report), isConnected: false };
}

function patchGhost(state: StreamState, id: string, patch: Partial<GhostView>): StreamState["ghosts"] {
  const current = state.ghosts[id];
  if (!current) return state.ghosts;
  return { ...state.ghosts, [id]: { ...current, ...patch } };
}

function reducer(state: StreamState, action: Action): StreamState {
  if (action.kind === "connected") return { ...state, isConnected: action.value };
  const e = action.event;
  if (e.seq <= state.lastSeq) return state;
  const base = { ...state, lastSeq: e.seq, feed: [...state.feed, e].slice(-FEED_LIMIT) };
  switch (e.type) {
    case "run_status":
      return { ...base, status: e.status, statusMessage: e.message ?? null };
    case "ghost_status":
      return { ...base, ghosts: patchGhost(state, e.ghostId, { phase: e.phase, message: e.message, ...(e.frustration !== undefined ? { frustration: e.frustration } : {}), isThinking: false }) };
    case "thinking":
      return { ...base, ghosts: patchGhost(state, e.ghostId, { shot: e.shot, url: e.url, isThinking: true, phase: "walking" }) };
    case "step": {
      const g = state.ghosts[e.ghostId];
      return { ...base, ghosts: patchGhost(state, e.ghostId, { steps: [...(g?.steps ?? []), e.record], frustration: e.record.frustration, isThinking: false }) };
    }
    case "issue": {
      const g = state.ghosts[e.ghostId];
      return { ...base, ghosts: patchGhost(state, e.ghostId, { issues: [...(g?.issues ?? []), e.issue] }) };
    }
    case "report_ready":
      return { ...base, isReportReady: true };
    default:
      return base;
  }
}

/** Subscribes to a run's SSE stream. EventSource reconnects with Last-Event-ID on its own. */
export function useRunStream(run: Run): StreamState {
  const [state, dispatch] = useReducer(reducer, run, initial);

  useEffect(() => {
    const source = new EventSource(`/api/runs/${run.id}/stream`);
    source.onopen = () => dispatch({ kind: "connected", value: true });
    source.onerror = () => dispatch({ kind: "connected", value: false });
    source.addEventListener("run", (msg) => {
      try {
        dispatch({ kind: "event", event: JSON.parse((msg as MessageEvent<string>).data) as StoredEvent });
      } catch {
        /* ignore malformed frame */
      }
    });
    source.addEventListener("idle", () => {
      dispatch({ kind: "connected", value: false });
      source.close();
    });
    return () => source.close();
  }, [run.id]);

  return state;
}
