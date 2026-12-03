"use client";

import { motion } from "motion/react";
import { useState } from "react";
import type { ReportIssue } from "@/lib/runs/types";

const SEVERITY: Record<string, string> = {
  critical: "bg-alarm text-cream",
  high: "bg-ember text-cream",
  medium: "bg-lamp/80 text-ink",
  low: "bg-sand text-ink",
};

type Props = {
  issue: ReportIssue;
  rank: number;
  runId: string;
  names: Map<string, string>;
  colors: Map<string, string>;
  onOpenShot: (src: string, caption: string) => void;
};

export function IssueCard({ issue, rank, runId, names, colors, onOpenShot }: Props) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(issue.githubIssue);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <motion.li
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="panel grid gap-6 p-6 lg:grid-cols-[4rem_1fr_minmax(0,22rem)]"
    >
      <span className="font-display text-6xl font-black leading-none text-line">{String(rank).padStart(2, "0")}</span>
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider ${SEVERITY[issue.severity]}`}>{issue.severity}</span>
          {issue.ghosts.map((g) => (
            <span key={g} className="flex items-center gap-1.5 rounded-full bg-haze px-2.5 py-1 font-mono text-[11px]">
              <i className="h-2 w-2 rounded-full" style={{ background: colors.get(g) }} />
              {names.get(g) ?? g}
            </span>
          ))}
        </div>
        <h3 className="font-display text-3xl font-black leading-tight tracking-tight">{issue.title}</h3>
        <p className="text-cream/80">{issue.detail}</p>
        <div className="rounded-2xl border-l-4 border-moss bg-moss/10 p-4">
          <p className="label mb-1 text-moss">suggested fix</p>
          <p>{issue.fix}</p>
        </div>
        <button type="button" onClick={handleCopy} className="pill pill-ghost h-9 text-xs">
          {copied ? "Copied ✓" : "Copy as GitHub issue"}
        </button>
      </div>
      <div className="grid grid-cols-2 content-start gap-2">
        {issue.evidence.slice(0, 4).map((ev) => {
          const src = `/api/runs/${runId}/shots/${ev.shot}`;
          const caption = `${names.get(ev.ghostId) ?? ev.ghostId}, step ${ev.step}`;
          return (
            <button key={`${ev.ghostId}-${ev.step}`} type="button" onClick={() => onOpenShot(src, caption)} className="group relative overflow-hidden rounded-lg ring-1 ring-line">
              <img src={src} alt={`Evidence: ${caption}`} className="aspect-[16/10] w-full object-cover object-top transition duration-500 group-hover:scale-105" loading="lazy" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/90 to-transparent px-2 pb-1 pt-4 text-left font-mono text-[10px]">{caption}</span>
            </button>
          );
        })}
        {!issue.evidence.length && <p className="col-span-2 font-mono text-xs text-mist">no screenshot attached</p>}
      </div>
    </motion.li>
  );
}
