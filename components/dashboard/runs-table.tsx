"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { durationLabel, logStamp, shortUrl, STATUS_LABEL, timeAgo } from "@/lib/format";
import type { Run } from "@/lib/runs/types";

type Row = Omit<Run, "report"> & { frictionScore: number | null; issues: number | null };

function scoreColor(score: number): string {
  if (score >= 60) return "text-tomato";
  if (score >= 35) return "text-accent";
  return "text-bottle";
}

/** The run log, written on lined notebook paper. Rows get the pink highlighter on hover. */
export function RunsTable({ runs }: { runs: Row[] }) {
  return (
    <ol className="notebook overflow-hidden rounded-[6px] pb-4 pt-4 [--margin:84px]">
      {runs.map((run, i) => {
        const href = run.status === "done" || run.status === "stopped" ? `/dashboard/runs/${run.id}/report` : `/dashboard/runs/${run.id}`;
        return (
          <motion.li key={run.id} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 12) * 0.05, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
            <Link href={href} className="group grid min-h-16 grid-cols-[84px_1fr_auto] items-center gap-x-5 pr-5 md:grid-cols-[84px_1fr_8rem_9rem_5rem]">
              <span className="pl-3 font-mono text-[12px] leading-tight opacity-70" title={new Date(run.createdAt).toLocaleString()}>
                {logStamp(run.createdAt)}
                <span className="block text-[10px]">{timeAgo(run.createdAt)}</span>
              </span>
              <span className="min-w-0 py-2">
                <span className="highlight block truncate text-[17px] font-bold group-hover:bg-[length:100%_100%]">{run.goal}</span>
                <span className="block truncate font-mono text-[12px] opacity-60">{shortUrl(run.url)}</span>
              </span>
              <span className="flex -space-x-1.5" aria-label={`${run.ghosts.length} ghosts`}>
                {run.ghosts.map((g) => (
                  <span key={g.ghostId} title={g.persona.name} className="grid h-7 w-7 place-items-center rounded-full text-[11px] font-extrabold text-ink ring-2 ring-paper" style={{ background: g.persona.color }}>
                    {g.persona.name.slice(0, 1)}
                  </span>
                ))}
              </span>
              <span className="hidden font-mono text-[12px] md:block">
                {run.status === "running" && <i className="live-dot mr-2 inline-block" aria-hidden />}
                {STATUS_LABEL[run.status] ?? run.status}
                <span className="ml-1 opacity-50">{durationLabel(run.createdAt, run.finishedAt)}</span>
              </span>
              <span className="text-right">
                {run.frictionScore === null ? (
                  <span className="font-mono text-[12px] opacity-50">—</span>
                ) : (
                  <span className={`font-display text-3xl font-extrabold tracking-tight ${scoreColor(run.frictionScore)}`} title={`${run.issues} issues`}>
                    {run.frictionScore}
                  </span>
                )}
              </span>
            </Link>
          </motion.li>
        );
      })}
    </ol>
  );
}
