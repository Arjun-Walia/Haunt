"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { StoredEvent } from "@/lib/agent/events";
import { api } from "@/lib/client-api";
import { logStamp, shortUrl, STATUS_LABEL } from "@/lib/format";
import type { Run } from "@/lib/runs/types";
import { GhostTile } from "./ghost-tile";
import { useRunStream } from "./use-run-stream";

function describe(e: StoredEvent, names: Map<string, string>): string | null {
  const who = "ghostId" in e && e.ghostId ? names.get(e.ghostId) ?? e.ghostId : "run";
  switch (e.type) {
    case "run_status":
      return `run ${STATUS_LABEL[e.status] ?? e.status}${e.message ? ` · ${e.message}` : ""}`;
    case "ghost_status":
      return `${who} ${STATUS_LABEL[e.phase] ?? e.phase}${e.message ? ` · ${e.message}` : ""}`;
    case "step":
      return `${who} #${e.record.step} ${e.record.action}${e.record.target ? ` "${e.record.target}"` : ""} → ${e.record.result}`;
    case "issue":
      return `${who} ! [${e.issue.severity}] ${e.issue.title}`;
    case "log":
      return `${who} · ${e.message}`;
    case "report_ready":
      return "report written";
    default:
      return null;
  }
}

function Elapsed({ since, isRunning }: { since: number; isRunning: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isRunning]);
  const s = Math.max(0, Math.round((now - since) / 1000));
  return (
    <span className="tabular-nums" suppressHydrationWarning>
      {`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`}
    </span>
  );
}

export function RunMonitor({ run }: { run: Run }) {
  const router = useRouter();
  const state = useRunStream(run);
  const feedRef = useRef<HTMLOListElement>(null);
  const [isStopping, setStopping] = useState(false);
  const names = new Map(run.ghosts.map((g) => [g.ghostId, g.persona.name]));
  const colors = new Map(run.ghosts.map((g) => [g.ghostId, g.persona.color]));
  const isLive = ["queued", "running", "reporting"].includes(state.status);
  const rawNotes = Object.values(state.ghosts).reduce((a, g) => a + g.issues.length, 0);
  const [reportCount, setReportCount] = useState<number | null>(run.report?.issues.length ?? null);

  // The report merges duplicate notes, so ask for its real count once it exists.
  useEffect(() => {
    if (!state.isReportReady || reportCount !== null) return;
    let isCurrent = true;
    api<Run>(`/api/runs/${run.id}`)
      .then((r) => isCurrent && setReportCount(r.report?.issues.length ?? 0))
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [state.isReportReady, reportCount, run.id]);
  const issueTotal = reportCount ?? rawNotes;

  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" });
  }, [state.feed.length]);

  async function handleStop() {
    setStopping(true);
    try {
      await api(`/api/runs/${run.id}/stop`, { method: "POST" });
    } catch {
      setStopping(false);
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="md-h mb-4 flex items-center gap-2 text-[15px]" data-md="##">
            {shortUrl(run.url)} · {run.options.viewport} · {run.options.network} · {run.options.agentModel}
            {isLive && <i className="live-dot" aria-hidden />}
          </p>
          <h1 className="max-w-[24ch] text-cap font-light leading-[1.05] tracking-[-0.02em]">
            &ldquo;{run.goal}&rdquo;<i className="dot ml-1 align-[0.5em]" aria-hidden />
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <div className="text-right">
            <p className="font-mono text-[12px] opacity-60">{STATUS_LABEL[state.status] ?? state.status}</p>
            <p className="font-display text-[40px] font-extrabold leading-none tabular-nums">
              <Elapsed since={run.createdAt} isRunning={isLive} />
            </p>
          </div>
          {isLive ? (
            <button type="button" onClick={handleStop} disabled={isStopping} className="pill bg-tomato text-paper disabled:opacity-50">
              {isStopping ? "calling them back…" : "stop the run"}
            </button>
          ) : (
            <button type="button" onClick={() => router.push("/dashboard/new")} className="pill pill-ghost">
              new run
            </button>
          )}
        </div>
      </header>

      <AnimatePresence>
        {state.isReportReady && (
          <motion.div initial={{ opacity: 0, y: -16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="flex flex-col items-start justify-between gap-4 rounded-[6px] bg-mint p-6 text-ink md:flex-row md:items-center">
            <div>
              <p className="font-mono text-[13px] opacity-70">&gt; report written</p>
              <p className="text-[clamp(22px,2.2vw,40px)] font-light leading-tight">{issueTotal} problem{issueTotal === 1 ? "" : "s"} found. <span className="font-serif italic">Want the evidence?</span></p>
            </div>
            <Link href={`/dashboard/runs/${run.id}/report`} className="pill pill-ink">
              read the report <i className="dot" aria-hidden />
            </Link>
          </motion.div>
        )}
        {state.status === "failed" && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} role="alert" className="rounded-[6px] bg-tomato p-5 text-paper">
            The run failed: {state.statusMessage ?? "unknown error"}
          </motion.p>
        )}
      </AnimatePresence>

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <section className={`grid gap-5 ${run.ghosts.length > 2 ? "md:grid-cols-2 2xl:grid-cols-3" : "md:grid-cols-2"}`}>
          {run.ghosts.map((g, i) => (
            <GhostTile key={g.ghostId} runId={run.id} persona={g.persona} ghost={state.ghosts[g.ghostId]} index={i} />
          ))}
        </section>

        <aside className="flex max-h-[44rem] flex-col overflow-hidden rounded-[6px] bg-ink-2">
          <div className="flex items-center justify-between border-b border-paper/10 px-4 py-3">
            <p className="font-mono text-[13px]">live.log</p>
            <span className={`font-mono text-[11px] ${state.isConnected ? "text-mint" : "opacity-50"}`}>{state.isConnected ? "● streaming" : "○ idle"}</span>
          </div>
          <ol ref={feedRef} className="flex-1 space-y-1.5 overflow-y-auto p-4 font-mono text-[12.5px] leading-relaxed" aria-live="polite">
            {state.feed.map((e) => {
              const text = describe(e, names);
              if (!text) return null;
              const color = "ghostId" in e && e.ghostId ? colors.get(e.ghostId) : undefined;
              const isIssue = e.type === "issue";
              return (
                <motion.li key={e.seq} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className={`flex gap-2 ${isIssue ? "text-pink" : "text-paper/85"}`}>
                  <span className="shrink-0 opacity-45">{logStamp(e.at)}</span>
                  {color && <i className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />}
                  <span className="break-words">{text}</span>
                </motion.li>
              );
            })}
            {!state.feed.length && <li className="opacity-50">waiting for the first footstep…</li>}
          </ol>
        </aside>
      </div>
    </div>
  );
}
