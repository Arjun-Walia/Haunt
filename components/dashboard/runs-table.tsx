"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { Run } from "@/lib/runs/types";
import { durationLabel, frictionTone, logStamp, shortUrl, STATUS_LABEL, timeAgo } from "@/lib/format";

type Row = Omit<Run, "report"> & { frictionScore: number | null; issues: number | null };

const STATUS_STYLE: Record<string, string> = {
  done: "bg-moss/15 text-moss",
  running: "bg-ember/15 text-ember",
  queued: "bg-sky/15 text-sky",
  reporting: "bg-sky/15 text-sky",
  failed: "bg-alarm/15 text-alarm",
  stopped: "bg-mist/15 text-mist",
  interrupted: "bg-mist/15 text-mist",
};

/** The run log: one line per run, newest first, styled like log output. */
export function RunsTable({ runs }: { runs: Row[] }) {
  return (
    <ol className="panel divide-y divide-line overflow-hidden">
      {runs.map((run, i) => {
        const href = run.status === "done" || run.status === "stopped" ? `/dashboard/runs/${run.id}/report` : `/dashboard/runs/${run.id}`;
        return (
          <motion.li
            key={run.id}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: Math.min(i, 12) * 0.04, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <Link href={href} className="group grid grid-cols-[auto_1fr_auto] items-center gap-x-5 gap-y-1 px-5 py-4 transition-colors hover:bg-haze/70 md:grid-cols-[6rem_1fr_9rem_7rem_6rem]">
              <span className="log-stamp" title={new Date(run.createdAt).toLocaleString()}>
                {logStamp(run.createdAt)}
                <span className="block text-[10px] opacity-70">{timeAgo(run.createdAt)}</span>
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold group-hover:text-ember">{run.goal}</span>
                <span className="block truncate font-mono text-xs text-mist">{shortUrl(run.url)}</span>
              </span>
              <span className="flex -space-x-1.5" aria-label={`${run.ghosts.length} ghosts`}>
                {run.ghosts.map((g) => (
                  <span key={g.ghostId} title={g.persona.name} className="grid h-7 w-7 place-items-center rounded-full text-[10px] font-black text-ink ring-2 ring-dusk" style={{ background: g.persona.color }}>
                    {g.persona.name.slice(0, 1)}
                  </span>
                ))}
              </span>
              <span className={`hidden w-fit rounded-full px-2.5 py-1 font-mono text-[11px] md:inline ${STATUS_STYLE[run.status] ?? ""}`}>
                {STATUS_LABEL[run.status] ?? run.status}
                <span className="ml-1 opacity-60">{durationLabel(run.createdAt, run.finishedAt)}</span>
              </span>
              <span className="text-right">
                {run.frictionScore === null ? (
                  <span className="font-mono text-xs text-mist">—</span>
                ) : (
                  <>
                    <span className={`font-display text-2xl font-black ${frictionTone(run.frictionScore)}`}>{run.frictionScore}</span>
                    <span className="block font-mono text-[10px] text-mist">{run.issues} issues</span>
                  </>
                )}
              </span>
            </Link>
          </motion.li>
        );
      })}
    </ol>
  );
}
